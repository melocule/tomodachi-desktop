// Run with: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const g = require('../group');

// A code that definitely isn't `code`.
const wrong = (code) => (code[0] === 'a' ? 'b' : 'a') + code.slice(1);

test('codes are 4 lowercase letters or numbers, and typed in any case', () => {
  for (let i = 0; i < 2000; i++) assert.match(g.newCode(), /^[a-z0-9]{4}$/);
  assert.equal(g.cleanCode(' K7 pQ '), 'k7pq');
  for (const bad of ['', 'abc', 'abcde', 'ab-1', 'abcé', null, undefined]) assert.equal(g.cleanCode(bad), '');
});

test('the right code (in capitals) hands over the group', () => {
  const group = g.newGroup('Roomies');
  const inv = g.invite(group);
  const j = g.join(inv.code.toUpperCase());
  const got = j.take(inv.answer(j.hello));
  assert.equal(got.name, 'Roomies');
  assert.equal(got.secret, group.secret);
  const [a, b] = [g.keysOf(group, 'a'), g.keysOf(got, 'b')];
  assert.equal(a.room, b.room);
  assert.deepEqual(a.key, b.key);
  assert.notEqual(a.me, b.me);
});

test('a wrong code gets nothing', () => {
  const inv = g.invite(g.newGroup('x'));
  const j = g.join(wrong(inv.code));
  assert.equal(j.take(inv.answer(j.hello)), null);
});

test('someone who saw the exchange cannot test codes against it, even the right one', () => {
  const inv = g.invite(g.newGroup('x'));
  const j = g.join(inv.code);
  const reply = inv.answer(j.hello);
  const seen = JSON.stringify([j.hello, reply]);
  assert.ok(!seen.includes(inv.code));
  // The eavesdropper knows the true code and the messages, but not either side's random number.
  const spy = g.join(inv.code);
  assert.equal(spy.take({ ...reply, id: spy.hello.id }), null);
});

test('a code stops answering after too many tries, or when it expires', () => {
  let time = 0;
  const inv = g.invite(g.newGroup('x'), { now: () => time });
  const first = g.join(inv.code);
  const reply = inv.answer(first.hello);
  for (let i = 1; i < g.MAX_TRIES; i++) assert.ok(inv.answer(g.join(inv.code).hello));
  assert.equal(inv.closed(), true);
  assert.equal(inv.answer(g.join(inv.code).hello), null);
  assert.equal(inv.answer(first.hello), reply, 'a resent hello still gets its answer');
  time = g.INVITE_MS;
  assert.equal(inv.answer(first.hello), null);
});

test('a joiner stops listening after too many wrong replies', () => {
  const inv = g.invite(g.newGroup('x'));
  const j = g.join(inv.code);
  const good = inv.answer(j.hello);
  for (let i = 0; i < g.MAX_REPLIES; i++) j.take({ ...good, box: 'AAAA' });
  assert.equal(j.take(good), null);
});

test('malformed pairing messages are ignored', () => {
  const inv = g.invite(g.newGroup('x'));
  const j = g.join(inv.code);
  const zero = Buffer.alloc(32).toString('base64url');
  for (const m of [null, {}, { type: 'hello' }, { ...j.hello, point: 'nope' }, { ...j.hello, point: zero }]) {
    assert.equal(inv.answer(m), null);
  }
  for (const m of [null, {}, { ...inv.answer(j.hello), point: zero }]) assert.equal(j.take(m), null);
});

test('messages open only with the group secret, unchanged, from the same member', () => {
  const { key, me } = g.keysOf(g.newGroup('x'), 'mel');
  const other = g.keysOf(g.newGroup('x'), 'mel');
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
  const { key, me } = g.keysOf(g.newGroup('x'), 'mel');
  assert.equal(g.seal(key, me, 'a').length, g.seal(key, me, 'a'.repeat(3000)).length);
});

test('the group is saved for your user only, and leaving deletes it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-'));
  const file = path.join(dir, 'group.json');
  const group = g.newGroup('  Roomies  ');
  g.save(file, group);
  assert.deepEqual(g.load(file), group);
  assert.equal(group.name, 'Roomies');
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  g.save(file, null);
  assert.equal(g.load(file), null);
  fs.rmSync(dir, { recursive: true });
});
