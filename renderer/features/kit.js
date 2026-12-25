// What the features here share: choices that are kept and told to friends, a bubble with buttons above a
// dachi, and little pictures. This isn't a feature: it stays as long as any of them do.

// ---------- choices ----------
// A feature made of things to choose. slots: [{ slot, order, ask, options: [{ id, label, icon or pose }], word }].
// ask(name) is the question, for a screen reader; about: a picture for it, if the choices don't speak for themselves. said: the
// choices are words, so they're written out; otherwise their picture is all there is. word: you can also type your own (kept as "w:..."). agents: what the AI agents
// have, by dachi id. pretend: what demo friends have.
const WORD_MOST = 20; // characters
const cleanWord = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, WORD_MOST).trim();
const isWord = (id) => typeof id === 'string' && id.startsWith('w:') && id.length > 2 && cleanWord(id.slice(2)) === id.slice(2);
const wordOf = (id) => id.slice(2);
const needsWords = (slot, option) => Boolean(slot?.said) || (isWord(option.id) && !option.sticker);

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

// Buttons are pictures wherever a picture will do. What they say is there to point at (title) and to hear (aria-label).
const PICTURES = {
  drawn: '<circle cx="12" cy="12" r="9"/><path d="M8.500 11v1.500M15.500 11v1.500" stroke-width="3"/>',
  camera: '<path d="M3 8h4.500L9 5h6l1.500 3H21v11H3z"/><circle cx="12" cy="13" r="3.500"/>',
  undo: '<path d="M8 4L3.500 8.500 8 13M4 8.500h9.500a5.500 5.500 0 0 1 0 11H9"/>',
  again: '<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500V8h-4.500"/>',
  check: '<path d="M4.500 12.500L10 18 19.500 7"/>',
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
  food: '<path d="M4 9h16q0 9-8 11Q4 18 4 9zM8 9q0-5 4-5t4 5"/>',
  game: '<path d="M4 4h16v16H4z"/><path d="M8.500 8.500v.1M15.500 15.500v.1M12 12v.1" stroke-width="3.400"/>',
  moon: '<path d="M19 14.500A8 8 0 0 1 9.500 5 8 8 0 1 0 19 14.500z"/>',
  eyes: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600" fill="currentColor"/>',
  hanger: '<path d="M9.500 7a2.500 2.500 0 1 1 2.500 2.500V11L3 17.500h18L12 11"/>',
  swap: '<path d="M4 8h14l-3.500-3.500M20 16H6l3.500 3.500"/>',
  sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>',
  phone: '<rect x="7" y="2.500" width="10" height="19" rx="2.500"/><path d="M11 18.500h2"/>',
  computer: '<path d="M5 5h14v10H5zM2.500 19h19"/>',
  bell: '<circle cx="12" cy="13" r="7"/><path d="M12 9.500V13l2.500 1.500M4 5.500L6.500 3M20 5.500L17.500 3"/>',
  storm: '<path d="M7 14a4 4 0 0 1 .5-8 5.500 5.500 0 0 1 10.300 1.500A3.500 3.500 0 0 1 17.500 14M12.500 11l-2.500 4.500h4L11.500 20"/>',
  click: '<path d="M9 9l10 4-4.500 1.800L12.700 19z"/><path d="M9 3v2.500M3 9h2.500M4.800 4.800l1.700 1.700"/>',
  move: '<path d="M12 3v18M3 12h18M9.500 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500"/>',
};
function pictureButton(name, label, color = '') {
  const button = document.createElement('button');
  button.className = `picture ${color}`;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = svgIcon(PICTURES[name]);
  return button;
}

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
    const spot = bubbleSpot(headBox(guy.el), { width: el.offsetWidth, height: el.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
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
  form.innerHTML = '<input class="exact" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="green picture" aria-label="ok"></button>';
  const input = form.firstChild;
  form.lastChild.innerHTML = svgIcon(PICTURES.check);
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
