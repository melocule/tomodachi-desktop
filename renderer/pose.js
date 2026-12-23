// pose.html: edit each state's pose live. Everything is drawn by the app's own code (guys.js,
// style.css, and poses.js's posesCss), so what you see here is what the app will show.
//
// One dachi per state stands on the stage. The one you're editing is solid; the others are faded,
// and clicking one picks it.

const STORE_KEY = 'tomodachi:poses';
const stage = document.getElementById('stage');
const poseStyle = document.getElementById('poses');
const clone = (o) => JSON.parse(JSON.stringify(o));
const STATES = Object.keys(POSE_STATES);

// Start from your last experiment, if any, but only while the app's poses are still the ones it
// started from: once poses.js changes (Set pose, or an edit to the file), an older experiment would
// quietly undo that change if you set it.
const BASE = JSON.stringify(POSES);
let poses = clone(POSES);
let selected = 'sleeping';
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY));
  if (saved?.base === BASE) {
    for (const state of STATES) {
      for (const key of Object.keys(poses[state])) Object.assign(poses[state][key], saved.poses?.[state]?.[key]);
    }
    if (STATES.includes(saved.selected)) selected = saved.selected;
  }
} catch {}
// pose.html?state=thinking opens straight on that state.
const asked = new URLSearchParams(location.search).get('state');
if (STATES.includes(asked)) selected = asked;
const pose = () => poses[selected];

// ---------- the dachi, one per state ----------
// Where each one stands on the stage (its box's left edge, in the stage's px), placed so none overlap:
// the sitting one has its laptop to the right, the sleeping one lies off to the left of its box.
const LAYOUT = {
  standing: { left: 8 },
  walking: { left: 78 },
  sitting: { left: 148 },
  sleeping: { left: 313 },
  thinking: { left: 335 },
  distracted: { left: 410 },
  hopping: { left: 490 },
  held: { left: 555, lift: 14 },
  waving: { left: 630 },
  disappointed: { left: 700 },
};
const STAGE_WIDTH = 790;

const dachi = {};
for (const state of STATES) {
  const el = document.createElement('div');
  el.className = `guy ${POSE_STATES[state].classes}`.trim();
  el.dataset.state = state;
  el.innerHTML = `<div class="tag"><b>${POSE_STATES[state].label}</b></div>
    <div class="rig">${CHIBI_SVG.replaceAll('__N__', state)}
      <div class="laptop"><div class="lid"><div class="screen"></div></div><div class="base"></div></div>
    </div>`;
  applyFace(el);
  el.style.setProperty('--c', '#f4d27a');
  el.style.bottom = `${2 + (LAYOUT[state].lift || 0)}px`;
  stage.appendChild(el);
  dachi[state] = el;
}

// A see-through handle over each eye, so a thin eye line is easy to grab.
for (const el of Object.values(dachi)) {
  for (const side of ['l', 'r']) {
    const grab = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    grab.setAttribute('class', 'eye-grab');
    grab.setAttribute('r', '3.2');
    el.querySelector(`.eye-${side} .pose-eye`).appendChild(grab);
  }
}

const facingLeft = () => document.getElementById('face-left').checked;

// Facing left mirrors each dachi within its box, so mirror the whole row too: nothing overlaps.
function place() {
  for (const state of STATES) {
    const left = LAYOUT[state].left;
    dachi[state].style.left = `${facingLeft() ? STAGE_WIDTH - 60 - left : left}px`;
    dachi[state].classList.toggle('left', facingLeft());
  }
}

// ---------- frames ----------
// Parts are stored the way the CSS needs them: in the body drawing's own frame, before the body is
// turned. On screen that frame is turned by the body's angle (and, for the eyes, the head's too) and
// flipped when facing left, so a slider labelled "right" would go up when the body lies on its side.
// These convert, so sliders and drags work in screen directions.
const turn = ([x, y], deg) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
const frameAngle = (key) => pose().body.angle + (key === 'eyes' ? pose().head.angle : 0);
function toScreen(key, [x, y]) {
  const [sx, sy] = key === 'body' ? [x, y] : turn([x, y], frameAngle(key));
  return [facingLeft() ? -sx : sx, sy];
}
function fromScreen(key, [sx, sy]) {
  const unflipped = [facingLeft() ? -sx : sx, sy];
  return key === 'body' ? unflipped : turn(unflipped, -frameAngle(key));
}

// ---------- applying ----------
// (round comes from poses.js: these are classic scripts sharing one global scope.)

