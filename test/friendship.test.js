const test = require('node:test');
const assert = require('node:assert/strict');
const f = require('../renderer/friendship');
const { HOUR, DAY } = f;

const NOW = new Date(2026, 0, 5, 9).getTime();
const warmth = (all, a, b, now) => f.warmthOf(all.pairs[f.keyOf(a, b)], now);
const level = (...args) => f.bondLevel(warmth(...args));
function room(...ids) {
  const all = f.newFriendships();
  for (const id of ids) f.arrive(all, id, NOW, 'me');
  return all;
}

test('bringing two together over several days makes them best friends; ten times in a row does not', () => {
  const steady = room('a', 'b');
  for (let day = 0; day < 8; day++) f.chatted(steady, 'a', 'b', NOW + day * DAY);
  assert.equal(level(steady, 'a', 'b', NOW + 8 * DAY), 2);
  const rushed = room('a', 'b');
  for (let i = 0; i < 10; i++) f.chatted(rushed, 'a', 'b', NOW + i * 60_000);
  assert.equal(level(rushed, 'a', 'b', NOW + HOUR), 1);
});

test('what they do by themselves adds only a little', () => {
  const all = room('a', 'b');
  f.chatted(all, 'a', 'b', NOW, { hello: true });
  for (let minute = 0; minute < 600; minute++) f.workedTogether(all, 'a', 'b', 1, NOW + minute * 60_000);
  assert.ok(warmth(all, 'a', 'b', NOW + 600 * 60_000) < 0.5);
});

test('warmth cools over weeks, but friends stay friends', () => {
  const all = room('a', 'b');
  for (let day = 0; day < 8; day++) f.chatted(all, 'a', 'b', NOW + day * DAY);
  assert.equal(level(all, 'a', 'b', NOW + 60 * DAY), 1);
  assert.equal(level(all, 'a', 'b', NOW + 900 * DAY), 1);
});

test('after being together, even best friends look for someone else', () => {
  const all = room('a', 'best', 'other');
  all.pairs[f.keyOf('a', 'best')] = { warmth: 20, at: NOW, friends: true };
  assert.ok(f.pullTo(all, 'a', { id: 'best' }, NOW) > f.pullTo(all, 'a', { id: 'other' }, NOW));
  f.sawEachOther(all, 'a', 'best', NOW);
  assert.equal(f.pullTo(all, 'a', { id: 'best' }, NOW), 0);
  assert.ok(f.pullTo(all, 'a', { id: 'best' }, NOW + 4 * HOUR) > 1, 'and later they want to again');
});

test('whoever has been alone longest is more likely to get company', () => {
  const all = room('a', 'lonely', 'popular');
  all.company = { lonely: NOW - 5 * HOUR, popular: NOW };
  assert.ok(f.pullTo(all, 'a', { id: 'lonely' }, NOW) > 2 * f.pullTo(all, 'a', { id: 'popular' }, NOW));
});

test('over a month of work nobody is left out, even next to two best friends', () => {
  const ids = ['me', 'best', 'x', 'y', 'new'];
  const all = room(...ids);
  all.pairs[f.keyOf('me', 'best')] = { warmth: 20, at: NOW, friends: true };
  const times = Object.fromEntries(ids.map((id) => [id, 0]));
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 20 * 32; i++) {
    const now = NOW + Math.floor(i / 32) * DAY + ((i % 32) * HOUR) / 4;
    const me = ids[i % ids.length];
    const picked = f.pickCompany(all, me, ids.filter((id) => id !== me).map((id) => ({ id })), now, random);
    if (!picked) continue;
    f.sawEachOther(all, me, picked.id, now);
    times[me]++;
    times[picked.id]++;
  }
  const counts = Object.values(times);
  assert.ok(Math.max(...counts) < 2 * Math.min(...counts), JSON.stringify(times));
});

test('everyone says hello to a newcomer once, and those already here do not greet each other', () => {
  const all = room('me', 'a', 'b');
  const later = NOW + DAY;
  assert.equal(f.nextHello(all, ['me', 'a', 'b'], later), null);
  assert.ok(f.arrive(all, 'new', later, 'me'));
  assert.ok(!f.arrive(all, 'new', later + 1, 'me'), 'only new the first time');
  const greeters = [];
  for (let hello; (hello = f.nextHello(all, ['me', 'a', 'b', 'new'], later)); ) {
    assert.equal(hello.to, 'new');
    assert.equal(hello.both, false);
    greeters.push(hello.from);
    f.chatted(all, hello.from, hello.to, later, { hello: true });
  }
  assert.deepEqual(greeters.sort(), ['a', 'b', 'me']);
});

test('two newcomers walk up to each other', () => {
  const all = room('me', 'a');
  f.arrive(all, 'new1', NOW + DAY, 'me');
  f.arrive(all, 'new2', NOW + DAY + HOUR, 'me');
  assert.equal(f.nextHello(all, ['new1', 'new2'], NOW + DAY + HOUR).both, true);
  assert.equal(f.nextHello(all, ['new1', 'new2'], NOW + 3 * DAY).both, false); // by now one isn't so new
});

