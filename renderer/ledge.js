// Climbing back onto the screen, whose bottom edge the dachi treat as a ledge: peek over it, then
// hoist yourself up by the arms. Just the math; guys.js moves the dachi with it.
//
// Heights here are "rows" of the body drawing (its viewBox, 70 tall: eyes at 22, shoulders at 44.5,
// hips at 58.5, feet at 66). The ledge's row is where the ledge crosses the body, so it grows as
// the dachi rises: 0 is the top of the head just out of sight, 66 is standing on it.
const LEDGE_BELOW = -6; // out of sight, outline and all
const LEDGE_PEEK = 30; // eyes just over the edge
const LEDGE_DIP = 27; // sinks a little to gather strength
const LEDGE_TOP = 60; // arms pushed straight down, hips level with the ledge: from here it hops

const PEEK_UP = 0.3; // seconds: risen far enough to peek; they can wait here, or go back the way they came
const PEEK_END = 1.3;
const DIP_END = 1.5;
const CLIMB_END = 2.15;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeInOut = (t) => t * t * (3 - 2 * t);

// The ledge's row, t seconds into the climb.
function ledgeRow(t) {
  const between = (from, to, start, end, ease) => from + (to - from) * ease(Math.min(1, (t - start) / (end - start)));
  if (t < PEEK_END) return between(LEDGE_BELOW, LEDGE_PEEK, 0, PEEK_UP, easeOut);
  if (t < DIP_END) return between(LEDGE_PEEK, LEDGE_DIP, PEEK_END, DIP_END, easeInOut);
  return between(LEDGE_DIP, LEDGE_TOP, DIP_END, CLIMB_END, easeInOut);
}

// Where to put the right arm so its hand stays planted on the ledge while the body rises past it
// (the left arm is its mirror image). The arm is a stub, 18 long, rooted at the body's center line:
// the shoulder slides out toward the hand as far as the torso allows, then the arm stretches a bit.
const ARM_LENGTH = 18;
const SHOULDER_ROW = 44.5;
const HAND_OUT = 20; // the hand's distance from the body's center: just outside the head
const HAND_UP = 3; // the middle of the hand, above the ledge it rests on
const SHOULDER_OUT = 10;
const MAX_STRETCH = 1.3;
function hoistArm(row) {
  const down = row - HAND_UP - SHOULDER_ROW; // from shoulder to hand; negative is up
  const reach = Math.sqrt(Math.max(0, ARM_LENGTH ** 2 - down ** 2)); // how far out an unstretched arm gets
  const out = Math.min(Math.max(HAND_OUT - reach, 0), SHOULDER_OUT);
  const across = HAND_OUT - out;
  return {
    out,
    turn: (Math.atan2(down, across) * 180) / Math.PI, // degrees, clockwise from pointing straight out
    stretch: Math.min(Math.hypot(across, down) / ARM_LENGTH, MAX_STRETCH),
  };
}

// Node's tests load this file too.
if (typeof module !== 'undefined') {
  module.exports = { ledgeRow, hoistArm, PEEK_UP, CLIMB_END, LEDGE_BELOW, LEDGE_PEEK, LEDGE_TOP, ARM_LENGTH, HAND_OUT, HAND_UP, SHOULDER_ROW };
}
