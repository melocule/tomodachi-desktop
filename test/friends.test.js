const test = require('node:test');
const assert = require('node:assert/strict');
const { mergeFriends, ageFriends, DISTRACTED_MS } = require('../renderer/friends.js');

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
  assert.equal(friends.get('m').since, undefined); // next time starts counting afresh
});

test('the time away counts from leaving the page, not from the connection dropping', () => {
  let friends = mergeFriends(new Map(), [['m', leftPage]], 0);
  assert.equal(friends.get('m').activity.label, 'distracted');
  friends = mergeFriends(friends, [], 1 * MIN);
  friends = ageFriends(friends, 5 * MIN);
  assert.equal(friends.get('m').activity.label, 'distracted for 5 min');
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