// Where a state's name tag should go: centered over its body, the same 17px above it as above a
// standing dachi's head. Measured facing right, with its animations at rest.
function measureTag(state) {
  const el = dachi[state];
  const anims = el.getAnimations({ subtree: true });
  const times = anims.map((a) => a.currentTime);
  anims.forEach((a) => (a.currentTime = 0));
  const box = el.getBoundingClientRect();
  const unit = box.width / 110; // the .guy box is 110 wide in its own px
  const body = el.querySelector('.outline').getBoundingClientRect();
  anims.forEach((a, i) => (a.currentTime = times[i]));
  let x = ((body.left + body.right) / 2 - box.left) / unit;
  if (facingLeft()) x = 60 - x;
  return { x: round(x), y: round((box.bottom - body.top) / unit + 17) };
}

function apply({ from, all } = {}) {
  poseStyle.textContent = posesCss(poses);
  for (const state of all ? STATES : [selected]) poses[state].tag = measureTag(state);
  poseStyle.textContent = posesCss(poses);
  for (const control of controls) if (control !== from) control.show();
  document.getElementById('output').value = posesText();
  localStorage.setItem(STORE_KEY, JSON.stringify({ base: BASE, poses, selected }));
}

function posesText() {
  const fmt = (o) =>
    `{ ${Object.entries(o)
      .map(([k, v]) => `${k}: ${round(v)}`)
      .join(', ')} }`;
  const states = STATES.map(
    (state) =>
      `  ${state}: {\n${Object.entries(poses[state])
        .map(([k, v]) => `    ${k}: ${fmt(v)},`)
        .join('\n')}\n  },`,
  );
  return `const POSES = {\n${states.join('\n')}\n};`;
}

function select(state) {
  selected = state;
  for (const s of STATES) dachi[s].classList.toggle('unselected', s !== state);
  focusPart(null);
  // Only sleeping dachi shut their eyes, so only they have a curve to bow.
  curveRow.hidden = state !== 'sleeping';
  apply();
}

// ---------- controls ----------
// Each row is a slider plus a number box. x/y rows show screen directions (see "frames").
const GROUPS = [
  ...Object.entries(POSE_PARTS).map(([key, part]) => ({ key, label: part.label, move: key === 'body' ? 40 : 20 })),
  { key: 'eyes', label: 'Eyes (drag either to move both)', move: 8, eyes: true },
];
const controls = [];

