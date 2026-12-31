// Generates a fresh ECDSA P-256 Host identity keypair, encrypts the private key
// with AES-256-GCM derived via PBKDF2-SHA256 from your private Host passcode,
// and writes hostAuth.js (safe to commit to a public repo — zero plaintext secret).
//
// Usage:
//   node scripts/set-host-passcode.mjs "your-new-passcode"

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.join(__dirname, '..', 'hostAuth.js');
const PBKDF2_ITER = 250000;

function generateReadablePasscode() {
  const words = [
    'avans', 'joost', 'stage', 'eixo', 'prism', 'orbit',
    'noir', 'sonar', 'frame', 'optic', 'echo', 'field',
    'pulse', 'atlas', 'forma', 'lumen', 'nexus', 'drift',
  ];
  const pick = () => words[crypto.randomInt(words.length)];
  const num = String(crypto.randomInt(1000, 10000));
  return `${pick()}-${pick()}-${num}`;
}

const provided = process.argv[2]?.trim();
const passcode = provided || generateReadablePasscode();
if (passcode.length < 6) {
  console.error('Passcode must be at least 6 characters.');
  process.exit(1);
}

const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();

// 1. Generate ECDSA P-256 signing keypair
const kp = await subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' },
  true,
  ['sign', 'verify']
);
const pubJwk = await subtle.exportKey('jwk', kp.publicKey);
const privJwk = await subtle.exportKey('jwk', kp.privateKey);

// Keep only clean public JWK fields
const cleanPub = { kty: pubJwk.kty, crv: pubJwk.crv, x: pubJwk.x, y: pubJwk.y, ext: true };
const kidBytes = new Uint8Array(await subtle.digest('SHA-256', te.encode(JSON.stringify(cleanPub))));
const kid = Array.from(kidBytes.slice(0, 6)).map((b) => b.toString(16).padStart(2, '0')).join('');

// 2. Encrypt private JWK with PBKDF2-SHA256 + AES-256-GCM
const salt = crypto.randomBytes(16);
const iv = crypto.randomBytes(12);
const baseKey = await subtle.importKey('raw', te.encode(passcode), 'PBKDF2', false, ['deriveKey']);
const aesKey = await subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: PBKDF2_ITER, hash: 'SHA-256' },
  baseKey,
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt']
);
const ct = new Uint8Array(await subtle.encrypt(
  { name: 'AES-GCM', iv },
  aesKey,
  te.encode(JSON.stringify(privJwk))
));

const b64 = (u8) => Buffer.from(u8).toString('base64');

const outSrc = `// Cryptographic Host Authorization (ECDSA P-256 + PBKDF2-SHA256 + AES-256-GCM)
// Works identically in browsers (Quest 3 / Desktop) and Node.js (server.mjs).
// Safe for public repositories: contains ONLY the public verification key and
// the AES-GCM encrypted private key blob. Rotate anytime via:
//   node scripts/set-host-passcode.mjs "your-new-passcode"

const STORAGE_KEY = 'mbk_host_auth_v1';

export const HOST_KEY_ID = ${JSON.stringify(kid)};

export const HOST_PUBLIC_JWK = ${JSON.stringify(cleanPub)};

const HOST_ENC_KEY = {
  iter: ${PBKDF2_ITER},
  salt: ${JSON.stringify(b64(salt))},
  iv: ${JSON.stringify(b64(iv))},
  ct: ${JSON.stringify(b64(ct))},
};

const te = new TextEncoder();
const td = new TextDecoder();

function b64ToBytes(str) {
  if (typeof atob === 'function') {
    const bin = atob(str);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(str, 'base64'));
}

function bytesToB64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof btoa === 'function') {
    let bin = '';
    for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return btoa(bin);
  }
  return Buffer.from(u8).toString('base64');
}

let cachedVerifyKeyPromise = null;
function getVerifyKey() {
  if (!cachedVerifyKeyPromise) {
    cachedVerifyKeyPromise = globalThis.crypto.subtle.importKey(
      'jwk',
      HOST_PUBLIC_JWK,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
  }
  return cachedVerifyKeyPromise;
}

async function importAndValidatePrivateJwk(privJwk) {
  const subtle = globalThis.crypto.subtle;
  const privKey = await subtle.importKey(
    'jwk',
    privJwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  // Sanity check that private key matches HOST_PUBLIC_JWK
  const probe = te.encode('mbk-probe-' + HOST_KEY_ID);
  const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privKey, probe);
  const pubKey = await getVerifyKey();
  const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, sig, probe);
  if (!ok) throw new Error('Key mismatch');
  return privKey;
}

export async function unlockHostWithPasscode(passcode, remember = true) {
  const clean = String(passcode || '').trim();
  if (!clean) throw new Error('Empty passcode');
  const subtle = globalThis.crypto.subtle;
  const baseKey = await subtle.importKey('raw', te.encode(clean), 'PBKDF2', false, ['deriveKey']);
  const aesKey = await subtle.deriveKey(
    { name: 'PBKDF2', salt: b64ToBytes(HOST_ENC_KEY.salt), iterations: HOST_ENC_KEY.iter, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  let privJwk;
  try {
    const plain = await subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(HOST_ENC_KEY.iv) },
      aesKey,
      b64ToBytes(HOST_ENC_KEY.ct)
    );
    privJwk = JSON.parse(td.decode(plain));
  } catch {
    throw new Error('Invalid host passcode');
  }

  const privKey = await importAndValidatePrivateJwk(privJwk);
  if (remember && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ kid: HOST_KEY_ID, jwk: privJwk }));
    } catch {}
  }
  return privKey;
}

export async function restoreCachedHostKey() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.kid !== HOST_KEY_ID || !parsed.jwk) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return await importAndValidatePrivateJwk(parsed.jwk);
  } catch {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    return null;
  }
}

export function hasCachedHostKey() {
  if (typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && parsed.kid === HOST_KEY_ID && parsed.jwk);
  } catch {
    return false;
  }
}

export function clearCachedHostKey() {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

export async function signHostMessage(privateKey, payloadObj) {
  const payloadStr = JSON.stringify(payloadObj);
  const sigBuf = await globalThis.crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    te.encode(payloadStr)
  );
  return JSON.stringify({ p: payloadStr, s: bytesToB64(sigBuf) });
}

export async function verifyHostEnvelope(rawStr) {
  try {
    const env = typeof rawStr === 'string' ? JSON.parse(rawStr) : rawStr;
    if (!env || typeof env.p !== 'string' || typeof env.s !== 'string') return null;
    const pubKey = await getVerifyKey();
    const ok = await globalThis.crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pubKey,
      b64ToBytes(env.s),
      te.encode(env.p)
    );
    if (!ok) return null;
    return JSON.parse(env.p);
  } catch {
    return null;
  }
}
`;

fs.writeFileSync(OUT_FILE, outSrc, 'utf8');
console.log('Generated hostAuth.js successfully.');
console.log('KEY_ID  :', kid);
console.log('PASSCODE:', passcode);
