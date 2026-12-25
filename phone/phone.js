// Tomodachi on a phone: the same room as the desktop app, in a web page. You join with a friend's invite
// link or start a group yourself, see everyone's dachi, and they see yours. A web page can't tell what else
// you do on your phone, only whether it's showing, so that's all it shares: "focused", or "distracted" once
// you leave the page.
import { seal, open, keysOf, isGroup, newGroup, makeGroup, inviteLink, readInvite } from './pairing.js';
import { DOWNLOAD, canHaveDesktop, appLink, copyForApp } from './desktop.js';
import { timeOfDay } from './clock.js';
import { mow } from './mow.js';
import { GROW_MS, newFlowers, isFlowers, visit, grow, stay, cleanToward, remember, standing, move } from './garden.js';
import { walkAway, wayOut, walkTime } from './walkaway.js';

const $ = (id) => document.getElementById(id);
let demo = new URLSearchParams(location.search).has('demo');
const preview = new URLSearchParams(location.search).has('preview'); // the little picture of this page on itself (showWays)
const GIVE_UP_MS = 15000; // how long to try to connect just to say goodbye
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
// phone/#u=<server address>&k=<publishable key>&s=<the group's secret>. Browsers never send the part after
// # to any server. Keep what it says, then take it out of the address bar. The secret is kept until you've
// answered the invite, so reloading the page doesn't lose it.
function readLink() {
  // A link with no group in it still says which server to use.
  const link = new URLSearchParams(location.hash.slice(1));
  const [url, key] = [link.get('u') || '', link.get('k')];
  if (url.startsWith('https://') && key) save('phone:server', { url, key });
  const invited = readInvite(location.href);
  if (invited && url.startsWith('https://')) save('phone:invited', invited.secret);
  // From "use my phone too" on your own laptop: who you are, and the code that makes the two one person (link.js).
  if (invited && link.get('p')) save('phone:mine', { code: link.get('p'), name: (link.get('n') || '').trim().slice(0, 20) });
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}
readLink();

const savedGroup = load('phone:group');
let group = isGroup(savedGroup) ? savedGroup : null;
const me = { name: load('phone:name') || '', activity: { kind: 'phone', label: 'focused' }, since: Date.now() };
let friends = new Map(); // everyone else in the group, your own laptop too
let people = new Map(); // one for each person, you too: what's on screen (renderer/people.js)
let owner = new Map(); // anyone's id -> the id of the dachi they are here
let known = demo ? {} : window.loadPeople(); // whose phone is whose
let away = null; // you've said you're on a 'break', or 'gone' for now
const savedFlowers = load('phone:flowers');
let flowers = !demo && isFlowers(savedFlowers) ? savedFlowers : newFlowers(Date.now()); // yours, in any group
let garden = (!demo && load('phone:garden')) || {}; // what this phone last heard of friends' flowers

// ---------- what's on screen ----------
const ground = $('ground');
const guys = new Map(); // id -> Guy
const setUpFriends = () => window.setUpFriendships({ self: 'me', kept: () => !demo });
setUpFriends();
// The optional features (renderer/features.js), and what they share with friends.
features.setUp({
  self: 'me',
  myId: () => myKeys?.me ?? 'me',
  guys: () => [...guys.values()],
  kept: !demo,
  planted: () => flowers.grown,
  toward: () => toward.ms / GROW_MS,
  everyone: () => [...friends],
  whose: (id) => (id === myKeys?.me ? 'me' : owner.get(id) ?? id),
  follows: () => Boolean(laptopLook()),
  changed: () => {
    dressMe();
    render();
    shareNews();
  },
});
// You have one dachi, so on your phone it looks the way your laptop has it, also when that's off. What you do here (your
// votes, your purse) is still yours. If the laptop hasn't been around for days, the phone goes its own way again.
const LOOK_MS = 3 * 24 * 60 * 60_000;
const HERE_TOO = ['unlocks', 'shop', 'link', 'work'];
let look = (!demo && load('phone:look')) || null; // { at, color, face, extras }
function laptopLook() {
  return look && Date.now() - look.at < LOOK_MS ? look : null;
}
function dressMe() {
  const like = laptopLook();
  const own = features.news() ?? {};
  me.person = features.ask('person');
  me.extras = own;
  me.face = like?.face ?? '';
  me.custom = demo ? '#c3b1f7' : like?.color; // lavender in the demo, unlike the pretend friends, so you can tell which flowers are yours
  if (!like) return;
  me.extras = window.cleanExtras({ ...like.extras });
  me.extras = { ...me.extras, unlocks: own.unlocks, shop: own.shop ?? like.extras?.shop, link: own.link, work: own.work };
  for (const name of HERE_TOO) if (me.extras[name] === undefined) delete me.extras[name];
}
// Your laptop's in the group: look like it does. True if that's news.
function lookLike(laptop) {
  if (!laptop) return false;
  const { unlocks, link, ...extras } = window.stillExtras(laptop.extras ?? {}); // not the song it's playing
  const next = { color: window.bodyColor(laptop.name, laptop.color, laptop.custom), face: laptop.face ?? '', extras };
  const { at, ...before } = look ?? {};
  const news = JSON.stringify(before) !== JSON.stringify(next);
  look = { at: Date.now(), ...next };
  if (!demo) save('phone:look', look);
  return news;
}
dressMe();
let connected = false;

