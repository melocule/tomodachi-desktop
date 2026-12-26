const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, screen, ipcMain, powerMonitor, systemPreferences, globalShortcut, clipboard } = require('electron');
const os = require('node:os');
const { execFile } = require('node:child_process');
const { nowPlaying, download, browserTab, detect, frontApp, appIcon, siteIcon, isRunning, watchTyping } = require('./activity');
const calendar = require('./calendar');
const { nowReading } = require('./books');
const groups = require('./group');
const { sessionsState, readSessions, seenMemory } = require('./agent-state');
const { findStickers, noteWord } = require('./stickers');
const { edgeWatcher, overlayArea } = require('./edge');

// It used to be called Tomodachi Desktop, and everyone's dachi is saved under that name. The room's name and the keys (group.js,
// phone/pairing.js) and ~/.tomodachi keep it too: with another, nobody would find their group.
app.setPath('userData', path.join(app.getPath('appData'), 'tomodachi-desktop'));
// A hidden test copy gets its own data folder so it doesn't share storage with your main copy.
if (process.env.HIDDEN) app.setPath('userData', `${app.getPath('userData')}-${process.env.NAME || 'friend'}`);

const POLL_MS = 3000;
const QUIT_ANYWAY_MS = 12000; // if the page never says it's done saying goodbye
const PHONE_URL = 'https://melocule.github.io/tomodachi-desktop/phone/'; // the page phones join on (phone/)
const EDGE_MS = 100; // how often to look for the mouse at the screen's bottom edge, while dachi are hidden

// AI agents shown as NPC chibis. Their hooks (scripts/claude-hook.sh) write {state, at} to
// ~/.tomodachi/<id>/<session>.json: "thinking", "working" or "worked" (before and after each tool; see
// agent-state.js), "waiting" (for you to approve something), or "done". The last two make it hop until
// you switch to the agent's app.
const AGENTS = [
  { id: 'claude', app: 'Claude' },
  { id: 'coco', app: 'Cortex Code' },
];
const sessionsDir = (id) => path.join(os.homedir(), '.tomodachi', id);

// Invites opened from a browser (dachi://join#...: phone/desktop.js). One can be what starts the app, before there's a window.
let opened = ''; // the last one
let onOpened = () => {};
app.on('open-url', (e, url) => {
  e.preventDefault();
  if (!groups.readInvite(url)) return;
  opened = url;
  onOpened();
});

// Your friend group: kept on this computer only, and unlocked only here in the main process.
function setUpGroup(win, load) {
  const file = path.join(app.getPath('userData'), 'group.json');
  let group = groups.load(file);
  let keys = group && groups.keysOf(group, myName());
  let groupWin = null;
  // What pages get to know: not the secret, except that the group window shows it as an invite link.
  const shown = () => group && { room: keys.room, me: keys.me };
  const change = (next) => {
    groups.save(file, next);
    group = next;
    keys = next && groups.keysOf(next, myName());
    if (!win.isDestroyed()) win.webContents.send('group', shown());
    return shown();
  };

  ipcMain.handle('group', shown);
  ipcMain.handle('find-stickers', (_e, text, who) => findStickers(process.env.KLIPY_KEY, text, String(who).slice(0, 40)));
  ipcMain.on('note-word', (_e, word) => noteWord(server(), word));
  ipcMain.handle('create-group', () => change(groups.newGroup()));
  ipcMain.handle('leave-group', () => change(null));
  ipcMain.handle('invite-link', () => {
    const { supabaseUrl: url, supabaseKey: key } = server();
    return group && groups.inviteLink(process.env.PHONE_URL || PHONE_URL, { url, key }, group);
  });
  // Resolves to what's wrong with the link, or '' once you've joined.
  const join = (link) => {
    const invited = groups.readInvite(link);
    if (!invited) return "That isn't an invite link. Copy the whole link your friend sent you.";
    const its = { url: invited.url, key: invited.key };
    const compared = groups.compareServers(ownServer(), currentServer(), its);
    if (compared === 'other') return 'That group is on a different server than the one in your .env.';
    if (compared === 'new') {
      if (!groups.isServer(its)) return "That invite link doesn't work. Ask your friend for a new one.";
      groups.save(serverFile(), its);
    }
    if (group?.secret !== invited.secret) change(groups.makeGroup(invited.secret));
    if (compared === 'new') load({ joined: '1' }); // the page connects to its server as it opens
    return '';
  };
  ipcMain.handle('join-group', (_e, link) => join(link));
  ipcMain.handle('invited-to', () => {
    const invited = groups.readInvite(opened);
    if (!invited) return null;
    const inIt = group?.secret === invited.secret;
    return { link: opened, inIt, inOther: Boolean(group) && !inIt };
  });
  // `room` says which group the page means, in case you've just switched.
  ipcMain.handle('seal', (_e, room, value) => (keys?.room === room ? groups.seal(keys.key, keys.me, value) : null));
  ipcMain.handle('open', (_e, room, boxes) =>
    boxes.map(([who, box]) => [who, keys?.room === room ? groups.open(keys.key, who, box) : null]),
  );

  // Resolves to the name as friends see it now.
  ipcMain.handle('set-name', (_e, text) => {
    const name = cleanName(text);
    if (name && name !== shownName()) {
      fs.writeFileSync(nameFile(), name);
      if (!win.isDestroyed()) win.webContents.send('name', name);
    }
    return shownName();
  });

  // The invite's QR code needs more room than the rest.
  ipcMain.on('fit-group', (_e, height) => {
    if (groupWin && !groupWin.isDestroyed()) groupWin.setContentSize(380, Math.min(800, Math.max(300, Math.ceil(height))));
  });

  // `action` is what you picked from the menu; the window gets straight on with it.
  const openWindow = (action) => {
    if (groupWin && !groupWin.isDestroyed()) {
      groupWin.webContents.send('group-action', String(action));
      app.focus({ steal: true });
      return groupWin.focus();
    }
    groupWin = new BrowserWindow({
      width: 380,
      height: 400,
      resizable: false,
      alwaysOnTop: true,
      title: 'your group',
      webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
    });
    groupWin.loadFile(path.join(__dirname, 'renderer', 'group.html'), {
      query: { name: shownName(), ready: server().supabaseUrl && server().supabaseKey ? '1' : '', action: String(action) },
    });
    app.focus({ steal: true }); // so you can type in it right away
  };
  ipcMain.on('open-group', (_e, action) => openWindow(action));
  // Any web page can open a dachi:// link, so it only ever asks: joining is up to you.
  onOpened = () => openWindow('invited');
  // Someone who just downloaded the app. If that was from an invite, they're in; if not, ask for one.
  const fresh = app.isPackaged && !server().supabaseUrl;
  const link = fresh && groups.downloadedWith(clipboard.readText());
  if (link && !join(link)) {
    clipboard.clear(); // whoever has the link can join, so don't leave it lying around
    openWindow('joined');
  } else if (opened) onOpened();
  else if (fresh) openWindow('join');
}

