const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, screen, ipcMain, powerMonitor, systemPreferences } = require('electron');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { detect, frontApp, appIcon, siteIcon, isRunning, watchTyping } = require('./activity');
const calendar = require('./calendar');

// A hidden test copy gets its own data folder so it doesn't share storage with your main copy.
if (process.env.HIDDEN) app.setPath('userData', `${app.getPath('userData')}-${process.env.NAME || 'friend'}`);

const POLL_MS = 3000;

// AI agents shown as NPC chibis. Their hooks (scripts/claude-hook.sh) write {state, at} to
// ~/.tomodachi/<id>.json: "thinking" or "done". "done" lasts until you switch to the agent's app
// (after a short hop, so you always see it).
const AGENTS = [
  { id: 'claude', app: 'Claude' },
  { id: 'coco', app: 'Cortex Code' },
];
const statusFile = (id) => path.join(os.homedir(), '.tomodachi', `${id}.json`);
const MIN_HOP_MS = 1500;

// Tiny .env loader so there's no extra dependency. Real env vars win over the file.
function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const win = new BrowserWindow({
    x: workArea.x,
    // The whole screen, so you can lift a chibi anywhere; clicks pass through except on chibis.
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    // HIDDEN=1 joins the group without drawing a strip: for a second "friend" on the same laptop.
    show: !process.env.HIDDEN,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // Clicks fall through to whatever is underneath; the renderer turns this off while you hover a guy.
  win.setIgnoreMouseEvents(true, { forward: true });

  const env = process.env;
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), {
    query: {
      name: env.NAME || require('node:os').userInfo().username,
      color: env.COLOR || '#e8442e',
      group: env.GROUP || 'hackathon',
      supabaseUrl: env.SUPABASE_URL || '',
      supabaseKey: env.SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_ANON_KEY || '',
      demo: env.DEMO_FRIENDS || '',
      pupil: env.PUPIL_WIDTH || '',
      eyes: env.EYE_SPACING || '',
    },
  });
  return win;
}

app.whenReady().then(() => {
  loadEnv();
  if (process.platform === 'darwin') app.dock.hide();
  calendar.start(process.env.CALENDAR_ICS_URL);

  const win = createWindow();
  // Clicking an agent's chibi brings its app forward (which also counts as seen).
  ipcMain.on('focus-agent', (_e, id) => {
    const agent = AGENTS.find((a) => a.id === id);
    if (agent) execFile('open', ['-a', agent.app]);
  });

  ipcMain.on('set-ignore-mouse', (_e, ignore) => {
    win.setIgnoreMouseEvents(ignore, { forward: true });
  });

  let cameraWin = null;
  ipcMain.on('open-camera', async () => {
    if (cameraWin && !cameraWin.isDestroyed()) return cameraWin.focus();
    // Triggers macOS's one-time "allow camera?" prompt; the page can't open the camera without it.
    const allowed = await systemPreferences.askForMediaAccess('camera');
    cameraWin = new BrowserWindow({
      width: 380,
      height: 500,
      resizable: false,
      alwaysOnTop: true,
      title: 'Take your chibi face',
      webPreferences: { preload: path.join(__dirname, 'preload.js') },
    });
    cameraWin.loadFile(path.join(__dirname, 'renderer', 'camera.html'), { query: { allowed: String(allowed) } });
  });
  ipcMain.on('save-face', (_e, dataUrl) => {
    if (!win.isDestroyed()) win.webContents.send('face', dataUrl);
    if (cameraWin && !cameraWin.isDestroyed()) cameraWin.close();
  });

  let locked = false;
  powerMonitor.on('lock-screen', () => { locked = true; });
  powerMonitor.on('unlock-screen', () => { locked = false; });

  // App icons as small PNG data URLs, so friends see the real icon on your chibi's laptop.
  const icons = new Map();
  const iconFor = async (appPath) => {
    if (!icons.has(appPath)) icons.set(appPath, await appIcon(appPath));
    return icons.get(appPath);
  };
  // Websites' own tab icons, fetched once per site.
  const siteIcons = new Map();
  const siteIconFor = async (host) => {
    if (!siteIcons.has(host)) siteIcons.set(host, await siteIcon(host));
    return siteIcons.get(host);
  };

  let last = '';
  const tick = async () => {
    const activity = locked ? { kind: 'away' } : await detect();
    if (activity.path) activity.icon = await iconFor(activity.path);
    if (activity.kind === 'web' && activity.host) activity.icon = await siteIconFor(activity.host);
    delete activity.path; // never share where things live on your disk
    const json = JSON.stringify(activity);
    if (json !== last && !win.isDestroyed()) {
      last = json;
      win.webContents.send('activity', activity);
    }
  };
  const watch = new Map(AGENTS.map((a) => [a.id, { last: '', seenAt: 0, wasFront: null, wasRunning: null }]));
  const agentTick = async () => {
    const front = await frontApp();
    for (const agent of AGENTS) {
      const w = watch.get(agent.id);
      // Quitting the agent's app sends its chibi off as a ghost; reopening brings it back.
      const running = await isRunning(agent.app);
      if (running !== w.wasRunning && !win.isDestroyed()) {
        w.wasRunning = running;
        win.webContents.send('agent-running', agent.id, running);
      }
      const isFront = front === agent.app;
      // Switching to the agent's app wakes its chibi (like clicking it); it stays up while you're there.
      if (isFront !== w.wasFront && !win.isDestroyed()) {
        w.wasFront = isFront;
        win.webContents.send('agent-front', agent.id, isFront);
      }
      let status = { state: 'idle', at: 0 };
      try {
        status = JSON.parse(fs.readFileSync(statusFile(agent.id), 'utf8'));
      } catch {}
      let state = status.state;
      if (state === 'done') {
        const doneFor = Date.now() - status.at * 1000;
        if (status.at <= w.seenAt) state = 'idle';
        else if (doneFor > MIN_HOP_MS && isFront) {
          w.seenAt = status.at;
          state = 'idle';
        }
      }
      if (state !== w.last && !win.isDestroyed()) {
        w.last = state;
        win.webContents.send('agent-status', agent.id, state);
      }
    }
  };

  // Copy the page's warnings and errors into tomodachi.log, where they're otherwise invisible.
  win.webContents.on('did-fail-load', (_e, code, desc) => console.error('[page] failed to load:', code, desc));
  win.webContents.on('render-process-gone', (_e, d) => console.error('[page] crashed:', JSON.stringify(d)));
  win.webContents.on('console-message', (e) => {
    if (e.level === 'warning' || e.level === 'error') {
      console.error(`[page ${e.level}] ${e.message} (${String(e.sourceId).split('/').pop()}:${e.lineNumber})`);
    }
  });
  // Typing or not (only that, never what): your dachi's typing arm moves only while you type.
  let typing = false;
  const stopTyping = watchTyping((now) => {
    typing = now;
    if (!win.isDestroyed()) win.webContents.send('typing', now);
  });
  app.on('will-quit', stopTyping);

  win.webContents.on('did-finish-load', () => {
    win.webContents.send('typing', typing);
    last = '';
    for (const w of watch.values()) Object.assign(w, { last: '', wasFront: null, wasRunning: null });
    tick();
    agentTick();
  });
  setInterval(tick, POLL_MS);
  setInterval(agentTick, 1000);
});

app.on('window-all-closed', () => app.quit());
