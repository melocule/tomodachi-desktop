// Who gets along with whom, on your screen only: it's never sent to anyone, or shown as a score.
//
// Each pair has two feelings. Warmth is how close they are; mostly you make it, by bringing them together.
// Curiosity is how much they'd like to see each other just now. It runs out when they've been together
// and takes hours to come back, so even best friends spread out, and someone new is always interesting.
//
// The first half is the rules, which the tests run too. The second half keeps them and acts on them.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FRIENDS = 2; // this warm, they're friends (a chat you start is worth up to 1)
const BEST_FRIENDS = 6;
const COOLING = 28 * DAY; // half of the warmth is gone after this long, but friends stay friends
const CHAT_WARMTH = 1; // for the first chat you start between them in a day; the next is worth half, then a third...
const HELLO_WARMTH = 0.1; // one they started themselves
const DREAM_WARMTH = 1.5; // you were in its dream, and it was a good one
const DREAM_CHILL = 0.75; // or a bad one
const WORK_WARMTH = 0.02; // per minute side by side
const WORK_WARMTH_MOST = 0.3; // a day
const CURIOUS_AGAIN = 3 * HOUR;
const LONELY = 2 * HOUR; // without company this long is as lonely as it gets
const ALONE = 6; // how much they like being on their own, next to the pulls below (a stranger's is 0.35 to 1, a best friend's 1.35 to 4)
const GROUP_MOST = 4; // a group this big is full, so they don't all end up in one heap
const HELLO_GAP = 60_000; // between one hello and the next, so nobody's mobbed
const HELLO_FIRST = 8_000; // after they arrive
const NEWCOMER = DAY; // how long you count as new. Two who are both new walk up to each other
const SETTLE_OLD = 10 * 60_000; // from your first friend to appear, the first time you run this version
const SETTLE_JOINED = 60_000; // from when you join a room

// people: id -> when they turned up (0: they were here before all this, and know the others who were)
// pairs: key -> { warmth, at, friends, seen, day, chats, worked }
// met: key -> true, once they've said hello
// company: id -> when they last had any
// settling: while it lasts, whoever turns up was already here. until: null = starts with the first friend
const newFriendships = () => ({ people: {}, pairs: {}, met: {}, company: {}, settling: { until: null } });
const keyOf = (a, b) => JSON.stringify([a, b].sort());

// ---------- warmth and curiosity ----------
function warmthOf(pair, now) {
  if (!pair) return 0;
  const left = pair.warmth * 0.5 ** (Math.max(0, now - pair.at) / COOLING);
  return pair.friends ? Math.max(FRIENDS, left) : left;
}
const bondLevel = (warmth) => (warmth >= BEST_FRIENDS ? 2 : warmth >= FRIENDS ? 1 : 0);
const curiosityOf = (pair, now) => (pair?.seen ? Math.min(1, Math.max(0, now - pair.seen) / CURIOUS_AGAIN) : 1);

function warm(all, a, b, amount, now) {
  const pair = (all.pairs[keyOf(a, b)] ??= { warmth: 0, at: now });
  const day = new Date(now).toDateString();
  if (pair.day !== day) Object.assign(pair, { day, chats: 0, worked: 0, dreams: 0 });
  pair.warmth = Math.max(0, warmthOf(pair, now) + amount(pair));
  pair.at = now;
  if (pair.warmth >= FRIENDS) pair.friends = true;
}

// They've had their fill of each other for now, and neither has been lonely.
function sawEachOther(all, a, b, now) {
  (all.pairs[keyOf(a, b)] ??= { warmth: 0, at: now }).seen = now;
  all.company[a] = all.company[b] = now;
}

function chatted(all, a, b, now, { hello = false } = {}) {
  warm(all, a, b, (pair) => (hello ? HELLO_WARMTH : CHAT_WARMTH / ++pair.chats), now);
  sawEachOther(all, a, b, now);
  all.met[keyOf(a, b)] = true; // you introduced them, or they did
}

