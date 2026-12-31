// Zero-dependency dual-mode live sync transport:
// 1. Local HTTPS server mode (when /api/info exists) -> wss://<host>/ws
// 2. Public static hosting mode (GitHub Pages / Vercel) -> MQTT 3.1.1 over WSS
//    with automatic failover between EMQX and HiveMQ public WSS brokers.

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
  const header = Uint8Array.from([
    0x04, // MQTT 3.1.1
    0x02, // CleanSession = 1
    0x00, 0x28, // KeepAlive = 40s
  ]);
  const cid = encodeStr(clientId);
  return buildPacket(0x10, concatBytes([protoName, header, cid]));
}

function mqttSubscribePacket(packetId, topicFilter) {
  const pid = Uint8Array.from([(packetId >> 8) & 0xff, packetId & 0xff]);
  const topic = encodeStr(topicFilter);
  const qos = Uint8Array.from([0x00]);
  return buildPacket(0x82, concatBytes([pid, topic, qos]));
}

function mqttPublishPacket(topic, payloadStr, retain = false) {
  const flags = 0x30 | (retain ? 0x01 : 0x00); // QoS 0
  const t = encodeStr(topic);
  const p = te.encode(payloadStr);
  return buildPacket(flags, concatBytes([t, p]));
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
    let digit = 0;
    let completeVar = false;
    while (pos < buf.length) {
      digit = buf[pos++];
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
      if (qos > 0) pStart += 2; // skip packetId if broker sends QoS 1/2
      const payload = td.decode(buf.subarray(pStart, bodyEnd));
      onPublish(topic, payload);
    }
    offset = bodyEnd;
  }
  return buf.subarray(offset);
}

export class LiveSyncClient {
  constructor({ room = 'class01', role = 'viewer', onStatus, onSnapshot, onSync, onPresence, onHostOffline }) {
    this.room = room.replace(/[^a-zA-Z0-9_-]/g, '') || 'class01';
    this.role = role;
    this.clientId = `mbk_${Math.random().toString(36).slice(2, 10)}`;
    this.onStatus = onStatus || (() => {});
    this.onSnapshot = onSnapshot || (() => {});
    this.onSync = onSync || (() => {});
    this.onPresence = onPresence || (() => {});
    this.onHostOffline = onHostOffline || (() => {});

    this.transport = 'detecting'; // 'local' | 'mqtt'
    this.ws = null;
    this.connected = false;
    this.brokerIdx = 0;
    this.pingTimer = null;
    this.presenceTimer = null;
    this.peers = new Map(); // id -> { role, mode, lastSeen }
    this.lastRetainTime = 0;
    this.rxBuf = new Uint8Array(0);
    this.topicPrefix = `joaoaz/class01/${this.room}`;
  }

  async start() {
    // Only probe local Node server on localhost or private LAN IPs (zero 404 noise on GitHub Pages / Vercel)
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

  setRole(nextRole) {
    this.role = nextRole;
    if (!this.connected) return;
    if (this.transport === 'local') {
      this.ws?.send(JSON.stringify({ type: 'role', role: nextRole }));
    } else {
      this._publishPresence();
    }
  }

  sendHostState(payload, forceRetain = false) {
    if (!this.connected || this.role !== 'host') return;
    if (this.transport === 'local') {
      this.ws?.send(JSON.stringify({ type: 'host_state', ...payload }));
      return;
    }
    // Online MQTT-over-WSS mode
    const raw = JSON.stringify({ ...payload, sender: this.clientId, ts: Date.now() });
    this._mqttPub(`${this.topicPrefix}/state`, raw, false);

    // Periodically save retained snapshot (every 1.5s or on layout/palette/reset) so late joiners sync immediately!
    const now = performance.now();
    if (forceRetain || now - this.lastRetainTime > 1500) {
      this.lastRetainTime = now;
      const snap = JSON.stringify({
        layout: payload.layout,
        palette: payload.palette,
        focusedPanel: payload.focusedPanel,
        panels: payload.panels,
        host: { active: true, mode: payload.mode, head: payload.head, hands: payload.hands },
        sender: this.clientId,
        ts: Date.now(),
      });
      this._mqttPub(`${this.topicPrefix}/snapshot`, snap, true);
    }
  }

  // ---------------- LOCAL WSS MODE ----------------
  _connectLocal() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws?role=${this.role}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.onStatus({ connected: true, label: 'Local LAN WSS', transport: 'local' });
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'snapshot' && msg.state) this.onSnapshot(msg.state);
      else if (msg.type === 'sync') this.onSync(msg);
      else if (msg.type === 'presence') this.onPresence(msg);
      else if (msg.type === 'host_offline') this.onHostOffline();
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
      if (!opened) {
        try { ws.close(); } catch {}
      }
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
        (topic, payload) => this._handleMqttMessage(topic, payload),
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

    ws.onerror = () => {
      try { ws.close(); } catch {}
    };
  }

  _mqttPub(topic, str, retain = false) {
    if (!this.connected || !this.ws || this.ws.readyState !== 1) return;
    this.ws.send(mqttPublishPacket(topic, str, retain));
  }

  _publishPresence(mode = 'desktop') {
    this._lastMode = mode || this._lastMode || 'desktop';
    const raw = JSON.stringify({ id: this.clientId, role: this.role, mode: this._lastMode, ts: Date.now() });
    this._mqttPub(`${this.topicPrefix}/presence/${this.clientId}`, raw, false);
    this.peers.set(this.clientId, { role: this.role, mode: this._lastMode, lastSeen: Date.now() });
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

  _handleMqttMessage(topic, payload) {
    let msg;
    try { msg = JSON.parse(payload); } catch { return; }
    if (msg.sender === this.clientId) return;

    if (topic === `${this.topicPrefix}/state`) {
      this.peers.set(msg.sender || 'host', { role: 'host', mode: msg.mode || 'desktop', lastSeen: Date.now() });
      this._emitPresence();
      this.onSync(msg);
    } else if (topic === `${this.topicPrefix}/snapshot`) {
      if (this.role === 'viewer') this.onSnapshot(msg);
    } else if (topic.startsWith(`${this.topicPrefix}/presence/`)) {
      if (msg.id) {
        this.peers.set(msg.id, { role: msg.role || 'viewer', mode: msg.mode || 'desktop', lastSeen: Date.now() });
        this._emitPresence();
      }
    }
  }
}
