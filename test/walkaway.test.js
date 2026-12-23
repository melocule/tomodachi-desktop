const test = require('node:test');
const assert = require('node:assert/strict');

const walkPromise = import('../phone/walkaway.js');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const steps = Array.from({ length: 101 }, (_, i) => i / 100);

// From the left edge, the middle and the right edge of a small phone, a phone and a computer.
const walks = [320, 393, 1400].flatMap((width) => {
  const [to, right] = [width / 2 - 40, width - 60];
  return [0, to, right].map((from) => ({ from, to, width }));
});

test('your dachi ends up in the middle, with the camera a whole screen away', async () => {
  const { walkAway, wayOut } = await walkPromise;
  for (const walk of walks) {
    const [start, end] = [walkAway(0, walk), walkAway(1, walk)];
    close(start.x, walk.from);
    close(start.camera, 0);
    close(end.x, walk.to);
    close(end.camera, wayOut(walk.from, walk.to) * walk.width);
  }
});

test('it stays on the screen, keeps going the same way, and sets off before the camera', async () => {
  const { walkAway, wayOut } = await walkPromise;
  for (const walk of walks) {
    const way = wayOut(walk.from, walk.to);
    let before = -Infinity;
    for (const t of steps) {
      const { x, camera } = walkAway(t, walk);
      assert.ok(x >= -1e-6 && x <= walk.width - 60 + 1e-6, `off the screen at ${t}: ${x}`);
      const gone = way * (x + camera); // across the field, not the screen
      assert.ok(gone >= before - 1e-6, `turned back at ${t}`);
      before = gone;
    }
    const early = walkAway(0.1, walk);
    close(early.camera, 0);
    assert.ok(way * (early.x - walk.from) > 0);
  }
});

test('sent either way from anywhere, it stays on the screen and never turns back', async () => {
  const { walkAway } = await walkPromise;
  for (const walk of walks) {
    for (const way of [1, -1]) {
      let before = -Infinity;
      for (const t of steps) {
        const { x, camera } = walkAway(t, { ...walk, way });
        assert.ok(x >= -1e-6 && x <= walk.width - 60 + 1e-6, `off the screen at ${t}: ${x}`);
        assert.ok(way * (x + camera) >= before - 1e-6, `turned back at ${t}`);
        before = way * (x + camera);
      }
      close(walkAway(1, { ...walk, way }).camera, way * walk.width);
    }
  }
});
