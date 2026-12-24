// Each state's pose, as numbers. Tweak them live in pose.html (npm run pose): its Set pose button
// writes them back here and restarts the app.
//
// Units are the body drawing's own (its viewBox is 50 wide, 70 tall; the head is 36 across).
// Each part's x/y moves it within the body drawing (before the whole body is turned), and its angle
// turns it about its pivot (POSE_PARTS below), in degrees, clockwise. The body's own x/y/angle place
// the whole drawing, turning about the feet. A pose moves a part's "pose-*" group (see guys.js), so
// it adds to whatever that state's animations do to the part.
//
// eyes: x/y move both eyes together, spacing is how much further apart they are than usual (- is
// closer), and angle tilts the left eye (the right one tilts the other way). curve bows the shut eyes'
// line (+ arches up, - sags down): only sleeping dachi shut their eyes.
// tag: where the hover name tag sits (facing right; facing left mirrors it). pose.html works it out
// from where the body ends up.
//
// sleeping: lying on its back. The head is the lowest part, so everything else is shifted down to it. The
// right arm starts at the shoulder's edge and lies over the front (style.css), clear of most of the logo.
// The legs share the torso's x, so their outer edges run straight on from its corners, as when standing.
const POSES = {
  standing: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 0 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30, y: 84 },
  },
  waving: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 3.5, y: -1, angle: -45 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30, y: 84 },
  },
  walking: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 0 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30, y: 84 },
  },
  sitting: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 14 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30.14, y: 84 },
  },
  sleeping: {
    body: { x: -6, y: -7.8, angle: -90 },
    head: { x: 10.3, y: 1.5, angle: -3 },
    torso: { x: 3.9, y: 0, angle: 0 },
    armRight: { x: 4.1, y: 2, angle: 132 },
    armLeft: { x: 13, y: 6, angle: 0 },
    legRight: { x: 3.9, y: 2, angle: 0 },
    legLeft: { x: 3.9, y: 2, angle: 0 },
    eyes: { x: 0, y: 4.5, spacing: 0.7, angle: 8, curve: -0.7 },
    tag: { x: -4.6, y: 55.8 },
  },
  thinking: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: -9 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: -106 },
    armLeft: { x: 0, y: 0, angle: -30 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 27.18, y: 86.37 },
  },
  distracted: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: -1.51, y: 0.62, angle: 8 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: -1.5, angle: 30 },
    armLeft: { x: 0, y: -1.5, angle: -30 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 31, y: 85.53 },
  },
  disappointed: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 1, y: 2.2, angle: 9 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 60 },
    armLeft: { x: 0, y: 0, angle: -58 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 2, spacing: 0, angle: -16, curve: 0 },
    tag: { x: 30, y: 84 },
  },
  hopping: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 0 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30, y: 84 },
  },
  held: {
    body: { x: 0, y: 0, angle: 0 },
    head: { x: 0, y: 0, angle: 0 },
    torso: { x: 0, y: 0, angle: 0 },
    armRight: { x: 0, y: 0, angle: 0 },
    armLeft: { x: 0, y: 0, angle: 0 },
    legRight: { x: 0, y: 0, angle: 0 },
    legLeft: { x: 0, y: 0, angle: 0 },
    eyes: { x: 0, y: 0, spacing: 0, angle: 0, curve: 0 },
    tag: { x: 30.14, y: 84 },
  },
};

