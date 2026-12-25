// npm run package: makes dist/Dachi-Desktop.dmg, the download for friends. It runs on Apple and Intel Macs.
//
// It isn't signed with an Apple Developer ID ($99 a year), so macOS wants the person's OK the first time it's opened
// (System Settings → Privacy & Security → Open Anyway). "Ad-hoc" signing, as here, is what Apple's chips need to run it at all.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');
const NAME = 'Dachi Desktop';
const DMG = 'Dachi-Desktop.dmg'; // the website links to this name (phone/desktop.js)

// Only what's on this list goes in. Anything else in the folder stays out, .env above all.
const FILES = new Set(['package.json', 'main.js', 'preload.js', 'activity.js', 'agent-state.js', 'books.js', 'browser-music.js', 'calendar.js', 'edge.js', 'group.js', 'stickers.js']);
const FOLDERS = ['renderer', 'node_modules'];
// file: as the packager gives it, from the project's folder: '/main.js'. '' is the folder itself.
function goesIn(file) {
  const parts = file.split('/').filter(Boolean);
  if (!parts.length) return true;
  if (parts.some((part) => part.startsWith('.'))) return false;
  return parts.length === 1 ? FILES.has(parts[0]) || FOLDERS.includes(parts[0]) : FOLDERS.includes(parts[0]);
}

const INFO = {
  LSUIElement: true, // no icon in the Dock: the dachi are the app
  NSCameraUsageDescription: "To take a selfie for your dachi's face. The camera is only on while you're taking one.",
  NSAppleEventsUsageDescription: 'So your dachi can show friends which website you are on and what song is playing. Only the site, never the whole address.',
  NSCameraUseContinuityCameraDeviceType: true,
};

async function make() {
  const { packager } = await import('@electron/packager');
  const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: ['ignore', 'ignore', 'inherit'] });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tomodachi-app-'));
  const [folder] = await packager({
    dir: root,
    out: temp,
    name: NAME,
    platform: 'darwin',
    arch: 'universal',
    appBundleId: 'io.github.melocule.dachi-desktop',
    appCategoryType: 'public.app-category.social-networking',
    icon: path.join(root, 'build', 'icon.icns'),
    ignore: (file) => !goesIn(file),
    protocols: [{ name: 'Dachi invite', schemes: ['dachi'] }], // invites opened from a browser (main.js)
    extendInfo: INFO,
    asar: true,
    quiet: true,
  });
  const app = path.join(folder, `${NAME}.app`);
  run('codesign', '--force', '--deep', '--sign', '-', app);
  run('codesign', '--verify', '--deep', '--strict', app);

  // What you see on opening the download: the app, and Applications to drag it to.
  const inside = path.join(temp, 'dmg');
  fs.mkdirSync(inside);
  fs.renameSync(app, path.join(inside, `${NAME}.app`));
  fs.symlinkSync('/Applications', path.join(inside, 'Applications'));
  const dmg = path.join(root, 'dist', DMG);
  fs.mkdirSync(path.dirname(dmg), { recursive: true });
  run('hdiutil', 'create', '-volname', NAME, '-srcfolder', inside, '-ov', '-format', 'ULMO', dmg);
  fs.rmSync(temp, { recursive: true });
  console.log(`${path.relative(root, dmg)}: ${Math.round(fs.statSync(dmg).size / 1e6)} MB`);
}

if (require.main === module) make().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

module.exports = { goesIn, FILES, DMG };
