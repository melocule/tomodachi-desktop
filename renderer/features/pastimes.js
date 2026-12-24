// Your dachi does what you're doing, so these only happen when there's something on your computer to go with them:
//   music on          it dances and hums (music.js), and may get up from its laptop for it. Two who are both listening
//                     may dance together.
//   back from away    it has a good stretch.
// Reading has a file of its own (reading.js). The rest of them (UNMATCHED) go with nothing we can see you do, so they're off.
const UNMATCHED = false; // true brings back nodding off on its feet, sharing a snack and playing catch
const PASTIME_MOST = 2; // at once, on the whole screen
const PASTIME_CHANCE = 0.3; // each time one gets somewhere
const MUSIC_CHANCE = 0.8; // with music on
const MUSIC_UP = 0.08; // every PAIR_LOOK, that one gets up from its laptop to dance
const PAIR_LOOK = 6000; // ms between chances for two
const PAIR_CHANCE = 0.3;
const PAIR_GAP = 90_000; // from one pair's to the next
const STRETCH_WITHIN = 30_000; // ms after coming back
const CATCH_MS = 1100; // for the ball to go one way
const SOLO = {
  dance: { when: 'music', ms: 9000, likes: ['silly', 'zippy'] },
  hum: { when: 'music', ms: 8000, likes: ['dreamy', 'warm'] },
  stretch: { when: 'back', ms: 5200, likes: [] },
  nod: { when: 'unmatched', ms: 9000, likes: ['lazy', 'dreamy'] },
};
const PAIRS = {
  party: { when: 'music', ms: 9000, near: 50, far: 120 },
  snack: { when: 'unmatched', ms: 9000, near: 50, far: 120 },
  catch: { when: 'unmatched', ms: 8 * CATCH_MS, near: 120, far: 280 },
};
const SNACK = '<path d="M12 3.500q2 0 3.200 2l5.300 10.300q1.300 4.200-2.700 4.200H6.200q-4 0-2.700-4.200L8.800 5.500q1.200-2 3.200-2z" fill="#fff"/><path d="M8.500 13.500h7V20h-7z" fill="currentColor"/>';

// Which one it does: whatever suits it is three times as likely. undefined if there's nothing to do just now.
function pickSolo(traits, when, random = Math.random) {
  const entries = Object.entries(SOLO).filter(([, solo]) => solo.when === when).map(([name, { likes }]) => [name, likes.some((like) => traits.includes(like)) ? 3 : 1]);
  let at = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  return entries.find(([, weight]) => (at -= weight) < 0)?.[0] ?? entries[0]?.[0];
}
// What two this far apart could do together.
const pairChoices = (apart, when) => Object.keys(PAIRS).filter((name) => PAIRS[name].when === when && apart >= PAIRS[name].near && apart <= PAIRS[name].far);
const whenFor = (...guys) => (guys.every(listening) ? 'music' : UNMATCHED ? 'unmatched' : null);

const listening = (guy) => Boolean(features.ask('listening', guy));

const freeForFun = (guy) =>
  guy.mode === 'walk' && !guy.paused && !guy.chat && !guy.errand && !guy.hidden && !guy.activity.done && guy.lift === 0 &&
  !['away', 'meeting', 'incognito', 'thinking', 'distracted'].includes(guy.activity.kind) && !guy.el.matches('.show-tag, .editing, .sad, .glee, [data-busy]'); // busy: another feature has plans for it

