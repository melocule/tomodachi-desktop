const test = require('node:test');
const assert = require('node:assert/strict');
const { mergeFriends, ageFriends, sinceWhen, howLong, DISTRACTED_MS } = require('../renderer/friends.js');

const MIN = 60_000;
const onPhone = { name: 'mika', phone: true, activity: { kind: 'phone', label: 'here, on their phone' } };
const leftPage = { ...onPhone, activity: { kind: 'distracted', label: 'distracted' } };
const onDesktop = { name: 'juno', activity: { kind: 'idle' } };
const kind = (friends, id) => friends.get(id)?.activity.kind;

test('a desktop friend who leaves the room is gone', () => {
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
