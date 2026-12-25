// When three or more of you have music on (music.js), their dachi come together and play a little concert: guitar, drum, keyboard and shaker.
// All you hear is nothing: it's only notes in the air.
const BAND_FIRST = 60_000; // ms from when the app starts
const BAND_GAP = 3 * 60 * 60_000; // and from one to the next
const BAND_LOOK = 30_000; // between tries, if too few are free
const BAND_MS = 14_000; // how long they play
const BAND_COMING = 25_000; // how long they get to turn up
const BAND_APART = 74; // px between them
const INSTRUMENTS = {
  guitar: '<svg viewBox="0 0 44 24"><path d="M20 12L41 4" stroke-width="4.500"/><path d="M4 14q1-7 7-5 4-4 8-1 4 4 0 8t-8 5q-7 0-7-7z" fill="var(--orange)"/><circle cx="12.500" cy="14" r="2.200" fill="var(--paper)"/></svg>',
  drum: '<svg viewBox="0 0 44 24"><path d="M9 7h26v12q-13 5-26 0z" fill="var(--red)"/><ellipse cx="22" cy="7" rx="13" ry="3.500" fill="#fff"/></svg>',
  keys: '<svg viewBox="0 0 44 24"><path d="M3 8h38v9H3z" fill="#fff"/><path d="M10.500 8v5M18 8v5M25.500 8v5M33 8v5" stroke-width="3.400"/></svg>',
  shaker: '<svg viewBox="0 0 44 24"><path d="M30 13l7 7" stroke-width="4"/><ellipse cx="28" cy="10" rx="6" ry="5" fill="var(--green)"/></svg>',
};

// Where each stands, side by side and all on the screen: xs, in the order they already are.
function bandSpots(xs, width) {
  const middle = xs.reduce((sum, x) => sum + x, 0) / xs.length;
  const first = Math.min(Math.max(20, middle - ((xs.length - 1) * BAND_APART) / 2), width - 90 - (xs.length - 1) * BAND_APART);
  return xs.map((_, i) => first + i * BAND_APART);
}

features.add('band', {
  next: null,
  now: null, // { guys, spots, since, playing }

  free: (guy) =>
    features.ask('listening', guy) &&
    ['walk', 'sit'].includes(guy.mode) && !guy.paused && !guy.chat && !guy.errand && !guy.goodbye && !guy.activity.done && guy.lift === 0 &&
    ['idle', 'app', 'web', 'phone'].includes(guy.activity.kind) && !guy.el.matches('.typing, .show-tag, .editing, [data-busy]'),
  tick(now, guys) {
    this.next ??= now + BAND_FIRST;
    if (this.now) return this.go(now, guys);
    if (now < this.next) return;
    this.next = now + BAND_LOOK;
    const free = guys.filter(this.free).sort((a, b) => a.x - b.x);
    if (free.length < 3 || window.innerWidth < 3 * BAND_APART + 200) return;
    this.gather(free.slice(0, 4), now);
  },
  gather(guys, now) {
    this.now = { guys, spots: bandSpots(guys.map(({ x }) => x), window.innerWidth), since: now, playing: false };
    guys.forEach((guy, i) => {
      guy.el.dataset.busy = 'band';
      guy.setMode('walk');
      guy.seat = null;
      guy.target = this.now.spots[i];
      guy.targetDepth = guys[0].depth;
      guy.nextDecision = now + BAND_COMING;
    });
  },
  // It's there: wait for the others, instead of sitting down to work.
  arrived(guy) {
    if (!this.now?.guys.includes(guy) || this.now.playing) return false;
    guy.holds.add('band');
    return true;
  },
  go(now, all) {
    const { guys, since, playing } = this.now;
    const ok = guys.every((guy) => all.includes(guy) && guy.mode === 'walk' && !guy.chat && !guy.activity.done && ['idle', 'app', 'web', 'phone'].includes(guy.activity.kind));
    if (!ok || now - since > (playing ? BAND_MS : BAND_COMING)) return this.end(now, playing);
    if (playing || !guys.every(({ holds }) => holds.has('band'))) return;
    Object.assign(this.now, { playing: true, since: now });
    guys.forEach((guy, i) => {
      const name = Object.keys(INSTRUMENTS)[i];
      guy.el.classList.remove('left');
      guy.el.dataset.plays = name;
      const el = document.createElement('div');
      el.className = `instrument instrument-${name}`;
      el.innerHTML = INSTRUMENTS[name];
      guy.el.querySelector('.rig').append(el);
    });
  },
  end(now, played) {
    const { guys } = this.now;
    this.now = null;
    this.next = now + (played ? BAND_GAP : 10 * BAND_LOOK);
    for (const guy of guys) {
      guy.el.querySelector('.instrument')?.remove();
      delete guy.el.dataset.plays;
      delete guy.el.dataset.busy;
      guy.holds.delete('band');
      guy.target = guy.x;
      guy.targetDepth = guy.depth;
      guy.nextDecision = Math.min(guy.nextDecision, now + 1200 + Math.random() * 2500);
    }
    if (played) features.tell('happened', 'band', guys);
  },
  leaving(guy, now) {
    if (this.now?.guys.includes(guy)) this.end(now, false);
  },
});

if (typeof module !== 'undefined') module.exports = { bandSpots, BAND_APART };
