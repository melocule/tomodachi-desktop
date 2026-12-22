// Tomodachi on a phone: the same room as the desktop app, in a web page. You join with a friend's invite
// link or start a group yourself, see everyone's dachi, and they see yours. A web page can't tell what else you do on your phone,
// only whether it's showing, so that's all it shares: "here", or "distracted" once you leave the page.
import { seal, open, keysOf, isGroup, newGroup, invite, join, cleanCode } from './pairing.js';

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
// where a dachi's name tag would reach the Leave group button.
const FLOOR_TOP = 200; // px kept clear above the floor's far edge: the button, then the tag, then the dachi
window.setDachiFloor(() => ({ near: 0, far: Math.max(0, ground.clientHeight - FLOOR_TOP) }));

// A new dachi turns up where there's the most room.
function newGuy(id) {
  const guy = new window.Guy(id, ground);
  const others = [...guys.values()];
  const room = (s) => Math.min(Infinity, ...others.map((o) => Math.hypot(o.x - s.x, o.depth - s.depth)));
  const widest = Math.max(1, window.innerWidth - 100);
  const highest = Math.max(0, ground.clientHeight - FLOOR_TOP);
  const spots = Array.from({ length: 24 }, () => ({ x: Math.random() * widest, depth: Math.random() * highest }));
  const best = spots.reduce((a, b) => (room(b) > room(a) ? b : a));
  guy.x = guy.target = best.x;
  guy.depth = guy.targetDepth = best.depth;
  return guy;
}

function render() {
  if ($('room').hidden) return;
  const everyone = new Map([['me', me], ...friends]);
  for (const [id, person] of everyone) {
    if (!guys.has(id)) guys.set(id, newGuy(id));
    guys.get(id).update(person);
  }
  for (const [id, guy] of guys) {
    if (everyone.has(id)) continue;
    guy.ghost();
    guys.delete(id);
  }
  $('connecting').hidden = connected || demo;
  $('invite').hidden = demo;
}

// Tap a dachi's head to see who it is and what they're doing; tap anywhere else to put the name away.
// (With a mouse, guys.js shows it while you point at one.)
document.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') return;
  for (const guy of guys.values()) {
    const tapped = guy.el.contains(e.target) && guy.mode !== 'fall'; // falling: you dragged and dropped it
    guy.el.classList.toggle('show-tag', tapped);
  }
});

