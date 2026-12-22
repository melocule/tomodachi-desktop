// npm run web (scripts/web-server.js), on a made-up copy of the website.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { webServer } = require('../scripts/web-server');

async function start(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-web-'));
  for (const dir of ['phone', 'renderer/fonts']) fs.mkdirSync(path.join(root, dir), { recursive: true });
  const write = (name, text) => fs.writeFileSync(path.join(root, name), text);
  write('index.html', '<html><head></head>landing</html>');
  write('phone/index.html', `<head><meta content="connect-src https: wss:"></head>phone`);
  write('renderer/ui.css', 'body {}');
  write('renderer/fonts/a.woff2', 'font');
  write('.env', 'SECRET=1');
  write('main.js', 'desktop only');
  write('phone/.hidden', 'hidden');
  const server = webServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
    fs.rmSync(root, { recursive: true });
  });
  return { write, address: `http://127.0.0.1:${server.address().port}` };
}

test('serves the website, with the reloader in its pages', async (t) => {
  const { address } = await start(t);
  for (const [page, text] of [['/', 'landing'], ['/phone/', 'phone'], ['/phone', 'phone']]) {
    const html = await (await fetch(address + page)).text();
    assert.ok(html.includes(text) && html.includes('/__reload.js'), page);
  }
  assert.match(await (await fetch(`${address}/phone/`)).text(), /connect-src 'self' https: wss:/);
  assert.equal((await fetch(`${address}/renderer/fonts/a.woff2`)).headers.get('content-type'), 'font/woff2');
});

test('nothing outside the website can be opened, .env above all', async (t) => {
  const { address } = await start(t);
  for (const bad of ['/.env', '/main.js', '/phone/..%2f.env', '/phone/%2e%2e/.env', '/phone/..%2fmain.js', '/phone/.hidden']) {
    assert.equal((await fetch(address + bad)).status, 404, bad);
  }
});

test('saving a file tells open pages to reload', async (t) => {
  const { address, write } = await start(t);
  const news = (await fetch(`${address}/__changes`)).body.getReader();
  await news.read(); // the greeting
  await new Promise((resolve) => setTimeout(resolve, 300)); // macOS takes a moment to start watching
  write('renderer/ui.css', 'body { color: red }');
  const { value } = await news.read();
  assert.match(new TextDecoder().decode(value), /changed/);
});
