// Falling asleep and waking up. It sways, tips over backwards stiff as a tree, and bounces; it wakes with
// a start and swings back up. Both begin and end exactly on the standing and sleeping poses (poses.js),
// whatever those are set to.
//
// A move is a set of tracks, each a list of [time in ms, value, easing into it]:
//   lie        how far it has tipped over backwards, in degrees (90 is lying down)
//   tuck       0 legs out .. 1 legs pulled up inside the torso, its bottom rounded
//   settle     0 head and arms where they are standing .. 1 where they are asleep
//   lids       0 eyes open .. 1 shut
//   arm        extra turn of the front arm (- raises it)
//   wide/tall  squash and stretch, from the ground up
const NAPS = {
  doze: {
    ms: 1750,
    lids: [[250, 0], [550, 0.6, 'inOut'], [700, 0.35, 'inOut'], [950, 1, 'inOut']],
    lie: [[450, 0], [850, -6, 'inOut'], [1350, 90, 'fall'], [1470, 80, 'out'], [1590, 90, 'in']],
    settle: [[1150, 0], [1590, 1, 'inOut']],
    tuck: [[1250, 0], [1590, 1, 'inOut']],
    arm: [[1350, 0], [1450, -35, 'out'], [1650, 0, 'inOut']],
    wide: [[1350, 1], [1400, 1.08, 'out'], [1500, 1, 'inOut'], [1590, 1], [1640, 1.04, 'out'], [1750, 1, 'inOut']],
    tall: [[1350, 1], [1400, 0.86, 'out'], [1500, 1, 'inOut'], [1590, 1], [1640, 0.94, 'out'], [1750, 1, 'inOut']],
  },
  rouse: {
    ms: 1350,
    lids: [[0, 1], [90, 0, 'out'], [950, 0], [1030, 1, 'inOut'], [1110, 0, 'inOut']],
    tall: [[80, 1], [160, 1.1, 'out'], [380, 0.86, 'inOut'], [520, 1, 'inOut']],
    wide: [[80, 1], [160, 0.96, 'out'], [380, 1.08, 'inOut'], [520, 1, 'inOut']],
    lie: [[380, 90], [720, -12, 'inOut'], [920, 6, 'inOut'], [1100, -2, 'inOut'], [1250, 0, 'inOut']],
    settle: [[380, 1], [680, 0, 'inOut']],
    tuck: [[380, 1], [640, 0, 'inOut']],
    arm: [[0, 0]],
  },
};
const NAP_EASE = {
  linear: (p) => p,
  in: (p) => p * p,
  fall: (p) => p * p * p,
  out: (p) => 1 - (1 - p) ** 2,
  inOut: (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2),
};
const between = (a, b, p) => a + (b - a) * p;

// Every track's value, this many ms into the move.
function napMoment(move, t) {
  const { ms, ...tracks } = NAPS[move];
  return Object.fromEntries(Object.entries(tracks).map(([name, track]) => {
    const next = track.findIndex(([end]) => t < end);
    if (next < 0) return [name, track.at(-1)[1]];
    if (next === 0) return [name, track[0][1]];
    const [[start, from], [end, to, ease = 'linear']] = [track[next - 1], track[next]];
    return [name, between(from, to, NAP_EASE[ease]((t - start) / (end - start)))];
  }));
}

function turnAbout([x, y], degrees, [px, py]) {
  const a = (degrees * Math.PI) / 180;
  return [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a), py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a)];
}

