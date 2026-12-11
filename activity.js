// Figures out what *you* are doing right now, as a small JSON blob that's safe to share.
// Only the app name and the website's hostname leave your machine, never full URLs or titles.
const { execFile } = require('node:child_process');
const { powerMonitor } = require('electron');
const calendar = require('./calendar');

const CHROMIUM = [
  'Google Chrome',
  'Google Chrome Canary',
  'Arc',
  'Brave Browser',
  'Microsoft Edge',
  'Chromium',
];
const MEETING_APPS = ['zoom.us', 'Microsoft Teams', 'Webex', 'FaceTime', 'Around', 'Tuple'];
const MEETING_HOSTS = ['meet.google.com', 'zoom.us', 'teams.microsoft.com', 'whereby.com'];
const AWAY_AFTER_SECONDS = 180;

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

// Returns { url, incognito }. The first call per browser triggers a one-time macOS
// "allow Tomodachi to control <browser>?" prompt.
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
  if (powerMonitor.getSystemIdleTime() > AWAY_AFTER_SECONDS) return { kind: 'away' };

  const meeting = calendar.currentMeeting();
  const app = await frontApp();

  if (MEETING_APPS.includes(app)) return { kind: 'meeting', app, label: `in a ${app} call` };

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
  return { kind: 'app', app, label: `using ${app}` };
}

module.exports = { detect, frontApp };
