// Glue: your own activity (from Electron) + your friends' (from Supabase Presence) → chibis.
const params = new URLSearchParams(location.search);
const KEPT = params.get('name') || 'me'; // what's kept on this computer is kept under this, whatever friends call you
const me = {
  // Keyed by name so a restart replaces your old entry instead of leaving a ghost for ~30s.
  id: KEPT,
  name: params.get('shown') || KEPT, // what friends see: set in the group window
  color: params.get('color') || '#e8442e',
  activity: { kind: 'idle' },
  typing: false, // pressing keys right now (or within the last second)
};
// Saved per name, so a second test copy on the same laptop keeps its own face.
const FACE_KEY = `face:${KEPT}`;
// Your head's either drawn or your last selfie. The selfie's kept here while the drawn one's on, and friends don't get it then.
const HEAD_KEY = `head:${KEPT}`;
const myPhoto = () => localStorage.getItem(FACE_KEY) || '';
me.face = localStorage.getItem(HEAD_KEY) === 'drawn' ? '' : myPhoto();
// The body color you picked; until you do, COLOR from .env or one that goes with your name.
const COLOR_KEY = `color:${KEPT}`;
const LAST_MIXED_KEY = `mixed:${KEPT}`; // the last one you mixed yourself, kept while you wear another
Object.assign(me, pickedColor(parseHex(localStorage.getItem(COLOR_KEY)) || bodyColor(KEPT, me.color)));
let group = null; // { room, me } once you're in one: its channel, and your id there
const supabaseUrl = params.get('supabaseUrl');
const supabaseKey = params.get('supabaseKey');
const inElectron = Boolean(window.tomodachi);
const demo = params.get('demo') || !supabaseUrl || !inElectron;

const ground = document.getElementById('ground');
const corner = document.getElementById('corner');
// "Hide everyone" in the menu hides every dachi on your screen (yours, friends', NPCs). Only on your screen.
const ALL_HIDDEN_KEY = 'hidden:all';
let allHidden = Boolean(localStorage.getItem(ALL_HIDDEN_KEY));
// Hiding your own dachi only takes it off your screen; friends still see you. Remembered per name.
const HIDDEN_KEY = `hidden:${KEPT}`;
let meHidden = Boolean(localStorage.getItem(HIDDEN_KEY));
let peeking = false; // hidden dachi are looking over the bottom edge, because your mouse is there
const myColor = () => bodyColor(me.name, me.color, me.custom);
const guys = new Map(); // id -> Guy
setUpFriendships({ self: me.id, kept: () => !demo });
// The optional features (features.js), and what they share with friends.
features.setUp({
  self: me.id,
  name: KEPT,
  myId: () => group?.me ?? me.id,
  guys: () => [...guys.values()].filter((guy) => !guy.hidden),
  kept: !demo,
  everyone: () => [...friends],
  whose: (id) => (id === group?.me ? me.id : owner.get(id) ?? id),
  changed: () => {
    me.extras = features.news();
    me.person = features.ask('person');
    publish();
    render();
  },
  takeKeys: (on) => window.tomodachi?.takeKeys(on),
});
me.extras = features.news();
let friends = new Map(); // id -> { name, color, activity }: everyone else in the group, your own phone too
let people = new Map(); // id -> the same, one for each person, you too (people.js). This is what's on screen
let owner = new Map(); // anyone's id -> the id of the dachi they are here
let known = demo ? {} : loadPeople(); // whose phone is whose
const bots = new Map();
const vanishQuietly = new Set(); // ids to remove without a ghost (e.g. an app that was never open)

function render() {
  if (!allHidden && !meHidden) peeking = false;
  const one = onePerPerson([[me.id, me], ...friends], known, me.id);
  learnPeople(known, one.known, guys, !demo);
  ({ people, known, owner } = one);
  const everyone = new Map([...people, ...bots]);
  for (const [id, person] of everyone) {
    const isNew = !guys.has(id);
    if (isNew) {
      const guy = new window.Guy(id, ground);
      if (id === me.id) {
        guy.makeMine();
        if (inElectron) setUpLook(guy, { 
          onColor: setMyColor,
          onFace: setMyFace,
          onHead: setMyHead,
          myPhoto,
          lastMixed: () => localStorage.getItem(LAST_MIXED_KEY) || '',
          askCamera: window.tomodachi.askCamera,
          takeKeys: window.tomodachi.takeKeys,
        });
      }
      guys.set(id, guy);
    }
    guys.get(id).update(person);
    // Hidden dachi wait below the screen. One that turns up while they're hidden starts out there.
    guys.get(id).setHidden(allHidden || (meHidden && id === me.id), { now: isNew });
    guys.get(id).peeking = peeking;
  }
  for (const [id, guy] of guys) {
    if (!everyone.has(id)) {
      // Left (quit their app): float away as a ghost, unless it should just quietly not be there.
      // (Nor should a ghost rise out of nowhere from one you can't see.)
      // Nor if it's still here, as someone's other device: they just became one.
      if (vanishQuietly.delete(id) || guy.gone || (one.owner.has(id) && one.owner.get(id) !== id)) guy.remove();
      else guy.ghost();
      guys.delete(id);
    }
  }
  corner.hidden = [...guys.values()].some((guy) => !guy.hidden);
  window.tomodachi?.watchEdge(allHidden || meHidden);
}

