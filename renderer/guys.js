// Draws one chibi per friend and moves them around the strip.
// A chibi: soft white blob with one thick outline, big round head, nub arms, stubby legs, smug eyes.

// Every body part is drawn twice, a fat black copy then a fill copy on top, so overlapping
// parts merge into one silhouette with a single outer outline.
// Each part sits in its own "pose-*" group: poses.js moves and turns those groups for each state,
// while animations (walking, typing, breathing, hopping) move the part inside, so the two add up.
// Its laptop, turned to face it. The lid is turned in style.css; the base is drawn as it looks from there (almost
// edge-on), from the middle of the hinge at 0 0: its thickness, its top, and the keyboard, under the typing hand.
const LAPTOP = `<div class="laptop"><svg class="base" viewBox="-21 -30 42 30">
  <path class="deck-side" d="M-14.8 -1.7 L13.7 1.8 L-4.1 4 L-32.7 0.5 Z" transform="translate(0 1.6)"/>
  <path class="deck" d="M-14.8 -1.7 L13.7 1.8 L-4.1 4 L-32.7 0.5 Z"/>
  <path class="keys" d="M-16 -1.1 L8.9 1.9 L-0.6 3.1 L-25.5 0.1 Z"/>
</svg><div class="lid"><div class="screen"></div></div></div>`;
// There's only this one right arm, however it's posed.
const RIGHT_ARM = '<rect x="25" y="41.2" width="18" height="6.6" rx="3.3" transform="rotate(-8 25 44.5)"/>';
const BODY_PARTS = `
  <g class="pose-leg-l"><rect class="leg leg-l" x="15" y="52" width="9" height="14" rx="4.5"/></g>
  <g class="pose-leg-r"><rect class="leg leg-r" x="26" y="52" width="9" height="14" rx="4.5"/></g>
  <!-- Stubby arms rooted at the body's center line (x=25), tilted up 8 degrees, level with the
       shoulders where the torso meets the head. The torso hides the inner part. -->
  <g class="pose-arm-back"><g class="arm-back"><rect x="7" y="41.2" width="18" height="6.6" rx="3.3" transform="rotate(8 25 44.5)"/></g></g>
  <g class="pose-arm"><g class="arm">${RIGHT_ARM}</g></g>
  <!-- Torso: round on top (under the head), square at the bottom. Each side runs straight from the
       shoulder to a bottom corner sitting on its leg's outer edge (x=15 and x=35, y=58.5), so the line
       carries on down the leg to the foot; style.css keeps them joined while the legs move. -->
  <g class="pose-torso"><path class="torso" d="M14 44 Q14 36 22 36 L28 36 Q36 36 36 44 L35 58.5 L15 58.5 Z"/></g>`;
const PARTS = `${BODY_PARTS}
  <g class="pose-head"><circle class="head" cx="25" cy="21" r="18"/></g>`;

// Face settings, as percentages. Set PUPIL_WIDTH / EYE_SPACING in .env; tune live with ?tune=1.
//   pupil: pupil width as a % of the eyelid's width
//   eyes:  distance between the two eyes' centers as a % of the head's width
const EYELID_WIDTH = 10;
const HEAD_WIDTH = 36;
const EYE_Y = 22.3;
const PUPIL_TALL = 1.12; // pupils are slightly taller than wide
const query = new URLSearchParams(location.search);
const faceSettings = {
  pupil: Number(query.get('pupil')) || 60,
  eyes: Number(query.get('eyes')) || 50,
};

// One eye, drawn around (0,0) and moved into place by applyFace. The pupil is clipped below the
// lid's top edge, so as it moves around it never shows above the lid.
function eyeSvg(side) {
  const tilt = side === 'l' ? 0.3 : -0.3;
  // An arch wider than the pupil: ends level with the pupil's upper half, peak grazing its top.
  const half = EYELID_WIDTH / 2;
  const [y0, y1, peak] = [-0.4 + tilt, -0.4 - tilt, -6.4];
  const lid = (dy) => `${-half} ${y0 + dy} Q0 ${peak + dy} ${half} ${y1 + dy}`;
  return `
    <g class="eye-${side}"><g class="turn-eye"><g class="pose-eye">
      <clipPath id="under-lid-${side}-__N__">
        <path d="M-8 12 L-8 ${y0 - 0.95} L${lid(-0.95)} L8 ${y1 - 0.95} L8 12 Z"/>
      </clipPath>
      <g clip-path="url(#under-lid-${side}-__N__)"><g class="pupils"><ellipse cx="0" cy="0.2"/></g></g>
      <path class="eyelid" d="M${lid(0)}"/>
      <path class="shut-eye" d="M${-half + 1} -0.4 L${half - 1} -0.4"/>
      <path class="x-eye" d="M-2.6 -2.6 L2.6 2.6 M2.6 -2.6 L-2.6 2.6"/>
    </g></g></g>`;
}

function applyFace(root) {
  const half = ((faceSettings.eyes / 100) * HEAD_WIDTH) / 2;
  for (const [side, dx] of [['l', -half], ['r', half]]) {
    for (const eye of root.querySelectorAll(`.eye-${side}`)) {
      eye.setAttribute('transform', `translate(${25 + dx} ${EYE_Y})`);
      eye.style.setProperty('--side', dx); // for .turn-eye in style.css
    }
  }
  const rx = (EYELID_WIDTH * faceSettings.pupil) / 200;
  for (const e of root.querySelectorAll('.pupils ellipse')) {
    e.setAttribute('rx', rx.toFixed(2));
    e.setAttribute('ry', (rx * PUPIL_TALL).toFixed(2));
  }
}

