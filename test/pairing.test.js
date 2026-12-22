// The phone page has its own copy of the locking and invite links (phone/pairing.js), because browsers don't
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

test('an invite link made on either side works on both', async () => {
  const phone = await phonePromise;
  const server = { url: 'https://example.supabase.co', key: 'sb_publishable_abc+/=&#' };
  const page = 'https://example.com/phone/';
  for (const [maker, name] of [[desktop, 'desktop'], [phone, 'web']]) {
    const started = maker.newGroup();
    assert.ok(phone.isGroup(started));
    const link = maker.inviteLink(page, server, started);
    for (const joiner of [desktop, phone]) {
      const invited = joiner.readInvite(link);
      assert.deepEqual(invited, { ...server, secret: started.secret }, `made on the ${name}`);
      const joined = joiner.makeGroup(invited.secret);
      assert.equal((await joiner.keysOf(joined, 'ana')).room, desktop.keysOf(started, 'bo').room);
    }
  }
  assert.equal(phone.readInvite(`${page}#u=https://x.co&k=key&c=k7pq`), null, 'an old link, with a code');
});
