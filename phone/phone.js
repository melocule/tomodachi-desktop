// Tomodachi on a phone: the same room as the desktop app, in a web page. You join with a friend's invite
// link, see everyone's dachi, and they see yours. A web page can't tell what else you do on your phone,
// only whether it's showing, so that's all it shares: "here", or "distracted" once you leave the page.
import { seal, open, keysOf, isGroup, join, cleanCode } from './pairing.js';

const $ = (id) => document.getElementById(id);
const demo = new URLSearchParams(location.search).has('demo');
const HELLO_MS = 1500; // how often a joiner asks again
const JOIN_MS = 15000; // and for how long
const STALE_MS = 5000; // after being hidden this long, don't trust the old connection
const BYE_MS = 8000; // how long a goodbye gets to go out
// Which member of the group you are comes from this phone's own random seed, not from your name.
const MEMBER = 'phone';

const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
const save = (key, value) =>
  value === null ? localStorage.removeItem(key) : localStorage.setItem(key, JSON.stringify(value));

// ---------- the invite link ----------
// phone/#u=<server address>&k=<publishable key>&c=<invite code>. Browsers never send the part after # to
// any server. Keep what it says, then take it out of the address bar.
let linkCode = '';
function readLink() {
  const link = new URLSearchParams(location.hash.slice(1));
  const [url, key] = [link.get('u') || '', link.get('k')];
  if (url.startsWith('https://') && key) save('phone:server', { url, key });
  linkCode = cleanCode(link.get('c'));
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
readLink();

const savedGroup = load('phone:group');
let group = isGroup(savedGroup) ? savedGroup : null;
const me = { name: load('phone:name') || '', activity: { kind: 'phone', label: 'here' } };
let friends = new Map();

// ---------- what's on screen ----------
const ground = $('ground');
const guys = new Map(); // id -> Guy
let connected = false;

function show(section) {
  for (const id of ['no-link', 'join', 'room']) $(id).hidden = id !== section;
}

// The dachi roam the whole screen, seen from above like a top-down game: from the bottom edge up to
// where a dachi's head would reach the top (its box is 120px tall at 1.35 scale; the head ends ~90px up).
const FLOOR_TOP = 100; // px kept clear above the floor's far edge for the head
// They keep their feet off the card with the words and buttons. Coming up to it from below, their head
// and body may overlap it. Where the feet are in a dachi's box, in px on screen:
const FEET = { left: 27, right: 54, tall: 16 };
const FEET_GAP = 4; // px between the feet and the card
let floor = { near: 0, far: 0 };
window.setDachiFloor(() => floor);
function measureFloor() {
  const box = ground.getBoundingClientRect();
  const card = $('room').getBoundingClientRect();
  floor = {
    near: 0,
    far: Math.max(0, box.height - FLOOR_TOP),
    off: {
      left: card.left - FEET.right - FEET_GAP,
      right: card.right - FEET.left + FEET_GAP,
      near: box.bottom - card.bottom - FEET.tall - FEET_GAP,
      far: box.bottom - card.top + FEET_GAP,
    },
  };
}

// A new dachi turns up where there's the most room.
function newGuy(id) {
  const guy = new window.Guy(id, ground);
  const others = [...guys.values()];
  const room = (s) => Math.min(Infinity, ...others.map((o) => Math.hypot(o.x - s.x, o.depth - s.depth)));
  const spots = Array.from({ length: 24 }, () => {
    guy.pickTarget();
    return { x: guy.target, depth: guy.targetDepth };
  });
  const best = spots.reduce((a, b) => (room(b) > room(a) ? b : a));
  guy.x = guy.target = best.x;
  guy.depth = guy.targetDepth = best.depth;
  return guy;
}

function render() {
  if ($('room').hidden) return;
  const everyone = new Map([['me', me], ...friends]);
  const here = 1 + [...friends.values()].filter((f) => f.activity.kind !== 'distracted').length;
  $('online').textContent = connected || demo ? `${here} online` : 'Connecting…';
  $('people').replaceChildren(...[...everyone].map(([id, person]) => personRow(id, person)));
  measureFloor(); // the list is what sets the card's size, and new dachi need to know where they can stand
  for (const [id, person] of everyone) {
    if (!guys.has(id)) guys.set(id, newGuy(id));
    guys.get(id).update(person);
  }
  for (const [id, guy] of guys) {
    if (everyone.has(id)) continue;
    guy.ghost();
    guys.delete(id);
  }
}

function personRow(id, person) {
  const row = document.createElement('li');
  row.classList.toggle('distracted', person.activity.kind === 'distracted');
  const head = window.headSvg();
  head.style.setProperty('--c', window.bodyColor(person.name, person.color));
  const text = document.createElement('div');
  const name = document.createElement('b');
  name.textContent = id === 'me' ? `${person.name} (you)` : person.name;
  const doing = document.createElement('span');
  doing.textContent = person.activity.label || (person.activity.kind === 'away' ? 'away' : 'wandering around');
  text.append(name, doing);
  row.append(head, text);
  return row;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (guys.size) measureFloor();
  for (const guy of guys.values()) guy.tick(now, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- the room ----------
let client = null;
let channel = null;
let boxes = null; // what to share for each state, already locked

function newClient() {
  const { url, key } = load('phone:server');
  return window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function connect() {
  disconnect();
  const mine = newClient();
  client = mine;
  const keys = await keysOf(group, MEMBER);
  const lock = (activity) => seal(keys.key, keys.me, { name: me.name, activity, face: '', typing: false, phone: true });
  // Locking takes a moment, and the phone may pause the page the instant it's hidden. So all three are
  // locked ahead of time, and leaving the page only has to send one.
  const [here, distracted, bye] = await Promise.all([
    lock({ kind: 'phone', label: 'here, on their phone' }),
    lock({ kind: 'distracted', label: 'distracted' }),
    lock({ kind: 'bye' }),
  ]);
  if (client !== mine) return; // left, or connected again, meanwhile
  boxes = { here, distracted, bye };
  const room = mine.channel(`tomodachi:${keys.room}`, { config: { presence: { key: keys.me } } });
  channel = room;
  let syncs = 0;
  room
    .on('presence', { event: 'sync' }, async () => {
      const sync = ++syncs;
      const present = Object.entries(room.presenceState()).filter(([id, metas]) => id !== keys.me && metas.length);
      const opened = await Promise.all(
        present.map(async ([id, metas]) => [id, await open(keys.key, id, metas[metas.length - 1].box)]),
      );
      if (channel !== room || sync !== syncs) return; // we've left, or there's newer news
      friends = window.mergeFriends(friends, opened, Date.now());
      render();
    })
    .subscribe((status) => {
      if (channel !== room) return;
      connected = status === 'SUBSCRIBED';
      if (connected) tellFriends();
      render();
    });
}

function tellFriends() {
  if (connected) channel.track({ box: document.hidden ? boxes.distracted : boxes.here });
}

function disconnect() {
  client?.realtime.disconnect();
  client = null;
  channel = null;
  connected = false;
}

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if ($('room').hidden) return;
  if (!document.hidden) keepAwake();
  if (demo) return;
  if (document.hidden) {
    hiddenAt = Date.now();
    tellFriends();
  } else if (connected && Date.now() - hiddenAt < STALE_MS) {
    tellFriends();
  } else {
    connect(); // a phone cuts a hidden page's connection without telling it, so start a fresh one
  }
});
setInterval(() => {
  friends = window.ageFriends(friends, Date.now());
  render();
}, 60_000);

// ---------- keeping the screen on ----------
// Otherwise the phone locks itself after a minute, and you'd look distracted for no reason.
let wakeLock = null;
async function keepAwake() {
  if (!('wakeLock' in navigator)) {
    return showWake("This browser can't keep the screen on, so set your phone not to lock by itself.");
  }
  if (wakeLock || document.hidden) return;
  try {
    const held = await navigator.wakeLock.request('screen');
    wakeLock = held;
    held.addEventListener('release', () => {
      if (wakeLock === held) wakeLock = null;
      if (!document.hidden) showWake('Tap to keep the screen on', true);
    });
    showWake('☀️ Your screen stays on');
  } catch {
    showWake('Tap to keep the screen on', true); // some phones only allow it right after a tap
  }
}
function showWake(text, canTap = false) {
  $('wake').textContent = text;
  $('wake').disabled = !canTap;
}
$('wake').addEventListener('click', keepAwake);

// ---------- joining and leaving ----------
const say = (text) => ($('message').textContent = text);

function enterRoom() {
  show('room');
  say('');
  render();
  keepAwake();
  if (!demo) connect();
}

function showJoin() {
  show('join');
  $('name').value = me.name;
  $('code').value = linkCode;
  $('stay').hidden = !group;
}

// Ask the lobby until a friend's open Invite window answers. Resolves to the group, or null.
function askToJoin(code) {
  const attempt = join(code);
  const lobbyClient = newClient();
  let again;
  let giveUp;
  return new Promise((resolve, reject) => {
    const lobby = lobbyClient.channel('tomodachi:lobby');
    const ask = () => lobby.send({ type: 'broadcast', event: 'pair', payload: attempt.hello });
    giveUp = setTimeout(() => resolve(null), JOIN_MS);
    lobby
      .on('broadcast', { event: 'pair' }, async ({ payload }) => {
        const joined = await attempt.take(payload);
        if (joined) resolve(joined);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          clearInterval(again);
          again = setInterval(ask, HELLO_MS);
          ask();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error(status));
      });
  }).finally(() => {
    clearInterval(again);
    clearTimeout(giveUp);
    lobbyClient.realtime.disconnect();
  });
}

$('join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('name').value.trim();
  const code = cleanCode($('code').value);
  if (!name) return say('Friends need a name to see.');
  if (!code) return say('A code is 4 letters or numbers.');
  say('');
  $('join-button').disabled = true;
  $('join-button').textContent = 'Joining…';
  let joined = null;
  let reached = true;
  try {
    joined = await askToJoin(code);
  } catch {
    reached = false;
  }
  $('join-button').disabled = false;
  $('join-button').textContent = 'Join';
  if (!joined) {
    return say(
      reached
        ? "That didn't match an open invite. Check the code, and that your friend's Invite window is still open."
        : "Couldn't reach the server. Check your internet and try again.",
    );
  }
  me.name = name;
  save('phone:name', name);
  // Already in this group (you opened the link again)? Stay the same member, so there aren't two of you.
  if (group?.secret !== joined.secret) {
    group = joined;
    friends = new Map();
  }
  save('phone:group', group);
  linkCode = '';
  enterRoom();
});
$('stay').addEventListener('click', enterRoom);

