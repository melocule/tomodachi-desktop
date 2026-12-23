// npm run pose: serves the pose customizer (renderer/pose.html) on this computer only, and
// lets its "Set pose" button save the poses into renderer/poses.js and restart the app.
//
// A web page can't write files or restart apps by itself, so this little server does it for the page.
// It listens on 127.0.0.1 only (nothing else on the network can reach it), and it only takes
// poses: a fixed set of numbers, which it writes into the file itself, so nothing it receives ever
// becomes code.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { exec, execFile } = require('node:child_process');

const PORT = Number(process.env.POSE_PORT) || 4789;
const ROOT = path.join(__dirname, '..');
const RENDERER = path.join(ROOT, 'renderer');
const POSE_FILE = path.join(RENDERER, 'poses.js');
const ORIGIN = `http://127.0.0.1:${PORT}`;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

// The poses' shape: which states, which parts each has, and which numbers each part has.
const STATES = ['standing', 'waving', 'walking', 'sitting', 'sleeping', 'thinking', 'distracted', 'disappointed', 'hopping', 'held'];
const FIELDS = {
  body: ['x', 'y', 'angle'],
  head: ['x', 'y', 'angle'],
  torso: ['x', 'y', 'angle'],
  armRight: ['x', 'y', 'angle'],
  armLeft: ['x', 'y', 'angle'],
  legRight: ['x', 'y', 'angle'],
  legLeft: ['x', 'y', 'angle'],
  eyes: ['x', 'y', 'spacing', 'angle', 'curve'],
  tag: ['x', 'y'],
};

const round = (n) => Math.round(n * 100) / 100;

// The poses as the source of POSES, or an error message if they aren't poses.
function posesSource(poses) {
  if (!poses || typeof poses !== 'object') return { error: 'not poses' };
  // A state this helper doesn't know would be silently left out of poses.js (say, a customizer page
  // newer than a helper still running from before), so refuse it instead.
  const unknown = Object.keys(poses).find((state) => !STATES.includes(state));
  if (unknown) return { error: `unknown state "${unknown}": restart npm run pose` };
  const blocks = [];
  for (const state of STATES) {
    const lines = [];
    for (const [part, fields] of Object.entries(FIELDS)) {
      const values = [];
      for (const field of fields) {
        const n = poses[state]?.[part]?.[field];
        if (typeof n !== 'number' || !Number.isFinite(n) || Math.abs(n) > 1000) {
          return { error: `${state}.${part}.${field} isn't a number` };
        }
        values.push(`${field}: ${round(n)}`);
      }
      lines.push(`    ${part}: { ${values.join(', ')} },`);
    }
    blocks.push(`  ${state}: {\n${lines.join('\n')}\n  },`);
  }
  return { source: `const POSES = {\n${blocks.join('\n')}\n};` };
}

// Swap the POSES object in poses.js, keeping everything around it (comments, code).
function savePoses(source) {
  const text = fs.readFileSync(POSE_FILE, 'utf8');
  const pattern = /const POSES = \{[\s\S]*?\n\};/;
  if (!pattern.test(text)) throw new Error("couldn't find POSES in poses.js");
  fs.writeFileSync(POSE_FILE, text.replace(pattern, source));
}

// The same as running `npm run stop` then `npm start` in the project folder.
function restartApp() {
  return new Promise((resolve, reject) => {
    exec('npm run stop && npm start', { cwd: ROOT }, (err) => (err ? reject(err) : resolve()));
  });
}

function send(res, status, body, type = 'application/json') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, ORIGIN);

  if (url.pathname === '/set-pose') {
    // Only the customizer itself may ask: a page on another site would send a different Origin
    // (and, with a JSON body, the browser asks this server first and gets no permission).
    if (req.method !== 'POST') return send(res, 405, { error: 'use POST' });
    if (req.headers.origin !== ORIGIN) return send(res, 403, { error: 'not from the customizer' });
    if (!String(req.headers['content-type']).startsWith('application/json')) {
      return send(res, 415, { error: 'send JSON' });
    }
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 10000) req.destroy();
    });
    req.on('end', async () => {
      let pose;
      try {
        pose = JSON.parse(body);
      } catch {
        return send(res, 400, { error: 'not JSON' });
      }
      const { source, error } = posesSource(pose);
      if (error) return send(res, 400, { error });
      try {
        savePoses(source);
        await restartApp();
        send(res, 200, { ok: true });
      } catch (err) {
        send(res, 500, { error: err.message });
      }
    });
    return;
  }

  // Everything else: files from renderer/ (the customizer and the app code it draws with).
  if (req.method !== 'GET') return send(res, 405, { error: 'use GET' });
  const file = path.join(RENDERER, path.normalize(decodeURIComponent(url.pathname)));
  if (!file.startsWith(RENDERER + path.sep)) return send(res, 404, 'not found', 'text/plain');
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`Port ${PORT} is busy: the customizer may already be running at ${ORIGIN}/pose.html`);
    execFile('open', [`${ORIGIN}/pose.html`]);
  } else {
    console.error(err);
  }
});

// (Not when a test loads this file.)
if (require.main === module) {
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Pose customizer: ${ORIGIN}/pose.html  (Ctrl+C to stop)`);
    if (!process.env.POSE_NO_OPEN) execFile('open', [`${ORIGIN}/pose.html`]);
  });
}

module.exports = { posesSource };