// Keep a showing name all on screen: how far to move it in from the side.
const TAG_EDGE = 6; // px between it and the side of the screen
const TAG_SCALE = 1.35; // .guy's scale in style.css
function fitTags() {
  for (const tag of ground.querySelectorAll('.show-tag .tag')) {
    const shift = Number.parseFloat(tag.style.getPropertyValue('--tag-shift')) || 0;
    const box = tag.getBoundingClientRect();
    const [left, right] = [box.left - shift * TAG_SCALE, box.right - shift * TAG_SCALE];
    const move = Math.max(TAG_EDGE - left, 0) || Math.min(window.innerWidth - TAG_EDGE - right, 0);
    tag.style.setProperty('--tag-shift', `${move / TAG_SCALE}px`);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const guy of guys.values()) guy.tick(now, dt);
  fitTags();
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
  if (!document.hidden && invitation) listenForJoiners(); // back from sending someone the link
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
// Otherwise the phone locks itself after a minute, and you'd look distracted for no reason. Some phones
// only allow it right after a tap, or take it back later, so every tap asks again if it's off.
let wakeLock = null;
async function keepAwake() {
  if (wakeLock || document.hidden || $('room').hidden) return;
  try {
    const held = await navigator.wakeLock.request('screen');
    if (wakeLock || $('room').hidden) return void held.release(); // asked twice, or left meanwhile
    wakeLock = held;
    held.addEventListener('release', () => {
      if (wakeLock === held) wakeLock = null;
    });
  } catch {
    // Not now (or this browser can't): the next tap tries again.
  }
}
document.addEventListener('pointerup', keepAwake);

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

const NEED_NAME = 'Friends need a name to see.';

$('start').addEventListener('click', () => {
  const name = $('name').value.trim();
  if (!name) {
    $('name').focus();
    return say(NEED_NAME);
  }
  me.name = name;
  save('phone:name', name);
  group = newGroup();
  save('phone:group', group);
  friends = new Map();
  linkCode = '';
  enterRoom();
  openInvite(); // a group of one isn't much of a group
});

// ---------- inviting ----------
// Everyone's pairing goes through one "lobby" channel. Nothing in those messages gives the code away.
let invitation = null; // the code on screen; it works only while it's there
let lobbyClient = null;
let countdown = null;

const inviteLink = (code) => {
  const { url, key } = load('phone:server');
  return `${location.origin}${location.pathname}#${new URLSearchParams({ u: url, k: key, c: code })}`;
};

function openInvite() {
  invitation = invite(group);
  $('invite-code').textContent = invitation.code;
  const qr = window.qrcode(0, 'L'); // as small as the link allows, for easy scanning off a screen
  qr.addData(inviteLink(invitation.code));
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  $('share').textContent = 'Share link';
  $('invite-open').hidden = false;
  $('new-code').hidden = true;
  $('invite-note').textContent = 'Connecting…';
  if (!$('invite-card').open) $('invite-card').showModal();
  listenForJoiners();
}

// Answer friends who try the code. Called again when you come back to the page, since the phone cuts a
// hidden page's connection.
function listenForJoiners() {
  hangUp();
  const mine = newClient();
  lobbyClient = mine;
  const lobby = mine.channel('tomodachi:lobby');
  lobby
    .on('broadcast', { event: 'pair' }, async ({ payload }) => {
      const open = invitation;
      const reply = await open?.answer(payload);
      if (lobbyClient !== mine || invitation !== open) return;
      if (reply) lobby.send({ type: 'broadcast', event: 'pair', payload: reply });
      if (open?.closed()) endInvite('That code had too many tries, so it stopped working.');
    })
    .subscribe((status) => {
      if (lobbyClient !== mine) return;
      clearInterval(countdown);
      if (status !== 'SUBSCRIBED') {
        $('invite-note').textContent = "Couldn't reach the server. Check your internet.";
        return;
      }
      countdown = setInterval(tickInvite, 1000);
      tickInvite();
    });
}

function tickInvite() {
  const left = Math.ceil((invitation.expires - Date.now()) / 1000);
  if (left <= 0) return endInvite('That code ran out.');
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  $('invite-note').textContent = `Keep this on screen while your friends join. Works for ${time}.`;
}

function hangUp() {
  clearInterval(countdown);
  lobbyClient?.realtime.disconnect();
  lobbyClient = null;
}

// The code stops working. The card stays, to say why and offer a new one.
function endInvite(why) {
  hangUp();
  invitation = null;
  $('invite-open').hidden = true;
  $('new-code').hidden = false;
  $('invite-note').textContent = why;
}

$('invite').addEventListener('click', openInvite);
$('new-code').addEventListener('click', openInvite);
// Stop the code first: a page that isn't showing may not hear that its card closed until it's back.
function closeInvite() {
  endInvite('');
  $('invite-card').close();
}
$('invite-done').addEventListener('click', closeInvite);
$('invite-card').addEventListener('close', () => endInvite('')); // closed with the phone's back button
$('share').addEventListener('click', async () => {
  const url = inviteLink(invitation.code);
  try {
    if (navigator.share) return await navigator.share({ title: 'Join my dachi', url });
    await navigator.clipboard.writeText(url);
    $('share').textContent = 'Link copied!';
  } catch (err) {
    if (err.name !== 'AbortError') $('share').textContent = "Couldn't share it: use the code or picture";
  }
});

// Ask the lobby until a friend's open Invite window answers. Resolves to the group, or null.
function askToJoin(code) {
  const attempt = join(code);
  const asking = newClient();
  let again;
  let giveUp;
  return new Promise((resolve, reject) => {
    const lobby = asking.channel('tomodachi:lobby');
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
    asking.realtime.disconnect();
  });
}

$('join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('name').value.trim();
  const code = cleanCode($('code').value);
  if (!name) return say(NEED_NAME);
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

// Say goodbye, so friends see your dachi go rather than look distracted. The server passes news on in
// batches, a few seconds apart, and hanging up too soon would cancel it, so stay on the line a bit.
async function sayGoodbye() {
  let mine = client;
  if (connected) {
    channel.track({ box: boxes.bye });
    client = null; // so that disconnect() leaves this one be
  } else {
    // Not connected (you left just after coming back, say): connect only for this.
    const left = group;
    mine = newClient();
    const keys = await keysOf(left, MEMBER);
    const box = await seal(keys.key, keys.me, { name: me.name, activity: { kind: 'bye' }, face: '', typing: false, phone: true });
    if (group?.secret === left.secret) return mine.realtime.disconnect(); // already back in it
    const room = mine.channel(`tomodachi:${keys.room}`, { config: { presence: { key: keys.me } } });
    await new Promise((resolve) => {
      room.subscribe((status) => status === 'SUBSCRIBED' && resolve(room.track({ box })));
      setTimeout(resolve, JOIN_MS); // no luck: give up
    });
  }
  setTimeout(() => mine.realtime.disconnect(), BYE_MS);
}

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
  sayGoodbye();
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
  closeInvite();
  disconnect();
  showJoin();
});