function show(section) {
  for (const id of ['no-link', 'choose', 'desktop', 'join', 'room']) $(id).hidden = id !== section;
  if (section !== 'choose') stopPreviews();
}

// The dachi roam the whole screen, seen from above like a top-down game: from the bottom edge up to
// where a dachi's name tag would reach the buttons.
const FLOOR_TOP = 212; // px kept clear above the floor's far edge: the button, then the tag, then the dachi
const CARD_GAP = 156; // the same below a card, for your dachi alone: the tag, then the dachi
window.setDachiFloor(() => {
  const card = openCard();
  const alone = card && !walk && guys.size === 1;
  const top = alone ? card.getBoundingClientRect().bottom - ground.getBoundingClientRect().top + CARD_GAP : FLOOR_TOP;
  return { near: 0, far: Math.max(0, ground.clientHeight - top) };
});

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

// Out of the room, there's just you (once we know your name).
function renderAlone() {
  if (!me.name || guys.size) return;
  guys.set('me', newGuy('me'));
  guys.get('me').update(me);
}

function render() {
  if ($('room').hidden) return;
  const mine = { ...me, phone: true };
  const one = window.onePerPerson([['me', mine], ...friends], known, 'me');
  window.learnPeople(known, one.known, guys, !demo);
  ({ people, known, owner } = one);
  const everyone = new Map(people);
  if (away === 'gone') everyone.delete('me');
  if (lookLike(one.laptop)) {
    dressMe();
    shareNews();
  }
  for (const [id, person] of everyone) {
    if (!guys.has(id)) guys.set(id, newGuy(id));
    guys.get(id).update(person);
  }
  for (const [id, guy] of guys) {
    if (everyone.has(id)) continue;
    if (one.owner.has(id) && one.owner.get(id) !== id) guy.remove(); // it's somebody's other device: they just became one
    else guy.ghost();
    guys.delete(id);
  }
  drawGarden();
  $('connecting').hidden = connected || demo;
  $('invite').hidden = demo;
}

// Tap a dachi's head to see who it is and what they're doing; tap anywhere else to put the name away.
// (With a mouse, guys.js shows it while you point at one.)
document.addEventListener('pointerup', (e) => {
  if (e.pointerType === 'mouse') return;
  for (const guy of guys.values()) {
    const tapped = guy.el.contains(e.target) && guy.mode !== 'fall'; // falling: you dragged and dropped it
    if (tapped) guy.writeTag();
    guy.el.classList.toggle('show-tag', tapped);
  }
});

// How long you've had the page open, which grows flowers. Leaving stops the count, and coming back goes on with it.
let toward = cleanToward(demo ? null : load('phone:toward'));
let stayedAt = Date.now(); // counted up to here
let towardSavedAt = 0;
function startFocus() {
  stayedAt = Date.now();
}

// The time of day, mowed into the field.
let mown = null; // the time that's in the field now
function mowTime() {
  $('clock').hidden = $('room').hidden && !walk;
  const text = timeOfDay(new Date());
  if ($('clock').hidden || mown === text) return;
  mown = text;
  mow($('clock'), text);
  $('clock').setAttribute('aria-label', text);
}
document.fonts.load('700 122px Fredoka', '0:').then(() => (mown = null)); // mow it again in the right font

