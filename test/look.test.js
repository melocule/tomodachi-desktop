const test = require('node:test');
const assert = require('node:assert/strict');
const { lookSpot } = require('../renderer/look.js');

const screen = { width: 1000, height: 700 };
const head = (left, top) => ({ left, right: left + 50, top, bottom: top + 50 });
const camera = { width: 240, height: 300 };
const colors = { width: 200, height: 50 };

test('the camera opens right above the head, centered on it', () => {
  assert.deepEqual(lookSpot('face', { box: head(475, 600), size: camera, screen }), { left: 380, top: 292 });
});

test('near the side of the screen the camera stays fully on it', () => {
  assert.equal(lookSpot('face', { box: head(0, 600), size: camera, screen }).left, 8);
  assert.equal(lookSpot('face', { box: head(950, 600), size: camera, screen }).left, 752);
});

test('with no room above the head, the camera goes beside it instead of over it', () => {
  const { left, top } = lookSpot('face', { box: head(475, 100), size: camera, screen });
  assert.ok(left + camera.width <= 475 || left >= 525);
  assert.ok(top >= 8);
});

test('colors open behind the back, away from the laptop, unless there is no room there', () => {
  const at = (left, facingLeft) => lookSpot('body', { box: head(left, 640), size: colors, screen, facingLeft }).left;
  assert.equal(at(475, false), 267); // facing right: on the left
  assert.equal(at(475, true), 533); // facing left: on the right
  assert.equal(at(20, false), 78); // no room on the left
  assert.equal(at(940, true), 732); // no room on the right
});
