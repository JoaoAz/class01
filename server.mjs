import https from 'node:https';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyHostEnvelope } from './hostAuth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_DIR = __dirname;
const CERT_DIR = path.join(__dirname, 'certs');
const HTTPS_PORT = Number(process.env.PORT || 8443);
const HTTP_PORT = Number(process.env.HTTP_PORT || 8080);
const BLOCKED = new Set(['server.mjs', '.gitignore', 'iniciar webxr stage.cmd', 'product.md', 'design.md']);
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

function getLanIps() {
  const ips = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    if (!list || /vEthernet|Loopback|WSL|VirtualBox|VMware/i.test(name)) continue;
    for (const info of list) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) ips.push(info.address);
    }
  }
  return ips.length ? ips : ['127.0.0.1'];
}

function findOpenssl() {
  for (const c of ['C:\\Program Files\\Git\\usr\\bin\\openssl.exe', 'C:\\Program Files\\Git\\mingw64\\bin\\openssl.exe', 'openssl']) {
    if (c === 'openssl' || fs.existsSync(c)) return c;
  }
  throw new Error('OpenSSL not found.');
}

function ensureCert(lanIps) {
  fs.mkdirSync(CERT_DIR, { recursive: true });
  const keyPath = path.join(CERT_DIR, 'key.pem');
  const certPath = path.join(CERT_DIR, 'cert.pem');
  const metaPath = path.join(CERT_DIR, 'ips.json');
  const sig = JSON.stringify(lanIps);
  if (fs.existsSync(keyPath) && fs.existsSync(certPath) && fs.existsSync(metaPath) && fs.readFileSync(metaPath, 'utf8') === sig) {
    return { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
  }
  const sanEntries = ['DNS:localhost', 'IP:127.0.0.1', ...lanIps.map((ip) => `IP:${ip}`)];
  const cfgPath = path.join(CERT_DIR, 'openssl.cnf');
  fs.writeFileSync(cfgPath, `[req]\ndefault_bits=2048\nprompt=no\ndefault_md=sha256\nx509_extensions=v3_req\ndistinguished_name=dn\n[dn]\nCN=Avans WebXR Stage\n[v3_req]\nsubjectAltName=${sanEntries.join(',')}\n`, 'utf8');
  execFileSync(findOpenssl(), ['req', '-x509', '-nodes', '-days', '365', '-newkey', 'rsa:2048', '-keyout', keyPath, '-out', certPath, '-config', cfgPath], { stdio: 'pipe' });
  fs.writeFileSync(metaPath, sig, 'utf8');
  return { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
}

class MiniWS {
  constructor(socket) {
    this.socket = socket;
    this.closed = false;
    this.buffer = Buffer.alloc(0);
    this.handlers = { message: [], close: [] };
    this.meta = { id: crypto.randomUUID().slice(0, 8), role: 'viewer', hostAuthed: false };
    socket.setNoDelay(true);
    socket.on('data', (c) => this._onData(c));
    socket.on('close', () => this._emitClose());
    socket.on('error', () => this._emitClose());
  }
  on(evt, fn) { this.handlers[evt]?.push(fn); }
  _emitClose() { if (this.closed) return; this.closed = true; for (const fn of this.handlers.close) fn(); }
  send(str) {
    if (this.closed || this.socket.destroyed) return;
    const payload = Buffer.from(str, 'utf8');
    const len = payload.length;
    const header = len < 126 ? Buffer.from([0x81, len])
      : len < 65536 ? Buffer.from([0x81, 126, (len >> 8) & 255, len & 255])
      : (() => { const b = Buffer.alloc(10); b[0] = 0x81; b[1] = 127; b.writeBigUInt64BE(BigInt(len), 2); return b; })();
    try { this.socket.write(Buffer.concat([header, payload])); } catch { this._emitClose(); }
  }
  _sendControl(op, p = Buffer.alloc(0)) {
    if (this.closed || this.socket.destroyed) return;
    const f = Buffer.alloc(2 + p.length); f[0] = 0x80 | op; f[1] = p.length; p.copy(f, 2);
    try { this.socket.write(f); } catch {}
  }
  _onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= 2) {
      const op = this.buffer[0] & 0x0f;
      const masked = (this.buffer[1] & 0x80) !== 0;
      let len = this.buffer[1] & 0x7f;
      let off = 2;
      if (len === 126) { if (this.buffer.length < 4) return; len = this.buffer.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buffer.length < 10) return; len = Number(this.buffer.readBigUInt64BE(2)); off = 10; }
      const total = off + (masked ? 4 : 0) + len;
      if (this.buffer.length < total) return;
      let payload = this.buffer.subarray(off + (masked ? 4 : 0), total);
      if (masked) {
        const mask = this.buffer.subarray(off, off + 4);
        const u = Buffer.alloc(len);
        for (let i = 0; i < len; i++) u[i] = payload[i] ^ mask[i & 3];
        payload = u;
      }
      this.buffer = this.buffer.subarray(total);
      if (op === 0x8) { this._sendControl(0x8); this.socket.end(); this._emitClose(); return; }
      if (op === 0x9) this._sendControl(0xA, payload);
      else if (op === 0x1) { const t = payload.toString('utf8'); for (const fn of this.handlers.message) fn(t); }
    }
  }
}