// `a` was in a dream of `b`'s, and it was a lovely one, or a horrible one. As with chats, the first in a day counts most.
// It can't undo a friendship, only take the shine off it.
function dreamtOf(all, a, b, good, now) {
  warm(all, a, b, (pair) => {
    pair.dreams = (pair.dreams ?? 0) + 1;
    return (good ? DREAM_WARMTH : -DREAM_CHILL) / pair.dreams;
  }, now);
}

function workedTogether(all, a, b, minutes, now) {
  warm(all, a, b, (pair) => {
    const more = Math.min(minutes * WORK_WARMTH, WORK_WARMTH_MOST - pair.worked);
    pair.worked += more;
    return more;
  }, now);
}

// Who `me` would like to be with: one of `others` ({ id, npc }), or null to be on its own. Warmth draws
// it in, curiosity can be used up, and whoever has been alone longest comes first.
function pullTo(all, me, other, now) {
  const pair = all.pairs[keyOf(me, other.id)];
  const since = all.company[other.id] ?? all.people[other.id] ?? 0;
  const lonely = other.npc ? 0 : Math.min(1, Math.max(0, now - since) / LONELY); // the AIs don't mind
  return curiosityOf(pair, now) * (0.35 + Math.min(1, warmthOf(pair, now) / BEST_FRIENDS)) * (1 + 2 * lonely);
}
function pickCompany(all, me, others, now, random = Math.random, alone = ALONE) {
  const pulls = others.map((other) => pullTo(all, me, other, now));
  let at = random() * pulls.reduce((sum, pull) => sum + pull, alone);
  for (const [i, pull] of pulls.entries()) if ((at -= pull) < 0) return others[i];
  return null;
}

// ---------- hellos ----------
// Someone is on screen. Returns whether they're new. An AI agent always is, the first time: it came with the
// app, not with your friends, so it doesn't start the settling either.
function arrive(all, id, now, self, { npc = false } = {}) {
  if (id in all.people) return false;
  if (npc) {
    all.people[id] = now;
    return true;
  }
  if (id === self) {
    all.people[id] = 0; // you, unless you've just joined (see joined)
    return false;
  }
  all.settling.until ??= now + SETTLE_OLD;
  const here = now < all.settling.until;
  all.people[id] = here ? 0 : now;
  return !here;
}

// You started or joined a room: you're the new one, and whoever is there now knows each other.
function joined(all, self, now) {
  all.people[self] = now;
  all.settling = { until: now + SETTLE_JOINED };
}

const haveMet = (all, a, b) => Boolean(all.met[keyOf(a, b)]) || (all.people[a] === 0 && all.people[b] === 0);

// The next two to say hello, out of those here who are free to (ids), or null: { from, to, both }.
// The one who has been around longer goes over; two newcomers both do. may(a, b): whether those two would at all.
function nextHello(all, free, now, random = Math.random, may = () => true) {
  const pairs = [];
  for (const [i, a] of free.entries()) for (const b of free.slice(i + 1)) {
    if (haveMet(all, a, b) || !may(a, b)) continue;
    const [from, to] = all.people[a] <= all.people[b] ? [a, b] : [b, a];
    pairs.push({ from, to, both: all.people[from] > 0 && now - all.people[from] < NEWCOMER });
  }
  if (!pairs.length) return null;
  // Whoever has waited longest to be welcomed.
  const first = Math.min(...pairs.map(({ to }) => all.people[to]));
  const waiting = pairs.filter(({ to }) => all.people[to] === first);
  return waiting[Math.floor(random() * waiting.length)];
}

// ---------- sitting together ----------
const MIDDLE = 40; // px from a dachi's x to its middle
const HALF_BODY = 30;
const LAPTOP_REACH = 78; // from its middle to the far edge of its laptop
const SIDE_GAP = 6; // px left between two side by side
const BESIDE = 14; // up to this far apart, they're together