// Where each part goes at a moment, as a pose like the ones in poses.js. `asleep` is the sleeping pose and
// `parts` is POSE_PARTS.
function napPose(moment, asleep, parts) {
  const { lie, tuck, settle, arm } = moment;
  const share = ({ x, y, angle }, p, turn = 0) => ({ x: x * p, y: y * p, angle: angle * p + turn });
  const leg = ({ x, y, angle }) => ({ x: x * settle, y: y * tuck, angle: angle * tuck });
  const pose = {
    head: share(asleep.head, settle),
    torso: share(asleep.torso, settle),
    armRight: share(asleep.armRight, settle, arm),
    armLeft: share(asleep.armLeft, settle),
    legRight: leg(asleep.legRight),
    legLeft: leg(asleep.legLeft),
  };
  // A raised arm moves outward too, like the waving pose's, or it would be hidden behind the head.
  pose.armRight.x += (3.5 * Math.max(0, -arm)) / 45;
  pose.armRight.y -= Math.max(0, -arm) / 45;

  // However far it's tipped, its lowest point rests on the ground.
  const down = Math.min(1, Math.max(0, lie / 90));
  const angle = (asleep.body.angle * lie) / 90;
  const feet = parts.body.pivot;
  const bed = asleep.body.y + lowestPoint(asleep, 1, asleep.body.angle, parts); // where the sleeping pose lies
  const y = between(feet[1], bed, down) - lowestPoint(pose, tuck, angle, parts);
  pose.body = { x: asleep.body.x * down, y, angle };
  return pose;
}

// How far down (in the drawing's units) the head, torso and feet reach once the body is turned.
function lowestPoint(pose, tuck, angle, parts) {
  const { head, torso, legLeft, legRight } = pose;
  const [hx, hy] = turnAbout([25, 21], head.angle, parts.head.pivot);
  const r = 11.5 * tuck; // of the torso's bottom corners: see napTorso
  const rounds = [
    [hx + head.x, hy + head.y, 18],
    [between(35, 36.5, tuck) - r + torso.x, 58.5 - r + torso.y, r],
    [between(15, 13.5, tuck) + r + torso.x, 58.5 - r + torso.y, r],
    [19.5 + legLeft.x, 61.5 + legLeft.y, 4.5],
    [30.5 + legRight.x, 61.5 + legRight.y, 4.5],
  ];
  return Math.max(...rounds.map(([x, y, radius]) => turnAbout([x, y], angle, parts.body.pivot)[1] + radius));
}

// The torso, from square at the bottom (guys.js) to the half circle it has asleep (style.css).
function napTorso(tuck) {
  const r = 11.5 * tuck;
  const bend = r * (1 - 0.5523); // how a curve makes a quarter circle
  const [right, left] = [between(35, 36.5, tuck), between(15, 13.5, tuck)];
  const top = 58.5 - r;
  return `M14 44 Q14 36 22 36 L28 36 Q36 36 36 44 L${right} ${top} C${right} ${58.5 - bend} ${right - bend} 58.5 ${right - r} 58.5 L${left + r} 58.5 C${left + bend} 58.5 ${left} ${58.5 - bend} ${left} ${top} Z`;
}

// ---------- finding a place to lie down ----------
// The room a sleeping dachi takes up, in px on screen from its x. Its head is behind it.
const BED = { right: [-54, 28], left: [53, 135] };
const BED_GAP = 6; // px left between two sleepers
const BED_DEPTH = 60; // px up the screen (on a floor seen from above) that a sleeper takes up

const bedAt = ({ x, left }) => (left ? BED.left : BED.right).map((edge) => x + edge);

// The nearest place for `me` ({ x, depth, left }) to sleep without lying on any of `others` (the same,
// for each one asleep or on its way to bed), on a screen this wide: { x, left }. It faces the way it
// walks there. If there's no room anywhere, it stays where it is.
function bedFor(me, others, width) {
  const beds = others.filter((other) => Math.abs(other.depth - me.depth) < BED_DEPTH).map(bedAt);
  const free = (spot) => {
    const [from, to] = bedAt(spot);
    return beds.every(([a, b]) => to <= a || from >= b);
  };
  const here = { x: me.x, left: me.left };
  if (free(here)) return here;
  const spots = [];
  for (const left of [true, false]) {
    const [from, to] = left ? BED.left : BED.right;
    // Right beside each sleeper, or just past it.
    for (const [a, b] of beds) for (const x of [a - BED_GAP - to, b + BED_GAP - from]) spots.push({ x, left });
  }
  const fits = spots.filter((spot) => {
    const [from, to] = bedAt(spot);
    return from >= 0 && to <= width && spot.x >= 0 && spot.x <= width - 60 && spot.left === spot.x < me.x && free(spot);
  });
  return fits.reduce((best, spot) => (!best || Math.abs(spot.x - me.x) < Math.abs(best.x - me.x) ? spot : best), null) ?? here;
}

