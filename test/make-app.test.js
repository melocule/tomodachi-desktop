// What goes in the download (scripts/make-app.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { goesIn, FILES, DMG } = require('../scripts/make-app');

test('nothing private goes in, .env above all', () => {
  for (const file of ['/.env', '/.env.local', '/renderer/.env', '/.git', '/.git/config', '/tomodachi.log', '/scripts/make-app.js', '/test', '/docs/x.md', '/dist', '/notes.txt']) {
    assert.equal(goesIn(file), false, file);
  }
});

test('everything the app loads does go in', () => {
  const root = path.join(__dirname, '..');
  const seen = new Set();
  const follow = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, name] of fs.readFileSync(path.join(root, file), 'utf8').matchAll(/require\('\.\/([^']+)'\)/g)) follow(`${name.replace(/\.js$/, '')}.js`);
  };
  follow('main.js');
  assert.ok(seen.size > 5);
  for (const file of seen) assert.ok(FILES.has(file), `${file} is missing from FILES`);
  for (const file of ['', '/preload.js', '/package.json', '/renderer', '/renderer/index.html', '/node_modules/qrcode-generator/dist/qrcode.js']) assert.equal(goesIn(file), true, file);
});

test('the website links to the file this makes', async () => {
  const { DOWNLOAD } = await import('../phone/desktop.js');
  assert.ok(DOWNLOAD.endsWith(`/releases/latest/download/${DMG}`));
});
