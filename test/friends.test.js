const test = require('node:test');
const assert = require('node:assert/strict');
const { newsOf, mergeFriends, ageFriends, sinceWhen, howLong, DISTRACTED_MS, ASLEEP_MS } = require('../renderer/friends.js');

const MIN = 60_000;
const onPhone = { name: 'mika', phone: true, activity: { kind: 'phone', label: 'focused' } };
const leftPage = { ...onPhone, activity: { kind: 'distracted', label: 'distracted' } };
const onDesktop = { name: 'juno', activity: { kind: 'idle' } };
const kind = (friends, id) => friends.get(id)?.activity.kind;

test('a desktop friend with an older app, which never says bye, is gone once out of the room', () => {
  const before = mergeFriends(new Map(), [['j', onDesktop]], 0);
  assert.equal(mergeFriends(before, [], MIN).size, 0);
});

test('a phone friend who drops out of the room stays, distracted, until they come back', () => {
  let friends = mergeFriends(new Map(), [['m', onPhone]], 0);
  assert.equal(kind(friends, 'm'), 'phone');
  friends = mergeFriends(friends, [], MIN); // no goodbye: the phone just cut the connection
  assert.equal(kind(friends, 'm'), 'distracted');
  friends = mergeFriends(friends, [['m', onPhone]], 2 * MIN);
  assert.equal(kind(friends, 'm'), 'phone');
  assert.equal(friends.get('m').since, 2 * MIN);
  friends = mergeFriends(friends, [], 9 * MIN);
  assert.equal(friends.get('m').since, 9 * MIN); // counts from now, not from when they were on the page
});

test('the time away counts from leaving the page, not from the connection dropping', () => {
  let friends = mergeFriends(new Map(), [['m', leftPage]], 0);
  friends = mergeFriends(friends, [], 1 * MIN);
  friends = ageFriends(friends, 5 * MIN);
  assert.equal(howLong(friends.get('m').since, 5 * MIN), '5 min');
});

test('a phone friend gone for hours is dropped, and nobody else is', () => {
  const friends = mergeFriends(new Map(), [['m', leftPage], ['j', onDesktop], ['k', onPhone]], 0);
  assert.equal(ageFriends(friends, DISTRACTED_MS - 1).size, 3);
  assert.deepEqual([...ageFriends(friends, DISTRACTED_MS).keys()], ['j', 'k']);
});

test('a phone friend who leaves the group with the button goes at once, and stays gone', () => {
  let friends = mergeFriends(new Map(), [['m', onPhone]], 0);
  friends = mergeFriends(friends, [['m', { ...onPhone, activity: { kind: 'bye' } }]], MIN);
  assert.equal(friends.size, 0);
  assert.equal(mergeFriends(friends, [], 2 * MIN).size, 0);
});

test("messages that didn't open are ignored", () => {
  assert.equal(mergeFriends(new Map(), [['x', null], ['y', {}]], 0).size, 0);
});

test('friends say when they started, so it is right even if you just got here', () => {
  const friends = mergeFriends(new Map(), [['j', { ...onDesktop, since: 10 * MIN }]], 30 * MIN);
  assert.equal(howLong(friends.get('j').since, 30 * MIN), '20 min');
});

test("a friend whose app doesn't say counts from when we first heard, and afresh for each activity", () => {
  const on = (label) => ({ name: 'juno', activity: { kind: 'web', label } });
  let friends = mergeFriends(new Map(), [['j', on('on a.com')]], 0);
  friends = mergeFriends(friends, [['j', { ...on('on a.com'), typing: true }]], 5 * MIN);
  assert.equal(friends.get('j').since, 0);
  friends = mergeFriends(friends, [['j', on('on b.com')]], 6 * MIN);
  assert.equal(friends.get('j').since, 6 * MIN);
});

test("nonsense times from a friend don't show", () => {
  for (const since of ['<b>', null, {}, NaN, Infinity, 99 * MIN]) {
    const friends = mergeFriends(new Map(), [['j', { ...onDesktop, since }]], MIN);
    assert.equal(friends.get('j').since, MIN, String(since));
  }
});

