const test = require('node:test');
const assert = require('node:assert/strict');
const l = require('../renderer/ledge');
const { edgeWatcher } = require('../edge');

const times = (from, to) => Array.from({ length: 101 }, (_, i) => from + ((to - from) * i) / 100);

test('hands stay planted on the ledge the whole way up', () => {
  for (const t of times(0.3, l.CLIMB_END)) {
    const row = l.ledgeRow(t);
    const arm = l.hoistArm(row);
    const angle = (arm.turn * Math.PI) / 180;
    const length = l.ARM_LENGTH * arm.stretch;
    assert.ok(Math.abs(arm.out + length * Math.cos(angle) - l.HAND_OUT) < 0.01, `hand slid sideways at ${t}s`);
    assert.ok(Math.abs(l.SHOULDER_ROW + length * Math.sin(angle) - (row - l.HAND_UP)) < 0.01, `hand left the ledge at ${t}s`);
  }
});

test('arms start out reaching up and end up pushing down', () => {
  assert.ok(l.hoistArm(l.LEDGE_PEEK).turn < -45);
  assert.ok(l.hoistArm(l.LEDGE_TOP).turn > 30);
});

test('starts out of sight, stops to peek, and moves without jumping', () => {
  assert.equal(l.ledgeRow(0), l.LEDGE_BELOW);
  assert.equal(l.ledgeRow(0.5), l.LEDGE_PEEK);
  assert.equal(l.ledgeRow(1.2), l.LEDGE_PEEK);
  assert.equal(l.ledgeRow(l.CLIMB_END), l.LEDGE_TOP);
  assert.equal(l.ledgeRow(99), l.LEDGE_TOP);
  for (let t = 0; t < 2.5; t += 0.001) assert.ok(Math.abs(l.ledgeRow(t + 0.001) - l.ledgeRow(t)) < 0.5, `jumps at ${t}s`);
});

const screen = { x: 0, y: 0, width: 1000, height: 800 };
const watch = (points) => {
  let at;
  const check = edgeWatcher({ cursor: () => at, bounds: () => screen });
  return points.map(([x, y]) => {
    at = { x, y };
    return check();
  });
};

test('the bottom edge calls them back once, after the mouse settles there', () => {
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 799], [500, 799]]), [false, false, true, false]);
});

test('a mouse already at the edge has to leave and come back', () => {
  assert.deepEqual(watch([[500, 799], [500, 799], [500, 799], [500, 700], [500, 799], [500, 799]]), [false, false, false, false, false, true]);
});

test('flying past, near misses and another display below do not count', () => {
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 400], [500, 790], [500, 790], [500, 900], [500, 900], [1200, 799], [1200, 799]]), Array(9).fill(false));
});
