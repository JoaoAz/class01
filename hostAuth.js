// Cryptographic Host Authorization (ECDSA P-256 + PBKDF2-SHA256 + AES-256-GCM)
// Works identically in browsers (Quest 3 / Desktop) and Node.js (server.mjs).
// Safe for public repositories: contains ONLY the public verification key and
// the AES-GCM encrypted private key blob. Rotate anytime via:
//   node scripts/set-host-passcode.mjs "your-new-passcode"

const STORAGE_KEY = 'mbk_host_auth_v1';

export const HOST_KEY_ID = "aecb33145317";

export const HOST_PUBLIC_JWK = {"kty":"EC","crv":"P-256","x":"BIuL11GgsWO7zKbESPbHbWL9LCrZ6eDch44ynLs1zSU","y":"47jPYb-TJOszQdNEHM64K1PuxP1her1TlmW9LTDDejY","ext":true};

const HOST_ENC_KEY = {
  iter: 250000,
  salt: "fitpJT8wts25pnAGaSUiKw==",
  iv: "/7i8dvvtUgo3rf7O",
  ct: "dC4pEpWVHomoWaehEjSkLLzqBsS9Dan3ZBDC+3d+gg5d/pUx1KzfsFxMRcS5pC5yZtsdiKlg2luEHQbKdy7QlgGPMkAbwPu9peBkGVqgYArjSThvdIDxyWelOw7KutkFy8h2bPU0rqCFjCpjaiEECp3haCWiJBGZeDbz5wczgJt+RsOPYPk7gKGcNEdSUmHqQd7mPYCDViVXSjbH5jeDWiLi6FnaLQVKzMXOJI5yIWLMWYZN3CKYW8cOmrwvVGcY2eDgIqSZXKZd4nE//GDacM0l0wuxtf4gjXUpTJQE",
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