// ---------- flowers ----------
// While you're here, note it, so the 24 hours until you lose a flower count from when you leave.
function tendGarden() {
  if ($('room').hidden || document.hidden || away) return;
  flowers = visit(flowers, Date.now());
  if (!demo) save('phone:flowers', flowers);
}

function growFlowers() {
  const now = Date.now();
  const ms = Math.min(now - stayedAt, 5000); // a phone that was asleep in between doesn't count
  stayedAt = now;
  if ($('room').hidden || document.hidden || away || features.ask('slacking')) return;
  const next = stay(toward, ms, new Date(now).toDateString());
  toward = next.toward;
  if (!demo && (next.flower || now - towardSavedAt > 30_000)) {
    towardSavedAt = now;
    save('phone:toward', toward);
  }
  if (!next.flower) return;
  flowers = grow(flowers);
  features.tell('planted');
  tendGarden();
  drawGarden();
  shareNews();
}

function rememberFriends(opened) {
  garden = remember(garden, opened, Date.now());
  if (!demo) save('phone:garden', garden);
}

// Every flower is the same: five petals round a middle. Only the petals take the owner's color.
const PETALS = [0, 72, 144, 216, 288]
  .map((a) => `<ellipse cy="-4.7" rx="3.2" ry="4" transform="rotate(${a})"/>`)
  .join('');
const planted = new Map(); // key -> its picture
function drawGarden() {
  const now = Date.now();
  const wanted = new Set();
  for (const { name, color, custom, flowers: theirs } of [{ ...me, flowers }, ...Object.values(garden)]) {
    for (const { key, x, y, turn } of standing(theirs, now)) {
      wanted.add(key);
      if (!planted.has(key)) {
        const picture = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        picture.setAttribute('viewBox', '-13 -13 26 26');
        picture.innerHTML =
          `<g class="shadow" transform="translate(0 1.3) rotate(${turn}) scale(1.08)">${PETALS}</g>` +
          `<g transform="rotate(${turn})">${PETALS}<circle class="middle" r="2.8"/></g>` +
          '<circle class="hold" r="15"/>'; // see-through, and big enough for a finger
        if (theirs === flowers) {
          picture.classList.add('mine');
          picture.addEventListener('pointerdown', (e) => pickUp(e, key, picture));
        }
        $('garden').append(picture);
        planted.set(key, picture);
      }
      planted.get(key).style.setProperty('--c', window.bodyColor(name, color, custom));
      if (holding?.key !== key) putAt(planted.get(key), x, y);
    }
  }
  for (const [key, picture] of planted) {
    if (wanted.has(key)) continue;
    planted.delete(key);
    picture.classList.add('wilting');
    setTimeout(() => picture.remove(), 2000);
  }
}

function putAt(picture, x, y) {
  picture.style.setProperty('--x', `${x * 100}%`);
  picture.style.setProperty('--y', `${y * 100}%`);
}

// Drag your own flowers anywhere, like a dachi. The listeners are on the whole page, so a fast drag can't
// escape. ('dragging' gives the closed-hand cursor: renderer/style.css.)
let holding = null; // the flower in your hand
function pickUp(e, key, picture) {
  if (holding || e.button !== 0 || e.ctrlKey) return;
  e.preventDefault();
  const at = picture.getBoundingClientRect();
  // From where you pressed to the flower's middle, so it doesn't jump to your finger.
  const [dx, dy] = [at.left + at.width / 2 - e.clientX, at.top + at.height / 2 - e.clientY];
  holding = { key, picture, dx, dy, pointer: e.pointerId, spot: null };
  picture.classList.add('held');
  document.documentElement.classList.add('dragging');
}
document.addEventListener('pointermove', (e) => {
  if (e.pointerId !== holding?.pointer) return;
  const field = $('garden').getBoundingClientRect();
  const buttons = $('room').getBoundingClientRect();
  const [x, up] = [e.clientX + holding.dx, e.clientY + holding.dy];
  // Not under the buttons, where you couldn't pick it up again.
  const y = x > buttons.left - 15 ? Math.max(up, buttons.bottom + 15) : up;
  const across = Math.min(Math.max((x - field.left) / field.width, 0), 1);
  const down = Math.min(Math.max((y - field.top) / field.height, (18 - field.top) / field.height), 1);
  holding.spot = [across, down];
  putAt(holding.picture, across, down);
});
function letGo(e) {
  if (e.pointerId !== holding?.pointer) return;
  const { key, picture, spot } = holding;
  holding = null;
  picture.classList.remove('held');
  document.documentElement.classList.remove('dragging');
  if (!spot) return; // only a click
  flowers = move(flowers, key, ...spot);
  tendGarden();
  drawGarden();
  shareNews();
}
document.addEventListener('pointerup', letGo);
document.addEventListener('pointercancel', letGo);

