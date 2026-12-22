const test = require('node:test');
const assert = require('node:assert/strict');
const { stepToward, fleeTo, runSpeed, fly, SKIP_MIN } = require('../renderer/floor');

test('walking goes straight toward the spot, no faster on a diagonal, and stops on it', () => {
  const step = stepToward({ x: 0, depth: 0 }, { x: 30, depth: 40 }, 10);
  assert.ok(Math.abs(step.x - 6) < 1e-9 && Math.abs(step.depth - 8) < 1e-9); // 10px along a 3-4-5 line
  assert.equal(step.arrived, false);
  assert.deepEqual(stepToward({ x: 29, depth: 39 }, { x: 30, depth: 40 }, 10), { x: 30, depth: 40, arrived: true });
});

test('poked, it runs away from the pointer, or the other way when there is no room', () => {
  const screen = { left: 0, right: 1000 };
  assert.equal(fleeTo(500, 490, 150, screen), 650); // poked on its left side: off to the right
  assert.equal(fleeTo(500, 510, 150, screen), 350);
  assert.equal(fleeTo(950, 940, 150, screen), 800, 'no room on the right');
  assert.equal(fleeTo(20, 30, 150, screen), 170, 'no room on the left');
  assert.equal(fleeTo(40, 30, 150, { left: 0, right: 100 }), 100, 'room for it nowhere: as far as it can');
});

test('a run slows evenly into a walk, never speeding up or jumping', () => {
  const pace = { run: 140, walk: 34, slowing: 50, walking: 50 };
  assert.equal(runSpeed(250, pace), 140);
  assert.equal(runSpeed(100, pace), 140, 'flat out until it starts slowing');
  assert.equal(runSpeed(50, pace), 34, 'walking by the last stretch');
  assert.equal(runSpeed(0, pace), 34, 'and it never stops short of its spot');
  let left = 250;
  const speeds = [];
  while (left > 0) {
    speeds.push(runSpeed(left, pace));
    left -= speeds.at(-1) / 60;
  }
  const drops = speeds.slice(1).map((v, i) => speeds[i] - v);
  assert.ok(drops.every((d) => d >= -1e-9 && d < 5), `each frame a little slower at most (${Math.max(...drops)})`);
});

const fling = (s, bounds, seconds = 3) => {
  const path = [s];
  for (let t = 0; t < seconds && !s.landed; t += 1 / 60) path.push((s = fly(s, 1 / 60, bounds)));
  return path;
};
const phone = { left: 0, right: 300, near: 0, far: 600 };

test('a dachi thrown up the floor slides up it, skips once, then stops on the floor', () => {
  const path = fling({ x: 100, depth: 100, lift: 14, vx: 0, vd: 300, vy: 0, skipped: false }, phone);
  const end = path.at(-1);
  assert.ok(end.landed && end.lift === 0, 'it lands');
  assert.ok(end.depth > 150, `it slid up the floor (ended at ${end.depth})`);
  assert.equal(end.x, 100, 'and not sideways');
  const touchdowns = path.filter((s, i) => i && s.lift === 0 && path[i - 1].lift > 0);
  assert.equal(touchdowns.length, 2, 'down, one skip, down again');
});

test('a dachi thrown at the edge of the floor stops there', () => {
  const end = fling({ x: 100, depth: 590, lift: 14, vx: -400, vd: 400, vy: 0, skipped: false }, phone).at(-1);
  assert.ok(end.landed);
  assert.equal(end.depth, 600);
  assert.ok(end.x >= 0);
});

test('dropped without a throw, it just lands, no skip', () => {
  const path = fling({ x: 50, depth: 50, lift: 14, vx: 0, vd: SKIP_MIN / 2, vy: 0, skipped: false }, phone);
  assert.ok(path.at(-1).landed);
  assert.equal(path.filter((s) => s.lift === 0).length, 1);
});

test('on the desktop the floor is a line: a throw never leaves it', () => {
  const line = { left: 0, right: 1000, near: 0, far: 0 };
  const path = fling({ x: 500, depth: 0, lift: 80, vx: 300, vd: 0, vy: -200, skipped: false }, line);
  assert.ok(path.every((s) => s.depth === 0));
  assert.ok(path.at(-1).landed && path.at(-1).x > 500);
});
