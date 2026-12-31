// Zero-dependency dual-mode bidirectional live sync transport with ECDSA P-256 Host Auth:
// 1. Local HTTPS server mode (localhost / LAN on any port serving ./api/info) -> wss://<host>/ws
// 2. Public static hosting mode (GitHub Pages / Vercel) -> MQTT 3.1.1 over WSS
//    with exponential backoff, automatic failover (EMQX -> HiveMQ), clock-skew resilience,
//    and cryptographic verification of every Host state, snapshot, presence, and command.

import { signHostMessage, verifyHostEnvelope } from './hostAuth.js';

const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const BACKOFF_MS = [1500, 3000, 6000, 15000];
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

const STUDENT_COLORS = ['#7be8b8', '#8ad4f5', '#e2d4b7', '#f090a2', '#ff8b4a'];
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

export class LiveSyncClient {
  constructor({
    room = 'class01',
    onStatus,
    onSnapshot,
    onSync,
    onPresence,
    onHostOffline,
    onStudentPing,
    onClearPings,
    onClockSkew,
  }) {
    this.room = room.replace(/[^a-zA-Z0-9_-]/g, '') || 'class01';
    // Always start as viewer until cryptographic Host key is provided
    this.role = 'viewer';
    this.hostSigningKey = null;
    this.hostSeq = 0;
    this.lastVerifiedSeq = new Map();
    this.clockOffsetMs = null;
    this.clockSkewReported = false;

    this.clientId = `mbk_${Math.random().toString(36).slice(2, 8)}`;
    this.shortTag = `S-${this.clientId.slice(-3).toUpperCase()}`;
    this.color = STUDENT_COLORS[Math.floor(Math.random() * STUDENT_COLORS.length)];

    this.onStatus = onStatus || (() => {});
    this.onSnapshot = onSnapshot || (() => {});
    this.onSync = onSync || (() => {});
    this.onPresence = onPresence || (() => {});
    this.onHostOffline = onHostOffline || (() => {});
    this.onStudentPing = onStudentPing || (() => {});
    this.onClearPings = onClearPings || (() => {});
    this.onClockSkew = onClockSkew || (() => {});

    this.transport = 'detecting';
    this.relayDetail = 'Detecting…';
    this.ws = null;
    this.connected = false;
    this.brokerIdx = 0;
    this.reconnectAttempt = 0;
    this.reconnectTimer = null;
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
    if (isLocalNet) {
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

  retryNow() {
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.reconnectAttempt = 0;
    try { this.ws?.close(); } catch {}
    if (this.transport === 'local') this._connectLocal();
    else this._connectMqtt();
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
    if (!this.connected || this.role !== 'host' || !this.hostSigningKey) return false;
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
      return true;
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
        interactiveMode: payload.interactiveMode,
        host: { active: true, mode: payload.mode, head: payload.head, hands: payload.hands },
        sender: this.clientId,
        seq,
        ts,
      };
      const snapEnv = await signHostMessage(this.hostSigningKey, snapObj);
      this._mqttPub(`${this.topicPrefix}/snapshot`, snapEnv, true);
    }
    return true;
  }

  async sendClearPings(resetVotes = false) {
    if (!this.connected || this.role !== 'host' || !this.hostSigningKey) return false;
    const envelope = await signHostMessage(this.hostSigningKey, {
      type: 'clear_pings',
      resetVotes: Boolean(resetVotes),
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
    return true;
  }

  // Bidirectional Student -> Host (+ other viewers); returns true only when transmitted
  sendStudentPing(pingData) {
    if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
    const msg = JSON.stringify({
      type: 'student_ping',
      sender: this.clientId,
      tag: this.shortTag,
      color: this.color,
      ...pingData,
      ts: Date.now(),
    });
    if (this.transport === 'local') this.ws.send(msg);
    else this._mqttPub(`${this.topicPrefix}/student`, msg, false);
    return true;
  }

  _checkTimestampWithSkewRecovery(msg) {
    if (typeof msg.ts !== 'number') return true;
    const rawDelta = msg.ts - Date.now();
    if (Math.abs(rawDelta) <= MAX_CLOCK_SKEW_MS) {
      this.clockOffsetMs = 0;
      return true;
    }
    // Cryptographic signature already passed: anchor skew offset so misconfigured clocks stay live
    if (this.clockOffsetMs === null) {
      this.clockOffsetMs = rawDelta;
    }
    const adjustedDelta = Math.abs((Date.now() + this.clockOffsetMs) - msg.ts);
    if (!this.clockSkewReported) {
      this.clockSkewReported = true;
      this.onClockSkew(Math.round(Math.abs(rawDelta) / 60000));
    }
    return adjustedDelta <= MAX_CLOCK_SKEW_MS;
  }

  _acceptFreshHostSeq(msg, requireFreshTs = true) {
    if (!msg || msg.room !== this.room) return false;
    if (msg.sender === this.clientId) return false;
    if (requireFreshTs && !this._checkTimestampWithSkewRecovery(msg)) return false;
    if (typeof msg.seq === 'number' && msg.sender) {
      const prev = this.lastVerifiedSeq.get(msg.sender) || 0;
      if (msg.seq <= prev) return false;
      this.lastVerifiedSeq.set(msg.sender, msg.seq);
    }
    return true;
  }

  _nextBackoffMs() {
    const idx = Math.min(this.reconnectAttempt, BACKOFF_MS.length - 1);
    this.reconnectAttempt++;
    return BACKOFF_MS[idx];
  }

  // ---------------- LOCAL WSS MODE ----------------
  _connectLocal() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    this.relayDetail = `Local LAN (${window.location.host})`;
    this.onStatus({
      connected: false,
      label: 'Connecting…',
      relayDetail: this.relayDetail,
      transport: 'local',
      offline: false,
    });

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = async () => {
      this.connected = true;
      this.reconnectAttempt = 0;
      this.onStatus({
        connected: true,
        label: 'Live',
        relayDetail: this.relayDetail,
        transport: 'local',
        offline: false,
      });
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
          this.onClearPings(Boolean(verified.resetVotes));
        }
      } else if (msg.type === 'presence') {
        this.onPresence(msg);
      } else if (msg.type === 'host_offline') {
        this.onHostOffline();
      } else if (msg.type === 'student_ping') {
        this.onStudentPing(msg);
      }
    };

