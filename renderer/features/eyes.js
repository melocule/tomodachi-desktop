// Eyes for a drawn head: pick any, any time, for free. They're in the bubble over your own face (look.js), and on the phone page
// at the bottom of the shop. Friends see them.
//
// Each is drawn around (0, 0), like eyeSvg in guys.js. pupil: the part that looks about, so it's in a .pupils of its own, which
// everything that moves a gaze already knows. under and lid: behind it and over it, for the left eye; the right one's is mirrored.
// right: the right eye, if it's different. Shut, falling asleep or a ghost's, all eyes are the usual ones.
const dark = 'fill="var(--line)"';
const stroke = 'fill="none" stroke="var(--line)" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round"';
const shine = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`;
const EYES = {
  classic: { label: 'classic' },
  round: { label: 'round', pupil: `<ellipse rx="3.100" ry="3.900" ${dark}/>${shine(1, -1.4, 1.1)}` },
  dots: { label: 'dots', pupil: `<circle cy="0.500" r="2.100" ${dark}/>` },
  sparkly: { label: 'sparkly', pupil: `<ellipse rx="4.500" ry="5.300" ${dark}/>${shine(1.5, -2.1, 1.8)}${shine(-1.6, 2, 1)}` },
  lashes: { label: 'lashes', pupil: `<ellipse cy="0.500" rx="2.900" ry="3.700" ${dark}/>${shine(0.9, -0.9, 1)}`, lid: `<path d="M-5.200-0.800Q-0.500-6.600 4.600-1.600M-5.200-0.800L-7.400-2.200M-3.800-3L-5.600-5.200" ${stroke}/>` },
  wide: { label: 'wide open', under: `<circle r="5.300" fill="#fff" stroke="var(--line)" stroke-width="1.700"/>`, pupil: `<circle r="2.300" ${dark}/>` },
  happy: { label: 'smiling', lid: `<path d="M-4.200 1.800Q0-5.600 4.200 1.800" ${stroke}/>` },
  sleepy: { label: 'sleepy', pupil: `<path d="M-3.300 0h6.600a3.300 3.600 0 0 1-6.600 0z" ${dark}/>`, lid: `<path d="M-5.400 0H5.400" ${stroke}/>` },
  fierce: { label: 'fierce', pupil: `<path d="M-3.100-2.200L3.100 0.600Q3 4-0.200 4-3.200 3.600-3.100-2.200z" ${dark}/>`, lid: `<path d="M-5.400-3.600L4.800 0.600" ${stroke}/>`, right: { pupil: `<path d="M3.100-2.200L-3.100 0.600Q-3 4 0.200 4 3.200 3.600 3.100-2.200z" ${dark}/>` } },
  worried: { label: 'worried', pupil: `<ellipse cy="1.200" rx="2.700" ry="3.200" ${dark}/>${shine(0.9, 0.1, 0.9)}`, lid: `<path d="M-5-3.200Q-1-5 3.600-6.600" ${stroke}/>` },
  cat: { label: 'cat', under: `<path d="M-5.600 0.600Q-1-6 5.200-1.400 3 5-1.500 4.400-4.500 4-5.600 0.600z" fill="#ffe36a" stroke="var(--line)" stroke-width="1.700" stroke-linejoin="round"/>`, pupil: `<ellipse cy="-0.300" rx="1.200" ry="3.600" ${dark}/>` },
  wink: { label: 'winking', pupil: `<ellipse rx="3.100" ry="3.900" ${dark}/>${shine(1, -1.4, 1.1)}`, right: { pupil: '', lid: `<path d="M-4.200 1.600Q0-3.800 4.200 1.600" ${stroke}/>` } },
  hearts: { label: 'hearts', pupil: `<path d="M0 4.600Q-5.600 0.800-4.800-2.200-3.400-5 0-2.200 3.400-5 4.800-2.200 5.600 0.800 0 4.600z" fill="#ff6f91" stroke="var(--line)" stroke-width="1.500" stroke-linejoin="round"/>` },
  stars: { label: 'starry', pupil: `<path d="M0-5.400L1.600-1.900 5.400-1.500 2.500 1.100 3.400 4.900 0 2.900-3.400 4.900-2.500 1.100-5.400-1.500-1.600-1.900z" fill="#ffd93b" stroke="var(--line)" stroke-width="1.500" stroke-linejoin="round"/>` },
  buttons: { label: 'buttons', pupil: `<circle r="4.200" fill="#8f86a8" stroke="var(--line)" stroke-width="1.700"/><path d="M-1.300-1.300L1.300 1.300M1.300-1.300L-1.300 1.300" stroke="var(--line)" stroke-width="1.300" stroke-linecap="round"/>` },
};
const cleanEyes = (id) => (typeof id === 'string' && id !== 'classic' && Object.hasOwn(EYES, id) ? id : '');

function eyeParts(id, side) {
  const { right, ...eye } = EYES[id];
  const { under = '', pupil = '', lid = '' } = side === 'r' && right ? { ...eye, ...right } : eye;
  const mirrored = (drawing) => (drawing && side === 'r' ? `<g transform="scale(-1 1)">${drawing}</g>` : drawing);
  return `${mirrored(under)}<g class="pupils">${pupil}</g>${mirrored(lid)}`;
}
// Into a dachi, or just a head (headSvg in guys.js): el has data-eyes.
function drawEyes(el) {
  const id = cleanEyes(el.dataset.eyes);
  if (el.eyesDrawn === id) return;
  el.eyesDrawn = id;
  for (const old of el.querySelectorAll('.eye-style')) old.remove();
  if (!id) return;
  for (const side of ['l', 'r']) {
    for (const eye of el.querySelectorAll(`.eye-${side} .pose-eye`)) {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'eye-style');
      g.innerHTML = eyeParts(id, side);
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
  pretend: (before, i) => ['sparkly', undefined, 'dots', 'wide'][i % 4],
  of(guy) {
    if (guy.npc) return '';
    // Your phone looks like your laptop does, as far as it knows.
    return cleanEyes(guy.extras?.eyes);
  },
  dress(guy) {
    const id = this.of(guy);
    if (id) guy.el.dataset.eyes = id;
    else delete guy.el.dataset.eyes;
    drawEyes(guy.el);
  },
  dressed(el) {
    drawEyes(el);
  },
  pick(id) {
    this.mine = cleanEyes(id);
    features.save('eyes', this.mine);
    features.world.changed();
  },

  // A head for each, to click.
  drawnFace(guy) {
    const list = document.createElement('div');
    list.className = 'eye-choices';
    const mark = () => {
      for (const button of list.children) button.setAttribute('aria-pressed', String(button.dataset.id === (this.mine || 'classic')));
    };
    for (const [id, { label }] of Object.entries(EYES)) {
      const button = document.createElement('button');
      button.dataset.id = id;
      button.title = label;
      button.setAttribute('aria-label', label);
      const head = headSvg();
      head.style.setProperty('--c', guy.color);
      head.dataset.eyes = id;
      drawEyes(head);
      button.append(head);
      button.addEventListener('click', () => {
        this.pick(id);
        mark();
      });
      list.append(button);
    }
    mark();
    return list;
  },
  // The phone page has nothing to hover with.
  shopFooter(me) {
    if (!features.world.planted || features.world.follows()) return undefined;
    const button = document.createElement('button');
    button.textContent = 'eyes';
    button.addEventListener('click', () =>
      openBubble(me, 'eyes-bubble', (el) => {
        el.innerHTML = '<h2>pick some eyes</h2>';
        el.append(this.drawnFace(me));
      }),
    );
    return button;
  },
});

if (typeof module !== 'undefined') module.exports = { EYES, cleanEyes, eyeParts };
