const test = require('node:test');
const assert = require('node:assert/strict');
const { chatPartner, chatSpot, chatScript, helloScript, Chat, canChat, goodbyeLimit, goodbyeSpot, GOODBYE_SPEED, CHAT_ICONS, CHAT_APART } = require('../renderer/chat.js');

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

test('one in a meeting is not kept talking', () => {
  assert.equal(chatScript(youtube, doing('meeting'), { level: 2 }).length, 2);
});

test('an agent that is thinking keeps it short, but makes a little time for a friend', () => {
  const agent = { ...doing('thinking'), npc: true };
  assert.equal(chatScript(youtube, agent, { level: 0 }).length, 3);
  assert.deepEqual(chatScript(youtube, agent, { level: 1 }).at(-1).say, ['laugh']);
  assert.deepEqual(chatScript(youtube, agent, { level: 2 }).slice(-2).map((l) => l.say), [['heart'], ['heart']]);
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

test('a hello never gives away what someone does in private', () => {
  const secret = doing('incognito', { app: 'Chrome' });
  for (const b of [secret, youtube, doing('idle')]) {
    const lines = helloScript(youtube, b);
    assert.ok(lines.length >= 3);
    for (const { say } of lines) for (const p of say) assert.ok(p in CHAT_ICONS || (p === b.activity && b !== secret), String(p));
  }
});

const room = { left: 20, right: 1300, near: 0, far: 0 };
const standing = (x, more) => ({ x, target: x, depth: 0, ...more });
const chances = [0, 0.2, 0.5, 0.8, 0.999];

test('after a chat, the most they can be apart grows, slower than they walk', () => {
  assert.ok(goodbyeLimit(0) < 200);
  assert.ok(goodbyeLimit(60_000) > goodbyeLimit(30_000) && goodbyeLimit(30_000) > goodbyeLimit(0));
  assert.ok(GOODBYE_SPEED < 34);
});

test('lingering, it stays within the limit but never on top of the other', () => {
  // Also while the other one is on its way somewhere: near enough to both ends of its walk.
  for (const other of [standing(600), standing(600, { target: 650 }), standing(40), standing(1290), standing(600, { laptop: true })]) {
    for (const limit of [160, 250, 600]) for (const x of [other.x - 90, other.x + 90]) for (const chance of chances) {
      const spot = goodbyeSpot({ x, depth: 0 }, other, limit, room, () => chance);
      for (const at of [other.x, other.target]) {
        const apart = Math.abs(spot.x - at);
        assert.ok(apart <= limit + 0.01, `${apart} apart with a limit of ${limit}`);
        assert.ok(apart >= (other.laptop ? 110 : CHAT_APART) - 0.01, `only ${apart} apart`);
      }
      assert.ok(spot.x >= room.left && spot.x <= room.right);
    }
  }
});

test('on the phone, the limit counts up and down the screen too', () => {
  const phone = { left: 20, right: 250, near: 0, far: 500 };
  for (const chance of chances) {
    const spot = goodbyeSpot({ x: 180, depth: 200 }, standing(90, { depth: 200 }), 160, phone, () => chance);
    assert.ok(Math.hypot(spot.x - 90, spot.depth - 200) <= 160.01);
  }
});

// ---------- asleep ----------
// Just enough of a dachi (guys.js) to act a chat out without a screen.
function standIn(kind, mode, x) {
  const classes = new Set();
  const classList = {
    add: (...names) => names.forEach((name) => classes.add(name)),
    remove: (...names) => names.forEach((name) => classes.delete(name)),
    toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)),
    contains: (name) => classes.has(name),
  };
  return {
    x, depth: 0, mode, activity: { kind }, el: { classList, querySelector: () => null }, setMode(next) { this.mode = next; },
    bounds: () => ({ min: 0, max: 1000, near: 0, far: 0 }), pickTarget() {},
  };
}
// Acts it out, `each` looking on at every step. Returns who said something and how many chats were noted.
function actOut(a, b, each = () => {}) {
  const seen = { said: 0, noted: 0 };
  Object.assign(globalThis, {
    features: require('../renderer/features.js').features,
    crowd: new Set([a, b]), SPEED: 34, levelBetween: () => 0, noteChat: () => seen.noted++,
    stepToward: (guy, spot) => ({ ...spot, arrived: true }), fleeTo: (x, from, far) => x + Math.sign(x - from) * far,
  });
  const chat = new Chat(a, b, 400);
  chat.say = () => seen.said++;
  for (let now = 0; now < 30_000 && a.chat; now += 50) {
    each(now, seen);
    chat.tick(a, now, 0.05);
  }
  return seen;
}

test('a sleeper is only waved at: nothing is said, and the other leaves let down', () => {
  const [a, b] = [standIn('idle', 'walk', 400), standIn('away', 'sleep', 300)];
  assert.deepEqual(actOut(a, b), { said: 0, noted: 0 });
  assert.equal(b.mode, 'sleep');
  assert.ok(!b.el.classList.contains('wave'));
  assert.ok(a.el.classList.contains('sad'));
  assert.ok(a.target > a.x, 'it goes away from the sleeper');
  assert.ok(!a.goodbye, 'and does not linger');
});

test('if either falls asleep while they talk, the talking stops there', () => {
  for (const sleepy of [0, 1]) {
    const pair = [standIn('idle', 'walk', 400), standIn('idle', 'walk', 300)];
    let before;
    const { said, noted } = actOut(...pair, (now, seen) => {
      if (now !== 4000) return;
      before = seen.said;
      pair[sleepy].activity = { kind: 'away' };
    });
    assert.ok(before > 0, 'they had been talking');
    assert.equal(said, before);
    assert.equal(noted, 0);
  }
});

test('one about to lie down, or just getting up, is left alone', () => {
  assert.equal(canChat(standIn('away', 'sit', 0)), false);
  assert.equal(canChat(standIn('idle', 'sleep', 0)), false);
  assert.equal(canChat(standIn('away', 'sleep', 0)), true); // can be waved at
});
