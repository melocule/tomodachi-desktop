// Drop a dachi right by another and it walks up, waves, and they chat in picture bubbles. This only
// happens on your screen: everyone's dachi stand in different places on everyone else's.
//
// The first half is the rules (who, where, what about), which the tests run too. The second half acts
// them out.
const CHAT_WIDTH = 49; // px on screen: one body width (BODY_WIDTH in guys.js)
const CHAT_APART = 72; // px between their middles while they talk
const CHAT_APART_LYING = 128; // and from one asleep, on the side its head is
const CHAT_DEPTH = 45; // px up or down a floor seen from above that still counts as right by it

// Who a dropped dachi talks to: the closest, middle to middle, out of those it overlaps (on either
// side) or that are within a body width in front of it, on the side they're facing.
// Each is { x, depth, left (facing left), free }.
function chatPartner(dropped, others) {
  let best = null;
  let nearest = Infinity;
  for (const other of others) {
    const dx = dropped.x - other.x;
    const dd = dropped.depth - other.depth;
    if (!other.free || Math.abs(dd) > CHAT_DEPTH) continue;
    const overlaps = Math.abs(dx) < CHAT_WIDTH;
    const inFront = (other.left ? -dx : dx) > 0 && Math.abs(dx) <= 2 * CHAT_WIDTH; // a body width between them
    const far = Math.hypot(dx, dd);
    if ((overlaps || inFront) && far < nearest) {
      best = other;
      nearest = far;
    }
  }
  return best;
}

// Where it stands to talk: on the side it was dropped, or the other if the screen ends there. One
// that's asleep is lying with its head behind it, so go to its feet.
function chatSpot(dropped, partner, { left, right }) {
  const wanted = partner.asleep ? !partner.left : dropped.x === partner.x ? !partner.left : dropped.x > partner.x;
  for (const onRight of [wanted, !wanted]) {
    const apart = partner.asleep && onRight === partner.left ? CHAT_APART_LYING : CHAT_APART;
    const x = partner.x + (onRight ? apart : -apart);
    if (x >= left && x <= right) return x;
  }
  return Math.min(Math.max(dropped.x, left), right);
}

// The awkward goodbye: after a chat they hang around each other. How far apart they can be starts small and
// grows, slower than they walk, until it's the whole screen and they're free to go anywhere.
const GOODBYE_START = 160; // px between them, at most, when the chat ends
const GOODBYE_SPEED = 12; // px per second that grows (they walk at 34: SPEED in guys.js)
const GOODBYE_LAPTOP = 118; // px to stay clear of one with a laptop out
const GOODBYE_PASS = 320; // once they can be this far apart, they may cross to the other's other side

const goodbyeLimit = (ms) => GOODBYE_START + (GOODBYE_SPEED * ms) / 1000;

// Somewhere for `me` ({ x, depth }) to wander to that's within `limit` px of `other` ({ x, depth, target:
// where it's walking to, laptop }), but not on top of it. room: { left, right, near, far }, the floor's edges.
function goodbyeSpot(me, other, limit, room, random = Math.random) {
  const least = other.laptop ? GOODBYE_LAPTOP : CHAT_APART;
  const [from, to] = [Math.min(other.x, other.target), Math.max(other.x, other.target)];
  // On its right and its left: the nearest and farthest it can go.
  const right = [to + least, Math.min(from + limit, room.right)];
  const left = [from - least, Math.max(to - limit, room.left)];
  const fits = { right: right[0] <= right[1], left: left[0] >= left[1] };
  const mine = me.x < other.x ? 'left' : 'right';
  const theirs = mine === 'left' ? 'right' : 'left';
  const cross = fits[theirs] && (!fits[mine] || (limit >= GOODBYE_PASS && random() < 0.5));
  if (!cross && !fits[mine]) return { x: me.x, depth: me.depth }; // no room: stay put
  const [near, far] = (cross ? theirs : mine) === 'right' ? right : left;
  const x = near + random() * (far - near);
  // Up and down a floor seen from above, whatever's left of the limit.
  const spare = Math.sqrt(Math.max(0, limit ** 2 - Math.max(Math.abs(x - from), Math.abs(x - to)) ** 2));
  const low = Math.max(room.near, other.depth - spare);
  const high = Math.min(room.far, other.depth + spare);
  return { x, depth: low <= high ? low + random() * (high - low) : me.depth };
}