const ASLEEP_MS = 60_000; // no frames for this long: the computer slept, which isn't focus
let lastFrame = Date.now();
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const guy of guys.values()) if (guy !== walk?.guy) guy.tick(now, dt);
  if (!$('room').hidden && !walk) features.tick(now);
  window.followHeads(guys.values());
  if (walk) stepAway(now);
  if (Date.now() - lastFrame > ASLEEP_MS) {
    startFocus();
    tendGarden();
  }
  lastFrame = Date.now();
  growFlowers();
  mowTime();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- the room ----------
let client = null;
let channel = null;
let boxes = null; // what to share for each state, already locked
let myKeys = null;

function newClient() {
  const { url, key } = load('phone:server');
  return window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Locking takes a moment, and the phone may pause the page the instant it's hidden. So all of them are
// locked ahead of time, and leaving the page only has to send one.
async function lockBoxes(keys) {
  const lock = (activity, since, more) =>
    seal(keys.key, keys.me, { ...more, name: me.name, activity, since, custom: me.custom, face: me.face || '', typing: false, phone: true, flowers, ...(me.extras && { extras: me.extras }), ...(me.person && { person: me.person }) });
  const [here, distracted, bye, ditched] = await Promise.all([
    lock({ kind: 'phone', label: 'focused' }, me.since),
    lock({ kind: 'distracted', label: 'distracted' }), // from when? friends go by when they hear it
    lock({ kind: 'bye' }),
    lock({ kind: 'bye' }, undefined, { ditched: true }),
  ]);
  return { here, distracted, bye, ditched };
}

// You grew a flower, or came back to the page: tell friends.
async function shareNews() {
  const mine = client;
  if (!mine || !myKeys) return;
  const locked = await lockBoxes(myKeys);
  if (client !== mine) return;
  boxes = locked;
  tellFriends();
}

async function connect() {
  disconnect();
  const mine = newClient();
  client = mine;
  const keys = await keysOf(group, MEMBER);
  const locked = await lockBoxes(keys);
  if (client !== mine) return; // left, or connected again, meanwhile
  boxes = locked;
  myKeys = keys;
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
      rememberFriends(opened);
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
  if (connected) channel.track({ box: document.hidden || away ? boxes.distracted : boxes.here });
}

function disconnect() {
  client?.realtime.disconnect();
  client = null;
  channel = null;
  myKeys = null;
  connected = false;
}

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if ($('room').hidden || away) return; // you've said so already
  startFocus();
  tendGarden();
  if (!document.hidden) {
    me.since = Date.now();
    render();
    keepAwake();
  }
  if (demo) return;
  if (document.hidden) {
    hiddenAt = Date.now();
    tellFriends();
  } else if (connected && Date.now() - hiddenAt < STALE_MS) {
    shareNews();
  } else {
    connect(); // a phone cuts a hidden page's connection without telling it, so start a fresh one
  }
});
setInterval(() => {
  friends = window.ageFriends(friends, Date.now());
  tendGarden();
  render();
}, 60_000);

// ---------- keeping the screen on ----------
// Otherwise the phone locks itself after a minute, and you'd look distracted for no reason. Some phones
// only allow it right after a tap, or take it back later, so every tap asks again if it's off.
let wakeLock = null;
async function keepAwake() {
  if (preview || wakeLock || document.hidden || $('room').hidden || away) return;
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
  endWalk();
  closeGoing();
  show('room');
  say('');
  history.replaceState(demo ? { demo: true } : { group }, ''); // for the Back button (see below)
  startFocus();
  me.since = Date.now();
  me.activity = { kind: 'phone', label: 'focused' };
  dressMe();
  tendGarden();
  render();
  keepAwake();
  if (!demo) connect();
}

