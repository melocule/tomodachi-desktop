// Private friend groups. Everything you share is encrypted here, before it leaves your computer, with
// a long random secret that only the group's members have. The server sees a room id, which member ids
// are connected, when they send something, and scrambled data. Never names, activity or photos.
//
// Invite codes are only 4 characters, so nothing may ever be derived from one and shown to the server:
// trying all 1.7 million takes seconds. Instead a code is a one-off password for handing over the
// secret, using CPace (a "password-authenticated key exchange"). Both sides mix the code into a
// Diffie-Hellman exchange; only if their codes match do they end up with the same strong key. Someone
// listening in learns nothing to test guesses against, and someone taking part gets one guess per try.
// So tries are capped and codes run out.
const crypto = require('node:crypto');
const fs = require('node:fs');
const { ristretto255, ristretto255_hasher } = require('@noble/curves/ed25519.js');

const CODE_LENGTH = 4;
const CODE_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const INVITE_MS = 10 * 60 * 1000; // how long a code works
const MAX_TRIES = 30; // join attempts one code will answer: a 1 in 56,000 chance for someone guessing
const MAX_REPLIES = 20; // and answers one join attempt will consider
const PAD = 4096; // bytes: messages are padded to a multiple of this, so their size gives little away
const NAME_MAX = 30;

const hkdf = (key, label, bytes) => Buffer.from(crypto.hkdfSync('sha256', key, '', `tomodachi v1 ${label}`, bytes));
const isText = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max;

// ---------- locking and unlocking (AES-256-GCM) ----------
// `who` isn't hidden, but it is locked in: a message only opens as coming from the same member.
function seal(key, who, value) {
  const json = Buffer.from(JSON.stringify(value));
  const plain = Buffer.alloc(Math.ceil((json.length + 4) / PAD) * PAD);
  plain.writeUInt32BE(json.length);
  json.copy(plain, 4);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(who));
  return Buffer.concat([iv, cipher.update(plain), cipher.final(), cipher.getAuthTag()]).toString('base64');
}

// null if it wasn't locked with this key, or was changed on the way.
function open(key, who, box) {
  try {
    const data = Buffer.from(box, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, data.subarray(0, 12), { authTagLength: 16 });
    decipher.setAAD(Buffer.from(who)).setAuthTag(data.subarray(-16));
    const plain = Buffer.concat([decipher.update(data.subarray(12, -16)), decipher.final()]);
    return JSON.parse(plain.subarray(4, 4 + plain.readUInt32BE()).toString());
  } catch {
    return null;
  }
}

// ---------- the group ----------
const cleanName = (name) => String(name ?? '').trim().slice(0, NAME_MAX);

function newGroup(name) {
  return makeGroup(cleanName(name) || 'friends', crypto.randomBytes(32).toString('base64url'));
}

// `seed` is this computer's own random value for the group, which its member id comes from.
function makeGroup(name, secret) {
  return { name, secret, seed: crypto.randomBytes(16).toString('base64url') };
}

// The keys a group's secret stands for. The room id can't be worked back to the secret.
function keysOf(group, myName) {
  const secret = Buffer.from(group.secret, 'base64url');
  return {
    room: hkdf(secret, 'room', 16).toString('hex'),
    key: hkdf(secret, 'messages', 32),
    me: hkdf(Buffer.from(group.seed, 'base64url'), `member ${myName}`, 16).toString('hex'),
  };
}

function load(file) {
  try {
    const group = JSON.parse(fs.readFileSync(file, 'utf8'));
    return isText(group.name, NAME_MAX) && isText(group.secret, 64) && isText(group.seed, 64) ? group : null;
  } catch {
    return null;
  }
}

// Only your own macOS user can read the file.
function save(file, group) {
  fs.rmSync(file, { force: true });
  if (group) fs.writeFileSync(file, JSON.stringify(group), { mode: 0o600 });
}

// ---------- invite codes ----------
function newCode() {
  return Array.from({ length: CODE_LENGTH }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join('');
}

// Any case, stray spaces are fine. '' if it can't be a code.
function cleanCode(code) {
  const c = String(code ?? '').replace(/\s/g, '').toLowerCase();
  return c.length === CODE_LENGTH && [...c].every((ch) => CODE_CHARS.includes(ch)) ? c : '';
}

// One side of the exchange: a fresh random number, and the point to send (which hides the code).
function half(code, id) {
  const start = ristretto255_hasher.hashToCurve(Buffer.from(JSON.stringify(['tomodachi pair v1', code, id])), {
    DST: 'tomodachi-cpace-ristretto255',
  });
  const order = ristretto255.Point.Fn.ORDER;
  const number = (BigInt(`0x${crypto.randomBytes(64).toString('hex')}`) % (order - 1n)) + 1n;
  return { number, point: Buffer.from(start.multiply(number).toBytes()).toString('base64url') };
}

// The key both sides arrive at if (and only if) their codes match. Throws on a malformed point.
function sharedKey(mine, theirs, id, joinerPoint, inviterPoint) {
  const point = ristretto255.Point.fromBytes(new Uint8Array(Buffer.from(theirs, 'base64url')));
  if (point.is0()) throw new Error('bad point');
  const shared = point.multiply(mine.number).toBytes();
  return hkdf(shared, `pair ${JSON.stringify([id, joinerPoint, inviterPoint])}`, 32);
}

const isHello = (m) => m?.type === 'hello' && isText(m.id, 32) && isText(m.point, 64);
const isReply = (m) => m?.type === 'reply' && isText(m.id, 32) && isText(m.point, 64) && isText(m.box, 8192);

// An open invitation. answer() takes a joiner's hello and returns the reply: the group, locked with
// a key only someone with the right code can work out.
function invite(group, { now = Date.now } = {}) {
  const code = newCode();
  const expires = now() + INVITE_MS;
  const answered = new Map(); // a repeated hello gets the same reply, and doesn't use up a try
  const closed = () => now() >= expires || answered.size >= MAX_TRIES;
  return {
    code,
    expires,
    closed,
    answer(hello) {
      if (!isHello(hello) || now() >= expires) return null;
      const key = `${hello.id} ${hello.point}`;
      if (answered.has(key)) return answered.get(key);
      if (closed()) return null;
      let reply = null;
      try {
        const mine = half(code, hello.id);
        const pairKey = sharedKey(mine, hello.point, hello.id, hello.point, mine.point);
        const box = seal(pairKey, 'invite', { name: group.name, secret: group.secret });
        reply = { type: 'reply', id: hello.id, point: mine.point, box };
      } catch {}
      answered.set(key, reply);
      return reply;
    },
  };
}

// An attempt to join. Send `hello`, then give take() every reply until one returns the group.
function join(code) {
  const id = crypto.randomBytes(16).toString('base64url');
  const mine = half(cleanCode(code), id);
  let replies = 0;
  return {
    hello: { type: 'hello', id, point: mine.point },
    take(reply) {
      if (!isReply(reply) || reply.id !== id || ++replies > MAX_REPLIES) return null;
      try {
        const got = open(sharedKey(mine, reply.point, id, mine.point, reply.point), 'invite', reply.box);
        return got && isText(got.name, NAME_MAX) && isText(got.secret, 64) ? makeGroup(got.name, got.secret) : null;
      } catch {
        return null;
      }
    },
  };
}

module.exports = { seal, open, newGroup, keysOf, load, save, newCode, cleanCode, invite, join, MAX_TRIES, MAX_REPLIES, INVITE_MS };
