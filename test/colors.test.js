const test = require('node:test');
const assert = require('node:assert/strict');
const { PALETTE, bodyColor, parseHex, pickedColor, isDark } = require('../renderer/colors.js');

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

test('a color you mixed is shown as is, and older apps get the nearest one they know', () => {
  const { color, custom } = pickedColor('#fcba03');
  assert.equal(bodyColor('mika', color, custom), '#fcba03');
  assert.ok(PALETTE.includes(bodyColor('mika', color))); // what an older app works out
  assert.equal(pickedColor('#ffb0c8').color, '#fbb4c7'); // a pink stays pink there
  assert.deepEqual(pickedColor(PALETTE[2]), { color: PALETTE[2], custom: '' });
});

test('hex codes work however people write them', () => {
  for (const text of ['#fcba03', 'FCBA03', ' #FcBa03\n']) assert.equal(parseHex(text), '#fcba03');
  assert.equal(parseHex('#fb0'), '#ffbb00');
});

test('anything that is not a hex code is refused, from a friend too', () => {
  for (const text of ['', '#', '#fcba0', '#fcba033', 'red', '#ggg', 'url(x)', '#fff;background:red', null, 7, {}]) {
    assert.equal(parseHex(text), '');
    assert.ok(PALETTE.includes(bodyColor('mika', '', text)));
  }
});

test('the plus sign turns light on dark colors', () => {
  assert.ok(isDark('#202020') && isDark('#0000ff'));
  assert.ok(PALETTE.every((color) => !isDark(color)));
});
