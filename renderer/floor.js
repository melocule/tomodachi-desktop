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

// One step of flying through the air: falls toward its spot while sliding along the floor, stopped by
// the edges. Touching down is one skip, then a stop. `bounds` is { left, right, near, far }; on the
// desktop near and far are both 0, so it only ever moves sideways.
function fly(s, dt, bounds) {
  const out = { ...s };
  const x = s.x + s.vx * dt;
  out.x = clamp(x, bounds.left, bounds.right);
  if (out.x !== x) out.vx = 0; // hit the side of the screen
  const depth = s.depth + s.vd * dt;
  out.depth = clamp(depth, bounds.near, bounds.far);
  if (out.depth !== depth) out.vd = 0; // hit the top or bottom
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
  module.exports = { stepToward, fleeTo, runSpeed, fly, GRAVITY, SKIP_MIN };
}