// Leaving can't be undone without a new invite, so it takes two taps.
let leaving = null;
function resetLeave() {
  clearTimeout(leaving);
  leaving = null;
  $('leave').textContent = 'Leave group';
}
$('leave').addEventListener('click', () => {
  if (demo) return location.assign(location.pathname);
  if (!leaving) {
    $('leave').textContent = 'Really leave?';
    leaving = setTimeout(resetLeave, 4000);
    return;
  }
  resetLeave();
  if (connected) {
    // Say goodbye, so friends see your dachi go rather than look distracted. The server passes news on in
    // batches, a few seconds apart, and hanging up too soon would cancel it, so stay on the line a bit.
    const leavingClient = client;
    channel.track({ box: boxes.bye });
    setTimeout(() => leavingClient.realtime.disconnect(), BYE_MS);
    client = null;
  }
  disconnect();
  group = null;
  save('phone:group', null);
  friends = new Map();
  for (const guy of guys.values()) guy.remove();
  guys.clear();
  wakeLock?.release();
  showJoin();
});

// ---------- start ----------
if (demo) {
  me.name ||= 'You';
  friends = new Map([
    ['mika', { name: 'Mika', activity: { kind: 'web', host: 'youtube.com', label: 'watching YouTube' }, typing: true }],
    ['juno', { name: 'Juno', activity: { kind: 'meeting', label: 'in a meeting' } }],
    ['kai', { name: 'Kai', phone: true, activity: { kind: 'phone', label: 'here, on their phone' } }],
    ['nori', { name: 'Nori', phone: true, since: Date.now(), activity: { kind: 'distracted', label: 'distracted' } }],
  ]);
  enterRoom();
} else if (!load('phone:server')) show('no-link');
else if (group && !linkCode) enterRoom();
else showJoin();

// Opening a new link while the page is already up only changes the part after the #.
window.addEventListener('hashchange', () => {
  readLink();
  if (demo || !linkCode || !load('phone:server')) return;
  disconnect();
  showJoin();
});