const clients = new Set();
let activeHostId = null;
const lastHostSeqBySender = new Map();

function defaultArcPanels() {
  const panels = [];
  for (let i = 0; i < 5; i++) {
    const angle = ((i / 4) * 2 - 1) * 1.01;
    const x = Math.sin(angle) * 3.15;
    const z = -Math.cos(angle) * 3.15 + 0.15;
    const yaw = -angle;
    panels.push({ id: i, p: [Number(x.toFixed(4)), 1.54, Number(z.toFixed(4))], q: [0, Number(Math.sin(yaw / 2).toFixed(4)), 0, Number(Math.cos(yaw / 2).toFixed(4))], s: 1.0, grab: -1 });
  }
  return panels;
}

const roomState = {
  sceneIdx: 0, sceneState: { whoFocus: 0, objFocus: -1, objVotes: [0, 0, 0], videoClip: 0, videoPlaying: true, videoTime: 0 },
  layout: 'arc', palette: 0, focusedPanel: -1, interactiveMode: 'signal', panels: defaultArcPanels(),
  host: { active: false, mode: 'desktop', head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, hands: [{ active: false }, { active: false }] },
  lastSignedState: null,
};

const broadcast = (s, ex = null) => { for (const c of clients) if (c !== ex && !c.closed) c.send(s); };
const presenceJson = () => {
  let viewers = 0, hosts = 0;
  for (const c of clients) (c.meta.role === 'host' ? hosts++ : viewers++);
  return JSON.stringify({ type: 'presence', hosts, viewers, hostActive: Boolean(activeHostId), hostMode: roomState.host.mode });
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
const lanIps = getLanIps();
const primaryIp = lanIps[0];

const server = https.createServer(ensureCert(lanIps), (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, `https://localhost:${HTTPS_PORT}`).pathname);
  if (pathname === '/api/info') {
    // Never expose the Host URL in public API responses
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ lanIp: primaryIp, port: HTTPS_PORT, viewerUrl: `https://${primaryIp}:${HTTPS_PORT}/` }));
    return;
  }
  const rel = (pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
  if (rel.startsWith('certs') || rel.startsWith('.git') || rel.startsWith('.agent') || rel.startsWith('.impeccable') || rel.startsWith('scripts') || BLOCKED.has(rel.toLowerCase())) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  const fp = path.join(STATIC_DIR, rel);
  if (!fp.startsWith(STATIC_DIR) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(fp).pipe(res);
});

