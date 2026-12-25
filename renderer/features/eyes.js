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
  lashes: { label: 'lashes', pupil: `<ellipse cy="0.500" rx="2.900" ry="3.700" ${dark}/>${shine(0.9, -0.9, 1)}`, lid: `<path d="M-5.200-0.800Q-0.500-6.600 4.600-1.600M-5.200-0.800L-7.400-2.200M-3.800-3L-5.600-5.200" ${stroke}/>` },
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
  pretend: (before, i) => ['lashes', undefined][i % 2],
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
