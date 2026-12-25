// Eyes for a drawn head: pick any, any time, for free. They're in the bubble over your own face (look.js), and on the phone page
// at the bottom of the shop. Friends see them.
//
// Any eye can have up to four lashes and a sparkle. Each is drawn around (0, 0), like eyeSvg in guys.js. pupil: the part that looks
// about, so it's in a .pupils of its own, which everything that moves a gaze already knows. The rest is for the left eye; the right
// one's is mirrored. Shut, falling asleep or a ghost's, all eyes are the usual ones.
const EYE_INK = 'fill="var(--line)"';
const LASHES_MOST = 4;
const eyeLine = (d, width = 1.9) => `<path d="${d}" fill="none" stroke="var(--line)" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const pupilOf = (rx, ry, cy = 0) => `<ellipse cy="${cy}" rx="${rx}" ry="${ry}" ${EYE_INK}/>`;
const whiteOf = (d) => `<path d="${d}" fill="#fff" stroke="var(--line)" stroke-width="1.6" stroke-linejoin="round"/>`;
const curveOf = ([ox, oy, qx, qy, ix, iy]) => `M${ox} ${oy}Q${qx} ${qy} ${ix} ${iy}`;
// What's over a lid is skin, so a pupil that looks up goes under it.
const lidOf = (edge, width) => `<path d="${curveOf(edge)}L${edge[4]} -8.5L${edge[0]} -8.5z" fill="var(--c)"/>${eyeLine(curveOf(edge), width)}`;

// edge: the curve lashes grow from, from the outer corner to the inner one (a quadratic: start, control, end). With a width, that's
// its lid as well. shine: where a sparkle goes, [x, y, r]; none if there's no pupil to put it on. from: where along the edge lashes start.
const EYES = {
  classic: { label: 'classic', pupil: pupilOf(3, 3.36, 0.2), edge: [-5, -0.4, 0, -6.4, 5, -0.4], width: 1.9, shine: [0.9, -0.9, 1] },
  doe: { label: 'doe', pupil: pupilOf(3.7, 4.6, 0.9), edge: [-5.4, -0.8, -0.4, -7.4, 5, -1.2], width: 1.9, shine: [1.1, -0.6, 1.2] },
  half: { label: 'half awake', pupil: pupilOf(3.4, 4.1, 0.2), edge: [-5.4, -0.2, 0, -2, 5.2, -0.4], width: 2.1, shine: [1.1, 1.2, 0.9] },
  droopy: { label: 'droopy', pupil: pupilOf(3.1, 3.6, 0.7), edge: [-5.6, 1.4, -2.6, -5.6, 4.8, -3], width: 2, shine: [1, -0.4, 1] },
  foxy: { label: 'foxy', pupil: pupilOf(3.1, 3.5, 0.4), edge: [-5.6, -3.4, -1, -4.8, 4.8, 0.2], width: 2.1, over: eyeLine('M-5.6-3.4L-7.3-4.5', 2.1), from: 0.14, shine: [0.6, 0.1, 0.95] },
  winged: {
    label: 'winged', pupil: pupilOf(3.2, 3.8, 0.5), edge: [-5, -1.4, -0.8, -6.2, 4.8, -0.9], width: 1.9, from: 0.2, shine: [0.9, -0.3, 1],
    over: `<path d="M-8-4.200Q-5.600-3.500-4.300-4.100-0.800-6.400 4.900-1.200 0-3.700-4.700-0.600-7-1.600-8-4.200z" ${EYE_INK} stroke="var(--line)" stroke-width="0.8" stroke-linejoin="round"/>`,
  },
  tall: { label: 'tall', pupil: pupilOf(2.4, 4.2), edge: [-2.3, -0.6, -2.2, -4.4, 0.8, -4], from: 0.3, shine: [0.6, -1.8, 0.95] },
  crease: { label: 'tall, with a crease', pupil: pupilOf(2.5, 3.9, 0.9), edge: [-4.2, -4, -0.4, -6.6, 3.9, -4.5], width: 1.6, shine: [0.6, -0.7, 0.95] },
  stern: { label: 'stern', pupil: pupilOf(3.3, 3.8, 0.8), edge: [-5.4, -3.8, -0.6, -3.2, 5.2, 0.6], width: 2.3, shine: [0.3, 0.9, 0.95] },
  soft: { label: 'soft', pupil: pupilOf(3.1, 3.7, 1), edge: [-5.4, -0.2, -1.5, -4, 4.6, -4.6], width: 1.9, shine: [1, 0, 1] },
  almond: { label: 'almond', under: whiteOf('M-6 0.400Q-1-5.800 5.600 0.600 0 5-6 0.400z'), pupil: pupilOf(2.5, 2.7, -0.1), edge: [-6, 0.4, -1, -5.8, 5.6, 0.6], line: 2.1, shine: [0.8, -0.9, 0.85] },
  unimpressed: {
    label: 'unimpressed', under: whiteOf('M-5.200-1.200H5.200Q4.800 4.200 0 4.200-4.800 4.200-5.200-1.200z'), pupil: pupilOf(2.5, 3.2, -0.4),
    edge: [-5.7, -1.2, 0, -1.2, 5.7, -1.2], width: 2.2, shine: [0.8, 0.6, 0.8],
  },
  content: { label: 'content', edge: [-4.9, 1.4, 0, -5, 4.9, 1.4], line: 2.2 },
  shut: { label: 'eyes shut', edge: [-4.9, -0.6, 0, 4.8, 4.9, -0.6], line: 2.1, down: true },
  dots: { label: 'dots', pupil: pupilOf(2.5, 2.7, 0.4), edge: [-2.4, 0, -2, -2.8, 0.8, -2.3], from: 0.3, shine: [0.7, -0.4, 0.85] },
};

// What someone's wearing: an eye, how many lashes, and whether it sparkles. Friends get it as 'doe-3-1'; plain classic is ''.
function eyesFrom(code) {
  const old = { lashes: 'classic-2-1', bigLashes: 'doe-3-1', almondLashes: 'almond-2-0' }[code]; // these were eyes of their own once
  const [eye, lashes = '0', shine = '0'] = typeof (old ?? code) === 'string' ? (old ?? code).split('-') : [];
  if (!eye || !Object.hasOwn(EYES, eye) || !/^[0-4]$/.test(lashes) || !/^[01]$/.test(shine)) return { eye: 'classic', lashes: 0, shine: false };
  return { eye, lashes: Number(lashes), shine: shine === '1' };
}
const eyesCode = ({ eye, lashes, shine }) => (eye === 'classic' && !lashes && !shine ? '' : `${eye}-${lashes}-${shine ? 1 : 0}`);
const cleanEyes = (code) => eyesCode(eyesFrom(code));

// They stand on the edge, side by side from the outer corner in, leaning outwards.
function lashesOf({ edge, from = 0, down = false }, count) {
  const [ox, oy, qx, qy, ix, iy] = edge;
  const long = Math.hypot(ix - ox, iy - oy);
  const step = Math.min(0.24, 2.3 / long);
  let d = '';
  for (let i = 0; i < count; i++) {
    const t = from + i * step;
    const at = (a, b, c) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;
    const slope = (a, b, c) => 2 * (1 - t) * (b - a) + 2 * t * (c - b);
    const [x, y, sx, sy] = [at(ox, qx, ix), at(oy, qy, iy), slope(ox, qx, ix), slope(oy, qy, iy)];
    const turn = down ? -1 : 1;
    const speed = Math.hypot(sx, sy);
    let [nx, ny] = [(turn * sy) / speed - 0.6 * (1 - t), (-turn * sx) / speed];
    const size = Math.hypot(nx, ny) / (i ? 3 : 2.5); // the corner one is near the edge of the head
    [nx, ny] = [nx / size, ny / size];
    d += `M${x.toFixed(2)} ${y.toFixed(2)}l${nx.toFixed(2)} ${ny.toFixed(2)}`;
  }
  return d && eyeLine(d, 1.5);
}

function eyeParts(code, side) {
  const { eye, lashes, shine } = eyesFrom(code);
  const { under = '', pupil = '', edge, width, line, over = '', shine: spot } = EYES[eye];
  const lid = (width ? lidOf(edge, width) : line ? eyeLine(curveOf(edge), line) : '') + over;
  const mirrored = (drawing) => (drawing && side === 'r' ? `<g transform="scale(-1 1)">${drawing}</g>` : drawing);
  const sparkle = shine && spot ? `<circle cx="${spot[0]}" cy="${spot[1]}" r="${spot[2]}" fill="#fff"/>` : ''; // the light's on the same side of both
  return `${mirrored(under)}<g class="pupils">${pupil}${sparkle}</g>${mirrored(lid + lashesOf(EYES[eye], lashes))}`;
}
// Into a dachi, or just a head (headSvg in guys.js): el has data-eyes.
function drawEyes(el) {
  const code = cleanEyes(el.dataset.eyes);
  if (el.eyesDrawn === code) return;
  el.eyesDrawn = code;
  for (const old of el.querySelectorAll('.eye-style')) old.remove();
  if (!code) return;
  for (const side of ['l', 'r']) {
    for (const eye of el.querySelectorAll(`.eye-${side} .pose-eye`)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'eye-style');
      g.innerHTML = eyeParts(code, side);
      eye.append(g);
    }
  }
}

features.add('eyes', {
  mine: '',

  start() {
    this.mine = cleanEyes(features.load('eyes'));
  },
  share() {
    return this.mine || undefined;
  },
  pretend: (before, i) => ['doe-2-1', undefined, 'half-0-0', 'soft-0-1'][i % 4],
  // Your phone looks like your laptop does, as far as it knows.
  of(guy) {
    return guy.npc ? '' : cleanEyes(guy.extras?.eyes);
  },
  dress(guy) {
    const code = this.of(guy);
    if (code) guy.el.dataset.eyes = code;
    else delete guy.el.dataset.eyes;
    drawEyes(guy.el);
  },
  dressed(el) {
    drawEyes(el);
  },
  wear(code) {
    this.mine = cleanEyes(code);
    features.save('eyes', this.mine);
    features.world.changed();
  },

  // The editor: a big face that shows what you've got on, and pictures of everything you could change, drawn on the eyes you have.
  drawnFace(guy) {
    const editor = document.createElement('div');
    editor.className = 'eye-editor';
    editor.innerHTML = `
      <div class="eye-top">
        <div class="eye-face"></div>
        <div class="eye-extras">
          <div class="eye-row" data-part="lashes" role="group" aria-label="lashes"></div>
          <div class="eye-row" data-part="shine" role="group" aria-label="sparkle"></div>
        </div>
      </div>
      <div class="eye-row eye-shapes" data-part="eye" role="group" aria-label="eyes"></div>`;
    const undo = pictureButton('undo', 'undo', 'eye-undo');
    const before = []; // what you had on, for undo
    const face = (code) => {
      const head = headSvg();
      head.style.setProperty('--c', guy.color);
      head.dataset.eyes = code;
      drawEyes(head);
      return head;
    };
    const oneEye = (code) => svgOfEye(eyeParts(code, 'l'));
    const wear = (code) => {
      this.wear(code);
      draw();
    };
    const option = (part, value, label, picture) => {
      const now = eyesFrom(this.mine);
      const button = document.createElement('button');
      button.dataset.id = value;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(now[part] === value));
      button.append(picture(eyesCode({ ...now, [part]: value }) || 'classic'));
      button.addEventListener('click', () => {
        if (eyesFrom(this.mine)[part] === value) return;
        before.push(this.mine);
        wear(eyesCode({ ...eyesFrom(this.mine), [part]: value }));
        editor.querySelector(`[data-part="${part}"] [data-id="${value}"]`)?.focus({ preventScroll: true });
      });
      return button;
    };
    const draw = () => {
      const row = (part) => editor.querySelector(`[data-part="${part}"]`);
      editor.querySelector('.eye-face').replaceChildren(face(this.mine));
      row('eye').replaceChildren(...Object.entries(EYES).map(([id, { label }]) => option('eye', id, label, face)));
      row('lashes').replaceChildren(...Array.from({ length: LASHES_MOST + 1 }, (_, n) => option('lashes', n, n ? `${n} ${n === 1 ? 'lash' : 'lashes'}` : 'no lashes', oneEye)));
      row('shine').replaceChildren(option('shine', false, 'no sparkle', oneEye), option('shine', true, 'sparkle', oneEye), undo);
      // Shut eyes have nothing to sparkle.
      for (const button of row('shine').querySelectorAll('[data-id]')) button.disabled = !EYES[eyesFrom(this.mine).eye].shine;
      undo.disabled = !before.length;
    };
    undo.addEventListener('click', () => wear(before.pop()));
    draw();
    return editor;
  },
  // The phone page has nothing to hover with.
  shopFooter(me) {
    if (!features.world.planted || features.world.follows()) return undefined;
    const button = pictureButton('eyes', 'eyes');
    button.addEventListener('click', () => openBubble(me, 'eyes-bubble', (el) => el.replaceChildren(this.drawnFace(me))));
    return button;
  },
});

function svgOfEye(drawing) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-9 -8.5 16 16');
  svg.innerHTML = drawing;
  return svg;
}

if (typeof module !== 'undefined') module.exports = { EYES, eyesFrom, eyesCode, cleanEyes, eyeParts, LASHES_MOST };
