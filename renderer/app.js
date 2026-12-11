// Glue: your own activity (from Electron) + your friends' (from Supabase Presence) → chibis.
const params = new URLSearchParams(location.search);
const me = {
  // Keyed by name so a restart replaces your old entry instead of leaving a ghost for ~30s.
  id: params.get('name') || 'me',
  name: params.get('name') || 'me',
  color: params.get('color') || '#e8442e',
  activity: { kind: 'idle' },
  typing: false, // pressing keys right now (or within the last second)
};
// Saved per name, so a second test copy on the same laptop keeps its own face.
const FACE_KEY = `face:${me.name}`;
me.face = localStorage.getItem(FACE_KEY) || '';
const group = params.get('group') || 'hackathon';
const supabaseUrl = params.get('supabaseUrl');
const supabaseKey = params.get('supabaseKey');
const inElectron = Boolean(window.tomodachi);
const demo = params.get('demo') || !supabaseUrl || !inElectron;

const ground = document.getElementById('ground');
const statusEl = document.getElementById('status');
const statusToggle = document.getElementById('status-toggle');
const statusShow = document.getElementById('status-show');
const statusAll = document.getElementById('status-all');
// The corner eye hides every dachi on your screen (yours, friends', NPCs). Only on your screen.
const ALL_HIDDEN_KEY = 'hidden:all';
let allHidden = Boolean(localStorage.getItem(ALL_HIDDEN_KEY));
// Hiding your own dachi only takes it off your screen; friends still see you. Remembered per name.
const HIDDEN_KEY = `hidden:${me.name}`;
let meHidden = Boolean(localStorage.getItem(HIDDEN_KEY));
const guys = new Map(); // id -> Guy
let friends = new Map(); // id -> { name, color, activity }
const bots = new Map();
const vanishQuietly = new Set(); // ids to remove without a ghost (e.g. an app that was never open)

function render() {
  const everyone = new Map([...(meHidden ? [] : [[me.id, me]]), ...friends, ...bots]);
  for (const [id, person] of everyone) {
    if (!guys.has(id)) {
      const guy = new window.Guy(id, ground);
      if (id === me.id) guy.makeMine();
      guys.set(id, guy);
    }
    guys.get(id).update(person);
  }
  for (const [id, guy] of guys) {
    if (!everyone.has(id)) {
      // Left (quit their app): float away as a ghost, unless it should just quietly not be there.
      if (vanishQuietly.delete(id)) guy.remove();
      else guy.ghost();
      guys.delete(id);
    }
  }
  // The group button: green while you're really connected, gray otherwise. The group's name and
  // headcount only show in its tooltip.
  statusToggle.classList.toggle('online', connected);
  statusToggle.classList.toggle('unavailable', !canConnect);
  statusToggle.title = !canConnect
    ? 'Offline: no group set up (add Supabase to .env)'
    : connected
      ? `${group} · ${friends.size + 1} online · click to go offline`
      : channel
        ? `${group} · connecting… · click to go offline`
        : `${group} · offline · click to go online`;
  statusShow.hidden = !meHidden;
  ground.classList.toggle('all-hidden', allHidden);
  statusAll.classList.toggle('off', allHidden);
  statusAll.title = allHidden ? 'Show the dachi' : 'Hide all the dachi (only on your screen)';
}

statusAll.addEventListener('click', () => {
  allHidden = !allHidden;
  if (allHidden) localStorage.setItem(ALL_HIDDEN_KEY, '1');
  else localStorage.removeItem(ALL_HIDDEN_KEY);
  render();
});

function setMeHidden(hidden) {
  meHidden = hidden;
  if (hidden) {
    localStorage.setItem(HIDDEN_KEY, '1');
    vanishQuietly.add(me.id); // just gone, not a ghost: you didn't leave anything
  } else {
    localStorage.removeItem(HIDDEN_KEY);
  }
  render();
}
document.addEventListener('hide-me', () => setMeHidden(true));
statusShow.addEventListener('click', () => setMeHidden(false));

// ---------- Supabase Presence ----------
// Going offline is remembered per group, so the app stays offline after a restart until you rejoin.
const OFFLINE_KEY = `offline:${group}`;
const canConnect = Boolean(supabaseUrl && supabaseKey && window.supabase);
let client = null;
let channel = null; // the group's channel while you want to be online
let connected = false; // and whether Supabase has actually let you in

function connect() {
  if (!canConnect || channel) return;
  client ??= window.supabase.createClient(supabaseUrl, supabaseKey);
  const mine = client.channel(`tomodachi:${group}`, { config: { presence: { key: me.id } } });
  channel = mine;
  mine
    .on('presence', { event: 'sync' }, () => {
      if (channel !== mine) return; // a late message from a channel we've already left
      const state = mine.presenceState();
      friends = new Map();
      for (const [id, metas] of Object.entries(state)) {
        if (id === me.id || !metas.length) continue;
        const { name, color, activity, face, typing } = metas[metas.length - 1];
        friends.set(id, { name, color, activity, face, typing: typing === true });
      }
      render();
    })
    .subscribe((status, err) => {
      if (channel !== mine) return;
      connected = status === 'SUBSCRIBED';
      if (connected) publish();
      else console.warn(`Supabase channel ${status}`, err?.message || '');
      render();
    });
}