const CHIBI_SVG = `
<svg class="body" viewBox="0 0 50 70"><g class="pose-body">
  <g class="outline">${PARTS}</g>
  <!-- Between the two, so the fill hides all of it but the dots around the outside. -->
  <g class="body-lines">${BODY_PARTS}</g>
  <g class="fill">${PARTS}</g>
  <g class="pose-torso"><g class="logo"></g></g>
  <!-- Turned in the hand, so it's upright while the arm hangs (the distracted pose in poses.js). -->
  <g class="pose-arm"><g class="phone" transform="rotate(-24 42 42)"><rect x="42" y="31.5" width="8.5" height="14" rx="2"/><rect class="phone-screen" x="43.6" y="33.3" width="5.3" height="10.4" rx="0.8"/></g></g>
  <g class="pose-head">
    <g class="face">${eyeSvg('l')}${eyeSvg('r')}</g>
    <!-- The whole head (r 18), and a hair over the outline so no body color shows between them. -->
    <image class="photo" x="6.7" y="2.7" width="36.6" height="36.6"/>
    <circle class="photo-line" cx="25" cy="21" r="19.1"/>
    <circle class="face-hit" cx="25" cy="21" r="18" fill="transparent"/>
    <circle class="snore" cx="30" cy="35" r="5.5"/>
    <path class="sweat" d="M42 11 q2 4 0 5 q-2 -1 0 -5z"/>
    <path class="alert-mark" d="M25 -17 L25 -9 M25 -4 L25 -3.9"/>
  </g>
  <!-- For when the right arm is in front of the body or face (--front in style.css): the same arm once more,
       to cover what's under it, and the line of its edge, which has to show there. That line runs exactly
       where the arm's outline is, so off the body the two are one, whatever the angle. -->
  <g class="pose-arm arm-over"><g class="arm">${RIGHT_ARM}<path class="crease" d="M31.3 40.1 H39.7 A4.4 4.4 0 0 1 39.7 48.9 H36.6" transform="rotate(-8 25 44.5)"/></g></g>
</g></svg>`;

