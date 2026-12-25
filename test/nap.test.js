const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { NAPS, napMoment, napPose, bedAt, bedFor } = require('../renderer/nap');

// poses.js is a page script, so run it with just enough of a page.
const page = { document: { createElement: () => ({}), head: { appendChild() {} } } };
const file = fs.readFileSync(path.join(__dirname, '../renderer/poses.js'), 'utf8');
const { POSES, POSE_PARTS } = JSON.parse(vm.runInNewContext(`${file}\nJSON.stringify({ POSES, POSE_PARTS })`, page));

const at = (move, t, asleep = POSES.sleeping) => napPose(napMoment(move, t), asleep, POSE_PARTS);
function same(pose, wanted) {
  for (const [part, { x, y, angle }] of Object.entries(pose)) {
    for (const [name, value] of Object.entries({ x, y, angle })) {
      assert.ok(Math.abs(value - wanted[part][name]) < 0.01, `${part} ${name}: ${value}, not ${wanted[part][name]}`);
    }
  }
}

test('falling asleep starts standing and ends in the sleeping pose', () => {
  same(at('doze', 0), POSES.standing);
  same(at('doze', NAPS.doze.ms), POSES.sleeping);
});

test('waking up goes from the sleeping pose to standing', () => {
  same(at('rouse', 0), POSES.sleeping);
  same(at('rouse', NAPS.rouse.ms), POSES.standing);
});

test('it still ends there if the sleeping pose is changed in the pose editor', () => {
  const edited = structuredClone(POSES.sleeping);
  Object.assign(edited.body, { x: 3, y: -8, angle: -80 });
  Object.assign(edited.head, { x: 4, y: 0, angle: 12 });
  same(at('doze', NAPS.doze.ms, edited), edited);
  same(at('rouse', 0, edited), edited);
});

// In steps of 1 ms, so even the fastest part of the fall only moves a little.
test('nothing teleports partway through', () => {
  for (const move of Object.keys(NAPS)) {
    for (let t = 0; t < NAPS[move].ms; t++) {
      const [a, b] = [at(move, t).body, at(move, t + 1).body];
      assert.ok(Math.abs(a.y - b.y) < 0.6 && Math.abs(a.angle - b.angle) < 1, `${move} jumps at ${t} ms`);
    }
  }
});

test('asleep, it is not in a cocoon: its legs stick out, and it lies on the ground', () => {
  const { torso, legLeft, legRight, body, head } = POSES.sleeping;
  for (const leg of [legLeft, legRight]) assert.ok(66 + leg.y > 58.5 + torso.y + 6, 'a leg is tucked in');
  // Turned on its side, how far to the left (x) a part reaches is how far down it reaches.
  assert.equal(body.angle, -90);
  const lowest = 66 + 25 - (25 - 18 + head.x) + body.y;
  // A little over: it breathes, and any lower the edge of the screen would shave its outline.
  assert.ok(66 - lowest > 0.8 && 66 - lowest < 1.6, `its head is at ${lowest}, the ground at 66`);
});

// Standing, each leg's outer edge runs on from the torso's bottom corner (15 or 35, 58.5: see guys.js).
// How far the leg's edge is from that corner, and how much it turns there, in a pose.
function hip({ torso, legLeft, legRight }, side) {
  const [leg, edge, pivot, out] = side === 'left' ? [legLeft, 15, 19.5, -1] : [legRight, 35, 30.5, 1];
  const turn = ((leg.angle - torso.angle) * Math.PI) / 180;
  // Along the edge from the leg's pivot (y 52) to the height of the corner.
  const down = (58.5 + torso.y - 52 - leg.y - out * 4.5 * Math.sin(turn)) / Math.cos(turn);
  const x = pivot + leg.x + out * 4.5 * Math.cos(turn) - down * Math.sin(turn);
  return { step: Math.abs(x - edge - torso.x), turn: Math.abs(leg.angle - torso.angle) };
}
test('each leg runs smoothly on from the body, in every pose and while lying down or getting up', () => {
  const poses = Object.entries(POSES);
  for (const move of Object.keys(NAPS)) for (let t = 0; t <= NAPS[move].ms; t += 25) poses.push([`${move} at ${t} ms`, at(move, t)]);
  for (const [name, pose] of poses) {
    for (const side of ['left', 'right']) {
      const { step, turn } = hip(pose, side);
      assert.ok(step < 0.2 && turn < 3, `${name}: the ${side} leg is ${step.toFixed(1)} off and turned ${turn.toFixed(0)} degrees`);
    }
  }
});

const WIDTH = 1200;
const overlap = (a, b) => Math.min(bedAt(a)[1], bedAt(b)[1]) - Math.max(bedAt(a)[0], bedAt(b)[0]);

test('with room around it, it sleeps right where it is', () => {
  const me = { x: 500, depth: 0, left: false };
  assert.deepEqual(bedFor(me, [], WIDTH), { x: 500, left: false });
  assert.deepEqual(bedFor(me, [{ x: 800, depth: 0, left: false }], WIDTH), { x: 500, left: false });
  // On the phone's floor, one further up the screen isn't in the way.
  assert.deepEqual(bedFor(me, [{ x: 500, depth: 90, left: false }], WIDTH), { x: 500, left: false });
});

test('a crowd going to bed in the same place all find their own spot, on the screen', () => {
  const asleep = [];
  for (let i = 0; i < 10; i++) {
    const me = { x: 20 + i * 5, depth: 0, left: i % 2 === 1 };
    const bed = { ...bedFor(me, asleep, WIDTH), depth: 0 };
    for (const other of asleep) assert.ok(overlap(bed, other) <= 0, `number ${i} lies on another`);
    if (bed.x !== me.x) {
      assert.equal(bed.left, bed.x < me.x, 'it faces the way it walked');
      assert.ok(bedAt(bed)[0] >= 0 && bedAt(bed)[1] <= WIDTH, `number ${i} hangs off the screen`);
    }
    asleep.push(bed);
  }
});

test('it picks the nearest free spot', () => {
  const bed = bedFor({ x: 500, depth: 0, left: false }, [{ x: 480, depth: 0, left: false }], WIDTH);
  assert.ok(Math.abs(bed.x - 500) < 100, `went all the way to ${bed.x}`);
});

test('with no room left, it just sleeps where it is', () => {
  const others = [0, 60, 120, 180].map((x) => ({ x, depth: 0, left: false }));
  assert.deepEqual(bedFor({ x: 90, depth: 0, left: false }, others, 200), { x: 90, left: false });
});
