// Zero-dependency dual-mode bidirectional live sync transport with ECDSA P-256 Host Auth:
// 1. Local HTTPS server mode (localhost:8443 / LAN:8443) -> wss://<host>/ws
// 2. Public static hosting mode (GitHub Pages / Vercel) -> MQTT 3.1.1 over WSS
//    with automatic failover (EMQX -> HiveMQ) and cryptographic verification of every
//    Host state, snapshot, presence, and control command.

import { signHostMessage, verifyHostEnvelope } from './hostAuth.js';

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const te = new TextEncoder();
const td = new TextDecoder();

function encodeVarInt(n) {
  const out = [];
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) b |= 0x80;
    out.push(b);
  } while (n > 0);
  return out;
}

function encodeStr(str) {
  const bytes = te.encode(str);
  const out = new Uint8Array(2 + bytes.length);
  out[0] = (bytes.length >> 8) & 0xff;
  out[1] = bytes.length & 0xff;
  out.set(bytes, 2);
  return out;
}

function concatBytes(parts) {
  let len = 0;
  for (const p of parts) len += p.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function buildPacket(typeAndFlags, body) {
  const rl = Uint8Array.from(encodeVarInt(body.length));
  return concatBytes([Uint8Array.from([typeAndFlags]), rl, body]);
}

function mqttConnectPacket(clientId) {
  const protoName = encodeStr('MQTT');
  const header = Uint8Array.from([0x04, 0x02, 0x00, 0x28]);
  return buildPacket(0x10, concatBytes([protoName, header, encodeStr(clientId)]));
}

function mqttSubscribePacket(packetId, topicFilter) {
  const pid = Uint8Array.from([(packetId >> 8) & 0xff, packetId & 0xff]);
  return buildPacket(0x82, concatBytes([pid, encodeStr(topicFilter), Uint8Array.from([0x00])]));
}

function mqttPublishPacket(topic, payloadStr, retain = false) {
  const flags = 0x30 | (retain ? 0x01 : 0x00);
  return buildPacket(flags, concatBytes([encodeStr(topic), te.encode(payloadStr)]));
}

function mqttPingPacket() {
  return Uint8Array.from([0xc0, 0x00]);
}

function parseMqttPackets(buf, onPublish, onConnack) {
  let offset = 0;
  while (offset + 2 <= buf.length) {
    const header = buf[offset];
    const type = header >> 4;
    let mult = 1;
    let remLen = 0;
    let pos = offset + 1;
    let completeVar = false;
    while (pos < buf.length) {
      const digit = buf[pos++];
      remLen += (digit & 0x7f) * mult;
      if ((digit & 0x80) === 0) {
        completeVar = true;
        break;
      }
      mult *= 128;
      if (mult > 128 * 128 * 128) break;
    }
    if (!completeVar || pos + remLen > buf.length) break;

    const bodyStart = pos;
    const bodyEnd = pos + remLen;
    if (type === 2 && onConnack) {
      onConnack(buf[bodyStart + 1]);
    } else if (type === 3 && onPublish) {
      const qos = (header >> 1) & 0x03;
      const tLen = (buf[bodyStart] << 8) | buf[bodyStart + 1];
      const topic = td.decode(buf.subarray(bodyStart + 2, bodyStart + 2 + tLen));
      let pStart = bodyStart + 2 + tLen;
      if (qos > 0) pStart += 2;
      const payload = td.decode(buf.subarray(pStart, bodyEnd));
      onPublish(topic, payload);
    }
    offset = bodyEnd;
  }
  return buf.subarray(offset);
}

const STUDENT_COLORS = ['#3DE09A', '#FF8A5B', '#B983FF', '#5CE1E6', '#FFD166', '#FF6B9D'];
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

export class LiveSyncClient {
  constructor({
    room = 'class01',
    role = 'viewer',
    onStatus,
    onSnapshot,
    onSync,
    onPresence,
    onHostOffline,
    onStudentPing,
    onStudentPanel,
    onStudentInteract,
    onClearPings,
  }) {
    this.room = room.replace(/[^a-zA-Z0-9_-]/g, '') || 'class01';
    // Always start as viewer until cryptographic Host key is provided
    this.role = 'viewer';
    this.hostSigningKey = null;
    this.hostSeq = 0;
    this.lastVerifiedSeq = new Map();

    this.clientId = `mbk_${Math.random().toString(36).slice(2, 8)}`;
    this.shortTag = `S-${this.clientId.slice(-3).toUpperCase()}`;
    this.color = STUDENT_COLORS[Math.floor(Math.random() * STUDENT_COLORS.length)];

    this.onStatus = onStatus || (() => {});
    this.onSnapshot = onSnapshot || (() => {});
    this.onSync = onSync || (() => {});
    this.onPresence = onPresence || (() => {});
    this.onHostOffline = onHostOffline || (() => {});
    this.onStudentPing = onStudentPing || (() => {});
    this.onStudentPanel = onStudentPanel || (() => {});
    this.onStudentInteract = onStudentInteract || (() => {});
    this.onClearPings = onClearPings || (() => {});

    this.transport = 'detecting';
    this.ws = null;
    this.connected = false;
    this.brokerIdx = 0;
    this.pingTimer = null;
    this.presenceTimer = null;
    this.peers = new Map();
    this.lastRetainTime = 0;
    this.rxBuf = new Uint8Array(0);
    this.topicPrefix = `joaoaz/class01/${this.room}`;
  }

  setHostAuth(privateKey) {
    this.hostSigningKey = privateKey || null;
    if (!this.hostSigningKey && this.role === 'host') {
      this.setRole('viewer');
    }
  }

  async start() {
    const h = window.location.hostname;
    const isLocalNet = h === 'localhost' || h === '127.0.0.1' || /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h.endsWith('.local');
    if (isLocalNet && window.location.port === '8443') {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 900);
        const r = await fetch('./api/info', { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(t);
        if (r.ok) {
          const info = await r.json();
          if (info && info.port) {
            this.transport = 'local';
            this._connectLocal();
            return info;
          }
        }
      } catch {}
    }

    this.transport = 'mqtt';
    this._connectMqtt();
    return null;
  }

  async setRole(nextRole) {
    // Cryptographic gate: never allow 'host' role without verified ECDSA signing key
    const safeRole = (nextRole === 'host' && this.hostSigningKey) ? 'host' : 'viewer';
    this.role = safeRole;
    if (!this.connected) return;
    if (this.transport === 'local') {
      if (safeRole === 'host') {
        const envelope = await signHostMessage(this.hostSigningKey, {
          type: 'host_auth',
          room: this.room,
          sender: this.clientId,
          seq: ++this.hostSeq,
          ts: Date.now(),
        });
        this.ws?.send(JSON.stringify({ type: 'host_signed', envelope }));
      } else {
        this.ws?.send(JSON.stringify({ type: 'role', role: 'viewer' }));
      }
    } else {
      await this._publishPresence();
    }
  }

  async sendHostState(payload, forceRetain = false) {
    if (!this.connected || this.role !== 'host' || !this.hostSigningKey) return;
    const seq = ++this.hostSeq;
    const ts = Date.now();
    const stateObj = {
      ...payload,
      type: 'state',
      room: this.room,
      sender: this.clientId,
      seq,
      ts,
    };
    const envelope = await signHostMessage(this.hostSigningKey, stateObj);

    if (this.transport === 'local') {
      this.ws?.send(JSON.stringify({ type: 'host_signed', envelope }));
      return;
    }

    this._mqttPub(`${this.topicPrefix}/state`, envelope, false);

    const now = performance.now();
    if (forceRetain || now - this.lastRetainTime > 1500) {
      this.lastRetainTime = now;
      const snapObj = {
        type: 'snapshot',
        room: this.room,
        sceneIdx: payload.sceneIdx ?? 0,
        sceneState: payload.sceneState || null,
        layout: payload.layout,
        palette: payload.palette,
        focusedPanel: payload.focusedPanel,
        interactiveMode: payload.interactiveMode,
        panels: payload.panels,
        host: { active: true, mode: payload.mode, head: payload.head, hands: payload.hands },
        sender: this.clientId,
        seq,
        ts,
      };
      const snapEnv = await signHostMessage(this.hostSigningKey, snapObj);
      this._mqttPub(`${this.topicPrefix}/snapshot`, snapEnv, true);
    }
  }

  async sendClearPings() {
    if (!this.connected || this.role !== 'host' || !this.hostSigningKey) return;
    const envelope = await signHostMessage(this.hostSigningKey, {
      type: 'clear_pings',
      room: this.room,
      sender: this.clientId,
      seq: ++this.hostSeq,
      ts: Date.now(),
    });
    if (this.transport === 'local') {
      this.ws?.send(JSON.stringify({ type: 'host_signed', envelope }));
    } else {
      this._mqttPub(`${this.topicPrefix}/host_cmd`, envelope, false);
    }
  }

  // Bidirectional Student -> Host (+ other viewers)
  sendStudentPing(pingData) {
    if (!this.connected) return;
    const msg = JSON.stringify({
      type: 'student_ping',
      sender: this.clientId,
      tag: this.shortTag,
      color: this.color,
      ...pingData,
      ts: Date.now(),
    });
    if (this.transport === 'local') this.ws?.send(msg);
    else this._mqttPub(`${this.topicPrefix}/student`, msg, false);
  }

  sendStudentPanel(panelData) {
    if (!this.connected) return;
    const msg = JSON.stringify({
      type: 'student_panel',
      sender: this.clientId,
      tag: this.shortTag,
      color: this.color,
      ...panelData,
      ts: Date.now(),
    });
    if (this.transport === 'local') this.ws?.send(msg);
    else this._mqttPub(`${this.topicPrefix}/student`, msg, false);
  }

  sendStudentInteract(data) {
    if (!this.connected) return;
    const msg = JSON.stringify({
      type: 'student_interact',
      sender: this.clientId,
      tag: this.shortTag,
      color: this.color,
      ...data,
      ts: Date.now(),
    });
    if (this.transport === 'local') this.ws?.send(msg);
    else this._mqttPub(`${this.topicPrefix}/student`, msg, false);
  }

  _acceptFreshHostSeq(msg, requireFreshTs = true) {
    if (!msg || msg.room !== this.room) return false;
    if (msg.sender === this.clientId) return false;
    if (requireFreshTs && typeof msg.ts === 'number') {
      if (Math.abs(Date.now() - msg.ts) > MAX_CLOCK_SKEW_MS) return false;
    }
    if (typeof msg.seq === 'number' && msg.sender) {
      const prev = this.lastVerifiedSeq.get(msg.sender) || 0;
      if (msg.seq <= prev) return false;
      this.lastVerifiedSeq.set(msg.sender, msg.seq);
    }
    return true;
  }

  // ---------------- LOCAL WSS MODE ----------------
  _connectLocal() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Never pass ?role=host in WS URL — Host elevation happens strictly via ECDSA envelope
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = async () => {
      this.connected = true;
      this.onStatus({ connected: true, label: 'Local LAN WSS', transport: 'local' });
      if (this.role === 'host' && this.hostSigningKey) {
        await this.setRole('host');
      }
    };

    ws.onmessage = async (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'snapshot_default' && msg.state) {
        this.onSnapshot(msg.state);
      } else if (msg.type === 'snapshot_signed' && msg.envelope) {
        const verified = await verifyHostEnvelope(msg.envelope);
        if (verified && verified.room === this.room && verified.sender !== this.clientId) {
          this.onSnapshot(verified);
        }
      } else if (msg.type === 'sync_signed' && msg.envelope) {
        const verified = await verifyHostEnvelope(msg.envelope);
        if (verified && verified.type === 'state' && this._acceptFreshHostSeq(verified, true)) {
          this.onSync(verified);
        }
      } else if (msg.type === 'clear_pings_signed' && msg.envelope) {
        const verified = await verifyHostEnvelope(msg.envelope);
        if (verified && verified.type === 'clear_pings' && this._acceptFreshHostSeq(verified, true)) {
          this.onClearPings();
        }
      } else if (msg.type === 'presence') {
        this.onPresence(msg);
      } else if (msg.type === 'host_offline') {
        this.onHostOffline();
      } else if (msg.type === 'student_ping') {
        this.onStudentPing(msg);
      } else if (msg.type === 'student_panel') {
        this.onStudentPanel(msg);
      } else if (msg.type === 'student_interact') {
        this.onStudentInteract(msg);
      }
    };

    ws.onclose = () => {
      this.connected = false;
      this.onStatus({ connected: false, label: 'Reconnecting…', transport: 'local' });
      setTimeout(() => this._connectLocal(), 1200);
    };
  }

  // ---------------- PUBLIC ONLINE MQTT-OVER-WSS MODE ----------------
  _connectMqtt() {
    const url = BROKERS[this.brokerIdx % BROKERS.length];
    const brokerName = url.includes('emqx') ? 'Online WSS (EMQX)' : 'Online WSS (HiveMQ)';
    this.onStatus({ connected: false, label: `Connecting ${brokerName}…`, transport: 'mqtt' });

    const ws = new WebSocket(url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    this.rxBuf = new Uint8Array(0);

    let opened = false;
    const connectTimeout = setTimeout(() => {
      if (!opened) { try { ws.close(); } catch {} }
    }, 4500);

    ws.onopen = () => {
      opened = true;
      clearTimeout(connectTimeout);
      ws.send(mqttConnectPacket(this.clientId));
    };

    ws.onmessage = (ev) => {
      const chunk = new Uint8Array(ev.data);
      this.rxBuf = concatBytes([this.rxBuf, chunk]);
      this.rxBuf = parseMqttPackets(
        this.rxBuf,
        (topic, payload) => { this._handleMqttMessage(topic, payload); },
        (code) => {
          if (code === 0) {
            this.connected = true;
            this.onStatus({ connected: true, label: brokerName, transport: 'mqtt' });
            ws.send(mqttSubscribePacket(1, `${this.topicPrefix}/#`));
            this._publishPresence();
            clearInterval(this.pingTimer);
            this.pingTimer = setInterval(() => {
              if (this.connected && this.ws?.readyState === 1) this.ws.send(mqttPingPacket());
            }, 22000);
            clearInterval(this.presenceTimer);
            this.presenceTimer = setInterval(() => {
              this._publishPresence();
              this._prunePeers();
            }, 2500);
          }
        }
      );
    };

    ws.onclose = () => {
      clearTimeout(connectTimeout);
      clearInterval(this.pingTimer);
      clearInterval(this.presenceTimer);
      this.connected = false;
      this.brokerIdx++;
      this.onStatus({ connected: false, label: 'Switching relay…', transport: 'mqtt' });
      setTimeout(() => this._connectMqtt(), 1500);
    };

    ws.onerror = () => { try { ws.close(); } catch {} };
  }

  _mqttPub(topic, str, retain = false) {
    if (!this.connected || !this.ws || this.ws.readyState !== 1) return;
    this.ws.send(mqttPublishPacket(topic, str, retain));
  }

  async _publishPresence(mode = 'desktop') {
    this._lastMode = mode || this._lastMode || 'desktop';
    if (this.role === 'host' && this.hostSigningKey) {
      const envelope = await signHostMessage(this.hostSigningKey, {
        type: 'presence',
        room: this.room,
        id: this.clientId,
        role: 'host',
        mode: this._lastMode,
        ts: Date.now(),
      });
      this._mqttPub(`${this.topicPrefix}/presence/${this.clientId}`, envelope, false);
      this.peers.set(this.clientId, { role: 'host', mode: this._lastMode, lastSeen: Date.now() });
    } else {
      const raw = JSON.stringify({ id: this.clientId, role: 'viewer', ts: Date.now() });
      this._mqttPub(`${this.topicPrefix}/presence/${this.clientId}`, raw, false);
      this.peers.set(this.clientId, { role: 'viewer', mode: 'desktop', lastSeen: Date.now() });
    }
    this._emitPresence();
  }

  _prunePeers() {
    const now = Date.now();
    let hostWasActive = false;
    for (const p of this.peers.values()) if (p.role === 'host') hostWasActive = true;
    for (const [id, p] of this.peers.entries()) {
      if (id !== this.clientId && now - p.lastSeen > 7500) this.peers.delete(id);
    }
    let hostNowActive = false;
    for (const p of this.peers.values()) if (p.role === 'host') hostNowActive = true;
    if (hostWasActive && !hostNowActive) this.onHostOffline();
    this._emitPresence();
  }

  _emitPresence() {
    let viewers = 0;
    let hosts = 0;
    let hostMode = 'desktop';
    for (const p of this.peers.values()) {
      if (p.role === 'host') {
        hosts++;
        hostMode = p.mode || hostMode;
      } else {
        viewers++;
      }
    }
    this.onPresence({ hosts, viewers, hostActive: hosts > 0, hostMode });
  }

  async _handleMqttMessage(topic, payload) {
    if (topic === `${this.topicPrefix}/state`) {
      const msg = await verifyHostEnvelope(payload);
      if (!msg || msg.type !== 'state' || !this._acceptFreshHostSeq(msg, true)) return;
      this.peers.set(msg.sender || 'host', { role: 'host', mode: msg.mode || 'desktop', lastSeen: Date.now() });
      this._emitPresence();
      this.onSync(msg);
      return;
    }

    if (topic === `${this.topicPrefix}/snapshot`) {
      const msg = await verifyHostEnvelope(payload);
      if (!msg || msg.type !== 'snapshot' || msg.room !== this.room || msg.sender === this.clientId) return;
      if (this.role === 'viewer') this.onSnapshot(msg);
      return;
    }

    if (topic === `${this.topicPrefix}/host_cmd`) {
      const msg = await verifyHostEnvelope(payload);
      if (!msg || !this._acceptFreshHostSeq(msg, true)) return;
      if (msg.type === 'clear_pings') this.onClearPings();
      return;
    }

    if (topic === `${this.topicPrefix}/student`) {
      let msg;
      try { msg = JSON.parse(payload); } catch { return; }
      if (msg.sender === this.clientId) return;
      // Unsigned student channel NEVER accepts clear_pings or Host commands
      if (msg.type === 'student_ping') this.onStudentPing(msg);
      else if (msg.type === 'student_panel') this.onStudentPanel(msg);
      else if (msg.type === 'student_interact') this.onStudentInteract(msg);
      return;
    }

    if (topic.startsWith(`${this.topicPrefix}/presence/`)) {
      let parsed;
      try { parsed = JSON.parse(payload); } catch { return; }
      // Cryptographically signed Host presence?
      if (typeof parsed.p === 'string' && typeof parsed.s === 'string') {
        const msg = await verifyHostEnvelope(parsed);
        if (!msg || msg.type !== 'presence' || msg.room !== this.room || msg.role !== 'host') return;
        if (typeof msg.ts === 'number' && Math.abs(Date.now() - msg.ts) > MAX_CLOCK_SKEW_MS) return;
        if (msg.id && msg.id !== this.clientId) {
          this.peers.set(msg.id, { role: 'host', mode: msg.mode || 'desktop', lastSeen: Date.now() });
          this._emitPresence();
        }
        return;
      }
      // Unsigned presence is ALWAYS forced to viewer (never allowed to claim Host)
      if (parsed.id && parsed.id !== this.clientId) {
        this.peers.set(parsed.id, { role: 'viewer', mode: 'desktop', lastSeen: Date.now() });
        this._emitPresence();
      }
    }
  }
}