// ---------- the app, or this page? ----------
const PREVIEWS = { 'use-desktop': '../renderer/index.html?name=You', 'use-web': '?demo=1&preview=1' };
const picture = (id) => document.querySelector(`#${id} iframe`);
function stopPreviews() {
  for (const id of Object.keys(PREVIEWS)) picture(id).removeAttribute('src');
}
function showWays() {
  endWalk();
  show('choose');
  for (const [id, src] of Object.entries(PREVIEWS)) picture(id).src = src;
  $('choose-stay').hidden = !group;
  $('copied').hidden = true;
}
const invite = () => inviteLink(`${location.origin}${location.pathname}`, load('phone:server'), { secret: load('phone:invited') });
// A page can't tell whether that worked, so what to do if it didn't is on the screen already.
const openApp = () => location.assign(appLink(invite()));
$('use-web').addEventListener('click', showJoin);
$('use-desktop').addEventListener('click', () => {
  show('desktop');
  openApp();
});
$('open-app').addEventListener('click', openApp);
$('back-to-ways').addEventListener('click', showWays);
$('download').href = DOWNLOAD;
$('download').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyForApp(invite()));
    $('copied').hidden = false;
  } catch {} // then "open it again" is how the app hears of it
});
// Where an invite takes you first. Only friends' invites can go to the app: without one, it's this page's own group.
function showInvite() {
  if (load('phone:invited') && canHaveDesktop(navigator)) showWays();
  else showJoin();
}

// Join the group you're invited to, or start one.
function showJoin() {
  endWalk();
  const invited = Boolean(load('phone:invited'));
  show('join');
  $('join-title').textContent = invited ? 'Join your friends' : 'Hang out with friends';
  $('join-button').textContent = invited ? 'Join' : 'Start a group';
  $('join-button').className = invited ? 'blue' : 'green';
  $('join-hint').hidden = invited;
  $('name').value = load('phone:name') || ''; // not the pretend one from the demo
  $('stay').hidden = !group;
  renderAlone();
}

$('join').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('name').value.trim();
  if (!name) return say('Friends need a name to see.');
  joinAs(name);
});
// Into the group you're invited to, or a new one.
function joinAs(name) {
  me.name = name;
  save('phone:name', name);
  const secret = load('phone:invited');
  if (group) sayGoodbye(); // to the one you're leaving
  group = secret ? makeGroup(secret) : newGroup();
  save('phone:group', group);
  window.joinedRoom(); // friendship.js: you're the new one there
  forgetFriends();
  save('phone:invited', null);
  enterRoom();
  if (!secret) openInvite(); // a group of one isn't much of a group
}
// Sent here by your own laptop: become one with it. True if there was nothing left to ask.
function joinMine() {
  const mine = load('phone:mine');
  if (!mine || demo) return false;
  save('phone:mine', null);
  features.get('link')?.link(String(mine.code));
  if (!load('phone:name') && mine.name) save('phone:name', mine.name);
  if (group || !load('phone:invited') || !mine.name) return false; // another group? then ask first
  joinAs(mine.name);
  return true;
}
for (const id of ['stay', 'choose-stay']) {
  $(id).addEventListener('click', () => {
    save('phone:invited', null);
    enterRoom();
  });
}

// A different group, different friends. Your own flowers come along.
function forgetFriends() {
  friends = new Map();
  garden = {};
  save('phone:garden', null);
}

// Whether to ask before going in: you're not in a group, or you're invited to a different one.
function mustJoin() {
  if (group && load('phone:invited') === group.secret) save('phone:invited', null);
  return !group || Boolean(load('phone:invited'));
}

// ---------- inviting ----------
const myLink = () => inviteLink(`${location.origin}${location.pathname}`, load('phone:server'), group);

