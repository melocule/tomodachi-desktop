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

// ---------- one dachi per person (people.js) ----------
const { onePerPerson } = require('../renderer/people.js');
const { mergePerson } = require('../renderer/friendship.js');
const laptop = (activity, more) => ({ name: 'Mika', phone: false, activity, since: 1, ...more });
const phone = (kind, more) => ({ name: 'mika ', phone: true, activity: { kind, label: kind }, since: 2, ...more });
const coding = { kind: 'app', label: 'using Code' };
const AWAY = { kind: 'away', label: 'asleep' };
const shown = (everyone, known = {}, self = 'me') => onePerPerson(everyone, known, self).people;

test('someone on both their phone and laptop is one dachi, doing what the laptop says', () => {
  for (const kind of ['phone', 'distracted']) {
    const people = shown([['L', laptop(coding)], ['P', phone(kind)]]);
    assert.deepEqual([...people.keys()], ['L']);
    assert.deepEqual(people.get('L').activity, coding);
  }
});

test('with nobody at the laptop, it is what the phone says', () => {
  for (const at of [laptop(AWAY), laptop(coding, { dropped: true })]) {
    assert.equal(shown([['L', at], ['P', phone('phone')]]).get('L').activity.kind, 'phone');
    const left = shown([['L', at], ['P', phone('distracted')]]).get('L');
    assert.equal(left.activity.kind, 'distracted');
    assert.equal(left.since, 2);
    assert.ok(!left.dropped);
  }
  assert.equal(shown([['L', laptop(AWAY)]]).get('L').activity.kind, 'away');
});

test('it stays the same dachi when the laptop quits and only the phone is left', () => {
  const { known } = onePerPerson([['L', laptop(coding)], ['P', phone('phone')]], {}, 'me');
  assert.deepEqual(known, { P: 'L' });
  assert.deepEqual([...shown([['P', phone('phone')]], known).keys()], ['L']);
});

test('linked counts for more than names', () => {
  const people = shown([['L', laptop(coding, { person: 'a' })], ['P', phone('phone', { name: 'melo', person: 'a' })]]);
  assert.deepEqual([...people.keys()], ['L']);
  // The same name, but each linked to something else: two people.
  assert.equal(shown([['L', laptop(coding, { person: 'a' })], ['P', phone('phone', { person: 'b' })]]).size, 2);
  // We thought they were one, and they aren't after all.
  const { people: two, known } = onePerPerson([['L', laptop(coding, { person: 'a' })], ['P', phone('phone', { person: 'b' })]], { P: 'L' }, 'me');
  assert.equal(two.size, 2);
  assert.deepEqual(known, {});
});

test('two laptops, two phones and people without a name are never mixed up', () => {
  assert.equal(shown([['L', laptop(coding)], ['M', laptop(coding)]]).size, 2);
  assert.equal(shown([['P', phone('phone')], ['Q', phone('phone')]]).size, 2);
  assert.equal(shown([['L', laptop(coding, { name: '' })], ['P', phone('phone', { name: ' ' })]]).size, 2);
});

test('your own other device is you, on either', () => {
  const onLaptop = onePerPerson([['me', laptop(coding)], ['P', phone('phone')], ['F', phone('phone', { name: 'Juno' })]], {}, 'me');
  assert.deepEqual([...onLaptop.people.keys()].sort(), ['F', 'me']);
  const onPhone = onePerPerson([['me', phone('phone')], ['L', laptop(coding)]], {}, 'me');
  assert.deepEqual([...onPhone.people.keys()], ['me']);
  assert.deepEqual(onPhone.people.get('me').activity, coding);
  assert.equal(onPhone.laptop.name, 'Mika');
});

test('becoming one keeps the friends of both, and the warmer of two friendships', () => {
  const key = (a, b) => JSON.stringify([a, b].sort());
  const all = {
    pairs: { [key('P', 'x')]: { warmth: 9 }, [key('L', 'x')]: { warmth: 2 }, [key('P', 'y')]: { warmth: 1 }, [key('P', 'L')]: { warmth: 5 } },
    met: { [key('P', 'x')]: true }, people: { P: 4, L: 7 }, company: { P: 3 },
  };
  mergePerson(all, 'P', 'L');
  assert.deepEqual(all.pairs, { [key('L', 'x')]: { warmth: 9 }, [key('L', 'y')]: { warmth: 1 } });
  assert.deepEqual(all.met, { [key('L', 'x')]: true });
  assert.deepEqual([all.people, all.company], [{ L: 7 }, { L: 3 }]);
});

test('ditched on the phone: gone, even with a laptop left locked, until they are back at either', () => {
  const at = (activity, since) => ({ name: 'mika', saysBye: true, activity, since });
  const bye = { ...onPhone, activity: { kind: 'bye' }, ditched: true };
  let friends = mergeFriends(new Map(), [['L', at({ kind: 'away' }, 1 * MIN)], ['P', onPhone]], 2 * MIN);
  const see = () => onePerPerson([...friends], {}, 'me').people.get('L')?.activity.kind;
  assert.equal(see(), 'phone');
  friends = mergeFriends(friends, [['L', at({ kind: 'away' }, 1 * MIN)], ['P', bye]], 3 * MIN);
  assert.equal(see(), undefined);
  friends = ageFriends(mergeFriends(friends, [['L', at({ kind: 'away' }, 1 * MIN)]], 4 * MIN), 5 * MIN); // the phone hung up
  assert.equal(see(), undefined);
  friends = mergeFriends(friends, [['L', at(coding, 6 * MIN)]], 6 * MIN);
  assert.equal(see(), 'app');
  friends = mergeFriends(friends, [['L', at({ kind: 'away' }, 9 * MIN)]], 9 * MIN); // and has gone to bed since
  assert.equal(see(), 'away');
  assert.equal(mergeFriends(friends, [['P', onPhone]], 10 * MIN).get('P').activity.kind, 'phone');
  assert.ok(!onePerPerson([...mergeFriends(new Map(), [['P', bye]], 0)], {}, 'me').people.size);
});
