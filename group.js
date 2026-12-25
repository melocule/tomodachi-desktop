// Private friend groups. Everything you share is encrypted here, before it leaves your computer, with
// a long random secret that only the group's members have. The server sees a room id, which member ids
// are connected, when they send something, and scrambled data. Never names, activity or photos.
//
// An invite is a link with that secret in it, after the #, the part browsers never send to a web server.
// So it works at any time, with nobody else around, and for as long as the group exists. It also means
// anyone who gets hold of the link can join: to shut someone out, start a new group.
const crypto = require('node:crypto');
const fs = require('node:fs');

const PAD = 4096; // bytes: messages are padded to a multiple of this, so their size gives little away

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
function newGroup() {
  return makeGroup(crypto.randomBytes(32).toString('base64url'));
}

// `seed` is this computer's own random value for the group, which its member id comes from.
function makeGroup(secret) {
  return { secret, seed: crypto.randomBytes(16).toString('base64url') };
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
    return isText(group.secret, 64) && isText(group.seed, 64) ? group : null;
  } catch {
    return null;
  }
}

// Only your own macOS user can read the file.
function save(file, group) {
  fs.rmSync(file, { force: true });
  if (group) fs.writeFileSync(file, JSON.stringify(group), { mode: 0o600 });
}

// ---------- invite links ----------
const SECRET = /^[A-Za-z0-9_-]{43}$/; // 32 random bytes, as newGroup writes them

// `page` is the web page phones join on; `server` is { url, key }, which that page needs to connect.
function inviteLink(page, server, group) {
  return `${page}#${new URLSearchParams({ u: server.url, k: server.key, s: group.secret })}`;
}

// What an invite link says: { url, key, secret }, or null if it isn't one.
function readInvite(link) {
  try {
    const parts = new URLSearchParams(new URL(String(link).trim()).hash.slice(1));
    const [url, key, secret] = ['u', 'k', 's'].map((name) => parts.get(name));
    return url && key && SECRET.test(secret ?? '') ? { url, key, secret } : null;
  } catch {
    return null;
  }
}

// ---------- the server ----------
// Which server your group meets on, as { url, key }. Whoever set one up says so in .env (`own`). Everyone else gets it from the
// first invite they paste, and it's kept in `file`: the downloaded app comes without one.
const isServer = (server) => /^https:\/\//.test(server?.url ?? '') && isText(server.url, 200) && isText(server.key, 1000);

function loadServer(file, own) {
  if (own.url) return own;
  try {
    const { url, key } = JSON.parse(fs.readFileSync(file, 'utf8'));
    return isServer({ url, key }) ? { url, key } : { url: '', key: '' };
  } catch {
    return { url: '', key: '' };
  }
}

// What an invite's server means for you: 'same', 'new' (use it from now on), or 'other' (yours is set in .env, and isn't that one).
function compareServers(own, now, invited) {
  if (own.url) return own.url === invited.url ? 'same' : 'other';
  return now.url === invited.url && now.key === invited.key ? 'same' : 'new';
}

// What's on the clipboard when the app opens for the first time: the invite you downloaded it with, or ''. Only one that the
// download button copied (copyForApp in phone/desktop.js); any other link you'd copied is none of our business.
const downloadedWith = (text) => (readInvite(text) && new URLSearchParams(new URL(text.trim()).hash.slice(1)).get('d') === '1' ? text.trim() : '');

module.exports = { downloadedWith, seal, open, newGroup, makeGroup, keysOf, load, save, inviteLink, readInvite, isServer, loadServer, compareServers };
