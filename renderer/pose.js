// pose.html: edit the sleeping pose live. Everything is drawn by the app's own code (guys.js, style.css,
// and sleep-pose.js's sleepPoseCss), so what you see here is what the app will show.

const STORE_KEY = 'tomodachi:sleep-pose';
const stage = document.getElementById('stage');
const poseStyle = document.getElementById('sleep-pose');
const clone = (o) => JSON.parse(JSON.stringify(o));

// Start from your last experiment, if any, but only while the app's pose is still the one it started
// from: once sleep-pose.js changes (Set pose, or an edit to the file), an older experiment would
// quietly undo that change if you set it.
const BASE = JSON.stringify(SLEEP_POSE);
let pose = clone(SLEEP_POSE);
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY));
  if (saved?.base === BASE) {
    for (const key of Object.keys(pose)) Object.assign(pose[key], saved.pose?.[key]);
  }
} catch {}

// ---------- the dachi ----------
function makeDachi(id, className) {
  const el = document.createElement('div');
  el.id = id;
  el.className = className;
  el.innerHTML = `<div class="tag"><b>melody</b> · away</div>
    <div class="rig">${CHIBI_SVG.replaceAll('__N__', id)}</div>`;
  applyFace(el);
  el.style.setProperty('--c', '#f4d27a');
  stage.appendChild(el);
  return el;
}
const sleeper = makeDachi('sleeper', 'guy sleep');
const stander = makeDachi('stander', 'guy');

// A see-through handle over each eye, so a thin eye line is easy to grab.
const grabs = {};
for (const side of ['l', 'r']) {
  const eye = sleeper.querySelector(`.eye-${side}`);
  const grab = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  grab.setAttribute('class', 'eye-grab');
  grab.setAttribute('r', '3.2');
  grab.dataset.side = side;
  eye.appendChild(grab);
  grabs[side] = grab;
}

// ---------- frames ----------
// Parts are stored the way the CSS needs them: in the body drawing's own frame, before the body is
// turned. On screen that frame is turned by the body's angle (and, for the eyes, the head's too) and
// flipped when facing left, so a slider labelled "right" would go up when the body lies on its side.
// These convert, so sliders and drags work in screen directions.
const facingLeft = () => sleeper.classList.contains('left');
const turn = ([x, y], deg) => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
const frameAngle = (key) => pose.body.angle + (key === 'eyes' ? pose.head.angle : 0);
function toScreen(key, [x, y]) {
  const [sx, sy] = key === 'body' ? [x, y] : turn([x, y], frameAngle(key));
  return [facingLeft() ? -sx : sx, sy];
}
function fromScreen(key, [sx, sy]) {
  const unflipped = [facingLeft() ? -sx : sx, sy];
  return key === 'body' ? unflipped : turn(unflipped, -frameAngle(key));
}

// ---------- applying ----------
// (round comes from sleep-pose.js: these are classic scripts sharing one global scope.)

// Where the name tag should go: centered over the lying body, the same 17px above it as above a
// standing dachi's head. Measured facing right with breathing at rest.
function measureTag() {
  const anims = sleeper.getAnimations({ subtree: true });
  const times = anims.map((a) => a.currentTime);
  anims.forEach((a) => (a.currentTime = 0));
  const box = sleeper.getBoundingClientRect();
  const unit = box.width / 110; // the .guy box is 110 wide in its own px
  const body = sleeper.querySelector('.outline').getBoundingClientRect();
  anims.forEach((a, i) => (a.currentTime = times[i]));
  let x = ((body.left + body.right) / 2 - box.left) / unit;
  if (facingLeft()) x = 60 - x;
  return { x: round(x), y: round((box.bottom - body.top) / unit + 17) };
}

function apply({ from } = {}) {
  poseStyle.textContent = sleepPoseCss(pose);
  pose.tag = measureTag();
  poseStyle.textContent = sleepPoseCss(pose);
  for (const [side, grab] of Object.entries(grabs)) {
    grab.setAttribute('cx', side === 'l' ? pose.eyes.x : -pose.eyes.x);
    grab.setAttribute('cy', pose.eyes.y);
  }
  for (const control of controls) if (control !== from) control.show();
  document.getElementById('output').value = poseText();
  localStorage.setItem(STORE_KEY, JSON.stringify({ base: BASE, pose }));
}

function poseText() {
  const fmt = (o) =>
    `{ ${Object.entries(o)
      .map(([k, v]) => `${k}: ${round(v)}`)
      .join(', ')} }`;
  return `const SLEEP_POSE = {\n${Object.entries(pose)
    .map(([k, v]) => `  ${k}: ${fmt(v)},`)
    .join('\n')}\n};`;
}