// Tiny .env loader so there's no extra dependency. Real env vars win over the file.
function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

// What this copy goes by on this computer: what it keeps is kept under this name, so it never changes.
const myName = () => process.env.NAME || os.userInfo().username;
// What friends see. Until you say (in the group window), it's the same.
const nameFile = () => path.join(app.getPath('userData'), 'name.txt');
function shownName() {
  try {
    return cleanName(fs.readFileSync(nameFile(), 'utf8')) || myName();
  } catch {
    return myName();
  }
}
const cleanName = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
// The publishable key is meant to be public: it only lets an app connect.
const ownServer = () => ({
  url: process.env.SUPABASE_URL || '',
  key: process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '',
});
const serverFile = () => path.join(app.getPath('userData'), 'server.json');
const currentServer = () => groups.loadServer(serverFile(), ownServer()); // from .env, or else an invite (group.js)
const server = () => {
  const { url, key } = currentServer();
  return { supabaseUrl: url, supabaseKey: key };
};

function createWindow() {
  const win = new BrowserWindow({
    // The whole screen, so you can lift a chibi anywhere; clicks pass through except on chibis.
    ...overlayArea(screen.getPrimaryDisplay()),
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    focusable: false,
    // A panel can be typed into (take-keys below) while the app you're using stays the active one.
    type: process.platform === 'darwin' ? 'panel' : undefined,
    skipTaskbar: true,
    alwaysOnTop: true,
    // HIDDEN=1 joins the group without drawing a strip: for a second "friend" on the same laptop.
    show: !process.env.HIDDEN,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  // The Dock came, went or moved, or it's another screen: stand on the new edge.
  screen.on('display-metrics-changed', () => !win.isDestroyed() && win.setBounds(overlayArea(screen.getPrimaryDisplay())));
  // Clicks fall through to whatever is underneath; the renderer turns this off while you hover a guy.
  win.setIgnoreMouseEvents(true, { forward: true });

  return win;
}

// more: anything else the page should know this time.
function loadPage(win, more = {}) {
  const env = process.env;
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'), {
    query: {
      name: myName(),
      shown: shownName(),
      color: env.COLOR || '#e8442e',
      ...server(),
      demo: env.DEMO_FRIENDS || '',
      stickers: env.KLIPY_KEY ? '1' : '',
      pupil: env.PUPIL_WIDTH || '',
      eyes: env.EYE_SPACING || '',
      ...more,
    },
  });
}

