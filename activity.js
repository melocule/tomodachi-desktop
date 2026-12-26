// Figures out what *you* are doing right now, as a small JSON blob that's safe to share.
// Only the app's name and icon, the website's hostname and icon, the song you have on and the book you're reading (books.js) leave your machine; never full
// URLs or page titles.
const { execFile, spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { powerMonitor } = require('electron');
const calendar = require('./calendar');
const { isReader } = require('./books');
const { browserSong } = require('./browser-music');

const CHROMIUM = [
  'Google Chrome',
  'Google Chrome Canary',
  'Arc',
  'Brave Browser',
  'Microsoft Edge',
  'Chromium',
];
// Known by ID first: an app's name can change with an update (zoom.us became Zoom) or the Mac's language.
const MEETING_APP_IDS = ['us.zoom.xos', 'com.microsoft.teams2', 'com.microsoft.teams', 'com.apple.FaceTime'];
const MEETING_APPS = ['Zoom', 'zoom.us', 'Microsoft Teams', 'Webex', 'FaceTime', 'Around', 'Tuple'];
const isMeetingApp = (name, id) => MEETING_APP_IDS.includes(id) || MEETING_APPS.includes(name);
const MEETING_HOSTS = ['meet.google.com', 'zoom.us', 'teams.microsoft.com', 'whereby.com'];
const AWAY_AFTER_SECONDS = 180;
const READING_AWAY_AFTER_SECONDS = 600; // a page can take a while

function run(cmd, args) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 2500 }, (err, out) => resolve(err ? '' : String(out).trim()));
  });
}

// lsappinfo needs no Accessibility permission, unlike asking System Events.
async function frontApp() {
  const asn = await run('lsappinfo', ['front']);
  if (!asn) return '';
  const out = await run('lsappinfo', ['info', '-only', 'name', asn]);
  const m = out.match(/"LSDisplayName"="(.*)"/);
  return m ? m[1] : '';
}

// The front app's ID, like us.zoom.xos; '' if unknown.
async function frontAppId() {
  const asn = await run('lsappinfo', ['front']);
  if (!asn) return '';
  const out = await run('lsappinfo', ['info', '-only', 'bundleid', asn]);
  return out.match(/"CFBundleIdentifier"="(.*)"/)?.[1] ?? '';
}

// Converts an image file to a small PNG data URL with sips ('' if it can't).
async function toPngDataUrl(file, size) {
  const out = path.join(os.tmpdir(), `tomodachi-icon-${process.pid}-${Date.now()}.png`);
  await run('sips', ['-s', 'format', 'png', '--resampleHeightWidthMax', String(size), file, '--out', out]);
  try {
    const png = fs.readFileSync(out);
    fs.unlinkSync(out);
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return '';
  }
}

// Downloads an image (an icon, so small) into a temp file; '' if it isn't one.
async function download(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000), redirect: 'follow' });
    const type = res.headers.get('content-type') || '';
    if (!res.ok || type.includes('html') || type.includes('svg')) return '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > 500_000) return '';
    const file = path.join(os.tmpdir(), `tomodachi-dl-${process.pid}-${Date.now()}`);
    fs.writeFileSync(file, buf);
    return file;
  } catch {
    return '';
  }
}

// A website's own tab icon (favicon) as a PNG data URL, or ''. Tries /favicon.ico, then the icon
// the home page declares. Only you contact the site (you're on it anyway); friends get the picture.
async function siteIcon(host) {
  const candidates = [`https://${host}/favicon.ico`];
  try {
    const res = await fetch(`https://${host}/`, { signal: AbortSignal.timeout(3000) });
    const html = (await res.text()).slice(0, 300_000);
    for (const tag of html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*>/gi) || []) {
      const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
      if (href && !/\.svg(\?|$)/i.test(href)) candidates.push(new URL(href, res.url).href);
    }
  } catch {}
  for (const url of candidates) {
    const file = await download(url);
    if (!file) continue;
    const icon = await toPngDataUrl(file, 32);
    fs.rmSync(file, { force: true });
    if (icon) return icon;
  }
  return '';
}

// Is an app with this name running?
async function isRunning(name) {
  return (await run('lsappinfo', ['find', `name=${name}`])).includes('ASN:');
}

// Where the front app lives on disk (for its icon); '' if unknown.
async function frontAppPath() {
  const asn = await run('lsappinfo', ['front']);
  if (!asn) return '';
  const out = await run('lsappinfo', ['info', '-only', 'bundlepath', asn]);
  const m = out.match(/"LSBundlePath"="(.*)"/);
  return m ? m[1] : '';
}

// An app's icon as a small PNG data URL, or '' if it has no .icns file (e.g. some system apps).
// Uses plutil + sips in child processes: Electron's own icon APIs can hang the whole app on macOS.
async function appIcon(appPath) {
  let file = await run('plutil', ['-extract', 'CFBundleIconFile', 'raw', '-o', '-', `${appPath}/Contents/Info.plist`]);
  if (!file || file.includes('error')) return '';
  if (!file.endsWith('.icns')) file += '.icns';
  return toPngDataUrl(`${appPath}/Contents/Resources/${file}`, 40);
}

