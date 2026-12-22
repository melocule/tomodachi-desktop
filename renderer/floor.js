// Moving around the floor. Just the math; guys.js moves the dachi with it.
//
// On the desktop the floor is a line along the bottom of the screen. On the phone it's the whole
// screen seen from above, like a top-down game: a dachi also has a depth, how far up the screen it
// stands (0 is the bottom), and walks toward a spot in both directions.
//
// Lift is separate: how high it is off its spot on the floor, while held or flying through the air.

const GRAVITY = 2200; // px per second², for dachi you drop
// A dachi let go of while moving skips off the floor once, like a stone on water, and keeps going.
const SKIP_UP = 240; // px per second: how fast it springs up (about 11px high)
const SKIP_KEEP = 0.8; // the share of its speed along the floor it keeps
const SKIP_MIN = 60; // px per second: moving slower than this, it just lands

// One step toward a spot on the floor, `dist` px at most. Straight there, so a diagonal walk isn't faster.
function stepToward(from, to, dist) {
  const dx = to.x - from.x;
  const dd = to.depth - from.depth;
  const far = Math.hypot(dx, dd);
  if (far <= dist) return { x: to.x, depth: to.depth, arrived: true };
  return { x: from.x + (dx / far) * dist, depth: from.depth + (dd / far) * dist, arrived: false };
}

// Where one at `x` runs to when poked from `from`: `dist` away on the other side, or if there isn't room
// there, whichever way has more.
function fleeTo(x, from, dist, { left, right }) {
  const roomLeft = x - left;
  const roomRight = right - x;
  let goRight = from <= x;
  if ((goRight ? roomRight : roomLeft) < dist) goRight = roomRight > roomLeft;
  return goRight ? Math.min(x + dist, right) : Math.max(x - dist, left);
}

// How fast one that's running goes with `left` px still to go: flat out, then slowing evenly over
// `slowing` px, so that it walks the last `walking` px.
function runSpeed(left, { run, walk, slowing, walking }) {
  const t = clamp((left - walking) / slowing, 0, 1);
  return Math.sqrt(walk ** 2 + (run ** 2 - walk ** 2) * t);
}

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// ---------- keeping off the page's words and buttons ----------
// `bounds` may have an `off`: a rectangle { left, right, near, far } of the floor no dachi stands on (the
// phone page's card). Its edges are fine to stand on.
const isOff = ({ x, depth }, off) =>
  Boolean(off) && x > off.left && x < off.right && depth > off.near && depth < off.far;
const inBounds = ({ x, depth }, b) => x >= b.left && x <= b.right && depth >= b.near && depth <= b.far;
const between = (a, b) => Math.hypot(a.x - b.x, a.depth - b.depth);

// The closest spot to this one that's fine to stand on. (If there's none at all, the spot itself.)
function nearestSpot(spot, bounds) {
  const { off } = bounds;
  const at = { x: clamp(spot.x, bounds.left, bounds.right), depth: clamp(spot.depth, bounds.near, bounds.far) };
  if (!isOff(at, off)) return at;
  const edges = [
    { x: at.x, depth: off.near },
    { x: at.x, depth: off.far },
    { x: off.left, depth: at.depth },
    { x: off.right, depth: at.depth },
  ].filter((s) => inBounds(s, bounds));
  return edges.reduce((a, b) => (between(at, b) < between(at, a) ? b : a), edges[0] ?? at);
}

// Whether a straight walk from a to b crosses the off-limits part: the stretch of the walk that's within
// its sides, and the stretch within its top and bottom, overlap.
function crosses(a, b, off) {
  if (!off) return false;
  let [enter, leave] = [0, 1];
  for (const [from, to, lo, hi] of [[a.x, b.x, off.left, off.right], [a.depth, b.depth, off.near, off.far]]) {
    if (from === to) {
      if (from <= lo || from >= hi) return false;
      continue;
    }
    const [t1, t2] = [(lo - from) / (to - from), (hi - from) / (to - from)];
    enter = Math.max(enter, Math.min(t1, t2));
    leave = Math.min(leave, Math.max(t1, t2));
  }
  return leave - enter > 1e-9;
}

// Where to walk to next, on the shortest way from one spot to another: the spot itself if nothing's in
// the way, otherwise the first corner to go around (at most two are ever needed). No way there: stay.
function nextStop(from, to, bounds) {
  const { off } = bounds;
  if (!crosses(from, to, off)) return to;
  const corners = [off.left, off.right]
    .flatMap((x) => [off.near, off.far].map((depth) => ({ x, depth })))
    .filter((c) => inBounds(c, bounds));
  const ways = corners.flatMap((c) => [[c], ...corners.filter((d) => d !== c).map((d) => [c, d])]);
  let best = { stop: from, length: Infinity };
  for (const way of ways) {
    const stops = [from, ...way, to];
    const legs = stops.slice(1).map((s, i) => [stops[i], s]);
    if (legs.some(([a, b]) => crosses(a, b, off))) continue;
    const length = legs.reduce((sum, [a, b]) => sum + between(a, b), 0);
    // Standing on the first corner already: head for the one after it.
    if (length < best.length) best = { stop: stops.slice(1).find((s) => between(from, s) > 1e-6) ?? to, length };
  }
  return best.stop;
}

// How far left and right one can run from where it is, without turning.
function runway({ x, depth }, bounds) {
  const { left, right, off } = bounds;
  if (!off || depth <= off.near || depth >= off.far) return { left, right };
  return x <= off.left ? { left, right: Math.min(right, off.left) } : { left: Math.max(left, off.right), right };
}

// One step of flying through the air: falls toward its spot while sliding along the floor, stopped by
// the edges and anything off limits. Touching down is one skip, then a stop. `bounds` is
// { left, right, near, far, off }; on the desktop near and far are both 0, so it only ever moves sideways.
function fly(s, dt, bounds) {
  const out = { ...s };
  const x = s.x + s.vx * dt;
  out.x = clamp(x, bounds.left, bounds.right);
  if (out.x !== x) out.vx = 0; // hit the side of the screen
  const depth = s.depth + s.vd * dt;
  out.depth = clamp(depth, bounds.near, bounds.far);
  if (out.depth !== depth) out.vd = 0; // hit the top or bottom
  if (isOff(out, bounds.off)) {
    // Hit the card: stop going into it, but keep sliding along it.
    if (!isOff({ x: out.x, depth: s.depth }, bounds.off)) [out.depth, out.vd] = [s.depth, 0];
    else [out.x, out.vx] = [s.x, 0];
  }
  out.vy = s.vy + GRAVITY * dt;
  out.lift = Math.max(0, s.lift - out.vy * dt);
  if (out.lift === 0) {
    const skips = !s.skipped && Math.hypot(out.vx, out.vd) >= SKIP_MIN;
    out.skipped = true;
    out.vy = skips ? -SKIP_UP : 0;
    out.vx = skips ? out.vx * SKIP_KEEP : 0;
    out.vd = skips ? out.vd * SKIP_KEEP : 0;
  }
  out.landed = out.lift === 0 && out.vx === 0 && out.vd === 0;
  return out;
}

// Node's tests load this file too.
if (typeof module !== 'undefined') {
  module.exports = { stepToward, fleeTo, runSpeed, fly, isOff, nearestSpot, nextStop, runway, GRAVITY, SKIP_MIN };
}
