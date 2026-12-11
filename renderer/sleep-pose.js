// The sleeping pose, as numbers. Tweak it live in pose.html (npm run pose), then paste the
// "Copy pose" result over SLEEP_POSE below.
//
// Units are the body drawing's own (its viewBox is 50 wide, 70 tall; the head is 36 across).
// Each part's x/y moves it within the body drawing (before the whole body is turned), and its angle
// turns it about its pivot (PIVOTS below), in degrees, clockwise. The body's own x/y/angle place
// the whole drawing, turning about the feet.
const SLEEP_POSE = {
  // A quarter turn about the feet puts the body's left side (x=13.5) on the ground; the lift puts it
  // level with where standing feet touch down (y=66): 77.5 - 66 = 11.5.
  body: { x: -6, y: -11.5, angle: -90 },
  // The head is wider than the torso: shifted over so its edge lines up with the torso's, both rest
  // on the ground.
  head: { x: 6.5, y: 0, angle: 0 },
  torso: { x: 0, y: 0, angle: 0 },
  // Arms slide in toward the body's center line: the top arm all the way into the torso, the one
  // underneath until it's flush with the ground.
  armRight: { x: -7, y: 0, angle: 0 },
  armLeft: { x: 6.5, y: 0, angle: 0 },
  legRight: { x: 0, y: 0, angle: 0 },
  legLeft: { x: 0, y: 0, angle: 0 },
  // Both shut eyes: x/y move the left eye (the right one mirrors it), angle tilts the left eye
  // (the right one tilts the other way), curve bows the line (+ arches up, - sags down).
  eyes: { x: 0, y: 0, angle: 0, curve: 0 },
  // Where the hover name tag sits while asleep (facing right; facing left mirrors it). pose.html
  // works these out for you from where the body ends up.
  tag: { x: -7, y: 57 },
};

// What each part is in the drawing, and the point it turns about.
//   origin: the transform-origin CSS uses. Usually the pivot, but the torso and its logo keep the
//           corner the breathing animation swells from, so a different pivot is made up for by
//           shifting (see partCss).
const SLEEP_PARTS = {
  head: {
    label: 'Head',
    selector: '.body :is(.outline, .fill) > circle, .body > :is(.face, .photo, .face-hit, .sweat)',
    pivot: [25, 21],
  },
  torso: {
    label: 'Torso',
    selector: '.torso, .body .logo',
    pivot: [25, 47],
    origin: [13.5, 58.5],
  },
  // The arms' groups, not their bars: each bar carries an 8-degree tilt (in guys.js) that a
  // transform-origin on the bar itself would knock out of place.
  armRight: { label: 'Right arm (top)', selector: '.arm', pivot: [25, 44.5] },
  armLeft: { label: 'Left arm (ground)', selector: '.arm-back', pivot: [25, 44.5] },
  legRight: { label: 'Right leg (top)', selector: '.leg-r', pivot: [30.5, 52] },
  legLeft: { label: 'Left leg (ground)', selector: '.leg-l', pivot: [19.5, 52] },
};

const round = (n) => Math.round(n * 100) / 100;

// CSS for one part. A turn about the pivot P, done with the CSS turning about origin O instead, lands
// off by (P - O) - R(P - O); adding that to the shift puts it back.
function partCss(part, { x, y, angle }) {
  const [px, py] = part.pivot;
  const [ox, oy] = part.origin || part.pivot;
  const a = (angle * Math.PI) / 180;
  const [dx, dy] = [px - ox, py - oy];
  const fixX = dx - (dx * Math.cos(a) - dy * Math.sin(a));
  const fixY = dy - (dx * Math.sin(a) + dy * Math.cos(a));
  const sel = part.selector
    .split(/,(?![^(]*\))/)
    .map((s) => `.guy.sleep ${s.trim()}`)
    .join(',\n');
  return `${sel} {
  transform-box: view-box;
  transform-origin: ${ox}px ${oy}px;
  translate: ${round(x + fixX)}px ${round(y + fixY)}px;
  rotate: ${round(angle)}deg;
}`;
}

// A shut eye: a line across the eye's center, bowed by `curve` at its middle.
function shutEyeCss(side, { x, y, angle, curve }) {
  const flip = side === 'r' ? -1 : 1;
  const mid = round(-0.4 - 2 * curve); // a quadratic curve's middle reaches half its control point
  return `.guy.sleep .eye-${side} .shut-eye {
  d: path("M-4 -0.4 Q0 ${mid} 4 -0.4");
  transform-box: view-box;
  transform-origin: 0 0;
  translate: ${round(x * flip)}px ${round(y)}px;
  rotate: ${round(angle * flip)}deg;
}`;
}

function sleepPoseCss(pose) {
  const { body, tag } = pose;
  return [
    `.guy.sleep svg.body {
  transform: translate(${round(body.x)}px, ${round(body.y)}px) rotate(${round(body.angle)}deg);
  transform-origin: 25px 66px;
}`,
    ...Object.entries(SLEEP_PARTS).map(([key, part]) => partCss(part, pose[key])),
    shutEyeCss('l', pose.eyes),
    shutEyeCss('r', pose.eyes),
    `.guy.sleep { --tag-x: ${round(tag.x)}px; --tag-y: ${round(tag.y)}px; }
.guy.sleep.left { --tag-x: ${round(60 - tag.x)}px; }`,
  ].join('\n');
}

// Put the pose on the page (pose.html rewrites this same element as you edit).
{
  const style = document.createElement('style');
  style.id = 'sleep-pose';
  style.textContent = sleepPoseCss(SLEEP_POSE);
  document.head.appendChild(style);
}
