const test = require('node:test');
const assert = require('node:assert/strict');
const { chatPartner, chatSpot, chatScript, bondLevel, CHAT_ICONS, CHAT_APART } = require('../renderer/chat.js');

const at = (x, more = {}) => ({ x, depth: 0, left: false, free: true, ...more });

test('dropped overlapping another, on either side, it chats with it', () => {
  const other = at(500);
  assert.equal(chatPartner(at(530), [other]), other);
  assert.equal(chatPartner(at(470), [other]), other); // behind its back, but touching
});

test('dropped up to one body width away, it only chats if the other is facing it', () => {
  const facingRight = at(500);
  const facingLeft = at(500, { left: true });
  assert.equal(chatPartner(at(590), [facingRight]), facingRight);
  assert.equal(chatPartner(at(590), [facingLeft]), null);
  assert.equal(chatPartner(at(410), [facingLeft]), facingLeft);
  assert.equal(chatPartner(at(410), [facingRight]), null);
  assert.equal(chatPartner(at(610), [facingRight]), null); // too far
});

test('dropped near several, it picks the one whose middle is closest', () => {
  const [far, near, other] = [at(470), at(520), at(560, { left: true })];
  assert.equal(chatPartner(at(510), [far, near, other]), near);
  assert.equal(chatPartner(at(545), [far, near, other]), other);
});

test('one that is closer but busy, or facing away, is passed over for the next closest', () => {
  const [busy, free] = [at(505, { free: false }), at(530)];
  assert.equal(chatPartner(at(500), [busy, free]), free);
  const [facingAway, facingIt] = [at(440), at(570, { left: false })];
  assert.equal(chatPartner(at(500), [facingAway, at(560)]), facingAway); // in front of 440, behind 560
  assert.equal(chatPartner(at(500), [at(440, { left: true }), facingIt]), null);
});

test('on a floor seen from above, one far up the screen is not right by it', () => {
  assert.equal(chatPartner(at(500, { depth: 200 }), [at(500)]), null);
});

test('it stands a little apart on the side it was dropped, or the other at the edge of the screen', () => {
  const floor = { left: 0, right: 900 };
  assert.equal(chatSpot(at(520), at(500), floor), 500 + CHAT_APART);
  assert.equal(chatSpot(at(480), at(500), floor), 500 - CHAT_APART);
  assert.equal(chatSpot(at(10), at(30), floor), 30 + CHAT_APART);
  assert.equal(chatSpot(at(890), at(880), floor), 880 - CHAT_APART);
});

const doing = (kind, more = {}) => ({ npc: false, activity: { kind, ...more } });
const youtube = doing('web', { host: 'youtube.com' });
const everyKind = [
  doing('idle'), doing('away'), doing('meeting'), doing('incognito'), doing('distracted'), doing('phone'), doing('thinking'),
  youtube, doing('app', { app: 'Spotify' }), { ...doing('idle'), npc: true }, doing('something new'),
];

test('whoever meets, they only say pictures, and it is over quickly', () => {
  for (const a of everyKind) for (const b of everyKind) for (const level of [0, 1, 2]) for (const r of [0, 0.5, 0.99]) {
    const lines = chatScript(a, b, { level, hour: 3, random: () => r });
    assert.ok(lines.length >= 2 && lines.length <= 7);
    for (const { who, say } of lines) {
      assert.ok(who === 0 || who === 1);
      for (const p of say) assert.ok(p in CHAT_ICONS || p === a.activity || p === b.activity, String(p));
    }
  }
});

test('one in a meeting or asleep is not kept talking', () => {
  for (const kind of ['meeting', 'away']) assert.equal(chatScript(youtube, doing(kind), { level: 2 }).length, 2);
});

test('nothing gives away what someone does in private', () => {
  const secret = doing('incognito', { app: 'Chrome' });
  for (const [a, b] of [[secret, youtube], [youtube, secret], [secret, secret]]) {
    for (const { say } of chatScript(a, b)) assert.ok(!say.includes(secret.activity));
  }
});

test('on the same site they get excited; best friends end with hearts', () => {
  const lines = chatScript(youtube, doing('web', { host: 'youtube.com' }), { level: 2 });
  assert.ok(lines.some((l) => l.glee));
  assert.deepEqual(lines.slice(-2).map((l) => l.say), [['heart'], ['heart']]);
});

test('more chats, closer friends', () => {
  assert.deepEqual([0, 1, 2, 5, 6, 50].map(bondLevel), [0, 0, 1, 1, 2, 2]);
});