// The room it takes up, in px on screen.
const spanOf = ({ x, left, laptop }) => [
  x + MIDDLE - (laptop && left ? LAPTOP_REACH : HALF_BODY),
  x + MIDDLE + (laptop && !left ? LAPTOP_REACH : HALF_BODY),
];

// The nearest free place for `me` ({ x, laptop }) at either end of, or in a gap between, `group` (the spans
// of those it wants to join): { x, left }, or null. taken: the spans of everyone who's staying put.
function seatBeside(me, group, taken, width) {
  let best = null;
  for (const [from, to] of group) {
    for (const onRight of [true, false]) {
      // Standing, it faces them. With a laptop, either way will do.
      for (const left of me.laptop ? [true, false] : [onRight]) {
        const [a, b] = spanOf({ x: 0, left, laptop: me.laptop });
        const x = onRight ? to + SIDE_GAP - a : from - SIDE_GAP - b;
        const fits = x >= 0 && x <= width - 60 && x + a >= 0 && x + b <= width;
        if (!fits || taken.some(([c, d]) => x + a < d && x + b > c)) continue;
        if (!best || Math.abs(x - me.x) < Math.abs(best.x - me.x)) best = { x, left };
      }
    }
  }
  return best;
}

// Where to sit down alone: right here if there's room, either way round, or else the nearest place there
// is. null if there's none.
function clearSeat(me, taken, width) {
  for (const left of [me.left, !me.left]) {
    const [a, b] = spanOf({ ...me, left });
    if (a >= 0 && b <= width && taken.every(([c, d]) => b <= c || a >= d)) return { x: me.x, left };
  }
  return seatBeside(me, taken, taken, width);
}

// Who's sitting together: lists of spans' indexes, following neighbor to neighbor.
function groupsOf(spots) {
  const groups = [];
  const left = new Set(spots.keys());
  const near = (a, b) => Math.abs(a.depth - b.depth) < 45 && Math.max(a.span[0], b.span[0]) - Math.min(a.span[1], b.span[1]) <= BESIDE;
  for (const first of left) {
    left.delete(first);
    const group = [first];
    for (const i of group) for (const j of left) if (near(spots[i], spots[j])) {
      left.delete(j);
      group.push(j);
    }
    groups.push(group);
  }
  return groups;
}

// ---------- keeping them, and acting on them ----------
const FRIENDSHIPS_KEY = 'friendships';
const TEND = 5_000; // ms between looking around
const SAVE = 60_000;
const HAD_ENOUGH = 5 * 60_000; // side by side this long counts as having seen each other
const MOVE_ON = 20 * 60_000; // and after this long, they get up as easily as anyone
let friendships = newFriendships();
let friendshipSelf = 'me';
let friendshipsKept = () => false; // demos don't change your real ones
let tendedAt = -Infinity;
let savedAt = 0;
let helloAt = -Infinity; // when the last hello began
const together = new Map(); // key -> ms two have been side by side, this time

