const test = require('node:test');
const assert = require('node:assert/strict');
const { PALETTE, bodyColor } = require('../renderer/colors.js');

test('a color you picked is the one everyone sees', () => {
  for (const color of PALETTE) {
    assert.equal(bodyColor('mika', color), color);
    assert.equal(bodyColor('mika', color.toUpperCase()), color);
  }
});

test('with no color picked, a name always gets the same palette color', () => {
  assert.ok(PALETTE.includes(bodyColor('mika', undefined)));
  assert.equal(bodyColor('mika', undefined), bodyColor('mika', '#e8442e'));
});

test('anything else a friend\'s app sends is swapped for a palette color', () => {
  for (const color of ['red', 'url(https://example.com/x)', {}, 7, null]) assert.ok(PALETTE.includes(bodyColor('mika', color)));
});
