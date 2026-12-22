// The phone page has its own copy of the locking and pairing (phone/pairing.js), because browsers don't
// have Node's crypto. These check it against the desktop's (group.js): each must read the other.
const test = require('node:test');
const assert = require('node:assert/strict');
const desktop = require('../group.js');

const phonePromise = import('../phone/pairing.js');
const group = desktop.newGroup();

test('phone and desktop work out the same room and member id from a group', async () => {
  const phone = await phonePromise;
  const theirs = desktop.keysOf(group, 'ana');
  const ours = await phone.keysOf(group, 'ana');
  assert.equal(ours.room, theirs.room);
  assert.equal(ours.me, theirs.me);
});

test('each side opens what the other locked, even a big message with a photo and emoji', async () => {
  const phone = await phonePromise;
  const theirs = desktop.keysOf(group, 'ana');
  const ours = await phone.keysOf(group, 'ana');
  for (const value of [{ name: 'Zoë 🌸' }, { name: 'ana', face: 'x'.repeat(60_000) }]) {
    assert.deepEqual(desktop.open(theirs.key, 'me', await phone.seal(ours.key, 'me', value)), value);
    assert.deepEqual(await phone.open(ours.key, 'me', desktop.seal(theirs.key, 'me', value)), value);
  }
});

test('a message only opens as its sender, with the right group, and unchanged', async () => {
  const phone = await phonePromise;
  const ours = await phone.keysOf(group, 'ana');
  const other = await phone.keysOf(desktop.newGroup(), 'ana');
  const box = await phone.seal(ours.key, 'me', { name: 'ana' });
  assert.equal(await phone.open(ours.key, 'someone else', box), null);
  assert.equal(await phone.open(other.key, 'me', box), null);
  assert.equal(await phone.open(ours.key, 'me', `${box[0] === 'A' ? 'B' : 'A'}${box.slice(1)}`), null);
  assert.equal(await phone.open(ours.key, 'me', undefined), null);
});

test("a phone joins with the code from a desktop's invitation", async () => {
  const phone = await phonePromise;
  const invitation = desktop.invite(group);
  const attempt = phone.join(` ${invitation.code.toUpperCase()} `);
  const joined = await attempt.take(invitation.answer(attempt.hello));
  assert.equal(joined.secret, group.secret);
  assert.notEqual(joined.seed, group.seed); // its own member id
  assert.ok(phone.isGroup(joined));
});

test('a wrong code gets nothing', async () => {
  const phone = await phonePromise;
  const invitation = desktop.invite(group);
  const wrong = invitation.code === 'aaaa' ? 'bbbb' : 'aaaa';
  const attempt = phone.join(wrong);
  assert.equal(await attempt.take(invitation.answer(attempt.hello)), null);
});

test('a group started on the web works for desktops and phones alike', async () => {
  const phone = await phonePromise;
  const started = phone.newGroup();
  assert.ok(phone.isGroup(started));
  assert.notEqual(phone.newGroup().secret, started.secret);
  for (const joiner of [desktop, phone]) {
    const invitation = phone.invite(started);
    assert.equal(desktop.cleanCode(invitation.code), invitation.code); // a code the desktop accepts
    const attempt = joiner.join(invitation.code);
    const joined = await attempt.take(await invitation.answer(attempt.hello));
    assert.equal(joined.secret, started.secret);
    assert.equal(desktop.keysOf(joined, 'ana').room, (await phone.keysOf(started, 'bo')).room);
  }
});

test("a web invitation gives nothing to a wrong code or a malformed message", async () => {
  const phone = await phonePromise;
  const invitation = phone.invite(phone.newGroup());
  const attempt = desktop.join(invitation.code === 'aaaa' ? 'bbbb' : 'aaaa');
  assert.equal(attempt.take(await invitation.answer(attempt.hello)), null);
  assert.equal(await invitation.answer({ type: 'hello', id: 'x', point: 'nonsense' }), null);
  assert.equal(await invitation.answer(null), null);
});

test('a web invitation stops after 30 tries, even all at once, and after 10 minutes', async () => {
  const phone = await phonePromise;
  const busy = phone.invite(phone.newGroup());
  const repeat = desktop.join(busy.code).hello;
  await Promise.all(Array.from({ length: 5 }, () => busy.answer(repeat)));
  assert.equal(busy.closed(), false, 'asking again is the same try');
  const answers = await Promise.all(Array.from({ length: 40 }, () => busy.answer(desktop.join('zzzz').hello)));
  assert.equal(answers.filter(Boolean).length, desktop.MAX_TRIES - 1);
  assert.ok(busy.closed());

  let time = 0;
  const old = phone.invite(phone.newGroup(), { now: () => time });
  time = desktop.INVITE_MS;
  assert.ok(old.closed());
  assert.equal(await old.answer(desktop.join(old.code).hello), null);
});