const showsWork = (activity) => ['web', 'app', 'phone'].includes(activity.kind);
const sameThing = (a, b) =>
  a.kind === b.kind && ((a.kind === 'web' && Boolean(a.host) && a.host === b.host) || (a.kind === 'app' && Boolean(a.app) && a.app === b.app));

// What they say: a list of { who: 0 (the one you dropped) or 1, say: [pictures], glee: both hop }.
// A picture is a name from CHAT_ICONS, or an activity to show the app or site of.
// a, b: { activity, npc }. random: 0 to 1, like Math.random.
function chatScript(a, b, { level = 0, hour = 12, random = Math.random } = {}) {
  const two = [a, b];
  const which = (test) => two.findIndex(test); // whoever it's true of; the dropped one if both
  const line = (who, ...say) => ({ who, say });

  // Not a good time: keep it short.
  if (b.activity.kind === 'meeting') return [line(1, 'shh'), line(0, 'oops')];

  const ending = [
    [line(1, 'dots')],
    [{ ...line(1, 'laugh'), glee: true }],
    [line(0, 'heart'), { ...line(1, 'heart'), glee: true }],
  ][level];

  // An agent at work: short too, but it makes a little time for a friend.
  if (b.activity.kind === 'thinking') return [line(0, 'question'), line(1, 'gear', 'dots'), line(0, 'thumb'), ...(level ? ending : [])];

  if (a.activity.kind === 'meeting') return [line(0, 'calendar', 'tired'), line(1, 'oops'), line(1, 'coffee'), line(0, 'happy'), ...ending];
  if (sameThing(a.activity, b.activity)) {
    return [line(0, a.activity), line(1, 'exclaim'), { ...line(1, b.activity, 'sparkle'), glee: true }, ...ending];
  }
  const secret = which((d) => d.activity.kind === 'incognito');
  if (secret >= 0) return [line(1 - secret, 'question'), line(secret, 'shades'), line(1 - secret, 'eyes'), line(secret, 'shh'), ...ending];
  const caught = which((d) => d.activity.kind === 'distracted');
  if (caught >= 0) return [line(caught, 'phone'), line(1 - caught, 'eyes'), line(caught, 'oops'), ...ending];
  const agent = which((d) => d.npc);
  if (agent >= 0) return [line(1 - agent, 'question'), line(agent, 'bulb'), line(agent, 'gear', 'sparkle'), line(1 - agent, 'happy'), ...ending];

  // Mostly what they're up to; now and then, or with nothing going on, little nothings.
  const start = which((d) => showsWork(d.activity));
  if (start >= 0 && random() < 0.7) {
    const other = two[1 - start].activity;
    const reply = showsWork(other) ? line(1 - start, other) : line(1 - start, 'eyes');
    return [line(start, two[start].activity), line(1 - start, 'question'), line(start, 'sparkle'), reply, ...ending];
  }
  const sky = hour >= 6 && hour < 18 ? 'sun' : 'moon';
  const nothings = [
    [line(0, sky), line(1, sky, 'happy')],
    [line(0, 'riceball'), line(1, 'exclaim'), line(1, 'riceball', 'heart')],
    [line(0, 'cat'), line(1, 'cat', 'sparkle')],
    [line(0, 'coffee', 'question'), line(1, 'coffee', 'happy')],
  ];
  return [...nothings[Math.floor(random() * nothings.length)], ...ending];
}

// Saying hello to someone new: 0 is whoever came over.
function helloScript(a, b) {
  return [
    { who: 0, say: ['happy'] },
    { who: 1, say: ['exclaim', 'happy'] },
    showsWork(b.activity) ? { who: 1, say: [b.activity] } : { who: 0, say: ['sparkle'] },
    { who: 0, say: ['laugh'], glee: true },
  ];
}

// ---------- acting it out ----------
const CHAT_REPLY = 900; // ms after the first wave that the other waves back
const CHAT_WAVE = 1400; // ms a wave lasts
const CHAT_BEAT = 1500; // ms per bubble
const CHAT_WAIT = 1100; // ms it waits for a sleeper to wave back
const CHAT_DROOP = 1300; // ms it stands there, let down, before it goes
const CHAT_LEAVE = 170; // px it trudges off

