// Leaving the group: your dachi walks off, and after a moment the camera follows, until the others are a
// whole screen behind. Coming back is the same walk the other way. Just the path; phone.js moves everything along it.
const LAG = 0.15; // the share of the walk before the camera starts after it
const RAMP = 0.2; // the share spent speeding up, and again slowing down

const clamp = (n) => Math.min(Math.max(n, 0), 1);

// 0 to 1: speeds up, goes along evenly, slows down.
function pace(t) {
  if (t < RAMP) return t ** 2 / (2 * RAMP * (1 - RAMP));
  if (t > 1 - RAMP) return 1 - (1 - t) ** 2 / (2 * RAMP * (1 - RAMP));
  return (t - RAMP / 2) / (1 - RAMP);
}

// Toward the middle first, so there's room on the screen for it to get ahead of the camera.
export const wayOut = (from, to) => (from <= to ? 1 : -1); // 1: to the right

// ms for a walk past a screen this wide: brisk, but never long.
export const walkTime = (width) => Math.min(Math.max(width / 0.11, 3500), 6000);

// Going the other way than wayOut (back where it came from, say), it has no room to get ahead, so the camera
// starts with it.
// t from 0 to 1. from, to: where on the screen it starts and ends up. Gives where on the screen it is now, how far
// the camera has gone, and how much of its walk is behind it.
export function walkAway(t, { from, to, width, way = wayOut(from, to) }) {
  const lag = way === wayOut(from, to) ? LAG : 0;
  const done = pace(clamp(t));
  const camera = way * width * pace(clamp((t - lag) / (1 - lag)));
  return { x: from + (way * width + to - from) * done - camera, camera, done };
}
