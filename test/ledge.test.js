const test = require('node:test');
const assert = require('node:assert/strict');
const l = require('../renderer/ledge');
const { edgeWatcher, overlayArea } = require('../edge');

const times = (from, to) => Array.from({ length: 101 }, (_, i) => from + ((to - from) * i) / 100);

test('hands stay planted on the ledge the whole way up', () => {
  for (const t of times(l.PEEK_UP, l.CLIMB_END)) {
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

const none = null;
test('arriving at the bottom edge and settling there is news once', () => {
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 799], [500, 799]]), [none, none, true, none]);
});

test('coming up a little to click a dachi is not leaving, but moving away is', () => {
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 799], [300, 720], [300, 600], [300, 600]]), [none, none, true, none, false, none]);
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 799], [1200, 799]]), [none, none, true, false]); // sideways, to another display
});

test('a mouse already at the edge has to leave and come back', () => {
  assert.deepEqual(watch([[500, 799], [500, 799], [500, 799], [500, 700], [500, 799], [500, 799]]), [none, none, none, none, none, true]);
});

test('flying past, near misses and another display below do not count', () => {
  assert.deepEqual(watch([[500, 400], [500, 799], [500, 400], [500, 790], [500, 790], [500, 900], [500, 900], [1200, 799], [1200, 799]]), Array(9).fill(none));
});

test('the overlay reaches the edge with the Dock hidden, and stands on it when it shows', () => {
  const bounds = { x: 0, y: 0, width: 1440, height: 900 };
  const area = (y, height) => overlayArea({ bounds, workArea: { x: 0, y, width: 1440, height } });
  assert.deepEqual(area(25, 871), { x: 0, y: 25, width: 1440, height: 875 }); // 4px kept for a hidden Dock
  assert.deepEqual(area(25, 875), { x: 0, y: 25, width: 1440, height: 875 });
  assert.deepEqual(area(25, 805), { x: 0, y: 25, width: 1440, height: 805 }); // a Dock 70px high
});