test('joining a room, you are the new one', () => {
  const all = f.newFriendships();
  f.joined(all, 'me', NOW);
  for (const id of ['me', 'a', 'b']) f.arrive(all, id, NOW + 2000, 'me');
  assert.equal(f.nextHello(all, ['a', 'b'], NOW + 5000), null);
  assert.equal(f.nextHello(all, ['me', 'a'], NOW + 5000).to, 'me');
});

test('in a room you started, you and the first to join are both new', () => {
  const all = f.newFriendships();
  f.joined(all, 'me', NOW);
  f.arrive(all, 'friend', NOW + 10 * 60_000, 'me');
  assert.equal(f.nextHello(all, ['me', 'friend'], NOW + 11 * 60_000).both, true);
});

test('one you already introduced needs no hello', () => {
  const all = room('me');
  f.arrive(all, 'a', NOW, 'me');
  f.arrive(all, 'new', NOW + DAY, 'me');
  f.chatted(all, 'a', 'new', NOW + DAY);
  assert.equal(f.nextHello(all, ['a', 'new'], NOW + DAY), null);
});

test('a seat is beside the group, on screen, and on top of nobody', () => {
  const sitter = f.spanOf({ x: 500, left: false, laptop: true });
  const taken = [sitter];
  for (let i = 0; i < 5; i++) {
    const seat = f.seatBeside({ x: 300, laptop: i % 2 === 0 }, taken, taken, 1300);
    const span = f.spanOf({ ...seat, laptop: i % 2 === 0 });
    for (const [a, b] of taken) assert.ok(span[1] <= a || span[0] >= b, 'overlaps');
    assert.ok(span[0] >= 0 && span[1] <= 1300);
    taken.push(span);
    const groups = f.groupsOf(taken.map((s) => ({ span: s, depth: 0 })));
    assert.equal(groups.length, 1, 'they count as together');
  }
  assert.equal(f.seatBeside({ x: 100, laptop: true }, [[0, 190]], [[0, 190]], 200), null); // no room
});

test('alone, it sits where it is, turned whichever way there is room, or moves along', () => {
  const at = (x, left = false) => ({ x, left, laptop: true });
  assert.deepEqual(f.clearSeat(at(500), [], 1300), { x: 500, left: false });
  const onItsRight = f.spanOf(at(590));
  assert.deepEqual(f.clearSeat(at(500), [onItsRight], 1300), { x: 500, left: true });
  const both = [f.spanOf(at(590)), f.spanOf(at(430, true))];
  const seat = f.clearSeat(at(500), both, 1300);
  const [a, b] = f.spanOf({ ...seat, laptop: true });
  assert.ok(both.every(([c, d]) => b <= c || a >= d));
});

test('an AI agent is new the first time, and does not start the settling meant for friends', () => {
  const all = f.newFriendships();
  f.arrive(all, 'me', NOW, 'me');
  assert.ok(f.arrive(all, 'npc-claude', NOW, 'me', { npc: true }));
  assert.ok(!f.arrive(all, 'npc-claude', NOW + DAY, 'me', { npc: true }), 'only new the first time');
  assert.equal(all.settling.until, null);
  assert.deepEqual(f.nextHello(all, ['me', 'npc-claude'], NOW + 1000), { from: 'me', to: 'npc-claude', both: false });
});

test('of everyone, only your own dachi meets the agents, and they can become best friends', () => {
  const all = room('me', 'friend');
  const [me, friend, claude, coco] = [{ id: 'me' }, { id: 'friend' }, { id: 'npc-claude', npc: true }, { id: 'npc-coco', npc: true }];
  assert.ok(f.mayMeet(me, claude) && f.mayMeet(claude, me) && f.mayMeet(me, friend));
  assert.ok(!f.mayMeet(friend, claude) && !f.mayMeet(claude, coco));
  f.arrive(all, 'npc-claude', NOW, 'me', { npc: true });
  assert.equal(f.nextHello(all, ['friend', 'npc-claude'], NOW, Math.random, () => false), null);
  for (let day = 0; day < 8; day++) f.chatted(all, 'me', 'npc-claude', NOW + day * DAY);
  assert.equal(level(all, 'me', 'npc-claude', NOW + 8 * DAY), 2);
  assert.equal(f.nextHello(all, ['me', 'npc-claude'], NOW + 8 * DAY), null, 'they have met');
});

test('a good dream brings two closer, a bad one cools them, and neither ends a friendship', () => {
  const all = room('me', 'mika', 'juno');
  f.dreamtOf(all, 'me', 'mika', true, NOW);
  const first = warmth(all, 'me', 'mika', NOW);
  f.dreamtOf(all, 'me', 'mika', true, NOW);
  assert.ok(warmth(all, 'me', 'mika', NOW) > first && warmth(all, 'me', 'mika', NOW) < 2 * first);
  for (let i = 0; i < 20; i++) f.dreamtOf(all, 'me', 'mika', false, NOW);
  assert.equal(level(all, 'me', 'mika', NOW), 1); // friends stay friends
  f.dreamtOf(all, 'me', 'juno', false, NOW);
  assert.equal(warmth(all, 'me', 'juno', NOW), 0); // never below nothing
});