server.on('upgrade', (req, socket) => {
  const u = new URL(req.url, `https://localhost:${HTTPS_PORT}`);
  const key = req.headers['sec-websocket-key'];
  if (u.pathname !== '/ws' || !key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const ws = new MiniWS(socket);
  // Every WebSocket starts strictly as viewer until cryptographically authorized
  ws.meta.role = 'viewer';
  clients.add(ws);

  if (roomState.lastSignedState) {
    ws.send(JSON.stringify({ type: 'snapshot_signed', envelope: roomState.lastSignedState }));
  } else {
    ws.send(JSON.stringify({ type: 'snapshot_default', state: roomState }));
  }
  broadcast(presenceJson());

  ws.on('message', async (raw) => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'role') {
      // Unsigned role switch can ONLY demote to viewer — never promote to host
      if (msg.role === 'viewer') {
        ws.meta.role = 'viewer';
        ws.meta.hostAuthed = false;
        if (activeHostId === ws.meta.id) {
          activeHostId = null;
          roomState.host.active = false;
          broadcast(JSON.stringify({ type: 'host_offline' }));
        }
        broadcast(presenceJson());
      }
      return;
    }

    if (msg.type === 'host_signed' && typeof msg.envelope === 'string') {
      const verified = await verifyHostEnvelope(msg.envelope);
      if (!verified) return;
      if (typeof verified.ts === 'number' && Math.abs(Date.now() - verified.ts) > MAX_CLOCK_SKEW_MS) return;
      if (typeof verified.seq === 'number' && verified.sender) {
        const prev = lastHostSeqBySender.get(verified.sender) || 0;
        if (verified.seq <= prev) return;
        lastHostSeqBySender.set(verified.sender, verified.seq);
      }

      const wasHost = ws.meta.role === 'host';
      ws.meta.role = 'host';
      ws.meta.hostAuthed = true;
      activeHostId = ws.meta.id;
      roomState.host.active = true;

      if (verified.type === 'host_auth') {
        broadcast(presenceJson());
      } else if (verified.type === 'state') {
        if (verified.mode) roomState.host.mode = verified.mode;
        if (verified.head) roomState.host.head = verified.head;
        if (verified.hands) roomState.host.hands = verified.hands;
        if (verified.panels) roomState.panels = verified.panels;
        if (verified.sceneIdx !== undefined) roomState.sceneIdx = verified.sceneIdx;
        if (verified.sceneState) roomState.sceneState = verified.sceneState;
        if (verified.layout !== undefined) roomState.layout = verified.layout;
        if (verified.palette !== undefined) roomState.palette = verified.palette;
        if (verified.focusedPanel !== undefined) roomState.focusedPanel = verified.focusedPanel;
        if (verified.interactiveMode !== undefined) roomState.interactiveMode = verified.interactiveMode;
        roomState.lastSignedState = msg.envelope;
        broadcast(JSON.stringify({ type: 'sync_signed', envelope: msg.envelope }), ws);
        if (!wasHost) broadcast(presenceJson());
      } else if (verified.type === 'clear_pings') {
        broadcast(JSON.stringify({ type: 'clear_pings_signed', envelope: msg.envelope }), ws);
      }
      return;
    }

    // Unsigned student messages (never allow clear_pings or host_state here)
    if (msg.type === 'student_ping' || msg.type === 'student_panel' || msg.type === 'student_interact') {
      if (msg.type === 'student_panel' && roomState.interactiveMode === 'interactive') {
        const pl = roomState.panels[msg.panelId];
        if (pl && pl.grab < 0) {
          if (msg.p) pl.p = msg.p;
          if (msg.q) pl.q = msg.q;
          if (msg.s !== undefined) pl.s = msg.s;
        }
      }
      broadcast(raw, ws);
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    if (activeHostId === ws.meta.id) {
      activeHostId = null;
      roomState.host.active = false;
      broadcast(JSON.stringify({ type: 'host_offline' }));
    }
    broadcast(presenceJson());
  });
});

server.listen(HTTPS_PORT, '0.0.0.0', () => {
  console.log(`\nLOCAL OFFLINE MODE READY:\n  STUDENT VIEWER : https://${primaryIp}:${HTTPS_PORT}/\n  PRIVATE HOST   : https://${primaryIp}:${HTTPS_PORT}/?role=host (requires Host passcode)\n`);
});

http.createServer((req, res) => {
  const host = (req.headers.host || `${primaryIp}:${HTTP_PORT}`).split(':')[0];
  res.writeHead(302, { Location: `https://${host}:${HTTPS_PORT}${req.url}` });
  res.end();
}).listen(HTTP_PORT, '0.0.0.0').on('error', () => {});