const face = (...features) => `<circle cx="12" cy="12" r="9" fill="var(--yellow)"/>${features.join('')}`;
const dot = (x, y, r = 1.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const CHAT_ICONS = {
  happy: face(dot(9, 10.5), dot(15, 10.5), '<path d="M8 14.2q4 3.6 8 0"/>'),
  laugh: face('<path d="M7.4 10.8l1.6-1.8 1.6 1.8M13.4 10.8l1.6-1.8 1.6 1.8"/>', '<path d="M7.6 13.6h8.8q-.6 4.4-4.4 4.4t-4.4-4.4z" fill="var(--red)"/>'),
  tired: face('<path d="M7.4 10h3M13.6 10h3M9 16q3-2.4 6 0"/>'),
  oops: face(dot(9, 11), dot(15, 11), '<path d="M9.4 15.6h5.2"/>', '<path d="M19.4 2.4q3.4 4.8 0 5.8q-3.4-1 0-5.8z" fill="var(--blue)"/>'),
  shh: face(dot(8.2, 9.5), dot(15.8, 9.5), '<path d="M8.5 15h7"/>', '<rect x="10.3" y="11.5" width="3.4" height="11" rx="1.7" fill="var(--paper)" stroke-width="1.6"/>'),
  eyes: '<ellipse cx="7" cy="12" rx="4.4" ry="6" fill="#fff"/><ellipse cx="17" cy="12" rx="4.4" ry="6" fill="#fff"/>' + dot(8.8, 13, 2) + dot(18.8, 13, 2),
  thumb: '<path d="M7.5 11l3.7-7.4q2.8.3 2.4 3.2l-.6 3h5.4q2 .3 1.7 2.3l-1.2 6q-.5 1.9-2.4 1.9H7.500z" fill="var(--yellow)"/><path d="M3.5 11h4v9h-4z" fill="var(--blue)"/>',
  heart: '<path d="M12 20Q2.5 13.5 3.5 8.3 5 4 8.8 4.5 11 5 12 7.6 13 5 15.2 4.5 19 4 20.5 8.3 21.5 13.5 12 20z" fill="var(--pink)"/>',
  sparkle: '<path d="M12 2.500q1.2 8.3 9.5 9.5-8.3 1.2-9.5 9.5-1.2-8.3-9.5-9.5 8.3-1.2 9.5-9.500z" fill="var(--yellow)"/>',
  dots: dot(5, 13, 2.1) + dot(12, 13, 2.1) + dot(19, 13, 2.1),
  exclaim: '<path d="M12 4v9.5" stroke-width="4.5"/><path d="M12 19.500v.1" stroke-width="4.8"/>',
  question: '<path d="M7.5 8.500q.3-4.5 4.7-4.500t4.5 4q0 2.4-2.6 3.8-2 1.1-2 2.9" stroke-width="3.8"/><path d="M12.1 19.700v.1" stroke-width="4.6"/>',
  sun: '<path d="M12 1.500v3M12 19.500v3M1.5 12h3M19.5 12h3M4.6 4.600l2 2M17.4 17.400l2 2M19.4 4.600l-2 2M6.6 17.400l-2 2"/><circle cx="12" cy="12" r="4.8" fill="var(--yellow)"/>',
  moon: '<path d="M14.5 3Q8.5 9.5 19.5 16.5 15 21.8 9 19.8 3 17 3.8 10.5 5.5 3.5 14.5 3z" fill="var(--yellow)"/>',
  riceball: '<path d="M12 3.500q2 0 3.2 2l5.3 10.300q1.3 4.2-2.7 4.200H6.200q-4 0-2.7-4.200L8.8 5.500q1.2-2 3.2-2z" fill="#fff"/><path d="M8.5 13.500h7V20h-7z" fill="currentColor"/>',
  cat: '<path d="M4 4.500l4.5 2.300q3.5-1 7 0L20 4.500v8.500q-.5 7-8 7t-8-7z" fill="var(--orange)"/>' + dot(9, 12) + dot(15, 12) + '<path d="M10 15.500q1 1.2 2 0 1 1.2 2 0"/>',
  coffee: '<path d="M16.5 11h2.500q2.5.3 2.5 2.700t-2.8 2.800h-2.7"/><path d="M4 9.500h12.500V16q-.3 4-4.3 4H8.300Q4.3 20 4 16z" fill="var(--orange)"/><path d="M8 3.500q-1.2 1.5 0 3M12.5 3.500q-1.2 1.5 0 3"/>',
  calendar: '<path d="M4 5.500h16v14.500H4z" fill="#fff"/><path d="M4 5.500h16v4.500H4z" fill="var(--red)"/><path d="M8.5 3v4M15.5 3v4"/>' + dot(8.5, 14.5) + dot(12, 14.5) + dot(15.5, 14.5),
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="var(--blue)"/><path d="M11 18.500h2"/>',
  shades: '<path d="M2 9h20"/><path d="M3 9h7.500v2.500q-.3 4-3.7 4T3 11.500zM13.5 9H21v2.500q-.3 4-3.7 4t-3.8-4z" fill="currentColor"/>',
  bulb: '<path d="M8.8 16q0-1.8-1.7-3.300Q5 10.5 5.3 8 6.2 2.8 12 2.500q5.8.3 6.7 5.5.3 2.5-1.8 4.700Q15.2 14.2 15.2 16z" fill="var(--yellow)"/><path d="M9.5 19h5M10.8 21.500h2.4"/>',
  gear: '<path d="M12 2.500v19M2.5 12h19M5.3 5.300l13.4 13.400M18.7 5.300L5.3 18.7" stroke-width="3.4"/><circle cx="12" cy="12" r="6.3" fill="var(--violet)"/><circle cx="12" cy="12" r="2" fill="var(--paper)"/>',
  globe: '<circle cx="12" cy="12" r="9" fill="var(--blue)"/><path d="M3 12h18M12 3q-7.5 9 0 18 7.5-9 0-18z"/>',
  laptop: '<path d="M5 5h14v10.500H5z" fill="var(--blue)"/><path d="M2.5 19h19"/>',
};

function chatPicture(picture) {
  const drawn = (name) => `<svg viewBox="0 0 24 24">${CHAT_ICONS[name]}</svg>`;
  if (typeof picture === 'string') return drawn(picture);
  const extra = features.ask('picture', picture);
  if (extra) return extra;
  // An app or site: its real icon, or a drawn one. Never its name.
  const known = safeImage(picture.icon) || (picture.kind === 'web' ? SITE_ICONS[picture.host] : APP_ICONS[picture.app]);
  return known ? logoFor(picture) : drawn(picture.kind === 'web' ? 'globe' : 'laptop');
}

// Asleep, it can only be waved at. One about to lie down, or just waking up, is left alone.
const canChat = (guy) =>
  !guy.chat && !guy.hidden && !guy.activity.done && (guy.activity.kind === 'away') === (guy.mode === 'sleep') &&
  ['walk', 'chat', 'sit', 'sleep', 'think', 'distracted'].includes(guy.mode);
const placeOf = (guy) => ({
  guy, x: guy.x, depth: guy.depth, left: guy.el.classList.contains('left'), asleep: guy.mode === 'sleep', free: canChat(guy),
});

// guys.js calls this when one you dropped has landed. everyone: all the dachi on screen.
function chatAfterDrop(dropped, everyone) {
  if (!canChat(dropped) || dropped.activity.kind === 'away') return; // needs you, or is about to lie down
  const others = [...everyone].filter((guy) => guy !== dropped).map(placeOf);
  const partner = chatPartner(placeOf(dropped), others);
  if (partner) new Chat(dropped, partner.guy, chatSpot(dropped, partner, dropped.bounds()));
}

class Chat {
  // hello: they started it themselves, to meet. casual: themselves too, but they know each other.
  // both: they walked up to each other. script: what they say, if it isn't up to them.
  constructor(a, b, spot, { hello = false, casual = false, both = false, script: told = null } = {}) {
    this.hello = hello;
    this.casual = casual;
    this.told = Boolean(told);
    this.pair = [a, b];
    this.spot = { x: spot, depth: b.depth };
    this.asleep = b.mode === 'sleep'; // then it only waves: nobody answers, and nothing is said
    this.started = null; // when they began talking
    this.next = 0; // the next step to play
    a.chat = b.chat = this;
    a.goodbye = b.goodbye = null; // either may still have been lingering by someone else
    for (const { el } of this.pair) el.classList.add('chatting');
    a.setMode('walk');
    if (!this.asleep) {
      b.setMode('chat');
      b.el.classList.toggle('left', spot < b.x);
    }
    const script = this.asleep ? [] : told ? told : hello ? helloScript(a, b) : chatScript(a, b, { level: levelBetween(a, b), hour: new Date().getHours() });
    const lines = script.length && !hello && !told ? features.change('lines', script, a, b) : script;
    const steps = [{ at: 0, run: () => this.wave(a) }];
    const reply = both ? 0 : CHAT_REPLY;
    if (!this.asleep) steps.push({ at: reply, run: () => this.wave(b) });
    else steps.push({ at: CHAT_WAVE + CHAT_WAIT, run: () => a.el.classList.add('sad') });
    const talk = this.asleep ? CHAT_WAVE + CHAT_WAIT + CHAT_DROOP : reply + CHAT_WAVE;
    lines.forEach((line, i) => steps.push({ at: talk + i * CHAT_BEAT, run: () => this.say(line) }));
    steps.push({ at: talk + lines.length * CHAT_BEAT, run: () => this.finish() });
    this.steps = steps;
  }

  // Something else came up: one was picked up, poked, hid, left, fell asleep, woke up, or needs you.
  get over() {
    const [aAway, bAway] = this.pair.map((guy) => guy.activity.kind === 'away');
    if (aAway || bAway !== this.asleep) return true;
    return this.pair.some((guy) => !crowd.has(guy) || guy.hidden || guy.activity.done || !['walk', 'chat', 'sleep'].includes(guy.mode));
  }

  // Runs for both of them every frame, in place of what they'd do otherwise.
  tick(guy, now, dt) {
    if (this.over) return this.end(now);
    const [a, b] = this.pair;
    if (this.started === null) {
      if (guy !== a) return;
      const step = stepToward(a, this.spot, SPEED * dt);
      if (Math.abs(this.spot.x - a.x) >= 2) a.el.classList.toggle('left', this.spot.x < a.x);
      Object.assign(a, { x: step.x, depth: step.depth });
      if (!step.arrived) return;
      a.setMode('chat');
      a.el.classList.toggle('left', b.x < a.x);
      this.started = now;
    }
    while (this.next < this.steps.length && now - this.started >= this.steps[this.next].at) this.steps[this.next++].run(now);
    if (this.done) this.end(now);
  }

  wave(guy) {
    guy.el.classList.add('wave');
    setTimeout(() => guy.el.classList.remove('wave'), CHAT_WAVE);
  }

  say({ who, say, glee }) {
    this.hush();
    const bubble = document.createElement('div');
    bubble.className = 'say';
    bubble.innerHTML = say.map(chatPicture).join('');
    this.pair[who].el.append(bubble);
    this.pair[who].el.classList.add('saying');
    if (glee) for (const guy of this.pair) guy.el.classList.add('glee');
  }

  hush() {
    for (const { el } of this.pair) {
      el.querySelector('.say')?.remove();
      el.classList.remove('saying', 'glee');
    }
  }

  note() {
    noteChat(...this.pair, this.hello || this.casual);
    features.tell('chatted', ...this.pair);
  }

  finish() {
    if (!this.asleep && !this.told) this.note();
    this.done = true;
  }

  // Back to what they were doing, but not far from each other yet. The one you dropped steps back first.
  end(now) {
    const [a, b] = this.pair;
    this.hush();
    if (this.done && !this.asleep) a.goodbye = b.goodbye = { pair: this.pair, since: now };
    for (const guy of this.pair) {
      guy.chat = null;
      guy.el.classList.remove('wave', 'chatting');
      if (guy.mode !== 'chat' && !(guy === a && guy.mode === 'walk')) continue;
      guy.target = guy.x;
      guy.targetDepth = guy.depth;
      if (guy === a && this.done) {
        if (a.goodbye) a.pickTarget(now);
        else a.target = fleeTo(a.x, b.x, CHAT_LEAVE, a.bounds()); // let down, it trudges off
      }
      // The other one stands there until it's gone: a laptop would come out right on top of it.
      if (guy === a) guy.setMode('walk');
      guy.nextDecision = now + (guy === a ? (this.asleep ? 11000 : 5000) : 3000);
      if (!this.done) guy.el.classList.remove('sad');
    }
  }
}

// Node's tests load the rules above.
if (typeof module !== 'undefined') {
  module.exports = { chatPartner, chatSpot, chatScript, helloScript, goodbyeLimit, goodbyeSpot, GOODBYE_SPEED, CHAT_ICONS, CHAT_APART, Chat, canChat };
}