// ---------- drawing it ----------
// Draws `move` on a dachi at `t` ms. Everything it sets is taken off again by clearNap.
function drawNap(el, move, t) {
  const moment = napMoment(move, t);
  const pose = napPose(moment, POSES.sleeping, POSE_PARTS);
  const svg = el.querySelector('svg.body');
  for (const [key, { x, y, angle }] of Object.entries(pose)) {
    const { selector, pivot } = POSE_PARTS[key];
    for (const part of svg.querySelectorAll(selector)) {
      part.style.cssText = `transform-box: view-box; transform-origin: ${pivot[0]}px ${pivot[1]}px; translate: ${x}px ${y}px; rotate: ${angle}deg`;
    }
  }
  for (const torso of svg.querySelectorAll('.torso')) torso.style.d = `path('${napTorso(moment.tuck)}')`;
  svg.style.transformOrigin = `${25 + pose.body.x / 2}px 68px`; // the ground under it
  svg.style.scale = `${moment.wide} ${moment.tall}`;
  drawLids(svg, moment);
}

// The lids come down to where the shut eyes' line is, and the pupils squeeze shut under them.
function drawLids(svg, { lids, settle }) {
  const { x, y, spacing, angle, curve } = POSES.sleeping.eyes;
  for (const [side, flip] of [['l', 1], ['r', -1]]) {
    const eye = svg.querySelector(`.eye-${side} .pose-eye`);
    eye.style.cssText = `transform-box: view-box; transform-origin: 0 0; translate: ${(x - (flip * spacing) / 2) * settle}px ${y * settle}px; rotate: ${angle * flip * settle}deg`;
    // Between the two lines eyeSvg draws (guys.js), the lid and the shut eye.
    const half = between(5, 4, lids);
    const tilt = 0.3 * flip * (1 - lids);
    const peak = between(-6.4, -0.4 - 2 * curve, lids);
    const lid = (dy) => `${-half} ${-0.4 + tilt + dy} Q0 ${peak + dy} ${half} ${-0.4 - tilt + dy}`;
    redraw(eye.querySelector('.eyelid'), 'd', () => `M${lid(0)}`);
    redraw(eye.querySelector('clipPath path'), 'd', () => `M-8 12 L-8 ${-1.35 + tilt} L${lid(-0.95)} L8 ${-1.35 - tilt} L8 12 Z`);
    const pupil = eye.querySelector('.pupils ellipse');
    redraw(pupil, 'cy', (open) => between(open, -0.4, lids));
    redraw(pupil, 'ry', (open) => open * (1 - lids));
  }
}

// Change part of the drawing, remembering what it was.
const drawnBefore = new WeakMap();
function redraw(node, name, value) {
  const before = drawnBefore.get(node) ?? {};
  before[name] ??= node.getAttribute(name);
  drawnBefore.set(node, before);
  node.setAttribute(name, value(Number(before[name])));
}

function clearNap(el) {
  const svg = el.querySelector('svg.body');
  for (const part of [svg, ...svg.querySelectorAll('[style]')]) part.removeAttribute('style');
  for (const node of svg.querySelectorAll('.eyelid, clipPath path, .pupils ellipse')) {
    for (const [name, value] of Object.entries(drawnBefore.get(node) ?? {})) node.setAttribute(name, value);
    drawnBefore.delete(node);
  }
}

if (typeof module !== 'undefined') module.exports = { NAPS, napMoment, napPose, bedAt, bedFor };