app.whenReady().then(() => {
  loadEnv();
  if (process.platform === 'darwin') app.dock.hide();
  calendar.start(process.env.CALENDAR_ICS_URL);

  const win = createWindow();
  loadPage(win);
  setUpGroup(win, (more) => !win.isDestroyed() && loadPage(win, more));
  // Clicking an agent's chibi brings its app forward (which also counts as seen).
  ipcMain.on('focus-agent', (_e, id) => {
    const agent = AGENTS.find((a) => a.id === id);
    if (agent) execFile('open', ['-a', agent.app]);
  });

  // From the menu: your dachi goes at once, and the page says goodbye to friends before the app really quits.
  // Only then: any other way (npm run stop, or the computer shutting down), friends see it asleep.
  ipcMain.on('quit', () => {
    win.hide();
    win.webContents.send('quitting');
    setTimeout(() => app.quit(), QUIT_ANYWAY_MS);
  });
  ipcMain.on('said-goodbye', () => app.quit());

  ipcMain.on('set-ignore-mouse', (_e, ignore) => {
    win.setIgnoreMouseEvents(ignore, { forward: true });
  });

  // The overlay never takes the keyboard, except while you're typing a color code into it (look.js).
  ipcMain.on('take-keys', (_e, on) => {
    win.setFocusable(on);
    if (on) win.focus();
    else win.blur();
  });
  // Escape closes whatever's open. The overlay doesn't have the keyboard (the app you're using does), so it's asked for
  // from macOS, and only while there's something to close.
  ipcMain.on('watch-escape', (_e, on) => {
    if (!on) globalShortcut.unregister('Escape');
    else if (!globalShortcut.isRegistered('Escape')) globalShortcut.register('Escape', () => !win.isDestroyed() && win.webContents.send('escape'));
  });
  // ⌘V and friends normally go through the menu bar, which belongs to the app you're using.
  const EDITS = ['paste', 'copy', 'cut', 'selectAll'];
  ipcMain.on('edit-text', (_e, action) => {
    if (EDITS.includes(action)) win.webContents[action]();
  });

  // The page can't see the mouse at the very edge reliably (or over the Dock), so watch it from here.
  let edgeTimer = null;
  ipcMain.on('watch-edge', (_e, on) => {
    if (on === Boolean(edgeTimer)) return;
    clearInterval(edgeTimer);
    edgeTimer = null;
    if (!on) return;
    const reached = edgeWatcher({
      cursor: () => screen.getCursorScreenPoint(),
      bounds: () => screen.getPrimaryDisplay().bounds,
    });
    edgeTimer = setInterval(() => {
      const near = reached();
      if (near !== null && !win.isDestroyed()) win.webContents.send('edge', near);
    }, EDGE_MS);
  });

  // Triggers macOS's one-time "allow camera?" prompt; the page can't open the camera without it (look.js).
  ipcMain.handle('ask-camera', () => systemPreferences.askForMediaAccess('camera'));

  let locked = false;
  let suspended = false;
  powerMonitor.on('lock-screen', () => { locked = true; });
  powerMonitor.on('unlock-screen', () => { locked = false; });
  // Going to sleep: say so right away, while there's still a moment.
  powerMonitor.on('suspend', () => { suspended = true; tick(); });
  powerMonitor.on('resume', () => { suspended = false; });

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

  // The book you're reading, for features/reading.js. As with the song: only while that's switched on.
  let book = null; // as last told, or null if the page isn't listening
  ipcMain.on('watch-reading', (_e, on) => {
    book = on ? '' : null;
  });
  const bookTick = async (activity) => {
    if (book === null) return;
    const reading = await nowReading(activity, { download, tabUrl: async (name) => (await browserTab(name))?.url });
    const json = JSON.stringify(reading);
    if (book === null || json === book || win.isDestroyed()) return;
    book = json;
    win.webContents.send('reading', reading);
  };

  let last = '';
  const tick = async () => {
    const activity = locked || suspended ? { kind: 'away' } : await detect();
    if (activity.path) activity.icon = await iconFor(activity.path);
    if (activity.kind === 'web' && activity.host) activity.icon = await siteIconFor(activity.host);
    delete activity.path; // never share where things live on your disk
    const json = JSON.stringify(activity);
    if (json !== last && !win.isDestroyed()) {
      last = json;
      win.webContents.send('activity', activity);
    }
    await bookTick(activity);
  };
  const seen = seenMemory(path.join(app.getPath('userData'), 'agents-seen.json'));
  const watch = new Map(AGENTS.map((a) => [a.id, { last: '', wasFront: null, wasRunning: null }]));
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
      const { state, seenAt } = sessionsState(readSessions(sessionsDir(agent.id)), { front: isFront, seenAt: seen.get(agent.id) });
      seen.set(agent.id, seenAt);
      if (state !== w.last && !win.isDestroyed()) {
        w.last = state;
        win.webContents.send('agent-status', agent.id, state);
      }
    }
  };

  // The song you have on, for features/music.js. Nothing's asked of any player unless that's switched on.
  let song = null; // as last told, or null if the page isn't listening
  ipcMain.on('watch-music', (_e, on) => {
    song = on ? '' : null;
    if (on) musicTick();
  });
  const musicTick = async () => {
    if (song === null) return;
    const playing = await nowPlaying();
    const json = JSON.stringify(playing);
    if (song === null || json === song || win.isDestroyed()) return;
    song = json;
    win.webContents.send('music', playing);
  };
  setInterval(musicTick, 5000);

  // Copy the page's warnings and errors into dachi.log, where they're otherwise invisible.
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
    globalShortcut.unregister('Escape'); // a new page has nothing open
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
