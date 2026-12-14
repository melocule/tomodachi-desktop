// Notices when you push the mouse against the bottom edge of the screen, which calls hidden dachi back.
const EDGE = 3; // px: this close to the bottom counts as against it
const CHECKS = 2; // in a row, so a pointer just flying past doesn't count

// cursor() and bounds() give the mouse's position and the screen's rectangle. Returns a function to
// call every so often; it says true once each time the mouse arrives at the edge and stays there.
// The mouse has to be seen away from the edge first, so hiding the dachi while it's already down
// there doesn't bring them straight back.
function edgeWatcher({ cursor, bounds }) {
  let armed = false;
  let checks = 0;
  return () => {
    const { x, y } = cursor();
    const b = bounds();
    const bottom = b.y + b.height;
    // Below `bottom` is another display: not this screen's edge.
    const atEdge = x >= b.x && x < b.x + b.width && y >= bottom - EDGE && y <= bottom;
    if (!atEdge) {
      armed = true;
      checks = 0;
      return false;
    }
    checks += 1;
    if (!armed || checks < CHECKS) return false;
    armed = false;
    return true;
  };
}

module.exports = { edgeWatcher };