function openInvite() {
  const qr = window.qrcode(0, 'L'); // as small as the link allows, for easy scanning off a screen
  qr.addData(myLink());
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
  $('share').textContent = 'Share link';
  $('invite-card').showModal();
}
$('invite').addEventListener('click', openInvite);
$('invite-done').addEventListener('click', () => $('invite-card').close());
$('share').addEventListener('click', async () => {
  const url = myLink();
  try {
    if (navigator.share) return await navigator.share({ title: 'Join my dachi', url });
    await navigator.clipboard.writeText(url);
    $('share').textContent = 'Link copied!';
  } catch (err) {
    if (err.name !== 'AbortError') $('share').textContent = "Couldn't share it: use the picture";
  }
});

// Say goodbye, so friends see your dachi go rather than look distracted. The server passes news on in
// batches, a few seconds apart, and hanging up too soon would cancel it, so stay on the line a bit.
let parting = null; // the connection saying it
// ditching: for now, not from the group.
async function sayGoodbye({ ditching = false } = {}) {
  let mine = client;
  parting = mine;
  if (connected) {
    channel.track({ box: ditching ? boxes.ditched : boxes.bye });
    client = null; // so that disconnect() leaves this one be
  } else {
    // Not connected (you left just after coming back, say): connect only for this.
    const left = group;
    mine = newClient();
    parting = mine;
    const keys = await keysOf(left, MEMBER);
    const box = await seal(keys.key, keys.me, { name: me.name, activity: { kind: 'bye' }, face: '', typing: false, phone: true, ditched: ditching });
    if (client && group?.secret === left.secret) return mine.realtime.disconnect(); // already back in it
    const room = mine.channel(`tomodachi:${keys.room}`, { config: { presence: { key: keys.me } } });
    await new Promise((resolve) => {
      room.subscribe((status) => status === 'SUBSCRIBED' && resolve(room.track({ box })));
      setTimeout(resolve, GIVE_UP_MS); // no luck: give up
    });
  }
  setTimeout(() => mine.realtime.disconnect(), BYE_MS);
}

// ---------- heading off ----------
// The exit button asks which it is: a break (your dachi waits, distracted) or ditching (it goes, and comes back when
// you do). So does closing the page, where the browser lets us: see beforeunload below.
let leaving = null; // tapped once: leaving the group for good takes two
function resetLeave() {
  clearTimeout(leaving);
  leaving = null;
  $('leave-group').textContent = 'Leave the group';
  $('leave-group').classList.remove('asking');
}
function closeGoing() {
  away = null;
  resetLeave();
  $('going').close();
}
function askGoing() {
  if ($('room').hidden || away || $('going').open) return;
  resetLeave();
  $('invite-card').close();
  $('going-ask').hidden = false;
  $('going-away').hidden = true;
  $('going').showModal();
}
function goAway(how) {
  if (away) return;
  away = how;
  startFocus();
  wakeLock?.release();
  $('going-ask').hidden = true;
  $('going-away').hidden = false;
  if (!$('going').open) $('going').showModal();
  $('im-back').focus();
  const note = (text) => ($('away-note').textContent = text);
  if (how === 'break') {
    $('away-title').textContent = 'On a break';
    note('Your dachi waits here, distracted. You can close this page.');
    me.activity = { kind: 'distracted', label: 'distracted' };
    me.since = Date.now();
    if (!demo) tellFriends();
  } else {
    $('away-title').textContent = 'See you!';
    note('Letting your friends know…'); // hanging up too soon would cancel it
    setTimeout(() => away === 'gone' && note('Your dachi has gone. You can close this page.'), demo ? 0 : BYE_MS);
    if (!demo) {
      sayGoodbye({ ditching: true });
      disconnect();
    }
  }
  render();
}
function comeOnBack() {
  if (away === 'gone') parting?.realtime.disconnect(); // never mind the goodbye
  enterRoom();
}
$('leave').addEventListener('click', askGoing);
$('take-break').addEventListener('click', () => goAway('break'));
$('ditch').addEventListener('click', () => goAway('gone'));
$('never-mind').addEventListener('click', closeGoing);
$('im-back').addEventListener('click', comeOnBack);
$('going').addEventListener('cancel', (e) => {
  e.preventDefault(); // Esc: whatever takes you back to the room
  if (away) comeOnBack();
  else closeGoing();
});
$('leave-group').addEventListener('click', () => {
  if (demo) return leaveDemo();
  if (!leaving) {
    $('leave-group').textContent = 'Really leave the group?';
    $('leave-group').classList.add('asking');
    leaving = setTimeout(resetLeave, 4000);
    return;
  }
  leaveGroup();
});
// Browsers don't let a page put its own question in the way of closing it, only their "Leave site?". So that comes first, and
// if you stay, ours. If you leave, you're distracted, as ever. (iPhones don't even ask that.)
let reloading = false; // it's us
window.addEventListener('beforeunload', (e) => {
  if (demo || reloading || away || $('room').hidden) return;
  e.preventDefault();
  e.returnValue = '';
  setTimeout(askGoing, 300); // only comes to it if you stay
});

