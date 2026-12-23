const test = require('node:test');
const assert = require('node:assert');

const timer = import('../phone/timer.js');

test('the focus timer reads like a clock, in hours and minutes', async () => {
  const { focusTime } = await timer;
  const at = (h, m, s = 0) => focusTime(((h * 60 + m) * 60 + s) * 1000);
  assert.equal(at(0, 0), '0:00');
  assert.equal(at(0, 0, 59), '0:00'); // a minute only counts once it's over
  assert.equal(at(0, 7), '0:07');
  assert.equal(at(0, 59, 59), '0:59');
  assert.equal(at(1, 0), '1:00');
  assert.equal(at(12, 34), '12:34');
  assert.equal(focusTime(-5000), '0:00'); // the phone's clock was set back
});

test('digits keep their places as the time counts', async () => {
  const { spread } = await timer;
  assert.deepEqual(spread('1:11'), spread('8:08'));
  const { middles, width } = spread('12:34');
  assert.deepEqual(middles, [...middles].sort((a, b) => a - b));
  assert.equal(middles[2], width / 2); // the colon is in the center
});