// The states, and which dachi each one applies to (the classes guys.js puts on a dachi).
// A walking dachi has .walk (a standing one doesn't); a hopping dachi is standing with .jump; a held
// one may still have .jump.
const POSE_STATES = {
  standing: { label: 'Standing', selector: '.guy:not(.walk, .sit, .sleep, .think, .distracted, .jump, .held, .wave, .sad)', classes: '' },
  waving: { label: 'Waving', selector: '.guy.wave', classes: 'wave' },
  walking: { label: 'Walking', selector: '.guy.walk:not(.sit, .sleep, .jump, .held, .sad)', classes: 'walk' },
  sitting: { label: 'Sitting', selector: '.guy.sit', classes: 'sit' },
  sleeping: { label: 'Sleeping', selector: '.guy.sleep', classes: 'sleep' },
  thinking: { label: 'Thinking', selector: '.guy.think', classes: 'think' },
  distracted: { label: 'Distracted', selector: '.guy.distracted', classes: 'distracted' },
  disappointed: { label: 'Disappointed', selector: '.guy.sad', classes: 'sad' },
  hopping: { label: 'Hopping', selector: '.guy.jump:not(.held)', classes: 'jump' },
  held: { label: 'Held', selector: '.guy.held', classes: 'held' },
};

// What each pose key moves (a pose-* group in guys.js), and the point it turns about. The arms turn
// about a point just inside each shoulder, so a raised arm stays attached there. (They're drawn from
// the body's center line, but turning about that would slide them up to the neck.)
const POSE_PARTS = {
  body: { label: 'Whole body (turns about the feet)', selector: '.pose-body', pivot: [25, 66] },
  head: { label: 'Head (turns about the neck)', selector: '.pose-head', pivot: [25, 39] },
  torso: { label: 'Torso', selector: '.pose-torso', pivot: [25, 47] },
  armRight: { label: 'Right arm (turns about the shoulder)', selector: '.pose-arm', pivot: [32.51, 43.01] },
  armLeft: { label: 'Left arm (turns about the shoulder)', selector: '.pose-arm-back', pivot: [19.22, 43.67] },
  legRight: { label: 'Right leg', selector: '.pose-leg-r', pivot: [30.5, 52] },
  legLeft: { label: 'Left leg', selector: '.pose-leg-l', pivot: [19.5, 52] },
};

const round = (n) => Math.round(n * 100) / 100;
const moves = ({ x, y, angle }) => round(x) !== 0 || round(y) !== 0 || round(angle) !== 0;

function poseCss(state, pose) {
  const at = POSE_STATES[state].selector;
  const rules = [];
  for (const [key, part] of Object.entries(POSE_PARTS)) {
    if (!moves(pose[key])) continue;
    const { x, y, angle } = pose[key];
    rules.push(`${at} ${part.selector} {
  transform-box: view-box;
  transform-origin: ${part.pivot[0]}px ${part.pivot[1]}px;
  translate: ${round(x)}px ${round(y)}px;
  rotate: ${round(angle)}deg;
}`);
  }
  // Each eye's pose group is centered on the eye, so it turns about the eye's own middle.
  const { eyes, tag } = pose;
  if (moves(eyes) || round(eyes.spacing) !== 0) {
    for (const [side, flip] of [['l', 1], ['r', -1]]) {
      rules.push(`${at} .eye-${side} .pose-eye {
  transform-box: view-box;
  transform-origin: 0 0;
  translate: ${round(eyes.x - (flip * eyes.spacing) / 2)}px ${round(eyes.y)}px;
  rotate: ${round(eyes.angle * flip)}deg;
}`);
    }
  }
  if (round(eyes.curve) !== 0) {
    // A quadratic curve's middle reaches half way to its control point.
    rules.push(`${at} .shut-eye { d: path("M-4 -0.4 Q0 ${round(-0.4 - 2 * eyes.curve)} 4 -0.4"); }`);
  }
  rules.push(`${at} { --tag-x: ${round(tag.x)}px; --tag-y: ${round(tag.y)}px; }
${at}.left { --tag-x: ${round(60 - tag.x)}px; }`);
  return rules.join('\n');
}

function posesCss(poses) {
  return Object.keys(POSE_STATES)
    .map((state) => poseCss(state, poses[state]))
    .join('\n');
}

// Put the poses on the page (pose.html rewrites this same element as you edit).
{
  const style = document.createElement('style');
  style.id = 'poses';
  style.textContent = posesCss(POSES);
  document.head.appendChild(style);
}