// Leaving is a step forward in the browser's history, so its Back button undoes it. The step before keeps the
// group's secret (only in this tab) and what friends had growing. going: already there, by the Forward button.
let left = null; // { secret, friends, garden } as you last saw them
function leaveGroup({ going = false } = {}) {
  const said = away === 'gone'; // you'd gone already
  closeGoing();
  if (!said) sayGoodbye();
  disconnect();
  if (!going) {
    history.replaceState({ group, garden }, '');
    history.pushState({ alone: true }, '', location.pathname);
  }
  left = { secret: group.secret, friends, garden };
  group = null;
  save('phone:group', null);
  forgetFriends();
  wakeLock?.release();
  showJoin();
  walkOff();
}

let leftDemo = null;
function leaveDemo({ going = false } = {}) {
  closeGoing();
  if (group) return location.assign(location.pathname); // back to your real friends
  if (!going) history.pushState({ alone: true }, '', location.pathname);
  leftDemo = { friends, garden, flowers };
  demo = false;
  friends = new Map();
  garden = load('phone:garden') || {};
  flowers = isFlowers(savedFlowers) ? savedFlowers : newFlowers(Date.now());
  if (load('phone:server')) showJoin();
  else show('no-link');
  walkOff();
}

const reload = () => {
  reloading = true;
  location.reload();
};
window.addEventListener('popstate', ({ state }) => {
  const inRoom = !$('room').hidden;
  if (state?.demo) {
    if (demo) return;
    if (!leftDemo || group) return reload(); // the address is the demo's again
    demo = true;
    ({ friends, garden, flowers } = leftDemo);
    comeBack();
  } else if (isGroup(state?.group)) {
    if (inRoom && group?.secret === state.group.secret) return;
    if (demo) return reload();
    if (group?.secret !== state.group.secret) {
      if (group) sayGoodbye(); // you'd started or joined another meanwhile
      else parting?.realtime.disconnect(); // never mind the goodbye
      disconnect();
      group = state.group;
      save('phone:group', group);
      const known = left?.secret === group.secret ? left : { friends: new Map(), garden: state.garden || {} };
      friends = window.ageFriends(known.friends, Date.now());
      garden = known.garden;
      save('phone:garden', garden);
    }
    save('phone:invited', null); // an invite you'd opened and backed out of
    comeBack();
  } else if (state?.alone && inRoom) {
    if (demo) leaveDemo({ going: true });
    else leaveGroup({ going: true });
  }
});

function comeBack() {
  $('invite-card').close();
  const card = guys.size === 1 && openCard(); // by itself
  enterRoom();
  if (card) walkOff(card);
}

// ---------- walking off ----------
// Your dachi walks away from the others to the next screen, which is already showing, and the camera goes along.
// Or back to them, away from that screen's card.
let walk = null; // { guy, start, time, from, to, depth, toDepth, way, field, card }
let wentOff = 1; // which way it last walked off: 1 is to the right
let field = 0; // px the field has slid by so far

const openCard = () => document.querySelector('main > :is(#no-link, #choose, #desktop, #join):not([hidden])');
const slide = (name, px) => document.documentElement.style.setProperty(name, `${px}px`);

