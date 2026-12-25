// Once in a long while, two of them fall out over something very silly. They sulk for a few minutes, and then
// one goes over and it's forgotten. Drop one by the other and they make up right away.
//
// It stays this small on purpose: the dachi stand for real people. It's only on your screen, it changes nothing
// about how close they are, and nobody's to blame.
const SQUABBLE_CHANCE = 0.12; // of a chat they started themselves
const SQUABBLE_GAP = 45 * 60_000; // ms from one to the next
const SULK = 4 * 60_000; // how long they sulk, if you leave them to it
const SQUABBLE_LOST = 90_000; // for making up, or the squabble itself, to get done; then it's just over
const OVER = ['riceball', 'coffee', 'cat']; // whose is it?

const squabbleLines = (thing) => [
  { who: 0, say: [thing, 'happy'] },
  { who: 1, say: [thing, 'exclaim'] },
  { who: 0, say: ['exclaim', 'exclaim'] },
  { who: 1, say: [{ huff: true }] },
  { who: 0, say: [{ huff: true }] },
];
const makeUpLines = (thing) => [
  { who: 0, say: ['oops'] },
  { who: 1, say: ['oops', 'dots'] },
  { who: 0, say: [thing, 'question'] },
  { who: 1, say: ['heart'], glee: true },
];

features.add('squabbles', {
  now: null, // { pair, thing, stage: 'row', 'sulk' or 'sorry', since }
  last: null,

  between(a, b) {
    return Boolean(this.now?.pair.includes(a) && this.now.pair.includes(b));
  },
  apart(a, b) {
    return this.now?.stage === 'sulk' && this.between(a, b);
  },
  lines(lines, a, b) {
    const now = performance.now();
    if (this.between(a, b)) {
      this.now.stage = 'sorry';
      this.now.since = now;
      return makeUpLines(this.now.thing);
    }
    this.last ??= now - SQUABBLE_GAP / 2; // not the first thing you see
    const idle = [a, b].every((guy) => !guy.npc && !['meeting', 'incognito', 'distracted', 'away', 'afk'].includes(guy.activity.kind));
    if (this.now || !a.chat?.casual || !idle || now - this.last < SQUABBLE_GAP || Math.random() >= SQUABBLE_CHANCE) return lines;
    this.last = now;
    this.now = { pair: [a, b], thing: OVER[Math.floor(Math.random() * OVER.length)], stage: 'row', since: now };
    return squabbleLines(this.now.thing);
  },
  chatted(a, b) {
    if (!this.between(a, b)) return;
    if (this.now.stage === 'sorry') {
      features.tell('happened', 'squabble', this.now.pair);
      return this.end();
    }
    Object.assign(this.now, { stage: 'sulk', since: performance.now() });
    for (const guy of this.now.pair) {
      const cloud = document.createElement('div');
      cloud.className = 'sulk by-head';
      cloud.innerHTML = svgIcon('<path d="M4 13q3-9 6-3t-3 5 1-10 6 1-3 9 0-11 7 2-2 6"/>');
      guy.el.append(cloud);
    }
  },
  tick(now, guys) {
    if (!this.now) return;
    const { pair, stage, since } = this.now;
    if (!pair.every((guy) => guys.includes(guy))) return this.end();
    if (stage !== 'sulk') {
      if (now - since > SQUABBLE_LOST) this.end();
      return;
    }
    if (now - since < SULK) return;
    const [a, b] = pair;
    if (canGreet(a) && canGreet(b) && !a.errand && !b.errand) {
      a.errand = { to: b, both: false, casual: true };
      Object.assign(this.now, { stage: 'sorry', since: now });
      this.clear();
    } else if (now - since > SULK + SQUABBLE_LOST) this.end(); // one's busy: water under the bridge
  },
  clear() {
    for (const guy of this.now.pair) guy.el.querySelector('.sulk')?.remove();
  },
  end() {
    this.clear();
    this.now = null;
  },
  picture: (what) => (what?.huff ? svgIcon('<circle cx="12" cy="12" r="9" fill="var(--red)"/><path d="M7 9l3.500 1.500M17 9l-3.500 1.500M9 16.500q3-2.500 6 0"/>') : ''),
});

if (typeof module !== 'undefined') module.exports = { squabbleLines, makeUpLines, OVER };