// ---------- controls ----------
// Each row is a slider plus a number box. x/y rows show screen directions (see "frames").
const GROUPS = [
  { key: 'body', label: 'Whole body (turns about the feet)', move: 40 },
  ...Object.entries(SLEEP_PARTS).map(([key, part]) => ({ key, label: part.label, move: 20 })),
  { key: 'eyes', label: 'Eyes (drag one; the other mirrors it)', move: 8, eyes: true },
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
}

for (const group of GROUPS) {
  const fieldset = document.createElement('fieldset');
  fieldset.innerHTML = `<legend>${group.label}</legend>`;
  const { key, move } = group;
  const axis = (i) => ({
    min: -move,
    max: move,
    step: group.eyes ? 0.1 : 0.5,
    get: () => toScreen(key, [pose[key].x, pose[key].y])[i],
    set: (v) => {
      const screen = toScreen(key, [pose[key].x, pose[key].y]);
      screen[i] = v;
      [pose[key].x, pose[key].y] = fromScreen(key, screen);
    },
  });
  addRow(fieldset, { label: '→ right', ...axis(0) });
  addRow(fieldset, { label: '↓ down', ...axis(1) });
  addRow(fieldset, {
    label: group.eyes ? 'Tilt °' : 'Turn °',
    min: group.eyes ? -90 : -180,
    max: group.eyes ? 90 : 180,
    step: 1,
    get: () => pose[key].angle,
    set: (v) => (pose[key].angle = v),
  });
  if (group.eyes) {
    addRow(fieldset, {
      label: 'Curve',
      min: -4,
      max: 4,
      step: 0.1,
      get: () => pose.eyes.curve,
      set: (v) => (pose.eyes.curve = v),
    });
  }
  document.getElementById('controls').appendChild(fieldset);
}

// ---------- dragging ----------
// Which part a press landed on: an eye handle, else a body part, else the whole body.
function partAt(target) {
  if (target.closest('.eye-grab')) return { key: 'eyes', side: target.dataset.side };
  for (const [key, part] of Object.entries(SLEEP_PARTS)) {
    const selector = part.selector
      .split(/,(?![^(]*\))/)
      .map((s) => `#sleeper ${s.trim()}`)
      .join(', ');
    if (target.closest(selector)) return { key };
  }
  if (target.closest('#sleeper .body')) return { key: 'body' };
  return null;
}

let drag = null;
stage.addEventListener('pointerdown', (e) => {
  const hit = partAt(e.target);
  if (!hit) return;
  e.preventDefault();
  stage.setPointerCapture(e.pointerId);
  drag = { ...hit, x: e.clientX, y: e.clientY };
  if (hit.side) grabs[hit.side].classList.add('dragging');
});
stage.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const unit = sleeper.getBoundingClientRect().width / 110; // screen px per drawing unit
  const screenMove = [(e.clientX - drag.x) / unit, (e.clientY - drag.y) / unit];
  drag.x = e.clientX;
  drag.y = e.clientY;
  let [dx, dy] = fromScreen(drag.key, screenMove);
  if (drag.side === 'r') dx = -dx; // pose.eyes is the left eye; the right one is its mirror image
  pose[drag.key].x += dx;
  pose[drag.key].y += dy;
  apply();
});
const endDrag = () => {
  if (drag?.side) grabs[drag.side].classList.remove('dragging');
  drag = null;
};
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

// ---------- options and buttons ----------
document.getElementById('breathe').addEventListener('change', (e) => {
  for (const a of sleeper.getAnimations({ subtree: true })) {
    if (e.target.checked) a.play();
    else {
      a.pause();
      a.currentTime = 0;
    }
  }
});
document.getElementById('face-left').addEventListener('change', (e) => {
  sleeper.classList.toggle('left', e.target.checked);
  apply();
});
document.getElementById('show-stander').addEventListener('change', (e) => {
  stander.hidden = !e.target.checked;
});
document.getElementById('reset').addEventListener('click', () => {
  pose = clone(SLEEP_POSE);
  localStorage.removeItem(STORE_KEY);
  apply();
});
// Set pose: hand the pose to npm run pose's little server (scripts/pose-server.js), which writes it
// into sleep-pose.js and restarts the app. Opened any other way (say, as a file), there's no server.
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
      body: JSON.stringify(pose),
    });
    const reply = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(reply.error || `HTTP ${res.status}`);
    note.textContent = 'Saved! The app is restarting.';
  } catch (err) {
    note.className = 'error';
    note.textContent = `Couldn't set the pose: ${err.message}`;
  } finally {
    setButton.disabled = false;
  }
});

document.getElementById('copy').addEventListener('click', async () => {
  const text = poseText();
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

apply();