features.add('pastimes', {
  going: [], // { name, guys, until, props, kinds }
  nextPair: 0,
  last: new WeakMap(), // guy -> what it was up to

  arrived(guy, now) {
    if (this.going.length >= PASTIME_MOST || !freeForFun(guy) || guy.bed) return false;
    const when = whenFor(guy);
    if (!when || Math.random() >= (when === 'music' ? MUSIC_CHANCE : PASTIME_CHANCE)) return false;
    const picks = features.get('temperament')?.of(guy) ?? {};
    this.begin(pickSolo(Object.values(picks), when), [guy], now);
    return true;
  },

  tick(now, guys) {
    for (const fun of [...this.going]) {
      // Over, or something came up: picked up, poked, off to do something else.
      const ok = fun.guys.every((guy, i) => guy.el.isConnected && guy.mode === 'walk' && !guy.hidden && !guy.chat && guy.activity.kind === fun.kinds[i] && !guy.activity.done);
      if (now >= fun.until || !ok) this.end(fun, now);
      else if (fun.name === 'catch') this.throwBall(fun, now);
    }
    for (const guy of guys) this.maybeStretch(guy, now);
    this.nextPair ||= now + PAIR_LOOK;
    if (now < this.nextPair) return;
    this.nextPair = now + PAIR_LOOK;
    this.getUp(now, guys);
    if (this.going.some(({ guys: two }) => two.length > 1) || Math.random() >= PAIR_CHANCE) return;
    const standing = guys.filter((guy) => freeForFun(guy) && !guy.el.classList.contains('walk'));
    const pairs = [];
    for (const [i, a] of standing.entries()) {
      for (const b of standing.slice(i + 1)) {
        const [from, to] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
        const between = guys.some((other) => other !== a && other !== b && other.x > from && other.x < to);
        const choices = pairChoices(to - from, whenFor(a, b));
        if (mayMeet(a, b) && !between && Math.abs(a.depth - b.depth) < 30 && choices.length) pairs.push({ two: [a, b], choices });
      }
    }
    if (!pairs.length) return;
    const { two, choices } = pairs[Math.floor(Math.random() * pairs.length)];
    this.begin(choices[Math.floor(Math.random() * choices.length)], two, now);
    this.nextPair = now + PAIR_GAP;
  },

  // Back at the computer after a while away: once it's on its feet.
  maybeStretch(guy, now) {
    const last = this.last.get(guy) ?? {};
    const { kind } = guy.activity;
    const back = last.kind === 'away' && kind !== 'away' && !guy.npc ? now : last.back;
    this.last.set(guy, { kind, back });
    if (!back || !freeForFun(guy) || this.going.length >= PASTIME_MOST) return;
    this.last.set(guy, { kind });
    if (now - back < STRETCH_WITHIN) this.begin('stretch', [guy], now);
  },

  // A good song: up from the laptop.
  getUp(now, guys) {
    if (this.going.length >= PASTIME_MOST) return;
    const guy = guys.find((one) => one.mode === 'sit' && !one.el.matches('.typing') && canGreet(one) && listening(one) && Math.random() < MUSIC_UP);
    if (!guy) return;
    guy.setMode('walk');
    if (freeForFun(guy)) this.begin('dance', [guy], now);
  },

  leaving(guy, now) {
    for (const fun of this.going.filter(({ guys }) => guys.includes(guy))) this.end(fun, now);
  },

  interrupted(guy, now) {
    this.leaving(guy, now);
  },

  begin(name, guys, now) {
    const { ms } = SOLO[name] ?? PAIRS[name];
    const fun = { name, guys, since: now, until: now + ms, props: [], kinds: guys.map((guy) => guy.activity.kind) };
    guys.forEach((guy, i) => {
      guy.holds.add('pastime');
      guy.target = guy.x;
      guy.targetDepth = guy.depth;
      guy.el.classList.remove('walk');
      guy.el.dataset.pastime = name;
      if (guys.length > 1) guy.el.classList.toggle('left', guys[1 - i].x < guy.x);
      const drawing = { snack: SNACK }[name];
      if (!drawing) return;
      const prop = document.createElement('div');
      prop.className = `pastime-prop pastime-${name}`;
      prop.innerHTML = svgIcon(drawing);
      guy.el.querySelector('.rig').append(prop);
      fun.props.push(prop);
    });
    if (name === 'catch') {
      fun.ball = document.createElement('div');
      fun.ball.className = 'pastime-ball';
      guys[0].el.parentElement.append(fun.ball);
      fun.props.push(fun.ball);
      fun.throws = 0;
    }
    this.going.push(fun);
    features.tell('happened', name === 'snack' ? 'share' : name, guys);
  },
  end(fun, now) {
    this.going = this.going.filter((other) => other !== fun);
    for (const prop of fun.props) prop.remove();
    for (const guy of fun.guys) {
      delete guy.el.dataset.pastime;
      guy.el.classList.remove('throwing');
      guy.holds.delete('pastime');
      guy.nextDecision = Math.max(guy.nextDecision, now + 1500);
    }
  },
  // There and back, in an arc from hand to hand.
  throwBall(fun, now) {
    const due = Math.floor((now - fun.since) / CATCH_MS) + 1;
    if (due <= fun.throws || now + CATCH_MS > fun.until + 250) return;
    fun.throws = due;
    const [from, to] = due % 2 ? fun.guys : [...fun.guys].reverse();
    const hand = (guy, other) => ({ x: guy.x + BODY_MIDDLE + (other.x > guy.x ? 22 : -22), up: GROUND + guy.depth + 34 });
    const [a, b] = [hand(from, to), hand(to, from)];
    const high = 45 + Math.abs(b.x - a.x) * 0.2;
    fun.ball.style.zIndex = String(60000 - Math.round(from.depth));
    fun.ball.animate(
      Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return { left: `${a.x + (b.x - a.x) * t}px`, bottom: `${a.up + (b.up - a.up) * t + high * 4 * t * (1 - t)}px`, rotate: `${t * 360}deg` };
      }),
      { duration: CATCH_MS * 0.86, fill: 'forwards' },
    );
    from.el.classList.add('throwing');
    to.el.classList.remove('throwing');
  },
});

if (typeof module !== 'undefined') module.exports = { pickSolo, pairChoices, SOLO, PAIRS };