function addRow(fieldset, { label, min, max, step, get, set }) {
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<span>${label}</span>
    <input type="range" min="${min}" max="${max}" step="${step}">
    <input type="number" min="${min}" max="${max}" step="${step}">`;
  const [range, number] = row.querySelectorAll('input');
  const control = {
    show() {
      const v = round(get());
      range.value = v;
      number.value = v;
    },
  };
  for (const input of [range, number]) {
    input.addEventListener('input', () => {
      const v = Number(input.value);
      if (Number.isNaN(v)) return;
      (input === range ? number : range).value = v;
      set(v);
      apply({ from: control });
    });
  }
  controls.push(control);
  fieldset.appendChild(row);
  return row;
}

let curveRow;
for (const group of GROUPS) {
  const fieldset = document.createElement('fieldset');
  fieldset.dataset.key = group.key;
  fieldset.innerHTML = `<legend>${group.label}</legend>`;
  const { key, move } = group;
  const axis = (i) => ({
    min: -move,
    max: move,
    step: group.eyes ? 0.1 : 0.5,
    get: () => toScreen(key, [pose()[key].x, pose()[key].y])[i],
    set: (v) => {
      const screen = toScreen(key, [pose()[key].x, pose()[key].y]);
      screen[i] = v;
      [pose()[key].x, pose()[key].y] = fromScreen(key, screen);
    },
  });
  addRow(fieldset, { label: '→ right', ...axis(0) });
  addRow(fieldset, { label: '↓ down', ...axis(1) });
  if (group.eyes) {
    addRow(fieldset, {
      label: '↔ spacing',
      min: -12,
      max: 12,
      step: 0.1,
      get: () => pose().eyes.spacing,
      set: (v) => (pose().eyes.spacing = v),
    });
  }
  addRow(fieldset, {
    label: group.eyes ? 'Tilt °' : 'Turn °',
    min: group.eyes ? -90 : -180,
    max: group.eyes ? 90 : 180,
    step: 1,
    get: () => pose()[key].angle,
    set: (v) => (pose()[key].angle = v),
  });
  if (group.eyes) {
    curveRow = addRow(fieldset, {
      label: 'Curve',
      min: -4,
      max: 4,
      step: 0.1,
      get: () => pose().eyes.curve,
      set: (v) => (pose().eyes.curve = v),
    });
  }
  document.getElementById('controls').appendChild(fieldset);
}

// ---------- focusing one part ----------
// Clicking a part of the selected dachi shows only that part's controls; clicking empty stage,
// pressing Esc or "Show all parts" shows them all again.
let focused = null;
const showAll = document.getElementById('show-all');
function focusPart(key) {
  focused = key;
  const label = key && GROUPS.find((g) => g.key === key).label.replace(/ \(.*/, '');
  document.getElementById('editing-label').textContent =
    `Editing: ${POSE_STATES[selected].label}${label ? ` › ${label}` : ''}`;
  showAll.hidden = !key;
  for (const fieldset of document.querySelectorAll('#controls fieldset')) {
    fieldset.hidden = Boolean(key) && fieldset.dataset.key !== key;
  }
}
showAll.addEventListener('click', () => focusPart(null));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') focusPart(null);
});

// ---------- clicking and dragging ----------
// Which part of the selected dachi a press landed on: an eye handle, else a body part, else the
// whole body (anywhere else on the drawing).
function partAt(target) {
  const el = dachi[selected];
  if (!el.contains(target)) return null;
  if (target.closest('.eye-grab')) return { key: 'eyes' };
  for (const [key, part] of Object.entries(POSE_PARTS)) {
    if (key !== 'body' && target.closest(part.selector)) return { key };
  }
  if (target.closest('svg.body')) return { key: 'body' };
  return null;
}

let drag = null;
stage.addEventListener('pointerdown', (e) => {
  const picked = e.target.closest('.guy.unselected');
  if (picked) return select(picked.dataset.state);
  const hit = partAt(e.target);
  if (!hit) return focusPart(null);
  focusPart(hit.key);
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  drag = { ...hit, x: e.clientX, y: e.clientY, grab: e.target.closest('.eye-grab') };
  drag.grab?.classList.add('dragging');
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const unit = dachi[selected].getBoundingClientRect().width / 110; // screen px per drawing unit
  const screenMove = [(e.clientX - drag.x) / unit, (e.clientY - drag.y) / unit];
  drag.x = e.clientX;
  drag.y = e.clientY;
  const [dx, dy] = fromScreen(drag.key, screenMove);
  pose()[drag.key].x += dx;
  pose()[drag.key].y += dy;
  apply();
});
const endDrag = () => {
  drag?.grab?.classList.remove('dragging');
  drag = null;
};
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

// ---------- options and buttons ----------
document.getElementById('animate').addEventListener('change', (e) => {
  for (const a of stage.getAnimations({ subtree: true })) {
    if (e.target.checked) a.play();
    else {
      a.pause();
      a.currentTime = 0;
    }
  }
});
document.getElementById('enlarge').addEventListener('change', (e) => {
  stage.classList.toggle('enlarged', e.target.checked);
});
document.getElementById('face-left').addEventListener('change', () => {
  place();
  apply({ all: true });
});
document.getElementById('reset').addEventListener('click', () => {
  poses[selected] = clone(POSES[selected]);
  apply();
});

// Set pose: hand the poses to npm run pose's little server (scripts/pose-server.js), which writes
// them into poses.js and restarts the app. Opened any other way (say, as a file), there's no server.
const setButton = document.getElementById('set-pose');
if (location.protocol !== 'http:') {
  setButton.disabled = true;
  setButton.title = 'Open the customizer with npm run pose to use this';
}
setButton.addEventListener('click', async () => {
  const note = document.getElementById('copied');
  note.className = '';
  note.textContent = 'Saving and restarting…';
  setButton.disabled = true;
  try {
    const res = await fetch('/set-pose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(poses),
    });
    const reply = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(reply.error || `HTTP ${res.status}`);
    note.textContent = 'Saved! The app is restarting.';
  } catch (err) {
    note.className = 'oops';
    note.textContent = `Couldn't set the pose: ${err.message}`;
  } finally {
    setButton.disabled = false;
  }
});

document.getElementById('copy').addEventListener('click', async () => {
  const text = posesText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const out = document.getElementById('output');
    out.select();
    document.execCommand('copy');
  }
  const note = document.getElementById('copied');
  note.className = '';
  note.textContent = 'Copied!';
  setTimeout(() => (note.textContent = ''), 1500);
});

place();
select(selected);
apply({ all: true });
