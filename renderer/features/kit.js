// What the features here share: choices that are kept and told to friends, a bubble with buttons above a
// dachi, and little pictures. This isn't a feature: it stays as long as any of them do.

// ---------- choices ----------
// A feature made of things to choose. slots: [{ slot, order, ask, options: [{ id, label, icon or pose }], word }].
// ask(name) is the question; word: you can also type your own (kept as "w:..."). agents: what the AI agents
// have, by dachi id. pretend: what demo friends have.
const WORD_MOST = 20; // characters
const cleanWord = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, WORD_MOST).trim();
const isWord = (id) => typeof id === 'string' && id.startsWith('w:') && id.length > 2 && cleanWord(id.slice(2)) === id.slice(2);
const wordOf = (id) => id.slice(2);

function cleanPicks(slots, raw) {
  const picks = {};
  for (const { slot, options, word } of slots) {
    const id = raw?.[slot];
    if (options.some((option) => option.id === id) || (word && isWord(id))) picks[slot] = id;
  }
  return picks;
}

function makePicks(name, { slots, agents = {}, pretend = [] }) {
  let mine = {};
  return {
    slots,
    start() {
      mine = cleanPicks(slots, features.load(name));
    },
    share: () => (Object.keys(mine).length ? { ...mine } : undefined),
    pretend: (before, i) => before ?? pretend[i % pretend.length],
    // Everything it has picked: { slot: id }.
    of: (guy) => (guy.npc ? agents[guy.id] ?? {} : cleanPicks(slots, guy.extras?.[name])),
    pick(slot, id) {
      mine = cleanPicks(slots, { ...mine, [slot]: id });
      features.save(name, mine);
      features.world.changed();
    },
  };
}

// ---------- pictures ----------
const svgIcon = (drawing) => `<svg viewBox="0 0 24 24" aria-hidden="true">${drawing}</svg>`;

// A small dachi that isn't anyone's, to show an animation on. pose: { classes, data } to put on it.
function dachiPicture(color, { classes = '', data = {} } = {}) {
  const el = document.createElement('div');
  el.className = `guy preview ${classes}`;
  el.innerHTML = `<div class="rig">${CHIBI_SVG.replaceAll('__N__', String(++guyCount))}</div>`;
  el.style.setProperty('--c', color);
  Object.assign(el.dataset, data);
  applyFace(el);
  features.tell('dressed', el); // what it wears, say
  return el;
}

// ---------- a bubble above a dachi ----------
const BUBBLE_GAP = 24; // px between the bubble and its head: room for a hat
const BUBBLE_EDGE = 8; // px kept clear at the screen's edges
const BUBBLE_LEAVE = 1800; // ms you can be off it before it closes
const BUBBLE_UNTOUCHED = 12_000; // and if you never went to it at all
const BUBBLE_TYPING = 15_000; // or since you last typed, if you left it half way through a word

function bubbleSpot(head, size, screen) {
  const clamp = (v, most) => Math.max(BUBBLE_EDGE, Math.min(v, most - BUBBLE_EDGE));
  return {
    left: clamp((head.left + head.right - size.width) / 2, screen.width - size.width),
    top: clamp(head.top - BUBBLE_GAP - size.height, screen.height - size.height),
  };
}

let mouseAt = [-1, -1];
if (typeof document !== 'undefined') document.addEventListener('pointermove', (e) => (mouseAt = [e.clientX, e.clientY]), true);
let openedBubble = null; // one at a time: { guy, el, draw, busy, close }
const upright = (guy) => !['held', 'fall', 'run', 'sleep', 'doze', 'rouse'].includes(guy.mode) && !AWAY_MODES.has(guy.mode) && !guy.hidden && !guy.chat;