// Leave the group: friends see you float off as a ghost, and theirs float off here.
// Your own chibi and the agent NPCs carry on as before.
function disconnect() {
  if (!channel) return;
  const leaving = channel;
  channel = null;
  connected = false;
  client.removeChannel(leaving);
  friends = new Map();
  render();
}

if (canConnect && !localStorage.getItem(OFFLINE_KEY)) connect();

statusToggle.addEventListener('click', () => {
  if (!canConnect) return;
  if (channel) {
    localStorage.setItem(OFFLINE_KEY, '1');
    disconnect();
  } else {
    localStorage.removeItem(OFFLINE_KEY);
    connect();
    render();
  }
});
// The overlay lets clicks fall through; catch them while the pointer is over one of the badge's buttons.
for (const button of statusEl.querySelectorAll('button')) {
  button.addEventListener('mouseenter', () => window.tomodachi?.setIgnoreMouse(false));
  button.addEventListener('mouseleave', () => window.tomodachi?.setIgnoreMouse(true));
}

function publish() {
  if (!channel) return;
  channel.track({ name: me.name, color: me.color, activity: me.activity, face: me.face, typing: me.typing });
}

// ---------- your own activity ----------
function setMyActivity(activity) {
  me.activity = activity;
  publish();
  render();
}

if (inElectron) {
  window.tomodachi.onActivity(setMyActivity);
  window.tomodachi.onTyping((typing) => {
    me.typing = typing;
    publish();
    render();
  });
  window.tomodachi.onFace((dataUrl) => {
    me.face = dataUrl;
    localStorage.setItem(FACE_KEY, dataUrl);
    publish();
    render();
  });
}

// ---------- AI agents as NPCs: they type while working, hop when done, nap otherwise ----------
const WAKE_HOP_MS = 1200; // the hop when one wakes up
const STAY_AWAKE_MS = 30000; // how long it stays up once you leave its app
const AGENTS = [
  { id: 'claude', name: 'Claude', color: '#d97757', app: 'Claude', logo: 'claude' },
  { id: 'coco', name: 'CoCo', color: '#29b5e8', app: 'Cortex Code', logo: 'snowflake' },
];

function makeAgentNpc({ id, name, color, app, logo }) {
  const views = {
    thinking: { kind: 'app', app, label: 'thinking…' },
    done: { kind: 'idle', label: 'done! check the chat', done: true },
    idle: { kind: 'away', label: 'napping · click to wake', nap: true },
    waking: { kind: 'idle', label: 'awake!', done: true },
    awake: { kind: 'idle', label: 'ready when you are' },
  };
  const bot = { name, color, npc: true, logo, activity: views.idle };
  bots.set(`npc-${id}`, bot);
  let runningKnown = false;
  let reported = 'idle'; // what the agent's hooks last said: thinking, done or idle
  let front = false; // is the agent's app the active window?
  let awakeUntil = 0;
  let hopUntil = 0;
  let shown = '';
  // Work news wins; otherwise it hops awake, stays up while you're in its app (and a while after),
  // then naps.
  const view = (now) => {
    if (reported === 'thinking' || reported === 'done') return reported;
    if (now < hopUntil) return 'waking';
    if (front || now < awakeUntil) return 'awake';
    return 'idle';
  };
  const update = () => {
    const v = view(Date.now());
    if (v === shown) return;
    shown = v;
    bot.activity = views[v];
    bot.typing = v === 'thinking'; // an agent at work types the whole time
    render();
  };
  const wake = () => {
    const now = Date.now();
    if (shown === 'idle') hopUntil = now + WAKE_HOP_MS;
    awakeUntil = Math.max(awakeUntil, now + WAKE_HOP_MS + STAY_AWAKE_MS);
    update();
  };
  setInterval(update, 500);
  update();
  return {
    setStatus(state, { stayUp = true } = {}) {
      // You just read what it finished: stay up with you instead of dozing straight off.
      if (stayUp && reported === 'done' && state === 'idle') awakeUntil = Date.now() + STAY_AWAKE_MS;
      if (!stayUp) awakeUntil = 0;
      reported = state;
      update();
    },
    setFront(isFront) {
      front = isFront;
      if (isFront) wake();
      else awakeUntil = Math.max(awakeUntil, Date.now() + STAY_AWAKE_MS);
      update();
    },
    click() {
      window.tomodachi?.focusAgent(id);
      wake();
    },
    // Its app quit: off it floats as a ghost. Reopened: back it comes. (Not open at launch: just absent.)
    setRunning(running) {
      if (!running && !runningKnown) vanishQuietly.add(`npc-${id}`);
      runningKnown = true;
      if (running) bots.set(`npc-${id}`, bot);
      else bots.delete(`npc-${id}`);
      render();
    },
  };
}

