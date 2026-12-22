// group.js for the browser: the same locking, keys and invite-code exchange, so a phone and the desktop
// app can read each other's messages. Node's crypto module isn't in browsers, so this uses the browser's
// built-in Web Crypto instead, and the same noble library for the curve maths. It must give exactly the
// same bytes as group.js; test/pairing.test.js checks the two against each other.
import { ristretto255, ristretto255_hasher } from './vendor/noble/curves/ed25519.js';

const subtle = globalThis.crypto.subtle;
const encode = (s) => new TextEncoder().encode(s);
const CODE_LENGTH = 4;
const CODE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const PAD = 4096; // bytes, as in group.js
// How long a code works, and how many tries and answers it gets: see group.js for why.
const INVITE_MS = 10 * 60 * 1000;
const MAX_TRIES = 30;
const MAX_REPLIES = 20;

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

// ---------- invite codes ----------
function newCode() {
  let code = '';
  while (code.length < CODE_LENGTH) {
    const [n] = random(1);
    if (n < 252) code += CODE_CHARS[n % 36]; // 252 is 7 x 36: skipping the rest keeps every character as likely
  }
  return code;
}

export function cleanCode(code) {
  const c = String(code ?? '').replace(/\s/g, '').toLowerCase();
  return c.length === CODE_LENGTH && [...c].every((ch) => CODE_CHARS.includes(ch)) ? c : '';
}

function half(code, id) {
  const start = ristretto255_hasher.hashToCurve(encode(JSON.stringify(['tomodachi pair v1', code, id])), {
    DST: 'tomodachi-cpace-ristretto255',
  });
  const order = ristretto255.Point.Fn.ORDER;
  const number = (BigInt(`0x${hex(random(64))}`) % (order - 1n)) + 1n;
  return { number, point: toBase64url(start.multiply(number).toBytes()) };
}

async function sharedKey(mine, theirs, id, joinerPoint, inviterPoint) {
  const point = ristretto255.Point.fromBytes(fromBase64url(theirs));
  if (point.is0()) throw new Error('bad point');
  const shared = point.multiply(mine.number).toBytes();
  return aesKey(await hkdf(shared, `pair ${JSON.stringify([id, joinerPoint, inviterPoint])}`, 32));
}

const isHello = (m) => m?.type === 'hello' && isText(m.id, 32) && isText(m.point, 64);
const isReply = (m) => m?.type === 'reply' && isText(m.id, 32) && isText(m.point, 64) && isText(m.box, 8192);

// An open invitation. answer() takes a joiner's hello and resolves to the reply, or null.
export function invite(group, { now = Date.now } = {}) {
  const code = newCode();
  const expires = now() + INVITE_MS;
  const answered = new Map(); // a repeated hello gets the same reply, and doesn't use up a try
  const closed = () => now() >= expires || answered.size >= MAX_TRIES;
  async function reply(hello) {
    try {
      const mine = half(code, hello.id);
      const key = await sharedKey(mine, hello.point, hello.id, hello.point, mine.point);
      const box = await seal(key, 'invite', { secret: group.secret });
      return { type: 'reply', id: hello.id, point: mine.point, box };
    } catch {
      return null;
    }
  }
  return {
    code,
    expires,
    closed,
    async answer(hello) {
      if (!isHello(hello) || now() >= expires) return null;
      const key = `${hello.id} ${hello.point}`;
      // Counted before any waiting, so a burst of tries can't slip past the limit.
      if (!answered.has(key)) {
        if (closed()) return null;
        answered.set(key, reply(hello));
      }
      return answered.get(key);
    },
  };
}

// Send `hello`, then give take() every reply until one resolves to the group.
export function join(code) {
  const id = toBase64url(random(16));
  const mine = half(cleanCode(code), id);
  let replies = 0;
  return {
    hello: { type: 'hello', id, point: mine.point },
    async take(reply) {
      if (!isReply(reply) || reply.id !== id || ++replies > MAX_REPLIES) return null;
      try {
        const key = await sharedKey(mine, reply.point, id, mine.point, reply.point);
        const got = await open(key, 'invite', reply.box);
        return isText(got?.secret, 64) ? makeGroup(got.secret) : null;
      } catch {
        return null;
      }
    },
  };
}
