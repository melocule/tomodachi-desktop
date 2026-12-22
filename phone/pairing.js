// group.js for the browser: the same locking, keys and invite links, so the web page and the desktop app
// can read each other's messages. Node's crypto module isn't in browsers, so this uses the browser's
// built-in Web Crypto instead. It must give exactly the same bytes as group.js; test/pairing.test.js
// checks the two against each other.
const subtle = globalThis.crypto.subtle;
const encode = (s) => new TextEncoder().encode(s);
const PAD = 4096; // bytes, as in group.js

const isText = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max;
const random = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

// ---------- base64, as Node's Buffer writes it ----------
function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromBase64(s) {
  const text = atob(s);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return bytes;
}
const toBase64url = (bytes) => toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromBase64url = (s) => fromBase64(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));

async function hkdf(key, label, bytes) {
  const base = await subtle.importKey('raw', key, 'HKDF', false, ['deriveBits']);
  const info = encode(`tomodachi v1 ${label}`);
  const bits = await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info }, base, bytes * 8);
  return new Uint8Array(bits);
}
const aesKey = (bytes) => subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);

// ---------- locking and unlocking (AES-256-GCM) ----------
export async function seal(key, who, value) {
  const json = encode(JSON.stringify(value));
  const plain = new Uint8Array(Math.ceil((json.length + 4) / PAD) * PAD);
  new DataView(plain.buffer).setUint32(0, json.length);
  plain.set(json, 4);
  const iv = random(12);
  const locked = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode(who) }, key, plain);
  const box = new Uint8Array(12 + locked.byteLength);
  box.set(iv);
  box.set(new Uint8Array(locked), 12); // Web Crypto puts the tag at the end, as group.js does
  return toBase64(box);
}

export async function open(key, who, box) {
  try {
    const data = fromBase64(box);
    const plain = new Uint8Array(
      await subtle.decrypt({ name: 'AES-GCM', iv: data.subarray(0, 12), additionalData: encode(who) }, key, data.subarray(12)),
    );
    const length = new DataView(plain.buffer).getUint32(0);
    return JSON.parse(new TextDecoder().decode(plain.subarray(4, 4 + length)));
  } catch {
    return null;
  }
}

// ---------- the group ----------
export const newGroup = () => makeGroup(toBase64url(random(32)));

export function makeGroup(secret) {
  return { secret, seed: toBase64url(random(16)) };
}

export function isGroup(group) {
  return isText(group?.secret, 64) && isText(group?.seed, 64);
}

// The room id, the message key (ready for seal/open), and your member id.
export async function keysOf(group, myName) {
  const secret = fromBase64url(group.secret);
  return {
    room: hex(await hkdf(secret, 'room', 16)),
    key: await aesKey(await hkdf(secret, 'messages', 32)),
    me: hex(await hkdf(fromBase64url(group.seed), `member ${myName}`, 16)),
  };
}

// ---------- invite links (see group.js) ----------
const SECRET = /^[A-Za-z0-9_-]{43}$/;

export function inviteLink(page, server, group) {
  return `${page}#${new URLSearchParams({ u: server.url, k: server.key, s: group.secret })}`;
}

export function readInvite(link) {
  try {
    const parts = new URLSearchParams(new URL(String(link).trim()).hash.slice(1));
    const [url, key, secret] = ['u', 'k', 's'].map((name) => parts.get(name));
    return url && key && SECRET.test(secret ?? '') ? { url, key, secret } : null;
  } catch {
    return null;
  }
}
