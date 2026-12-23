const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

// A dachi's parts are drawn separately, so a badly placed one can leave a hole in the line around it. This
// draws every pose in poses.js at several moments of its animation, and falling asleep and waking up every
// 25 ms, then looks for body color right next to the background, with no line between them.
test('the line around a dachi has no gaps, in any pose or on the way there', { timeout: 60_000 }, () => {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const { stdout, stderr } = spawnSync(require('electron'), [path.join(__dirname, 'outline/main.js')], { encoding: 'utf8', env, timeout: 50_000 });
  const result = stdout.match(/^RESULT(.*)$/m);
  assert.ok(result, `it couldn't draw them: ${stderr}`);
  const { wanted, seen, gaps } = JSON.parse(result[1]);
  assert.ok(wanted > 200);
  assert.equal(seen, wanted, 'some were not drawn');
  assert.deepEqual(gaps, {});
});
