const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, screen, ipcMain, powerMonitor, systemPreferences } = require('electron');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { detect, frontApp } = require('./activity');
const calendar = require('./calendar');

// A hidden test copy gets its own data folder so it doesn't share storage with your main copy.
if (process.env.HIDDEN) app.setPath('userData', `${app.getPath('userData')}-${process.env.NAME || 'friend'}`);

const POLL_MS = 3000;

// Claude Code hooks (scripts/claude-hook.sh) write {state, at} here: "thinking" or "done".
const CLAUDE_STATUS = path.join(os.homedir(), '.tomodachi', 'claude.json');
// "done" lasts until you switch to the Claude app (after a short hop, so you always see it).
const CLAUDE_APP = 'Claude';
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
  // Clicking the hopping Claude chibi brings the Claude app forward (which also counts as seen).
  ipcMain.on('focus-claude', () => execFile('open', ['-a', CLAUDE_APP]));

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

  let last = '';
  const tick = async () => {
    const activity = locked ? { kind: 'away' } : await detect();
    const json = JSON.stringify(activity);
    if (json !== last && !win.isDestroyed()) {
      last = json;
      win.webContents.send('activity', activity);
    }
  };
  let claudeLast = '';
  let seenAt = 0; // the "done" you've already looked at
  let claudeWasFront = null;
  const claudeTick = async () => {
    const claudeFront = (await frontApp()) === CLAUDE_APP;
    // Switching to the Claude app wakes the chibi (like clicking it); it stays up while you're there.
    if (claudeFront !== claudeWasFront && !win.isDestroyed()) {
      claudeWasFront = claudeFront;
      win.webContents.send('claude-front', claudeFront);
    }

    let status = { state: 'idle', at: 0 };
    try {
      status = JSON.parse(fs.readFileSync(CLAUDE_STATUS, 'utf8'));
    } catch {}
    let state = status.state;
    if (state === 'done') {
      const doneFor = Date.now() - status.at * 1000;
      if (status.at <= seenAt) state = 'idle';
      else if (doneFor > MIN_HOP_MS && claudeFront) {
        seenAt = status.at;
        state = 'idle';
      }
    }
    if (state !== claudeLast && !win.isDestroyed()) {
      claudeLast = state;
      win.webContents.send('claude', state);
    }
  };

  win.webContents.on('did-finish-load', () => {
    last = '';
    claudeLast = '';
    claudeWasFront = null;
    tick();
    claudeTick();
  });
  setInterval(tick, POLL_MS);
  setInterval(claudeTick, 1000);
});

app.on('window-all-closed', () => app.quit());