// Just a dachi's head, looking at you: for the menu and the corner button. In whatever --c is there.
const HEAD_CIRCLE = '<circle cx="25" cy="21" r="18"/>';
function headSvg() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'body head-only');
  svg.setAttribute('viewBox', '4.8 0.8 40.4 40.4'); // the head and its outline
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<g class="outline">${HEAD_CIRCLE}</g><g class="fill">${HEAD_CIRCLE}</g>
    ${eyeSvg('l')}${eyeSvg('r')}`.replaceAll('__N__', String(++guyCount));
  applyFace(svg);
  return svg;
}

// Agents wear a tiny logo on their chest: white lines, no background, centered on the open part of
// the chest (CHEST): level with where the arms attach, just under the head. Their bodies are already
// in the brand color, so white shows up.
const CHEST = { x: 25, y: 44.5 };
const rays = (n, inner, outer, branch = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    const at = (r, da = 0) => `${(CHEST.x + r * Math.cos(a + da)).toFixed(2)} ${(CHEST.y + r * Math.sin(a + da)).toFixed(2)}`;
    // A snowflake arm gets a little V near its tip.
    const v = branch ? `M${at(outer * 0.62)} L${at(outer * 0.9, branch)} M${at(outer * 0.62)} L${at(outer * 0.9, -branch)}` : '';
    return `M${at(inner)} L${at(outer)} ${v}`;
  }).join(' ');
const LOGOS = {
  claude: `<path d="${rays(10, 0.8, 3.6)}"/>`, // a starburst
  snowflake: `<path d="${rays(6, 0, 3.8, 0.42)}"/>`,
};

// Logos for the headline examples; everything else falls back to the site's favicon or a letter tile.
const YOUTUBE =
  '<svg viewBox="0 0 24 17" width="24"><rect width="24" height="17" rx="4" fill="#f00"/><path d="M9.5 4.5v8l7-4z" fill="#fff"/></svg>';
const SITE_ICONS = {
  'youtube.com': YOUTUBE,
  'm.youtube.com': YOUTUBE,
  'netflix.com': '<span class="tile" style="color:#e50914">N</span>',
  'x.com': '<span class="tile">𝕏</span>',
  'twitter.com': '<span class="tile">𝕏</span>',
  'supabase.com': '<span class="tile" style="color:#3ecf8e">⚡</span>',
  'github.com': '<span class="tile">🐙</span>',
  'reddit.com': '<span class="tile">👽</span>',
};
const APP_ICONS = {
  Code: ['</>', '#2f80ed'],
  'Visual Studio Code': ['</>', '#2f80ed'],
  Cursor: ['</>', '#111'],
  Terminal: ['>_', '#222'],
  iTerm2: ['>_', '#222'],
  Ghostty: ['>_', '#222'],
  Warp: ['>_', '#222'],
  Slack: ['#', '#611f69'],
  Spotify: ['♫', '#1db954'],
  Figma: ['✦', '#a259ff'],
  Messages: ['💬', '#34c759'],
  Discord: ['🎮', '#5865f2'],
  Notion: ['N', '#000'],
  Claude: ['✳', '#d97757'],
  'Cortex Code': ['❄', '#29b5e8'],
  Xcode: ['🔨', '#1575f9'],
  Steam: ['🎮', '#1b2838'],
};

function tile(text, color) {
  return `<span class="tile" style="color:${color}">${text}</span>`;
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// Pictures from other people's apps: accept only an embedded image, never a URL to fetch.
function safeImage(src) {
  return /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(src || '');
}

// An app's or website's logo.
function logoFor(activity) {
  // Its real icon, or the site's own tab icon, sent along by its owner's desktop app; else a drawn one.
  if (safeImage(activity.icon)) return `<img class="app-icon" src="${activity.icon}" alt="">`;
  if (activity.kind === 'web') return SITE_ICONS[activity.host || ''] || tile('🌐', '#333');
  const [t, c] = APP_ICONS[activity.app] || [escapeHtml((activity.app || '?').slice(0, 2)), '#555'];
  return tile(t, c);
}

function screenFor(activity, color) {
  switch (activity.kind) {
    case 'meeting': {
      // Fake zoom: three NPC chibis + you; someone random is talking.
      const talker = Math.floor(Math.random() * 4);
      const cells = [0, 1, 2, 3].map(
        (i) =>
          `<span class="${i === talker ? 'talking' : ''}" ${i === 3 ? `style="--npc:${color}"` : ''}></span>`,
      );
      return `<div class="zoom">${cells.join('')}</div>`;
    }
    case 'web':
      return sitePreview(activity.host) || logoFor(activity); // sites.js
    case 'app':
      return sitePreview.app(activity.app) || logoFor(activity);
    case 'phone': // the phone page is open, so they're busy with something else, and we can't tell what
      return sitePreview.desktop();
    case 'incognito':
      // A hat and glasses: someone's browsing privately.
      return `<svg class="incognito-icon" viewBox="0 0 26 18" fill="#e8e9ee">
        <path d="M5 8 L8 2 Q13 0 18 2 L21 8 Z"/><rect x="1" y="8" width="24" height="2" rx="1"/>
        <circle cx="8" cy="14" r="3" fill="none" stroke="#e8e9ee" stroke-width="1.6"/>
        <circle cx="18" cy="14" r="3" fill="none" stroke="#e8e9ee" stroke-width="1.6"/>
        <path d="M11 14 Q13 12.6 15 14" fill="none" stroke="#e8e9ee" stroke-width="1.4"/></svg>`;
    default:
      return '';
  }
}

const SPEED = 34; // px per second
// Poked: it runs off a few body widths, slows down over another, and walks one more.
const BODY_WIDTH = 49; // px on screen, across the head (or arm to arm)
const RUN = { run: 140, walk: SPEED, slowing: BODY_WIDTH, walking: BODY_WIDTH }; // see runSpeed in floor.js
const RUN_DISTANCE = 3 * BODY_WIDTH + RUN.slowing + RUN.walking;
const RUN_STRIDE = 280; // ms per step cycle: --stride in style.css, running
const WALK_STRIDE = 500; // and walking
const BODY_MIDDLE = 40; // px on screen, from its box's left edge
// Throwing: a dachi you let go of mid-swing keeps a little of your mouse's speed.
const THROW_WINDOW = 80; // ms: only the mouse's movement this soon before letting go counts
const THROW_CARRY = 0.2; // the share of the mouse's speed it keeps
const THROW_MAX = 400; // px per second, however hard the flick
// Then it skips off the ground once and comes to a stop: see fly in floor.js.
const GROUND = -2; // px: where chibis stand, above the bottom of the screen. Their drawing ends 4px under their feet: this puts the feet on the edge
// Hiding: a startled moment, then a hop that comes down past the bottom of the screen. (ledge.js has
// the way back up.)
const STARTLE = 0.5; // seconds
const DIVE_UP = 480; // px per second (about 50px high)
const CLIMB_HOP = 425; // px per second: the hop from the ledge back onto the screen
const LEDGE_HOP = 20; // px above the ground: how high one hops if you let go of it half way up
const STAGGER = 0.25; // seconds: up to this much apart, so a crowd doesn't move as one
const BODY_SCALE = 1.35; // .guy's scale in style.css: screen px per row of the body drawing
const TAG_EDGE = 6; // px kept clear between a showing name tag and the side of the screen
const BODY_ROWS = 70;
const liftAtRow = (row) => -(BODY_ROWS - row) * BODY_SCALE - GROUND;
// On their way out, gone, peeking, or on their way back. Only a peeking one can be clicked or
// grabbed meanwhile.
const AWAY_MODES = new Set(['startle', 'dive', 'below', 'peek', 'climb', 'leap']);
const DRAG_THRESHOLD = 4; // px a press must move before it counts as picking up (not a click)
// On a floor seen from above (the phone), a dachi you hold dangles this high over the spot it lands on.
const HOLD_LIFT = 14;

// The floor seen from above, when the page sets one (the phone): a function giving the range of
// depths a dachi can stand at, { near, far }, px up from the bottom. Without one, the floor is a line.
let floorRange = null;
window.setDachiFloor = (range) => {
  floorRange = range;
};

// The chibi you're holding, if any. Document-level listeners so a fast drag can't escape it.
// Pointer events, so a finger works the same as the mouse.
let held = null;
document.addEventListener('pointermove', (e) => held?.drag(e));
document.addEventListener('pointerup', (e) => held?.release(e));
document.addEventListener('pointercancel', (e) => held?.release(e));

// While the right-click menu is open the overlay keeps every click, whatever the dachi ask for.
let mouseHeld = false;
function holdMouse(on) {
  mouseHeld = on;
  captureMouse(on);
}
function captureMouse(on) {
  window.tomodachi?.setIgnoreMouse(!(on || mouseHeld));
}

// Mouse position in the ground's coordinates: x from the left, "up" from the bottom.
// (Divides out any CSS zoom on the ground, which the ?tune=1 preview uses.)
function toGround(e, el) {
  const zoom = Number.parseFloat(getComputedStyle(el.parentElement).zoom) || 1;
  return { x: e.clientX / zoom, up: (window.innerHeight - e.clientY) / zoom - GROUND };
}
// Its head on the screen, and what's on it: the top of a hat counts as the top of the head, so nothing's ever drawn over
// one. (Anything worn on the head is an .outfit in there: features/outfits.js.)
function headBox(el) {
  const { left, right, top, bottom, width, height } = el.querySelector('.face-hit').getBoundingClientRect();
  const worn = el.querySelector('svg.body .face')?.parentElement.querySelector(':scope > .outfit')?.getBoundingClientRect();
  return { left, right, bottom, width, height, bare: top, top: worn?.height ? Math.min(top, worn.top) : top };
}

// What floats by a head (.say, anything with class by-head, and its name tag) goes wherever the head does: lying down, nodding,
// leaning. --head-x and --head-y are how far it is from where it is on a dachi that stands straight, and --head-up how much
// higher its hat is, in the dachi's own px. Call it after they've moved.
const HEAD_AT = { x: 30, y: 49 };
const BOX = 110; // .guy's width in style.css
const HAT_STEP = 1.5; // the ball on a hat bounces; what's above it needn't
function followHeads(some) {
  for (const { el } of some) {
    if (!el.classList.contains('show-tag') && !el.querySelector(':scope > :is(.say, .by-head)')) continue;
    const box = el.getBoundingClientRect();
    const head = headBox(el);
    const scale = box.width / BOX;
    if (!scale || !head.width) continue; // not on screen
    const now = {
      x: ((head.left + head.right) / 2 - box.left) / scale - HEAD_AT.x,
      y: (box.bottom - (head.bare + head.bottom) / 2) / scale - HEAD_AT.y,
      up: (head.bare - head.top) / scale,
    };
    const was = (el.headAt ??= { x: 0, y: 0, up: 0 });
    for (const [name, least] of [['x', 0.1], ['y', 0.1], ['up', HAT_STEP]]) {
      if (Math.abs(now[name] - was[name]) < least) continue;
      was[name] = now[name];
      el.style.setProperty(`--head-${name}`, `${now[name].toFixed(1)}px`);
    }
  }
}

// Whatever's open closes with Escape, the last one first. Returns how to stop waiting for it.
const closers = [];
function closeOnEscape(close) {
  closers.push(close);
  window.tomodachi?.watchEscape?.(true);
  return () => {
    const at = closers.indexOf(close);
    if (at < 0) return;
    closers.splice(at, 1);
    if (!closers.length) window.tomodachi?.watchEscape?.(false);
  };
}
const escape = () => closers.at(-1)?.();
window.tomodachi?.onEscape?.(escape);
document.addEventListener('keydown', (e) => e.key === 'Escape' && escape()); // in a browser, or while typing in the overlay
const USES_LAPTOP = new Set(['app', 'web', 'incognito', 'meeting', 'phone']);

let guyCount = 0;
const SAD_PACE = 0.55; // how fast it walks, let down, next to usual
const HELLO_NEAR = 130; // px from someone it's come to say hello to, they stop and turn to it
const crowd = new Set(); // every dachi on screen (not ghosts), for finding who's nearby

class Guy {
  constructor(id, ground) {
    this.id = id;
    crowd.add(this);
    this.el = document.createElement('div');
    this.el.className = 'guy walk';
    this.el.innerHTML = `
      <div class="tag"></div>
      <div class="rig">${CHIBI_SVG.replaceAll('__N__', String(++guyCount))}
        ${LAPTOP}
      </div>`;
    applyFace(this.el);
    ground.appendChild(this.el);
    this.x = 40 + Math.random() * Math.max(0, window.innerWidth - 220);
    this.target = this.x;
    this.depth = 0; // px up the screen it stands, on a floor seen from above (always 0 on the desktop)
    this.targetDepth = 0;
    this.mode = 'walk';
    this.napClock = 0; // ms into falling asleep or waking up
    this.arrived = false; // whether it has decided what to do yet: one that's away when you first see it is already asleep
    this.goodbye = null; // { pair, since }: who it just talked to, and when that ended (chat.js)
    this.seat = null; // { x, left, laptop, depth, friend }: where it's going to sit or stand (friendship.js)
    this.errand = null; // { to, both }: who it's walking over to, to say hello
    this.bed = null; // { x, left }: where it's walking to, to sleep
    this.nextDecision = 0;
    this.holds = new Set(); // features that want it to stay where it is, by name (features.js)
    this.extras = undefined; // what its owner's features shared
    this.activity = { kind: 'idle' };
    this.name = '';
    this.since = undefined;

    this.lift = 0; // px above the ground: > 0 while held up or falling
    this.vx = 0; // px per second, to the right
    this.vd = 0; // px per second, up the screen along a floor seen from above
    this.vy = 0; // px per second, downward
    this.droppedAt = -Infinity; // when you last let go of it after a drag
    this.peeking = false; // while hidden: whether to peek over the edge (app.js sets it)
    this.hidden = false; // whether it should be below the screen (it may still be on its way)

    // Clicks normally pass through the overlay; capture them only while the pointer is on a dachi's body
    // (style.css lets the rest of its box through) or holding one. Its name tag shows meanwhile.
    this.el.addEventListener('mouseenter', () => {
      captureMouse(true);
      this.writeTag(); // the time on it may be a minute old
      if (!AWAY_MODES.has(this.mode)) this.el.classList.add('show-tag');
    });
    this.el.addEventListener('mouseleave', () => {
      captureMouse(Boolean(held));
      this.el.classList.remove('show-tag');
    });
    this.el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (held) return;
      const { clientX: x, clientY: y } = e;
      document.dispatchEvent(new CustomEvent('dachi-menu', { detail: { id: this.id, x, y } }));
    });
    this.el.querySelector('.face-hit').addEventListener('pointerdown', (e) => this.grab(e));
    // A click on the body (the head's clicks go through grab/release).
    this.el.addEventListener('click', (e) => {
      if (e.timeStamp - this.droppedAt < 50) return; // letting go after a drag isn't a click
      if (this.mode === 'peek') {
        captureMouse(false); // it stops taking clicks as it climbs
        document.dispatchEvent(new CustomEvent('peek-click'));
        return;
      }
      if (e.target.closest('.face-hit')) return;
      if (this.wantsClick()) this.answer();
      else if (e.target.closest('.laptop')) features.ask('laptop', this);
      else this.poke(e);
    });
  }

  // Poked in the body: run away from the pointer, then carry on as before.
  poke(e) {
    if (AWAY_MODES.has(this.mode) || this.mode === 'held' || this.mode === 'fall') return;
    const from = toGround(e, this.el).x - BODY_MIDDLE;
    this.target = fleeTo(this.x, from, RUN_DISTANCE, this.bounds());
    this.targetDepth = this.depth;
    this.el.classList.toggle('left', this.target < this.x);
    this.el.classList.remove('show-tag');
    captureMouse(false); // it's off, even if the pointer stays put
    this.restartSteps();
    this.setMode('run');
    this.cycle = 0;
    features.tell('poked', this);
  }

  // Start the next steps afresh, so its body and legs stay in step (see torso-run in style.css).
  restartSteps() {
    this.el.classList.remove('walk', 'run');
    void this.el.offsetWidth;
  }

  // Run, slow down, and turn into a walk.
  tickRun(now, dt) {
    const left = Math.hypot(this.target - this.x, this.targetDepth - this.depth);
    const speed = runSpeed(left, RUN);
    ({ x: this.x, depth: this.depth } = stepToward(this, { x: this.target, depth: this.targetDepth }, speed * dt));
    // Its steps slow down with it.
    const slowest = RUN_STRIDE / WALK_STRIDE;
    const rate = slowest + ((speed - RUN.walk) / (RUN.run - RUN.walk)) * (1 - slowest);
    const steps = this.el.getAnimations({ subtree: true }).filter((a) => a.animationName);
    for (const a of steps) a.updatePlaybackRate(rate);
    // Once it's at walking speed, it swaps to walking steps when its feet are level (the start of a
    // cycle), where running and walking look the same.
    const shuffle = steps.find((a) => a.animationName === 'shuffle');
    const cycle = shuffle ? Math.floor((shuffle.currentTime ?? 0) / RUN_STRIDE) : Infinity;
    const level = cycle > this.cycle;
    this.cycle = cycle;
    if (speed > RUN.walk || !level) return;
    this.restartSteps();
    this.setMode('walk'); // on to its target
    this.nextDecision = now + (RUN.walking / SPEED) * 1000 + 1500; // then a moment to catch its breath
  }

  // Only your own dachi lets you change its color and photo (look.js).
  makeMine() {
    this.el.classList.add('mine');
  }

  // ---- picking up by the head ----
  grab(e) {
    if (AWAY_MODES.has(this.mode) && this.mode !== 'peek') return;
    if (e.button !== 0 || e.ctrlKey) return; // ctrl-click is a right-click on a Mac
    e.preventDefault();
    const p = toGround(e, this.el);
    held = this;
    // Where on the head you pressed, as a share of its width and height, so that spot stays under
    // the pointer once it's picked up.
    const head = this.el.querySelector('.face-hit').getBoundingClientRect();
    const onHead = { across: (e.clientX - head.left) / head.width, down: (e.clientY - head.top) / head.height };
    this.press = { x: p.x, up: p.up, onHead, dx: p.x - this.x, dUp: p.up - this.lift - this.depth, moved: false, trail: [] };
    document.documentElement.classList.add('dragging');
  }

  drag(e) {
    const p = toGround(e, this.el);
    if (!this.press.moved) {
      if (Math.hypot(p.x - this.press.x, p.up - this.press.up) < DRAG_THRESHOLD) return;
      const fromBelow = this.mode === 'peek';
      if (AWAY_MODES.has(this.mode) && !fromBelow) return; // it ducked or climbed off before you moved
      this.press.moved = true;
      this.press.floor = fromBelow ? liftAtRow(LEDGE_BELOW) : 0; // how low you can hold it
      // Still holding the laptop if they were sitting at it: that arm keeps hold of it.
      this.el.classList.toggle('carrying', this.mode === 'sit');
      this.setMode('held');
      // Hold it by the spot on its head you pressed. Measured after setMode, since picking it up
      // changes its pose (a sleeper stands up), which moves the head.
      const head = this.el.querySelector('.face-hit').getBoundingClientRect();
      const { across, down } = this.press.onHead;
      const at = toGround({ clientX: head.left + across * head.width, clientY: head.top + down * head.height }, this.el);
      this.press.dx = at.x - this.x;
      this.press.dUp = at.up - this.lift - this.depth;
      // Pulling one up calls the rest back too, like clicking it.
      if (fromBelow) document.dispatchEvent(new CustomEvent('peek-click'));
    }
    this.x = Math.min(Math.max(p.x - this.press.dx, 0), window.innerWidth - 60);
    if (floorRange) {
      // Seen from above, moving your finger up moves it up the floor; it dangles just over its spot.
      const { near, far } = floorRange();
      this.lift = HOLD_LIFT;
      this.depth = Math.min(Math.max(p.up - this.press.dUp - HOLD_LIFT, near), far);
    } else {
      this.lift = Math.max(this.press.floor, p.up - this.press.dUp);
      if (this.lift >= 0) this.press.floor = 0; // once it's up, the ground is solid again
    }
    this.press.trail.push({ t: e.timeStamp, x: this.x, lift: this.lift, depth: this.depth });
  }

  // The speed it leaves your hand with. Measured up to the moment you let go, so stopping first and
  // then letting go is a plain drop.
  throwSpeed(now) {
    const recent = this.press.trail.filter((p) => now - p.t <= THROW_WINDOW);
    if (recent.length < 2) return { vx: 0, vy: 0, vd: 0 };
    const [from, to] = [recent[0], recent[recent.length - 1]];
    const seconds = Math.max(now - from.t, 16) / 1000; // at least a frame, so two quick events aren't a huge speed
    const vx = ((to.x - from.x) / seconds) * THROW_CARRY;
    const vy = ((from.lift - to.lift) / seconds) * THROW_CARRY;
    const vd = ((to.depth - from.depth) / seconds) * THROW_CARRY; // along a floor seen from above
    const scale = Math.min(1, THROW_MAX / (Math.hypot(vx, vy, vd) || 1)); // slow it down without bending its path
    return { vx: vx * scale, vy: vy * scale, vd: vd * scale };
  }

  release(e) {
    held = null;
    document.documentElement.classList.remove('dragging');
    captureMouse(this.el.matches(':hover'));
    if (!this.press.moved) {
      if (AWAY_MODES.has(this.mode)) return; // peeking: the click that follows calls them back
      if (this.wantsClick()) this.answer();
      else if (this.el.classList.contains('mine')) document.dispatchEvent(new CustomEvent('face-click')); // look.js
      return;
    }
    this.droppedAt = e.timeStamp;
    if (this.lift < 0) {
      // Let go before it was all the way up: it hops the rest of the way.
      this.vy = -Math.sqrt(2 * GRAVITY * (LEDGE_HOP - this.lift));
      this.away('leap');
      return;
    }
    Object.assign(this, this.throwSpeed(e.timeStamp));
    this.skipped = false;
    this.setMode('fall'); // keeps wiggling on the way down
  }

  // An NPC that's hopping for you, or napping, reacts to a click (app.js decides how).
  wantsClick() {
    return Boolean(this.activity.done || this.activity.nap);
  }

  answer() {
    document.dispatchEvent(new CustomEvent('npc-click', { detail: this.id }));
  }

  // The floor's edges: how far right it can go, and how far up the screen on a floor seen from above.
  bounds() {
    const { near, far } = floorRange ? floorRange() : { near: 0, far: 0 };
    return { left: 0, right: window.innerWidth - 60, near, far };
  }

  // One step of flying through the air (see fly in floor.js). Returns whether it has landed.
  fall(dt) {
    const s = fly(this, dt, this.bounds());
    Object.assign(this, { x: s.x, depth: s.depth, lift: s.lift, vx: s.vx, vd: s.vd, vy: s.vy, skipped: s.skipped });
    return s.landed;
  }

  // Hide below the screen, or come back up. `now` skips the show: it's simply already down there.
  setHidden(hidden, { now = false } = {}) {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    if (hidden && now) {
      this.lift = liftAtRow(LEDGE_BELOW);
      this.away('below');
    } else if (hidden && !AWAY_MODES.has(this.mode)) {
      this.el.classList.remove('show-tag', 'carrying');
      this.vy = -DIVE_UP;
      this.away(this.lift > 0 ? 'dive' : 'startle'); // already in the air: no time to be startled
    } else if (hidden && (this.mode === 'climb' || this.mode === 'leap')) {
      if (this.mode === 'climb') this.vy = 0; // just lets go
      this.away('dive');
    } else if (!hidden && this.mode === 'peek') {
      this.away('climb');
      this.clock += PEEK_END; // it has already peeked
    }
    // Coming back starts from below, so one that's still on its way down gets there first (see tickAway).
  }

  away(mode) {
    this.clock = -Math.random() * STAGGER; // seconds into this mode
    for (const arm of ['out', 'turn', 'stretch']) this.el.style.removeProperty(`--arm-${arm}`); // only for climbing
    this.setMode(mode);
  }

  get gone() {
    return this.mode === 'below';
  }

  tickAway(now, dt) {
    this.clock += dt;
    if (this.mode === 'startle' && this.clock >= STARTLE) this.away('dive');
    else if (this.mode === 'below' && !this.hidden) this.away('climb');
    else if (this.mode === 'below' && this.peeking) this.away('peek');

    if (this.mode === 'dive' || this.mode === 'leap') {
      this.vy += GRAVITY * dt;
      this.lift -= this.vy * dt;
      if (this.mode === 'leap' && this.vy > 0 && this.lift <= 0) return this.land(now);
      if (this.mode === 'dive' && this.lift <= liftAtRow(LEDGE_BELOW)) this.away('below');
    } else if (this.mode === 'peek' || this.mode === 'climb') {
      if (this.mode === 'peek') {
        // Stay up there while you're near, then back down the same way.
        this.clock = Math.min(this.clock, PEEK_UP);
        if (!this.peeking) this.clock -= 2 * dt;
        if (!this.peeking && this.clock <= 0) this.away('below');
      }
      const row = ledgeRow(Math.max(0, this.clock));
      this.lift = liftAtRow(row);
      const { out, turn, stretch } = hoistArm(row);
      this.el.style.setProperty('--arm-out', `${out}px`);
      this.el.style.setProperty('--arm-turn', `${turn}deg`);
      this.el.style.setProperty('--arm-stretch', stretch);
      if (this.clock >= CLIMB_END) {
        this.vy = -CLIMB_HOP;
        this.away('leap');
      }
    }
  }

  land(now) {
    this.lift = 0;
    const carrying = this.el.classList.contains('carrying');
    this.el.classList.remove('carrying');
    this.target = this.x;
    this.targetDepth = this.depth;
    this.setMode(carrying ? 'sit' : 'walk');
    this.nextDecision = now + 1500; // stand there a moment before wandering off
  }

  // Each lets go of it by itself, so one that's done doesn't set it off in the middle of another's.
  get paused() {
    return this.holds.size > 0;
  }

  // How fast it walks, px per second.
  get pace() {
    return SPEED * features.change('pace', 1, this);
  }

  update({ name, color: requested, custom, activity, face, npc, typing, logo, since, extras }) {
    this.el.classList.toggle('typing', Boolean(typing));
    this.npc = Boolean(npc);
    this.el.classList.toggle('small', this.npc);
    const badge = LOGOS[logo] || '';
    if (badge !== this.badge) {
      this.badge = badge;
      this.el.querySelector('.logo').innerHTML = badge;
    }
    // NPCs (like Claude) keep their own color.
    const color = npc ? requested : bodyColor(name, requested, custom);
    const recolored = color !== this.color;
    this.color = color;
    this.el.style.setProperty('--c', color);
    // Faces come from other people's apps: accept only an embedded image, never a URL to fetch.
    const safeFace = safeImage(face) ? face : '';
    if (safeFace !== this.face) {
      this.face = safeFace;
      this.el.querySelector('.photo').setAttribute('href', safeFace);
      this.el.classList.toggle('has-face', Boolean(safeFace));
    }
    const changed = JSON.stringify(activity) !== JSON.stringify(this.activity);
    this.activity = activity;
    this.name = name;
    this.since = since; // when it started this, if known
    this.extras = extras;
    this.writeTag();
    if (changed || recolored) this.el.querySelector('.screen').innerHTML = screenFor(activity, color); // a meeting shows you too
    if (changed) {
      this.el.classList.toggle('nodding', activity.kind === 'afk');
      this.el.classList.toggle('incognito', activity.kind === 'incognito');
      this.syncJump();
      this.el.classList.toggle('clickable', Boolean(activity.done || activity.nap));
      this.nextDecision = 0; // react right away
    }
    features.tell('dress', this);
  }

  setMode(mode) {
    if (NAPS[this.mode]) clearNap(this.el); // done, or cut short: picked up, poked, hiding
    this.napClock = 0;
    if (mode === 'held' || AWAY_MODES.has(mode)) this.goodbye = this.errand = null;
    if (mode !== 'walk' && mode !== 'sit') this.seat = null;
    if (mode !== 'walk') this.el.classList.remove('sad'); // it was let down (chat.js), but it's over it
    this.mode = mode;
    this.el.classList.toggle('walk', mode === 'walk' || mode === 'run'); // running is walking, but more so
    this.el.classList.toggle('run', mode === 'run');
    this.el.classList.toggle('sit', mode === 'sit');
    this.el.classList.toggle('sleep', mode === 'sleep');
    this.el.classList.toggle('think', mode === 'think');
    this.el.classList.toggle('distracted', mode === 'distracted');
    this.el.classList.toggle('napping', Boolean(NAPS[mode])); // lying down or getting up
    this.el.classList.toggle('held', mode === 'held' || mode === 'fall');
    this.el.classList.toggle('away', AWAY_MODES.has(mode));
    for (const m of AWAY_MODES) this.el.classList.toggle(m, mode === m);
    this.syncJump();
  }

  // Hopping because it's done something for you, unless it's busy hiding, or has to get up first.
  syncJump() {
    const busy = AWAY_MODES.has(this.mode) || this.mode === 'sleep' || NAPS[this.mode];
    this.el.classList.toggle('jump', Boolean(this.activity.done) && !busy);
  }

  // Lie down here, or walk to the nearest place where it won't be on top of another sleeper.
  goToBed(now) {
    this.seat = null;
    const spot = (guy) => ({ x: guy.x, depth: guy.depth, left: guy.el.classList.contains('left'), ...guy.bed });
    const others = [...crowd].filter((guy) => guy !== this && (guy.mode === 'sleep' || guy.mode === 'doze' || (guy.bed && guy.mode === 'walk')));
    const bed = bedFor(spot(this), others.map(spot), window.innerWidth);
    const away = Math.abs(bed.x - this.x);
    if (this.arrived && away >= 2) {
      this.bed = bed; // so the next one to go to bed leaves it free
      this.target = bed.x;
      this.targetDepth = this.depth;
      this.setMode('walk');
      this.nextDecision = now + (away / this.pace) * 1000 + 300; // then look again: someone may have beaten it there
      return;
    }
    this.x = bed.x;
    this.el.classList.toggle('left', bed.left);
    this.setMode(this.arrived ? 'doze' : 'sleep');
  }

  // One step of falling asleep ('doze') or waking up ('rouse'): see nap.js.
  tickNap(now, dt) {
    this.napClock += dt * 1000;
    if (this.napClock < NAPS[this.mode].ms) {
      drawNap(this.el, this.mode, this.napClock);
      return;
    }
    const awake = this.mode === 'rouse';
    this.setMode(awake ? 'walk' : 'sleep');
    this.el.classList.remove('walk');
    this.target = this.x;
    this.targetDepth = this.depth;
    this.nextDecision = awake ? now + 400 : now; // it may have been woken while it fell
  }

  pickTarget(now) {
    const max = Math.max(60, window.innerWidth - 170);
    const { near, far } = this.bounds();
    const lingering = this.lingering(now);
    if (lingering) {
      const { friend, limit } = lingering;
      const other = {
        x: friend.x, depth: friend.depth, target: friend.mode === 'walk' ? friend.target : friend.x, laptop: USES_LAPTOP.has(friend.activity.kind),
      };
      const spot = goodbyeSpot(this, other, limit, { left: 20, right: 20 + max, near, far });
      [this.target, this.targetDepth] = [spot.x, spot.depth];
      return;
    }
    // Anywhere, but not right in front of someone if a few tries find better.
    for (let tries = 0; tries < 8; tries++) {
      this.target = 20 + Math.random() * max;
      if (floorRange) this.targetDepth = near + Math.random() * (far - near);
      if (clearToStand(this, { x: this.target, depth: this.targetDepth })) break;
    }
  }

  // The awkward goodbye (chat.js): who it's staying near after a chat and how far it can go, or null.
  lingering(now) {
    if (!this.goodbye) return null;
    const friend = this.goodbye.pair.find((guy) => guy !== this);
    const limit = goodbyeLimit(now - this.goodbye.since);
    const { left, right, near, far } = this.bounds();
    // Over once they can be a whole screen apart, or either was picked up, hid, left or met someone else.
    if (crowd.has(friend) && friend.goodbye === this.goodbye && limit < Math.hypot(right - left, far - near)) return { friend, limit };
    this.goodbye = null;
    return null;
  }

  // Walk over to say hello. Whoever it's meeting carries on until it's nearly there, or comes too.
  // Returns false if that's off: they're busy now, so another time.
  tickErrand(now, dt) {
    // casual: they know each other, it's just for a chat. script: it has something to say (features/work.js), so it runs over
    // there, and said() is for when it does.
    const { to, both, casual, script, said } = this.errand;
    const ready = script ? canTell : canGreet;
    if (!crowd.has(to) || !ready(this) || !ready(to)) {
      this.errand = null;
      this.el.classList.remove('run');
      this.nextDecision = now;
      return false;
    }
    if (this.mode !== 'walk') this.setMode('walk');
    this.seat = null;
    if (Math.hypot(to.x - this.x, to.depth - this.depth) < HELLO_NEAR) {
      this.errand = to.errand = null;
      this.el.classList.remove('run');
      new Chat(this, to, chatSpot(this, placeOf(to), this.bounds()), { hello: !casual, casual, both, script });
      said?.();
      return true;
    }
    this.el.classList.toggle('walk', !this.el.classList.contains('show-tag')); // its tag is showing: hold still
    if (this.el.classList.contains('show-tag')) return true;
    this.el.classList.toggle('run', Boolean(script));
    ({ x: this.x, depth: this.depth } = stepToward(this, to, (script ? RUN.run : this.pace) * dt));
    if (Math.abs(to.x - this.x) >= 2) this.el.classList.toggle('left', to.x < this.x);
    return true;
  }

  // Go and be next to someone, if it feels like it and there's a place. Returns whether it's going.
  joinSomeone(now, stay) {
    this.seat = null;
    const seat = this.lingering(now) ? null : findCompany(this);
    if (!seat) return false;
    this.seat = seat;
    this.target = seat.x;
    this.targetDepth = seat.depth;
    this.setMode('walk');
    this.nextDecision = now + (Math.hypot(seat.x - this.x, seat.depth - this.depth) / this.pace) * 1000 + stay;
    // One who's just standing about waits for them.
    if (!USES_LAPTOP.has(seat.friend.activity.kind)) seat.friend.nextDecision = Math.max(seat.friend.nextDecision, this.nextDecision);
    return true;
  }

  // Open the laptop, here or at the nearest place where it won't cover anyone.
  sitDown() {
    if (!this.seat?.laptop) {
      const seat = ownSeat(this);
      if (Math.hypot(seat.x - this.x, seat.depth - this.depth) >= 2) {
        this.seat = seat;
        this.target = seat.x;
        this.targetDepth = seat.depth;
        this.setMode('walk');
        return;
      }
      this.el.classList.toggle('left', seat.left);
    }
    this.setMode('sit');
    this.seat = null; // it's in it now
  }

  tick(now, dt) {
    tendFriendships(now);
    if (AWAY_MODES.has(this.mode)) {
      this.tickAway(now, dt);
      this.place();
      return;
    }
    if (this.mode === 'held' || this.mode === 'fall') {
      if (this.mode === 'fall') {
        if (this.fall(dt)) {
          this.land(now);
          chatAfterDrop(this, crowd); // chat.js
        }
      }
      this.place();
      return;
    }
    if (this.chat) {
      this.chat.tick(this, now, dt);
      this.place();
      return;
    }
    if (NAPS[this.mode]) {
      this.tickNap(now, dt);
      this.place();
      return;
    }
    if (this.mode === 'sleep' && (this.activity.done || this.activity.kind !== 'away')) {
      this.setMode('rouse');
      this.place();
      return;
    }
    if (this.activity.done) {
      // Finished something for you: stand still and hop until you look.
      if (this.mode !== 'walk') this.setMode('walk');
      this.el.classList.remove('walk');
      this.target = this.x;
      this.targetDepth = this.depth;
      this.place();
      return;
    }
    if (this.mode === 'run') {
      this.tickRun(now, dt);
      this.place();
      return;
    }
    if (this.errand && this.tickErrand(now, dt)) {
      this.place();
      return;
    }
    if (this.paused) {
      this.el.classList.remove('walk');
      this.place();
      return;
    }
    const kind = this.activity.kind;
    if (now >= this.nextDecision) {
      this.bed = null;
      if (kind === 'away') {
        this.nextDecision = now + 5000;
        if (this.mode !== 'sleep') this.goToBed(now);
      } else if (kind === 'thinking') {
        this.setMode('think'); // stands still, hand on its cheek
        this.nextDecision = now + 5000;
      } else if (kind === 'afk') {
        // Nobody's there, but the computer's still on: it stands where it is and nods off (.nodding in style.css).
        if (this.mode !== 'walk') this.setMode('walk');
        this.el.classList.remove('walk');
        this.target = this.x;
        this.targetDepth = this.depth;
        this.nextDecision = now + 5000;
      } else if (kind === 'distracted') {
        this.setMode('distracted'); // stands still, looking at its phone
        this.nextDecision = now + 5000;
      } else if (USES_LAPTOP.has(kind)) {
        // Mostly sit and use the laptop, by someone or alone; now and then stretch the legs.
        const stay = 12000 + Math.random() * 20000;
        const sitting = this.mode === 'sit';
        const onItsWay = this.mode === 'walk' && this.seat?.laptop; // to a seat: switching apps doesn't change its mind
        if (onItsWay || (sitting && Math.random() >= restlessness(this))) {
          this.nextDecision = now + stay;
        } else if (!this.joinSomeone(now, stay)) {
          if (sitting) this.pickTarget(now);
          if (sitting) this.setMode('walk');
          else if (this.mode !== 'walk') this.sitDown();
          this.nextDecision = now + stay;
        }
      } else {
        // Idle: wander, pause, wander, or go and stand by someone.
        if (this.arrived && this.joinSomeone(now, 20000 + Math.random() * 20000)) return this.place();
        this.pickTarget(now);
        this.setMode('walk');
        // Hanging around after a chat, it shuffles about more.
        this.nextDecision = now + (this.goodbye ? 3000 + Math.random() * 3500 : (6000 + Math.random() * 8000) * features.change('rest', 1, this));
      }
      this.arrived = true;
    }

    if (this.mode === 'walk') {
      const dx = this.target - this.x;
      const there = { x: this.target, depth: this.targetDepth };
      // A dachi showing its tag stands still, so the tag stays put. So does one you're changing the look of.
      if (this.el.classList.contains('show-tag') || this.el.classList.contains('editing')) {
        this.el.classList.remove('walk');
      } else if (Math.hypot(dx, there.depth - this.depth) < 2) {
        this.el.classList.remove('sad');
        if (this.seat && this.el.classList.contains('walk')) this.el.classList.toggle('left', this.seat.left);
        if (this.el.classList.contains('walk') && features.ask('arrived', this, now)) this.el.classList.remove('walk');
        else if (USES_LAPTOP.has(kind)) this.sitDown();
        else {
          this.el.classList.remove('walk'); // stand still until the next decision
          const friend = this.lingering(now)?.friend;
          if (friend && Math.abs(friend.x - this.x) < GOODBYE_PASS) this.el.classList.toggle('left', friend.x < this.x);
        }
      } else {
        this.el.classList.add('walk');
        ({ x: this.x, depth: this.depth } = stepToward(this, there, this.pace * (this.el.classList.contains('sad') ? SAD_PACE : 1) * dt));
        // Walking (nearly) straight up or down the screen, it keeps facing the way it was.
        if (Math.abs(dx) >= 2) this.el.classList.toggle('left', dx < 0);
      }
    }
    this.place();
  }

  place() {
    if (floorRange) {
      // The screen may have changed size: stay on the floor.
      const { near, far } = floorRange();
      this.depth = Math.min(Math.max(this.depth, near), far);
      // Seen from above, the one lower on the screen is nearer, so it's drawn in front.
      // The one you're holding or have thrown goes in front of everyone.
      const up = this.mode === 'held' || this.mode === 'fall';
      this.el.style.zIndex = up ? 100000 : String(50000 - Math.round(this.depth));
    }
    this.el.style.left = `${this.x}px`;
    this.el.style.bottom = `${GROUND + this.depth + this.lift}px`;
    if (this.el.classList.contains('show-tag')) this.fitTag();
  }

  writeTag() {
    const { kind, label } = this.activity;
    const time = howLong(this.since, Date.now()); // friends.js
    const parts = [label || (kind === 'away' ? 'away' : 'wandering around'), time, features.ask('tag', this)];
    if (this.el.classList.contains('mine') && !this.face) parts.push('hover over your face to change it');
    this.el.querySelector('.tag').innerHTML = [`<b>${escapeHtml(this.name)}</b>`, ...parts.filter(Boolean).map(escapeHtml)].join(' · ');
  }

  // Near the side of the screen, its name tag moves in so all of it shows.
  fitTag() {
    const tag = this.el.querySelector('.tag');
    const shift = Number.parseFloat(tag.style.getPropertyValue('--tag-shift')) || 0;
    const box = tag.getBoundingClientRect();
    const [left, right] = [box.left - shift * BODY_SCALE, box.right - shift * BODY_SCALE];
    const move = Math.max(TAG_EDGE - left, 0) || Math.min(window.innerWidth - TAG_EDGE - right, 0);
    tag.style.setProperty('--tag-shift', `${move / BODY_SCALE}px`);
  }

  // Leaving (their app quit): a pale ghost with X eyes floats up and fades, then it's gone.
  ghost() {
    crowd.delete(this);
    this.holds.clear();
    if (NAPS[this.mode]) clearNap(this.el);
    if (held === this) {
      held = null;
      document.documentElement.classList.remove('dragging');
      captureMouse(false);
    }
    this.el.classList.remove('walk', 'run', 'sit', 'sleep', 'think', 'jump', 'held', 'carrying', 'clickable', 'incognito', 'nodding', 'sad');
    this.el.classList.add('ghost');
    // Colors are set on the element itself, so the ghost's pale ones have to be too.
    this.el.style.setProperty('--c', '#f4f6ff');
    this.el.style.setProperty('--line', '#9aa0b8');
    this.el.addEventListener('animationend', (e) => {
      if (e.animationName === 'ghost-away') this.remove();
    });
    setTimeout(() => this.remove(), 6000); // in case the animation never ends (e.g. hidden window)
  }

  remove() {
    crowd.delete(this);
    this.el.remove();
  }
}

window.Guy = Guy;
window.setFaceSetting = (key, value) => {
  faceSettings[key] = value;
  applyFace(document);
};