// Its dachi stands still while it's open. draw(el) fills it, and again on refresh(). may(guy): whether it can be
// open for that one just now. A click anywhere else closes it, and so does Escape. quiet: it opened by itself, because the
// mouse was there; clicks elsewhere are left alone until you've gone to it.
function openBubble(guy, className, draw, { may = upright, quiet = false } = {}) {
  openedBubble?.close();
  if (!may(guy) || !guy.el.isConnected) return null;
  const el = document.createElement('div');
  el.className = `feature-bubble ${className}`;
  document.body.append(el);
  // Behind it, over the whole screen, as with the menu (menu.js).
  const layer = document.createElement('div');
  layer.className = 'bubble-layer';
  layer.addEventListener('pointerdown', () => bubble.close());
  layer.addEventListener('contextmenu', (e) => e.preventDefault());
  const guard = () => {
    if (layer.isConnected || openedBubble !== bubble) return;
    el.before(layer);
    holdMouse(true);
  };
  const stop = closeOnEscape(() => bubble.close());
  guy.holds.add('bubble');
  guy.el.classList.add('has-bubble');
  let closing = 0;
  const closeIn = (ms) => {
    clearTimeout(closing);
    closing = setTimeout(() => (bubble.playing || (bubble.busy && Date.now() - bubble.typedAt < BUBBLE_TYPING) ? closeIn(ms) : bubble.close()), ms);
  };
  const pressed = (e) => {
    if (!el.contains(e.target) && !guy.el.contains(e.target)) bubble.close();
  };
  const place = () => {
    const spot = bubbleSpot(guy.el.querySelector('.face-hit').getBoundingClientRect(), { width: el.offsetWidth, height: el.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
    el.style.left = `${spot.left}px`;
    el.style.top = `${spot.top}px`;
  };
  const check = setInterval(() => (may(guy) && guy.el.isConnected ? place() : bubble.close()), 200);
  const bubble = {
    guy,
    el,
    busy: false, // typing in it
    typedAt: 0,
    playing: false, // a game's on in it: it stays
    place, // after changing what's in it
    stay: () => closeIn(BUBBLE_UNTOUCHED),
    refresh() {
      if (bubble.busy) return;
      draw(el, bubble);
      place();
    },
    close() {
      if (openedBubble !== bubble) return;
      openedBubble = null;
      clearTimeout(closing);
      clearInterval(check);
      document.removeEventListener('pointerdown', pressed);
      if (bubble.busy) features.world.takeKeys(false);
      stop();
      const caught = layer.isConnected || el.matches(':hover');
      layer.remove();
      el.remove();
      if (caught) holdMouse(false);
      guy.holds.delete('bubble');
      bubble.closed?.();
      guy.el.classList.remove('has-bubble');
      // Clicks go to what's behind again, unless that's something of ours.
      if (caught) captureMouse(Boolean(document.elementFromPoint(...mouseAt)?.closest('.guy, #corner')));
    },
  };
  el.addEventListener('mouseenter', () => {
    captureMouse(true);
    guard();
    clearTimeout(closing);
  });
  el.addEventListener('mouseleave', () => {
    captureMouse(Boolean(held));
    closeIn(BUBBLE_LEAVE);
  });
  document.addEventListener('pointerdown', pressed);
  openedBubble = bubble;
  if (!quiet) guard();
  bubble.refresh();
  closeIn(BUBBLE_UNTOUCHED);
  return bubble;
}

// Somewhere to type in a bubble, with an ok button. The overlay only gets the keyboard while you do.
function typeBox(bubble, { hint, most }, use) {
  const form = document.createElement('form');
  form.className = 'type-box';
  form.innerHTML = '<input class="exact" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="green">ok</button>';
  const input = form.firstChild;
  input.maxLength = most;
  input.placeholder = hint;
  input.setAttribute('aria-label', hint);
  input.addEventListener('pointerdown', () => {
    bubble.busy = true;
    bubble.typedAt = Date.now();
    features.world.takeKeys(true); // before the click puts the cursor in it
  });
  input.addEventListener('blur', (e) => {
    if (!bubble.busy || form.contains(e.relatedTarget)) return;
    bubble.busy = false;
    features.world.takeKeys(false);
  });
  input.addEventListener('keydown', (e) => {
    const action = { v: 'paste', c: 'copy', x: 'cut', a: 'selectAll' }[e.key.toLowerCase()];
    if (!e.metaKey || !action || !window.tomodachi) return;
    e.preventDefault();
    window.tomodachi.editText(action);
  });
  input.addEventListener('input', () => (bubble.typedAt = Date.now()));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    use(input.value);
  });
  return form;
}

if (typeof module !== 'undefined') module.exports = { cleanWord, isWord, wordOf, cleanPicks, makePicks, svgIcon, bubbleSpot, WORD_MOST };