function setUpFriendships({ self, kept }) {
  friendshipSelf = self;
  friendshipsKept = kept;
  if (!kept()) return;
  try {
    const saved = JSON.parse(localStorage.getItem(FRIENDSHIPS_KEY));
    if (saved) friendships = { ...newFriendships(), ...saved };
    else {
      // Before this there was only a count of each pair's chats.
      for (const [key, chats] of Object.entries(JSON.parse(localStorage.getItem('chats')) || {})) {
        friendships.pairs[key] = { warmth: chats, at: Date.now(), friends: chats >= FRIENDS };
      }
    }
  } catch {} // unreadable: start afresh
}
function saveFriendships() {
  savedAt = Date.now();
  if (friendshipsKept()) localStorage.setItem(FRIENDSHIPS_KEY, JSON.stringify(friendships));
}
function joinedRoom() {
  joined(friendships, friendshipSelf, Date.now());
  saveFriendships();
}
// Two ids turn out to be the same person: `from` is no more, and `to` has their friends. Where both knew someone, the
// warmer of the two counts.
function mergePerson(all, from, to) {
  for (const book of [all.pairs, all.met]) {
    for (const [key, value] of Object.entries(book)) {
      const pair = JSON.parse(key);
      if (!pair.includes(from)) continue;
      delete book[key];
      const other = pair.find((id) => id !== from);
      if (other === to || other === undefined) continue;
      const kept = keyOf(to, other);
      if (!book[kept] || value.warmth > book[kept].warmth) book[kept] = value;
    }
  }
  for (const book of [all.people, all.company]) {
    if (!(from in book)) continue;
    book[to] ??= book[from];
    delete book[from];
  }
}
function becameOne(from, to) {
  mergePerson(friendships, from, to);
  saveFriendships();
}
function noteDream(a, b, good) {
  dreamtOf(friendships, a.id, b.id, good, Date.now());
  saveFriendships();
}
const levelBetween = (a, b) => bondLevel(warmthOf(friendships.pairs[keyOf(a.id, b.id)], Date.now()));
function noteChat(a, b, hello) {
  chatted(friendships, a.id, b.id, Date.now(), { hello });
  saveFriendships();
}

// A dachi staying put, as the rules above want it. One on its way to a seat has already taken it.
const usesLaptop = (guy) => guy.mode === 'sit' || Boolean(guy.seat?.laptop);
const settled = (guy) => ['sit', 'think', 'distracted'].includes(guy.mode) || (guy.mode === 'walk' && !guy.el.classList.contains('walk'));
function spotOf(guy) {
  const left = guy.seat ? guy.seat.left : guy.el.classList.contains('left');
  const x = guy.seat ? guy.seat.x : guy.x;
  const lying = guy.mode === 'sleep' || guy.mode === 'doze';
  return { guy, depth: guy.seat ? guy.seat.depth : guy.depth, span: lying ? bedAt({ x, left }) : spanOf({ x, left, laptop: usesLaptop(guy) }) };
}

// The room taken by everyone else who's staying put at this depth, or on the way to a seat there.
const takenAt = (depth, guy) =>
  [...crowd]
    .filter((other) => other !== guy && !other.hidden && (settled(other) || other.seat || other.mode === 'sleep' || other.mode === 'doze'))
    .map(spotOf)
    .filter((spot) => Math.abs(spot.depth - depth) < 45)
    .map((spot) => spot.span);

// Where it can open its laptop without covering anyone: { x, left, depth }.
function ownSeat(guy) {
  const me = { x: guy.x, left: guy.el.classList.contains('left'), laptop: true };
  // On a floor seen from above, there may be room a bit further up or down.
  const { near, far } = guy.bounds();
  for (const step of [0, -50, 50, -100, 100, -150, 150, -200, 200]) {
    const depth = guy.depth + step;
    if (step && (depth < near || depth > far)) continue;
    const seat = clearSeat(me, takenAt(depth, guy), window.innerWidth);
    if (seat) return { ...seat, laptop: true, depth };
  }
  return { x: guy.x, left: me.left, laptop: true, depth: guy.depth }; // it's packed
}

// Whether it could stop there without standing in front of someone.
function clearToStand(guy, { x, depth }) {
  const [a, b] = spanOf({ x });
  return takenAt(depth, guy).every(([c, d]) => b <= c || a >= d);
}