function setAllHidden(hidden) {
  allHidden = hidden;
  if (allHidden) localStorage.setItem(ALL_HIDDEN_KEY, '1');
  else localStorage.removeItem(ALL_HIDDEN_KEY);
  render();
}

// Asking for your own dachi means wanting to see it, even if everyone's hidden.
function showMe() {
  setMeHidden(false);
  setAllHidden(false);
}

function setMeHidden(hidden) {
  meHidden = hidden;
  if (hidden) {
    localStorage.setItem(HIDDEN_KEY, '1');
  } else {
    localStorage.removeItem(HIDDEN_KEY);
  }
  render();
}
// Bring the mouse to the bottom of the screen and whoever's hidden peeks out, until you move away.
// Click one while they're peeking and they all come back up.
window.tomodachi?.onEdge((near) => {
  peeking = near && !held;
  render();
});
document.addEventListener('peek-click', showMe);
window.tomodachi?.onName?.((name) => {
  me.name = name;
  publish();
  render();
});

// ---------- the right-click menu ----------
function menuItems(mine) {
  const choice = (label, icon, color, run) => ({ label, icon, color, run });
  const items = [];
  if (group) {
    const here = [...people].filter(([id, f]) => id !== me.id && f.activity.kind !== 'distracted' && !f.dropped).length + 1;
    items.push(connected ? { note: String(here), title: `${here} online`, on: true } : { note: channel ? '…' : '–', title: channel ? 'connecting' : 'offline', on: false });
  }
  if (mine) items.push(choice('Hide my dachi', 'hide', 'violet', () => setMeHidden(true)));
  if (meHidden) items.push(choice('Show my dachi', 'show', 'yellow', showMe));
  items.push(
    allHidden
      ? choice('Show everyone', 'showAll', 'yellow', () => setAllHidden(false))
      : choice('Hide everyone', 'hideAll', 'violet', () => setAllHidden(true)),
    null,
  );
  const openGroup = (action) => () => window.tomodachi?.openGroup(action);
  if (group) {
    items.push(
      choice('Invite friends', 'group', 'pink', openGroup('invite')),
      channel ? choice('Go offline', 'offline', 'orange', () => setOnline(false)) : choice('Go online', 'online', 'green', () => setOnline(true)),
      choice('Leave group', 'leave', 'red', openGroup('leave')),
    );
  } else {
    items.push(
      choice('Start a group', 'group', 'green', openGroup('start')),
      choice('Join a group', 'join', 'blue', openGroup('join')),
    );
  }
  items.push(null, choice('Quit', 'quit', 'red', () => window.tomodachi?.quit()));
  return items;
}
document.addEventListener('dachi-menu', ({ detail: { id, x, y } }) => {
  const color = getComputedStyle(guys.get(id).el).getPropertyValue('--c');
  openMenu({ x, y, color, items: features.change('menu', menuItems(id === me.id), guys.get(id)) });
});

// With no dachi on screen there's nothing to right-click, so a small button in the corner stands in.
corner.append(headSvg());
corner.style.setProperty('--c', myColor());
for (const type of ['click', 'contextmenu']) {
  corner.addEventListener(type, (e) => {
    e.preventDefault();
    const { left, top } = corner.getBoundingClientRect();
    openMenu({ x: left, y: top, color: myColor(), items: menuItems(false) });
  });
}
corner.addEventListener('mouseenter', () => captureMouse(true));
corner.addEventListener('mouseleave', () => captureMouse(false));

