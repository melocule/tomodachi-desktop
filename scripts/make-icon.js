// Draws the app's icon, build/icon.icns: a dachi's face on a tea green tile. Only needed again if the dachi's face changes.
//   npm run icon
const { app, BrowserWindow } = require('electron');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const page = (file) => `file://${path.join(root, 'renderer', file)}`;
// Apple's grid: the tile is 824 of the 1024 px, and the rest is left clear.
const html = `<meta charset="utf-8"><link rel="stylesheet" href="${page('style.css')}"><style>
  html, body { margin: 0; background: transparent; overflow: hidden; }
  .tile { position: absolute; inset: 100px; border-radius: 185px; background: #d0f0c0; overflow: hidden; --c: #fff3a8; --line: #363333; }
  .tile svg { position: absolute; left: 112px; top: 112px; width: 600px; height: 600px; overflow: visible; }
</style><div class="tile"></div>
__SCRIPTS__<script>document.querySelector('.tile').append(headSvg());</script>`;

app.whenReady().then(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-icon-'));
  // The same scripts as the app itself, in the same order, without the one that starts it.
  const scripts = [...fs.readFileSync(path.join(root, 'renderer', 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(([, src]) => src).filter((src) => src !== 'app.js');
  const file = path.join(temp, 'icon.html');
  fs.writeFileSync(file, html.replace('__SCRIPTS__', `${scripts.map((src) => `<script src="${page(src)}"></script>`).join('')}`));
  const win = new BrowserWindow({ show: false, width: 1024, height: 1024, useContentSize: true, transparent: true, frame: false, enableLargerThanScreen: true, webPreferences: { offscreen: true } });
  await win.loadFile(file);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const picture = (await win.webContents.capturePage()).resize({ width: 1024, height: 1024, quality: 'best' });
  const set = path.join(temp, 'icon.iconset');
  fs.mkdirSync(set);
  for (const size of [16, 32, 128, 256, 512]) {
    fs.writeFileSync(path.join(set, `icon_${size}x${size}.png`), picture.resize({ width: size, height: size, quality: 'best' }).toPNG());
    fs.writeFileSync(path.join(set, `icon_${size}x${size}@2x.png`), picture.resize({ width: size * 2, height: size * 2, quality: 'best' }).toPNG());
  }
  fs.mkdirSync(path.join(root, 'build'), { recursive: true });
  execFileSync('iconutil', ['-c', 'icns', set, '-o', path.join(root, 'build', 'icon.icns')]);
  fs.rmSync(temp, { recursive: true });
  app.quit();
});
