const test = require('node:test');
const assert = require('node:assert');

const clock = import('../phone/clock.js');

test('the clock reads like a lock screen, in the way of the phone\'s language', async () => {
  const { timeOfDay } = await clock;
  const at = (h, m, language) => timeOfDay(new Date(2026, 0, 5, h, m), language);
  assert.equal(at(9, 41, 'en-US'), '9:41');
  assert.equal(at(21, 41, 'en-US'), '9:41'); // no PM
  assert.equal(at(0, 5, 'en-US'), '12:05');
  assert.equal(at(21, 41, 'en-GB'), '21:41');
  assert.equal(at(0, 5, 'de-DE'), '00:05');
  assert.equal(at(21, 41, 'fi-FI'), '21:41'); // Finnish writes 21.41, but only a colon gets mowed
  assert.match(at(21, 41, 'ar-EG'), /^[0-9]+:41$/); // digits the font has
});

test('digits keep their places as the time counts', async () => {
  const { spread } = await clock;
  assert.deepEqual(spread('1:11'), spread('8:08'));
  const { middles, width } = spread('12:34');
  assert.deepEqual(middles, [...middles].sort((a, b) => a - b));
  assert.equal(middles[2], width / 2); // the colon is in the center
});