// ---------- your group, over Supabase Presence ----------
// Everything is locked before it's sent and unlocked after it arrives (group.js, in the main process),
// so the server only passes scrambled data around.
const canConnect = Boolean(supabaseUrl && supabaseKey && window.supabase && inElectron);
let client = null;
let channel = null; // the group's channel while you want to be online
let connected = false; // and whether Supabase has actually let you in
let goodbye = null; // "bye", locked and ready to send: leaving a group takes away its key
const BYE_MS = 8000; // how long a goodbye gets to go out

// Going offline is remembered per group, so the app stays offline after a restart until you rejoin.
const offlineKey = () => `offline:${group.room}`;

function connect() {
  if (!canConnect || !group || channel) return;
  client = window.supabase.createClient(supabaseUrl, supabaseKey);
  const { room, me: myId } = group;
  goodbye = null;
  window.tomodachi.seal(room, { name: me.name, activity: { kind: 'bye' } }).then((box) => {
    if (channel === mine) goodbye = box;
  });
  const mine = client.channel(`tomodachi:${room}`, { config: { presence: { key: myId } } });
  channel = mine;
  let syncs = 0;
  mine
    .on('presence', { event: 'sync' }, async () => {
      const sync = ++syncs;
      const boxes = Object.entries(mine.presenceState())
        .filter(([id, metas]) => id !== myId && metas.length)
        .map(([id, metas]) => [id, metas[metas.length - 1].box]);
      const opened = await window.tomodachi.open(room, boxes);
      if (channel !== mine || sync !== syncs) return; // we've left, or there's newer news
      friends = mergeFriends(friends, opened, Date.now());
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

// Leave the room: friends see you float off as a ghost, and theirs float off here.
// Your own chibi and the agent NPCs carry on as before.
// Without a goodbye, friends would think your laptop went to sleep. The server passes news on in batches, a few
// seconds apart, and hanging up too soon would cancel it, so stay on the line a bit. Resolves once that's over.
async function disconnect() {
  if (!channel) return;
  const [leaving, line, tell] = [channel, client, connected && goodbye];
  channel = null;
  client = null; // going back online meanwhile gets a line of its own
  connected = false;
  friends = new Map();
  render();
  if (tell) {
    leaving.track({ box: tell });
    await new Promise((resolve) => setTimeout(resolve, BYE_MS));
  }
  line.realtime.disconnect();
}
window.tomodachi?.onQuitting(async () => {
  await disconnect();
  window.tomodachi.saidGoodbye();
});

if (canConnect) {
  window.tomodachi.getGroup().then((saved) => {
    group = saved;
    if (group && params.get('joined')) joinedRoom(); // you got here by joining it: the invite said which server to load with
    if (group && !localStorage.getItem(offlineKey())) connect();
    render();
  });
  // You started, joined or left a group in the group window.
  window.tomodachi.onGroup((next) => {
    disconnect();
    if (group) localStorage.removeItem(offlineKey());
    group = next;
    if (group) joinedRoom(); // friendship.js: you're the new one there
    if (group) localStorage.removeItem(offlineKey());
    connect();
    render();
  });
}

// Keep "5 min" on the name tags up to date, and in the end drop friends who left the phone page.
setInterval(() => {
  friends = ageFriends(friends, Date.now());
  render();
}, 60_000);

function setOnline(on) {
  if (on) {
    localStorage.removeItem(offlineKey());
    connect();
    render();
  } else {
    localStorage.setItem(offlineKey(), '1');
    disconnect();
  }
}

let publishes = 0;
async function publish() {
  if (!connected) return; // connecting publishes
  const mine = channel;
  const latest = ++publishes;
  const box = await window.tomodachi.seal(group.room, newsOf(me)); // friends.js
  if (box && channel === mine && latest === publishes) mine.track({ box });
}

// ---------- your own activity ----------
function setMyActivity(activity) {
  me.since = sinceWhen(me, activity, Date.now());
  me.activity = activity;
  publish();
  render();
}

// ---------- your own look (look.js) ----------
function setMyFace(dataUrl, wide) {
  localStorage.setItem(FACE_KEY, dataUrl);
  features.tell('photo', dataUrl, wide);
  setMyHead('photo');
}
// 'drawn' or 'photo'.
function setMyHead(kind) {
  localStorage.setItem(HEAD_KEY, kind);
  me.face = kind === 'drawn' ? '' : myPhoto();
  render(); // before what the features share, which goes by it
  me.extras = features.news();
  publish();
  render();
}
let colorNews = 0;
function setMyColor(color) {
  Object.assign(me, pickedColor(color));
  localStorage.setItem(COLOR_KEY, color);
  if (me.custom) localStorage.setItem(LAST_MIXED_KEY, color);
  corner.style.setProperty('--c', myColor());
  render();
  // Dragging around the picker changes it many times a second: friends get where it ends up.
  clearTimeout(colorNews);
  colorNews = setTimeout(publish, 300);
}

if (inElectron) {
  window.tomodachi.onActivity(setMyActivity);
  window.tomodachi.onTyping((typing) => {
    me.typing = typing;
    publish();
    render();
  });
}

// ---------- AI agents as NPCs: they think and type while working, hop when done or waiting for you, nap otherwise ----------
const WAKE_HOP_MS = 1200; // the hop when one wakes up
const STAY_AWAKE_MS = 30000; // how long it stays up once you leave its app
const AGENTS = [
  { id: 'claude', name: 'Claude', color: '#d97757', app: 'Claude', logo: 'claude' },
  { id: 'coco', name: 'CoCo', color: '#29b5e8', app: 'Cortex Code', logo: 'snowflake' },
];

function makeAgentNpc({ id, name, color, app, logo }) {
  const views = {
    thinking: { kind: 'thinking', label: 'thinking…' },
    working: { kind: 'app', app, label: 'working…' }, // using a tool: running a command, editing a file…
    waiting: { kind: 'idle', label: 'waiting for your OK', done: true }, // `done` is what makes it hop
    done: { kind: 'idle', label: 'done! check the chat', done: true },
    idle: { kind: 'away', label: 'napping · click to wake', nap: true },
    waking: { kind: 'idle', label: 'awake!', done: true },
    awake: { kind: 'idle', label: 'ready when you are' },
  };
  const bot = { name, color, npc: true, logo, activity: views.idle };
  bots.set(`npc-${id}`, bot);
  let runningKnown = false;
  let reported = 'idle'; // what the agent's hooks last said: thinking, working, waiting, done or idle
  let front = false; // is the agent's app the active window?
  let awakeUntil = 0;
  let hopUntil = 0;
  let shown = '';
  // Work news wins; otherwise it hops awake, stays up while you're in its app (and a while after),
  // then naps.
  const view = (now) => {
    if (reported !== 'idle') return reported;
    if (now < hopUntil) return 'waking';
    if (front || now < awakeUntil) return 'awake';
    return 'idle';
  };
  const update = () => {
    const v = view(Date.now());
    if (v === shown) return;
    shown = v;
    bot.activity = views[v];
    bot.since = ['thinking', 'working', 'waiting', 'done'].includes(v) ? Date.now() : undefined; // naps don't need timing
    bot.typing = v === 'working';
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
  const cycle = [['thinking', 5000], ['waiting', 4000], ['working', 6000], ['done', 5000], ['idle', 8000]];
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
  { kind: 'afk', label: 'afk' },
  { kind: 'away' },
  { kind: 'idle' },
  { kind: 'web', app: 'Chrome', host: 'tiktok.com', label: 'on tiktok.com' },
  { kind: 'web', app: 'Chrome', host: 'reddit.com', label: 'on reddit.com' },
];
if (demo) {
  const cast = [
    ['Mika', '#ff7ab6'],
    ['Juno', '#7bd389'],
  ];
  cast.forEach(([name, color], i) => {
    const pretendSince = () => Date.now() - Math.random() * 90 * 60_000;
    const bot = { name, color, activity: SCRIPT[i * 2], since: pretendSince() };
    bots.set(`bot-${name}`, bot);
    let step = i * 2;
    setInterval(() => {
      step = (step + 1) % SCRIPT.length;
      bot.activity = SCRIPT[step];
      bot.since = pretendSince();
      render();
    }, 9000 + i * 2500);
  });
  // Friends on the phone page: one who's there, and one who has left it.
  bots.set('bot-Kai', { name: 'Kai', activity: { kind: 'phone', label: 'focused' }, since: Date.now() - 12 * 60_000 });
  bots.set('bot-Nori', { name: 'Nori', activity: { kind: 'distracted', label: 'distracted' }, since: Date.now() - 8 * 60_000 });
  // They have personalities too, if those features are on.
  const pretendExtras = () => {
    [...bots.values()].filter((bot) => !bot.npc).forEach((bot, i) => (bot.extras = features.pretend(bot.extras, i)));
    render();
  };
  pretendExtras();
  setInterval(pretendExtras, 4000);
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
    'background:var(--paper);padding:6px 12px;border:2.5px solid var(--line);border-radius:14px;font-size:12px;' +
    'display:grid;grid-template-columns:auto auto auto;gap:4px 8px;' +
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
  features.tick(now);
  followHeads(guys.values());
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
