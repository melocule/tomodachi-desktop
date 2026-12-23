const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { NAPS, napMoment, napPose } = require('../renderer/nap');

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