// leaving: the card to walk back to the group from. Without one, it's the walk away.
function walkOff(leaving = null) {
  const guy = guys.get('me');
  if (!guy) return leaveBehind();
  const now = performance.now();
  guy.chat?.end(now);
  features.tell('leaving', guy, now);
  guy.goodbye = null;
  guy.lift = 0;
  guy.el.classList.remove('show-tag');
  guy.el.classList.add('leaver');
  guy.restartSteps();
  guy.setMode('walk');
  if (leaving) leaving.hidden = false; // until it's out of sight
  const floor = ground.getBoundingClientRect();
  const room = Math.max(0, leaving ? floor.height - FLOOR_TOP : floor.bottom - openCard().getBoundingClientRect().bottom - CARD_GAP);
  const to = window.innerWidth / 2 - 40;
  const way = leaving ? -wentOff : wayOut(guy.x, to);
  if (!leaving) wentOff = way;
  walk = {
    guy, way, to, field, card: leaving, start: now, from: guy.x, width: window.innerWidth, time: walkTime(window.innerWidth), depth: guy.depth, toDepth: room / 2, last: 0,
  };
  guy.el.classList.toggle('left', way < 0);
  document.documentElement.classList.add('following');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) endWalk();
  else stepAway(now);
}

function stepAway(now) {
  const { guy, start, time, way, width, depth, toDepth } = walk;
  const t = (now - start) / time;
  if (t >= 1) return endWalk();
  const { x, camera, done } = walkAway(t, walk);
  guy.x = x;
  guy.depth = depth + (toDepth - depth) * done;
  guy.place();
  const [behind, ahead] = [-camera, way * width - camera];
  slide('--pan', walk.card ? ahead : behind);
  slide('--arrive', walk.card ? behind : ahead);
  slide('--field', walk.field - camera);
  // Its feet keep up with how fast it's going (it normally walks at SPEED: guys.js).
  const speed = (Math.abs(x + camera - walk.last) / Math.max(now - (walk.then ?? now - 16), 1)) * 1000;
  const steps = guy.el.getAnimations({ subtree: true }).filter((a) => a.animationName);
  if (walk.then) for (const a of steps) a.updatePlaybackRate(Math.min(Math.max(speed / SPEED, 0.5), 2.5));
  [walk.last, walk.then] = [x + camera, now];
}

// There (or something else came up: it's there at once).
function endWalk() {
  if (!walk) return;
  const { guy, to, toDepth, way, width, card } = walk;
  field = walk.field - way * width;
  slide('--field', field);
  walk = null;
  document.documentElement.classList.remove('following');
  if (card) card.hidden = true;
  else leaveBehind();
  guy.x = guy.target = to;
  guy.depth = guy.targetDepth = toDepth;
  guy.el.classList.remove('leaver');
  guy.restartSteps(); // back to its usual pace, standing still for a moment
  guy.nextDecision = performance.now() + 2500;
  guy.place();
}

// Everyone but you is gone from the screen, flowers too.
function leaveBehind() {
  for (const [id, guy] of guys) {
    if (id === 'me') continue;
    guy.remove();
    guys.delete(id);
  }
  drawGarden();
}

// ---------- start ----------
document.documentElement.classList.toggle('preview', preview);
if (demo) {
  me.name ||= 'You';
  const minutesAgo = (n) => Date.now() - n * 60_000;
  friends = new Map([
    ['mika', { name: 'Mika', activity: { kind: 'web', host: 'youtube.com', label: 'watching YouTube' }, since: minutesAgo(47), typing: true }],
    ['juno', { name: 'Juno', color: '#b6e3c4', activity: { kind: 'meeting', label: 'in a meeting' }, since: minutesAgo(65) }],
    ['kai', { name: 'Kai', phone: true, activity: { kind: 'phone', label: 'focused' }, since: minutesAgo(12) }],
    ['nori', { name: 'Nori', phone: true, since: minutesAgo(8), activity: { kind: 'distracted', label: 'distracted' } }],
  ]);
  const pretend = (grown) => ({ ...newFlowers(Date.now()), grown });
  flowers = pretend(6);
  rememberFriends([
    ['kai', { ...friends.get('kai'), flowers: pretend(7) }],
    ['nori', { ...friends.get('nori'), flowers: pretend(3) }],
  ]);
  enterRoom();
} else if (!load('phone:server')) {
  show('no-link');
  renderAlone();
} else if (joinMine()) {
  // straight in, as you
} else if (mustJoin()) showInvite();
else enterRoom();

// Opening a new link while the page is already up only changes the part after the #.
window.addEventListener('hashchange', () => {
  readLink();
  if (joinMine()) return;
  if (demo || !load('phone:server') || !mustJoin()) return;
  $('invite-card').close();
  disconnect();
  showInvite();
});