// Returns { url, incognito }. The first call per browser triggers a one-time macOS
// "allow Dachi Desktop to control <browser>?" prompt.
async function browserTab(app) {
  let script;
  if (CHROMIUM.includes(app)) {
    script = `tell application "${app}"
      set m to "normal"
      try
        set m to mode of front window
      end try
      return m & "|" & (URL of active tab of front window)
    end tell`;
  } else if (app === 'Safari') {
    script = `tell application "Safari" to return "normal|" & (URL of current tab of front window)`;
  } else {
    return null;
  }
  const out = await run('osascript', ['-e', script]);
  if (!out) return { url: '', incognito: false };
  const [mode, url] = out.split('|');
  return { url, incognito: mode === 'incognito' };
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function detect() {
  const app = await frontApp();
  if (powerMonitor.getSystemIdleTime() > (isReader(app) ? READING_AWAY_AFTER_SECONDS : AWAY_AFTER_SECONDS)) return { kind: 'afk', label: 'afk' }; // the computer's still on: main.js knows when it isn't

  const meeting = calendar.currentMeeting();

  if (isMeetingApp(app, await frontAppId())) return { kind: 'meeting', app, label: `in a ${app} call` };

  const tab = await browserTab(app);
  if (tab) {
    if (tab.incognito) return { kind: 'incognito', app, label: 'browsing… privately' };
    const host = hostOf(tab.url);
    if (MEETING_HOSTS.includes(host)) return { kind: 'meeting', app, host, label: 'in a call' };
    if (meeting) return { kind: 'meeting', app, label: 'in a meeting' };
    return { kind: 'web', app, host, label: host ? `on ${host}` : `in ${app}` };
  }

  // A calendar meeting wins over whatever random app is in front.
  if (meeting) return { kind: 'meeting', app, label: 'in a meeting' };
  if (!app || app === 'Finder' || app === 'loginwindow') return { kind: 'idle' };
  // path is only for looking up the icon in main.js; it's removed before anything is shared.
  return { kind: 'app', app, label: `using ${app}`, path: await frontAppPath() };
}

// Calls onChange(true) when you start typing and onChange(false) once no key has been pressed for
// TYPING_DEBOUNCE_MS. One long-lived helper asks macOS "seconds since the last key press" every 0.2s
// (CGEventSourceSecondsSinceLastEventType: no permission needed, and it never sees which keys).
const TYPING_DEBOUNCE_MS = 1000;
const KEY_WATCHER = `
ObjC.import('CoreGraphics');
ObjC.import('Foundation');
const out = $.NSFileHandle.fileHandleWithStandardOutput;
while (true) {
  // 1 = the whole system's input, 10 = key down.
  const line = $($.CGEventSourceSecondsSinceLastEventType(1, 10) + '\\n');
  out.writeData(line.dataUsingEncoding($.NSUTF8StringEncoding));
  delay(0.2);
}`;

function watchTyping(onChange) {
  let typing = false;
  let child = null;
  let stopped = false;
  const start = () => {
    child = spawn('osascript', ['-l', 'JavaScript', '-e', KEY_WATCHER], { stdio: ['ignore', 'pipe', 'ignore'] });
    let buffered = '';
    child.stdout.on('data', (chunk) => {
      buffered += chunk;
      const lines = buffered.split('\n');
      buffered = lines.pop();
      const seconds = Number(lines.at(-1));
      if (!lines.length || Number.isNaN(seconds)) return;
      const now = seconds * 1000 < TYPING_DEBOUNCE_MS;
      if (now !== typing) onChange((typing = now));
    });
    // If the helper ever dies, stop typing and start a new one.
    child.on('exit', () => {
      if (typing) onChange((typing = false));
      if (!stopped) setTimeout(start, 2000);
    });
  };
  start();
  return () => {
    stopped = true;
    child?.kill();
  };
}

// The song that's playing, as { title, artist }, or null: in Spotify or Apple's Music, or else in a browser (browser-music.js).
// Only asks the two while they're open (asking
// would open them). The first time for each, macOS asks "allow Dachi Desktop to control <app>?".
const PLAYERS = ['Spotify', 'Music'];
async function nowPlaying() {
  for (const player of PLAYERS) {
    if (!(await isRunning(player))) continue;
    const script = `tell application "${player}" to if player state is playing then return (name of current track) & linefeed & (artist of current track)`;
    const [title, artist = ''] = (await run('osascript', ['-e', script])).split(/\r?\n/);
    if (title) return { title, artist };
  }
  return browserSong();
}

module.exports = { nowPlaying, download, browserTab, detect, isMeetingApp, frontApp, appIcon, siteIcon, isRunning, watchTyping };