test('your own time carries on through news about the same thing', () => {
  const coding = { kind: 'app', label: 'using Code' };
  assert.equal(sinceWhen({ activity: coding, since: 5 }, { ...coding, icon: 'new' }, 99), 5);
  assert.equal(sinceWhen({ activity: coding, since: 5 }, { kind: 'away' }, 99), 99);
  assert.equal(sinceWhen({ activity: coding }, coding, 99), 99);
  assert.equal(sinceWhen(undefined, coding, 99), 99);
});

test('how long, in words', () => {
  const after = (minutes) => howLong(1000, 1000 + minutes * MIN);
  assert.deepEqual([0, 0.9, 1, 59.9, 60, 61, 125, 1439, 1440, 3000].map(after),
    ['', '', '1 min', '59 min', '1 hr', '1 hr 1 min', '2 hr 5 min', '23 hr 59 min', '1 day', '2 days']);
  assert.equal(howLong(undefined, MIN), '');
});

const HOUR = 60 * MIN;
const onLaptop = { name: 'juno', saysBye: true, activity: { kind: 'web', host: 'a.com', label: 'on a.com' }, typing: true };

test('a friend whose laptop goes to sleep stays, asleep, until it wakes', () => {
  let friends = mergeFriends(new Map(), [['j', onLaptop]], 0);
  friends = mergeFriends(friends, [], HOUR); // no goodbye: the laptop just stopped
  assert.deepEqual(friends.get('j').activity, { kind: 'away', label: 'asleep' });
  assert.equal(friends.get('j').typing, false);
  friends = ageFriends(friends, 9 * HOUR);
  assert.equal(howLong(friends.get('j').since, 9 * HOUR), '8 hr');
  friends = mergeFriends(friends, [['j', onLaptop]], 10 * HOUR);
  assert.equal(kind(friends, 'j'), 'web');
  assert.equal(friends.get('j').dropped, undefined);
  assert.equal(friends.get('j').since, 10 * HOUR);
});

test('one already napping when its laptop goes to sleep has slept since then', () => {
  let friends = mergeFriends(new Map(), [['j', { ...onLaptop, activity: { kind: 'away' }, since: HOUR }]], 2 * HOUR);
  friends = mergeFriends(friends, [], 2 * HOUR);
  assert.equal(friends.get('j').since, HOUR);
});

test('a desktop friend who quits goes at once, and stays gone', () => {
  let friends = mergeFriends(new Map(), [['j', onLaptop]], 0);
  friends = mergeFriends(friends, [['j', { ...onLaptop, activity: { kind: 'bye' } }]], MIN);
  assert.equal(friends.size, 0);
  assert.equal(mergeFriends(friends, [], 2 * MIN).size, 0);
});

test("a laptop that never wakes is dropped in the end, but one that's connected isn't, however long it's idle", () => {
  const napping = { ...onLaptop, activity: { kind: 'away' }, since: 0 };
  const friends = mergeFriends(mergeFriends(new Map(), [['gone', onLaptop], ['here', napping]], 0), [['here', napping]], 0);
  assert.equal(ageFriends(friends, ASLEEP_MS - 1).size, 2);
  assert.deepEqual([...ageFriends(friends, ASLEEP_MS).keys()], ['here']);
});

test('friends hear nothing about where your dachi is, or who it is with, AI agents above all', () => {
  const me = {
    id: 'me', name: 'mika', color: '#fff', custom: false, activity: { kind: 'idle' }, face: '', typing: false, since: 5,
    x: 300, chat: { with: 'npc-claude' }, errand: { to: 'npc-claude' }, goodbye: {}, seat: { friend: 'npc-claude' }, pairs: { claude: 6 },
  };
  assert.deepEqual(Object.keys(newsOf(me)).sort(), ['activity', 'color', 'custom', 'face', 'name', 'saysBye', 'since', 'typing']);
  assert.ok(!JSON.stringify(newsOf(me)).includes('claude'));
});
