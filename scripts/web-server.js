// npm run web: shows the website (the landing page and the phone page) from your own files, and reloads
// it by itself whenever you save one. Only this computer can open it, and it serves only the website's
// own files, never the rest of the folder (.env, say).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');

const PORT = Number(process.env.WEB_PORT) || 4790;
const SITE = ['index.html', 'phone', 'renderer']; // what the website is made of
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
};

// Added to every page: keeps a line open to this server, and reloads when it says so. (Or when the
// server comes back after a restart, since files may have changed meanwhile.)
const RELOADER = `if (window === top) {
  let lost = false;
  const news = new EventSource('/__changes');
  news.onmessage = () => location.reload();
  news.onerror = () => (lost = true);
  news.onopen = () => lost && location.reload();
}`;

// The page as it is in the file, plus the reloader. The phone page's security policy only lets it talk to
// https servers, so this copy may also talk to this one.
const withReloader = (html) =>
  html
    .replace(/connect-src /, "connect-src 'self' ")
    .replace(/<head>/i, '<head><script src="/__reload.js"></script>');

function webServer(root) {
  const open = new Set(); // the pages to tell
  let soon = null;
  const changed = () => {
    clearTimeout(soon); // one save can cause several events
    soon = setTimeout(() => open.forEach((page) => page.write('data: changed\n\n')), 100);
  };
  const watchers = SITE.map((name) => path.join(root, name))
    .filter((file) => fs.existsSync(file))
    .map((file) => fs.watch(file, { recursive: fs.statSync(file).isDirectory() }, changed));

  const server = http.createServer((req, res) => {
    const send = (status, type, body) => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(body);
    };
    let name;
    try {
      name = path.posix.normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    } catch {
      return send(400, 'text/plain', 'bad address');
    }
    if (name === '/__reload.js') return send(200, TYPES['.js'], RELOADER);
    if (name === '/__changes') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
      res.write('retry: 500\n\n');
      open.add(res);
      return req.on('close', () => open.delete(res));
    }
    if (name === '/phone') {
      res.writeHead(302, { Location: '/phone/' });
      return res.end();
    }
    if (name.endsWith('/')) name += 'index.html';
    const parts = name.split('/').slice(1);
    if (!SITE.includes(parts[0]) || parts.some((part) => part.startsWith('.'))) return send(404, 'text/plain', 'not found');
    fs.readFile(path.join(root, ...parts), (err, data) => {
      if (err) return send(404, 'text/plain', 'not found');
      const ext = path.extname(name);
      send(200, TYPES[ext] || 'application/octet-stream', ext === '.html' ? withReloader(data.toString()) : data);
    });
  });
  server.on('close', () => {
    clearTimeout(soon);
    watchers.forEach((watcher) => watcher.close());
  });
  return server;
}

if (require.main === module) {
  const address = `http://127.0.0.1:${PORT}`;
  const show = () => !process.env.WEB_NO_OPEN && execFile('open', [`${address}/phone/?demo=1`]);
  webServer(path.join(__dirname, '..'))
    .on('error', (err) => {
      if (err.code !== 'EADDRINUSE') throw err;
      console.log(`Port ${PORT} is busy: the website may already be running at ${address}`);
      show();
      process.exit();
    })
    .listen(PORT, '127.0.0.1', () => {
      console.log(`Landing page: ${address}\nPhone page:   ${address}/phone/?demo=1\nSaving a file reloads them. Ctrl+C to stop.`);
      show();
    });
}

module.exports = { webServer };
