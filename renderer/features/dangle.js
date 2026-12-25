// The ball on the end of a hat hangs from it on a spring, so it bounces and swings as its dachi walks, hops, turns round
// or gets thrown about. For anything in WEAR (outfits.js) with class "dangle"; data-most is how far it can go. A path
// with class "dangle-tip" is the part of the hat it's sewn to, and stretches after it: data-pull is the path again, with the points that move marked (pullTip). It isn't a feature of its own: it
// goes when outfits do.
const DANGLE = { stiff: 210, drag: 7, most: 5, still: 0.04, rest: 200 }; // per s², per s, body units, body units, ms between looks once it's still

// One moment of a ball on a spring. at, speed: where it is and how fast, in px on the screen; to: where it's sewn on.
function swing(at, speed, to, dt, { stiff, drag } = DANGLE) {
  const next = { x: 0, y: 0 };
  const faster = { x: 0, y: 0 };
  for (const axis of ['x', 'y']) {
    faster[axis] = (speed[axis] + stiff * (to[axis] - at[axis]) * dt) / (1 + drag * dt);
    next[axis] = at[axis] + faster[axis] * dt;
  }
  return { at: next, speed: faster };
}
// Kept on its thread: { x, y }, no longer than most.
function tether({ x, y }, most) {
  const far = Math.hypot(x, y);
  return far > most ? { x: (x / far) * most, y: (y / far) * most } : { x, y };
}

const dangling = new Set(); // { root, ball, tip, middle, most, at, speed, from, quiet, next }
let dangleAt = null; // when it last moved them, or null while nobody's got one
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function dangle(root) {
  for (const one of dangling) if (one.root === root) dangling.delete(one);
  const ball = root.querySelector('.outfit .dangle');
  if (!ball || calm || root.matches('.preview')) return;
  const tip = root.querySelector('.outfit .dangle-tip');
  dangling.add({ root, ball, tip, drawn: tip?.dataset.pull, middle: null, most: Number(ball.dataset.most) || DANGLE.most, at: null, speed: { x: 0, y: 0 }, from: null, quiet: 0, next: 0 });
  if (dangleAt !== null) return;
  dangleAt = performance.now();
  requestAnimationFrame(dangleAll);
}
function dangleAll(now) {
  const ms = Math.min(now - dangleAt, 60);
  dangleAt = now;
  for (const one of dangling) {
    if (!one.ball.isConnected) dangling.delete(one);
    else if (now >= one.next) dangleOne(one, ms, now);
  }
  if (dangling.size) requestAnimationFrame(dangleAll);
  else dangleAt = null;
}
function dangleOne(one, ms, now) {
  const matrix = one.ball.parentNode.getScreenCTM();
  if (!matrix || !matrix.a && !matrix.b) return void (one.at = null); // it isn't drawn just now
  if (!one.middle) {
    const { x, y, width, height } = one.ball.getBBox();
    if (!width) return;
    one.middle = { x: x + width / 2, y: y + height / 2 };
  }
  const { x, y } = one.middle;
  const to = { x: matrix.a * x + matrix.c * y + matrix.e, y: matrix.b * x + matrix.d * y + matrix.f };
  const size = Math.hypot(matrix.a, matrix.b) || 1; // px for each unit of the drawing
  if (!one.at) one.at = { ...to };
  // In small steps, moving the hat along with them, so a slow screen swings it the same way.
  const from = one.from ?? to;
  const steps = Math.max(1, Math.ceil(ms / 8));
  for (let i = 1; i <= steps; i++) {
    const there = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
    ({ at: one.at, speed: one.speed } = swing(one.at, one.speed, there, ms / steps / 1000));
    const off = tether({ x: one.at.x - there.x, y: one.at.y - there.y }, one.most * size);
    one.at = { x: there.x + off.x, y: there.y + off.y };
  }
  one.from = to;
  // How far off, back in the drawing's own directions (it may be mirrored, or lying down).
  const inverse = matrix.inverse();
  const [px, py] = [one.at.x - to.x, one.at.y - to.y];
  const [dx, dy] = [inverse.a * px + inverse.c * py, inverse.b * px + inverse.d * py];
  const moved = Math.hypot(dx, dy) > DANGLE.still || Math.hypot(one.speed.x, one.speed.y) > 2;
  one.quiet = moved ? 0 : one.quiet + ms;
  one.next = one.quiet > 400 ? now + DANGLE.rest : 0;
  const shift = moved ? { x: dx, y: dy } : { x: 0, y: 0 };
  one.ball.setAttribute('transform', `translate(${shift.x.toFixed(2)} ${shift.y.toFixed(2)})`);
  if (one.tip) one.tip.setAttribute('d', pullTip(one.drawn, shift));
}
// A path with the points in [brackets] moved along: by all of it, or, after a "~", half.
const pullTip = (drawn, { x, y }) =>
  drawn.replace(/(~?)\[(-?[\d.]+) (-?[\d.]+)\]/g, (_, half, px, py) => `${(Number(px) + x * (half ? 0.5 : 1)).toFixed(2)} ${(Number(py) + y * (half ? 0.5 : 1)).toFixed(2)}`);

if (typeof module !== 'undefined') module.exports = { swing, tether, pullTip, DANGLE };