// Somewhere next to someone it feels like being with: { x, left, depth, friend }, or null.
function findCompany(guy) {
  const laptop = USES_LAPTOP.has(guy.activity.kind);
  const others = [...crowd].filter((other) => other !== guy && !other.hidden);
  // Those who'll still be there: at a laptop, or standing about not far away.
  const staying = others.filter((other) =>
    !other.chat && !other.errand && !other.activity.done && settled(other) && (other.mode === 'sit' || Math.abs(other.x - guy.x) < 400));
  const chosen = pickCompany(friendships, guy.id, staying.map((other) => ({ id: other.id, npc: other.npc, guy: other })), Date.now(), Math.random, ALONE * features.change('alone', 1, guy));
  if (!chosen) return null;
  const friend = chosen.guy;
  const spots = staying.map(spotOf);
  const group = groupsOf(spots).find((members) => members.some((i) => spots[i].guy === friend));
  if (group.length >= GROUP_MOST) return null;
  const seat = seatBeside({ x: guy.x, laptop }, group.map((i) => spots[i].span), takenAt(friend.depth, guy), window.innerWidth);
  return seat && { ...seat, laptop, depth: friend.depth, friend };
}

// How likely one at its laptop is to get up, each time it thinks about it.
function restlessness(guy) {
  const longest = Math.max(-1, ...[...crowd].map((other) => together.get(keyOf(guy.id, other.id)) ?? -1));
  return longest >= 0 && longest < MOVE_ON ? 0.04 : 0.35;
}

// The AI agents are only on your screen, so of everyone, it's your own dachi they get to know.
const mayMeet = (a, b) => [a, b].every((guy) => !guy.npc) || [a, b].some((guy) => guy.id === friendshipSelf);

// Free to walk over and say hello, or be said hello to. (Only agents think, and they can spare a moment.)
const canGreet = (guy) =>
  canChat(guy) && guy !== held && !guy.paused && ['walk', 'sit', 'think'].includes(guy.mode) && !['away', 'afk', 'meeting', 'distracted'].includes(guy.activity.kind) &&
  !guy.el.classList.contains('editing');

// Every few seconds: notice who's new, who's together, and whether it's time for a hello.
// guys.js calls this every frame.
function tendFriendships(tick) {
  if (tick - tendedAt < TEND) return;
  const passed = Math.min(tick - tendedAt, 2 * TEND); // the first time, or after the page slept
  tendedAt = tick;
  const now = Date.now();
  const here = [...crowd].filter((guy) => !guy.hidden);
  for (const { id, npc } of here) if (arrive(friendships, id, now, friendshipSelf, { npc })) helloAt = Math.max(helloAt, tick - HELLO_GAP + HELLO_FIRST);

  const spots = here.filter((guy) => !guy.chat && settled(guy)).map(spotOf);
  const still = new Set();
  for (const group of groupsOf(spots)) {
    for (const i of group) for (const j of group) {
      if (i >= j) continue;
      const [a, b] = [spots[i].guy.id, spots[j].guy.id];
      const key = keyOf(a, b);
      still.add(key);
      together.set(key, (together.get(key) ?? 0) + passed);
      workedTogether(friendships, a, b, passed / 60_000, now);
      if (together.get(key) >= HAD_ENOUGH) sawEachOther(friendships, a, b, now);
    }
  }
  for (const key of together.keys()) if (!still.has(key)) together.delete(key);

  if (tick - helloAt >= HELLO_GAP && !here.some((guy) => guy.errand)) {
    const byId = new Map(here.map((guy) => [guy.id, guy]));
    const may = (a, b) => mayMeet(byId.get(a), byId.get(b));
    const hello = nextHello(friendships, here.filter(canGreet).map((guy) => guy.id), now, Math.random, may);
    if (hello) {
      const [from, to] = [hello.from, hello.to].map((id) => byId.get(id));
      from.errand = { to, both: hello.both };
      if (hello.both) to.errand = { to: from, both: true };
      helloAt = tick;
    }
  }
  if (now - savedAt >= SAVE) saveFriendships();
}

if (typeof module !== 'undefined') {
  module.exports = { dreamtOf, mergePerson,
    newFriendships, keyOf, warmthOf, bondLevel, curiosityOf, chatted, workedTogether, sawEachOther, pullTo, pickCompany,
    arrive, joined, haveMet, nextHello, mayMeet, spanOf, seatBeside, clearSeat, groupsOf, HOUR, DAY,
  };
}
