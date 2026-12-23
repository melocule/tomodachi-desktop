const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { posesSource } = require('../scripts/pose-server.js');

// poses.js is a page script, so run it with just enough of a page.
const page = { document: { createElement: () => ({}), head: { appendChild() {} } } };
const read = (source) => vm.runInNewContext(`${source}\nJSON.stringify(POSES)`, { ...page });

test('Set pose can save every pose the app has, unchanged', () => {
  const poses = JSON.parse(read(fs.readFileSync(path.join(__dirname, '../renderer/poses.js'), 'utf8')));
  const { source, error } = posesSource(poses);
  assert.equal(error, undefined);
  assert.deepEqual(JSON.parse(read(source)), poses);
});
