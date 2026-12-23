const test = require('node:test');
const assert = require('node:assert/strict');

const gardenPromise = import('../phone/garden.js');
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const five = { seed: 123456789, grown: 5, lost: 0, seenAt: 0 };
const here = { kind: 'phone' };
const away = { kind: 'distracted' };

test('the field starts bare, and every 30 minutes earns a flower', async () => {
  const { newFlowers, standing, earned, grow } = await gardenPromise;
  assert.equal(standing(newFlowers(0), 0).length, 0);
  assert.deepEqual([0, 30 * MIN - 1, 30 * MIN, 61 * MIN].map(earned), [0, 0, 1, 2]);
  assert.equal(standing(grow(newFlowers(0)), 0).length, 1);
});

test('every 24 hours away costs a flower, oldest first, and never more than you have', async () => {
  const { standing } = await gardenPromise;
  const left = (now) => standing(five, now).length;
  assert.deepEqual([DAY - 1, DAY, 3 * DAY, 90 * DAY].map(left), [5, 4, 2, 0]);
  assert.deepEqual(standing(five, DAY), standing(five, 0).slice(1)); // the rest stay put
});

test('a visit settles the loss, and the next 24 hours count from then', async () => {
  const { visit, standing, grow } = await gardenPromise;
  const back = visit(five, 2 * DAY + 5 * HOUR);
  assert.equal(standing(back, back.seenAt).length, 3);
  assert.equal(standing(back, back.seenAt + 23 * HOUR).length, 3);
  assert.equal(visit(back, back.seenAt).lost, back.lost); // coming back twice doesn't charge twice
  const bare = visit(five, 90 * DAY); // no debt: the next flower counts
  assert.equal(standing(grow(bare), bare.seenAt).length, 1);
});

test("friends' flowers stay when they leave the room, wilt with time, and go when they leave the group", async () => {
  const { remember, standing } = await gardenPromise;
  let garden = remember({}, [['m', { name: 'mika', activity: here, flowers: five }]], 10 * DAY);
  assert.equal(garden.m.flowers.seenAt, 10 * DAY); // they're here, whenever their message was sent
  garden = remember(garden, [['m', { name: 'mika', activity: away, flowers: five }]], 11 * DAY);
  assert.equal(standing(garden.m.flowers, 11 * DAY).length, 4); // distracted for a day
  garden = remember(garden, [], 12 * DAY);
  assert.equal(standing(garden.m.flowers, 12 * DAY).length, 3); // not even in the room
  assert.deepEqual(remember(garden, [], 15 * DAY), {});
  assert.deepEqual(remember(garden, [['m', { activity: { kind: 'bye' } }]], 12 * DAY), {});
});

test("a message that isn't about flowers changes nothing", async () => {
  const { remember } = await gardenPromise;
  const odd = [null, {}, { activity: here }, { activity: here, flowers: { ...five, grown: 'lots' } }, { activity: here, flowers: { ...five, lost: 6 } }];
  assert.deepEqual(remember({}, odd.map((f, i) => [`x${i}`, f]), 0), {});
});

test('flowers are in the same spots on every phone, on the field and apart', async () => {
  const { standing } = await gardenPromise;
  const spots = standing({ ...five, grown: 40 }, 0);
  assert.deepEqual(spots, standing({ ...five, grown: 40, seenAt: 1 }, 1));
  for (const { x, y } of spots) assert.ok(x >= 0 && x < 1 && y >= 0 && y < 1);
  for (const a of spots) for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.05);
  assert.equal(standing({ ...five, grown: 1e9 }, 0).length, 300); // a silly number doesn't freeze the page
});
