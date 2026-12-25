// Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const g = require('../group');

const server = { url: 'https://example.supabase.co', key: 'sb_publishable_abc+/=&#' };
const page = 'https://example.com/phone/';

test('an invite link hands over the group, to as many people as open it', () => {
  const group = g.newGroup();
  const link = g.inviteLink(page, server, group);
  const invited = g.readInvite(` ${link}\n`); // pasted with stray spaces
  assert.deepEqual(invited, { ...server, secret: group.secret });
  const [a, b, c] = [group, g.makeGroup(invited.secret), g.makeGroup(invited.secret)].map((m) => g.keysOf(m, 'same name'));
  assert.equal(a.room, b.room);
  assert.deepEqual(a.key, b.key);
  assert.equal(new Set([a.me, b.me, c.me]).size, 3, 'each is their own member');
});

test('everything private in the link comes after the #, which browsers keep to themselves', () => {
  const group = g.newGroup();
  const url = new URL(g.inviteLink(page, server, group));
  assert.equal(url.origin + url.pathname + url.search, page);
});

test('anything that is not a whole invite link is refused', () => {
  const link = g.inviteLink(page, server, g.newGroup());
  const old = `${page}#u=https%3A%2F%2Fexample.supabase.co&k=key&c=k7pq`; // from before, with a code
  for (const bad of ['', 'k7pq', page, link.slice(0, -1), `${link}x`, old, null, undefined]) assert.equal(g.readInvite(bad), null);
});

test('messages open only with the group secret, unchanged, from the same member', () => {
  const { key, me } = g.keysOf(g.newGroup(), 'mel');
  const other = g.keysOf(g.newGroup(), 'mel');
  const box = g.seal(key, me, { label: 'on youtube.com' });
  assert.deepEqual(g.open(key, me, box), { label: 'on youtube.com' });
  assert.ok(!Buffer.from(box, 'base64').toString('latin1').includes('youtube'));
  assert.equal(g.open(other.key, me, box), null);
  assert.equal(g.open(key, 'someone-else', box), null);
  const changed = Buffer.from(box, 'base64');
  changed[40] ^= 1;
  assert.equal(g.open(key, me, changed.toString('base64')), null);
  assert.equal(g.open(key, me, undefined), null);
});

test('short and longer activities look the same size', () => {
  const { key, me } = g.keysOf(g.newGroup(), 'mel');
  assert.equal(g.seal(key, me, 'a').length, g.seal(key, me, 'a'.repeat(3000)).length);
});

test('the group is saved for your user only, and leaving deletes it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-'));
  const file = path.join(dir, 'group.json');
  const group = g.newGroup();
  g.save(file, group);
  assert.deepEqual(g.load(file), group);
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  g.save(file, null);
  assert.equal(g.load(file), null);
  fs.rmSync(dir, { recursive: true });
});

test('without a server of your own, the first invite says which one to use, and it is remembered', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-server-'));
  const file = path.join(dir, 'server.json');
  const none = { url: '', key: '' };
  assert.deepEqual(g.loadServer(file, none), none, 'a fresh download knows no server');
  assert.equal(g.compareServers(none, none, server), 'new');
  g.save(file, server);
  assert.deepEqual(g.loadServer(file, none), server);
  assert.equal(g.compareServers(none, server, server), 'same');
  assert.equal(fs.statSync(file).mode & 0o777, 0o600, 'only you can read it');
  fs.rmSync(dir, { recursive: true });
});

test('a server set in .env always wins, over what was saved and over invites', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-server-'));
  const file = path.join(dir, 'server.json');
  g.save(file, server);
  const own = { url: 'https://mine.supabase.co', key: 'k' };
  assert.deepEqual(g.loadServer(file, own), own);
  assert.equal(g.compareServers(own, own, server), 'other');
  assert.equal(g.compareServers(own, own, { ...own }), 'same');
  fs.rmSync(dir, { recursive: true });
});

test('a broken or unsafe server is never used', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-server-'));
  const file = path.join(dir, 'server.json');
  for (const bad of ['', '{', 'null', '{"url":"http://example.com","key":"k"}', '{"url":"https://example.com"}']) {
    fs.writeFileSync(file, bad);
    assert.deepEqual(g.loadServer(file, { url: '', key: '' }), { url: '', key: '' }, bad);
  }
  fs.rmSync(dir, { recursive: true });
});