    ws.onclose = () => {
      this.connected = false;
      const delay = this._nextBackoffMs();
      const offline = this.reconnectAttempt >= 2;
      this.onStatus({
        connected: false,
        label: offline ? 'Offline' : 'Reconnecting…',
        relayDetail: `${this.relayDetail} (retry in ${Math.round(delay / 1000)}s)`,
        transport: 'local',
        offline,
      });
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => this._connectLocal(), delay);
    };
  }

  // ---------------- PUBLIC ONLINE MQTT-OVER-WSS MODE ----------------
  _connectMqtt() {
    const url = BROKERS[this.brokerIdx % BROKERS.length];
    const brokerShort = url.includes('emqx') ? 'EMQX WSS' : 'HiveMQ WSS';
    this.relayDetail = `Public relay (${brokerShort})`;
    const isOffline = this.reconnectAttempt >= 2;
    this.onStatus({
      connected: false,
      label: isOffline ? 'Offline' : 'Connecting…',
      relayDetail: `Connecting via ${brokerShort}…`,
      transport: 'mqtt',
      offline: isOffline,
    });

    let ws;
    try {
      ws = new WebSocket(url, 'mqtt');
    } catch {
      this._scheduleMqttReconnect(brokerShort);
      return;
    }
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
            this.reconnectAttempt = 0;
            this.relayDetail = `Public relay (${brokerShort})`;
            this.onStatus({
              connected: true,
              label: 'Live',
              relayDetail: this.relayDetail,
              transport: 'mqtt',
              offline: false,
            });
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
      this._scheduleMqttReconnect(brokerShort);
    };

    ws.onerror = () => { try { ws.close(); } catch {} };
  }

  _scheduleMqttReconnect(brokerShort) {
    const delay = this._nextBackoffMs();
    const offline = this.reconnectAttempt >= 2;
    this.relayDetail = `Relay paused (${brokerShort}; retrying in ${Math.round(delay / 1000)}s)`;
    this.onStatus({
      connected: false,
      label: offline ? 'Offline' : 'Reconnecting…',
      relayDetail: this.relayDetail,
      transport: 'mqtt',
      offline,
    });
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this._connectMqtt(), delay);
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
      if (msg.type === 'clear_pings') this.onClearPings(Boolean(msg.resetVotes));
      return;
    }

    if (topic === `${this.topicPrefix}/student`) {
      let msg;
      try { msg = JSON.parse(payload); } catch { return; }
      if (msg.sender === this.clientId) return;
      if (msg.type === 'student_ping') this.onStudentPing(msg);
      return;
    }

    if (topic.startsWith(`${this.topicPrefix}/presence/`)) {
      let parsed;
      try { parsed = JSON.parse(payload); } catch { return; }
      if (typeof parsed.p === 'string' && typeof parsed.s === 'string') {
        const msg = await verifyHostEnvelope(parsed);
        if (!msg || msg.type !== 'presence' || msg.room !== this.room || msg.role !== 'host') return;
        if (!this._checkTimestampWithSkewRecovery(msg)) return;
        if (msg.id && msg.id !== this.clientId) {
          this.peers.set(msg.id, { role: 'host', mode: msg.mode || 'desktop', lastSeen: Date.now() });
          this._emitPresence();
        }
        return;
      }
      if (parsed.id && parsed.id !== this.clientId) {
        this.peers.set(parsed.id, { role: 'viewer', mode: 'desktop', lastSeen: Date.now() });
        this._emitPresence();
      }
    }
  }
}