const agentNpcs = new Map(AGENTS.map((a) => [a.id, makeAgentNpc(a)]));
document.addEventListener('npc-click', ({ detail: guyId }) => {
  agentNpcs.get(guyId.replace(/^npc-/, ''))?.click();
});

if (inElectron) {
  window.tomodachi.onAgentStatus((id, state) => agentNpcs.get(id)?.setStatus(state));
  window.tomodachi.onAgentFront((id, isFront) => agentNpcs.get(id)?.setFront(isFront));
  window.tomodachi.onAgentRunning((id, running) => agentNpcs.get(id)?.setRunning(running));
} else {
  // In a browser there are no agents to watch: act it out, each on its own rhythm.
  const cycle = [['thinking', 9000], ['done', 5000], ['idle', 8000]];
  [...agentNpcs.values()].forEach((npc, n) => {
    let i = -1;
    const next = () => {
      i = (i + 1) % cycle.length;
      npc.setStatus(cycle[i][0], { stayUp: false }); // straight to the nap, so the demo shows it
      setTimeout(next, cycle[i][1]);
    };
    setTimeout(next, 1500 + n * 6000);
  });
}

// ---------- demo friends (no Supabase yet, or DEMO_FRIENDS=1) ----------
const SCRIPT = [
  { kind: 'web', app: 'Chrome', host: 'youtube.com', label: 'watching YouTube' },
  { kind: 'incognito', app: 'Chrome', label: 'browsing… privately' },
  { kind: 'meeting', app: 'zoom.us', label: 'in a meeting' },
  { kind: 'app', app: 'Visual Studio Code', label: 'using Visual Studio Code' },
  { kind: 'web', app: 'Chrome', host: 'supabase.com', label: 'on supabase.com' },
  { kind: 'app', app: 'Spotify', label: 'using Spotify' },
  { kind: 'away' },
  { kind: 'idle' },
];
if (demo) {
  const cast = [
    ['Mika', '#ff7ab6'],
    ['Juno', '#7bd389'],
  ];
  cast.forEach(([name, color], i) => {
    const bot = { name, color, activity: SCRIPT[i * 2] };
    bots.set(`bot-${name}`, bot);
    let step = i * 2;
    setInterval(() => {
      step = (step + 1) % SCRIPT.length;
      bot.activity = SCRIPT[step];
      render();
    }, 9000 + i * 2500);
  });
  // Pretend typing: bursts of a few seconds, with pauses in between.
  const fakeTyping = (person) => {
    const flip = () => {
      person.typing = !person.typing;
      render();
      setTimeout(flip, person.typing ? 1500 + Math.random() * 3000 : 1000 + Math.random() * 2500);
    };
    flip();
  };
  for (const bot of bots.values()) if (!bot.npc) fakeTyping(bot);
  if (!inElectron) fakeTyping(me);
  // Now and then Juno quits the app (floats off as a ghost) and comes back.
  const juno = bots.get('bot-Juno');
  setInterval(() => {
    bots.delete('bot-Juno');
    render();
    setTimeout(() => {
      bots.set('bot-Juno', juno);
      render();
    }, 7000);
  }, 35000);
  // Outside Electron (e.g. opened in a browser) there's no detector, so cycle "me" too.
  if (!inElectron) {
    let step = 0;
    setMyActivity(SCRIPT[0]);
    setInterval(() => setMyActivity(SCRIPT[(step = (step + 3) % SCRIPT.length)]), 7000);
  }
}

// ---------- ?tune=1: live sliders for the face ----------
if (params.get('tune')) {
  document.body.style.background = '#7a8a9a';
  ground.style.zoom = '2.5';
  const sliders = [
    { key: 'pupil', label: 'Pupil width', unit: '% of eyelid', min: 20, max: 150, step: 5, start: 60 },
    { key: 'eyes', label: 'Eye spacing', unit: '% of head', min: 10, max: 70, step: 1, start: 50 },
  ];
  const panel = document.createElement('div');
  panel.style.cssText =
    'position:fixed;top:8px;left:50%;transform:translateX(-50%);pointer-events:auto;' +
    'background:#fff;color:#111;padding:6px 12px;border-radius:10px;font-size:13px;' +
    'box-shadow:0 2px 8px #0004;display:grid;grid-template-columns:auto auto auto;gap:4px 8px;' +
    'align-items:center;white-space:nowrap';
  for (const s of sliders) {
    const value = Number(params.get(s.key)) || s.start;
    const row = document.createElement('div');
    row.style.display = 'contents';
    row.innerHTML = `<span>${s.label}</span>
      <input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${value}">
      <span><b>${value}</b>${s.unit}</span>`;
    const input = row.querySelector('input');
    input.addEventListener('input', () => {
      row.querySelector('b').textContent = input.value;
      window.setFaceSetting(s.key, Number(input.value));
    });
    panel.appendChild(row);
  }
  document.body.appendChild(panel);
}

// ---------- animation loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const guy of guys.values()) guy.tick(now, dt);
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
