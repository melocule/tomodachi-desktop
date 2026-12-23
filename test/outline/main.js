// Run by outline.test.js, in Electron: draws page.html out of sight and prints, as JSON, how many dachi it
// looked at and where a body touches the background. SHOT=file.png saves the picture too.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-outline-')));
app.dock?.hide();
const LINE = 2.2 * 1.35; // px: how thick the line around a body is (.outline and .guy in style.css)
const ENOUGH = 0.7; // the share of that there has to be everywhere (a landing squashes them, lines and all)

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false, width: 3200, height: 800, useContentSize: true, enableLargerThanScreen: true, webPreferences: { backgroundThrottling: false } });
  win.webContents.on('console-message', ({ level, message }) => level === 'error' && console.error(message));
  await win.loadFile(path.join(__dirname, 'page.html'));
  const { names, cell, height } = await win.webContents.executeJavaScript('drawAll()');
  win.setContentSize(cell.w * cell.across, height);
  await new Promise((done) => setTimeout(done, 500));
  const image = await win.webContents.capturePage();
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT, image.toPNG());

  const pixels = image.toBitmap(); // blue, green, red, alpha
  const width = Math.sqrt(pixels.length / 4 / (height / (cell.w * cell.across)));
  const w = Math.round(width);
  const h = pixels.length / 4 / w;
  const scale = w / (cell.w * cell.across);
  const reach = Math.floor(LINE * ENOUGH * scale);
  const slant = Math.round(reach * Math.SQRT1_2);
  const around = [[reach, 0], [-reach, 0], [0, reach], [0, -reach], [slant, slant], [-slant, slant], [slant, -slant], [-slant, -slant]];
  const isBody = (i) => pixels[i + 2] > 190 && pixels[i] < 90;
  const isOutside = (i) => pixels[i] > 190 && pixels[i + 2] < 90;
  const gaps = {};
  const seen = new Set();
  for (let y = reach; y < h - reach; y++) {
    for (let x = reach; x < w - reach; x++) {
      if (!isBody((y * w + x) * 4)) continue;
      const name = names[Math.floor(y / scale / cell.h) * cell.across + Math.floor(x / scale / cell.w)];
      seen.add(name);
      const touches = around.some(([dx, dy]) => isOutside(((y + dy) * w + x + dx) * 4));
      if (touches) gaps[name] = (gaps[name] ?? 0) + 1;
    }
  }
  console.log(`RESULT${JSON.stringify({ wanted: names.length, seen: seen.size, gaps })}`);
  app.quit();
}).catch((error) => {
  console.error(error);
  app.exit(1);
});
