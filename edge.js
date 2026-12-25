// Notices when you push the mouse against the bottom edge of the screen, which makes hidden dachi
// peek, and when you move away again.
const EDGE = 3; // px: this close to the bottom counts as against it
const CHECKS = 2; // in a row, so a pointer just flying past doesn't count
const ZONE = 100; // px: after that you can come up this far (to click a peeking dachi) without leaving

// cursor() and bounds() give the mouse's position and the screen's rectangle. Returns a function to
// call every so often: it says true when the mouse arrives, false when it leaves, and null when
// there's no news. The mouse has to be seen away from the edge first, so hiding the dachi while it's
// already down there doesn't make them peek straight away.
function edgeWatcher({ cursor, bounds }) {
  let armed = false;
  let checks = 0;
  let near = false;
  return () => {
    const { x, y } = cursor();
    const b = bounds();
    const bottom = b.y + b.height;
    // Below `bottom` is another display: not this screen's edge.
    const within = (px) => x >= b.x && x < b.x + b.width && y >= bottom - px && y <= bottom;
    if (near) {
      if (within(ZONE)) return null;
      near = false;
      armed = true;
      checks = 0;
      return false;
    }
    if (!within(EDGE)) {
      armed = true;
      checks = 0;
      return null;
    }
    checks += 1;
    if (!armed || checks < CHECKS) return null;
    near = true;
    return true;
  };
}

// Where the overlay goes: everything but the menu bar and the Dock. With the Dock hidden, macOS still keeps a few px at the bottom for
// bringing it back, and the dachi would float above the edge, so those are taken too.
const DOCK_SLIVER = 12; // px: any more than this is a real Dock, to stand on
function overlayArea({ workArea, bounds }) {
  const under = bounds.y + bounds.height - (workArea.y + workArea.height);
  const height = workArea.height + (under > 0 && under <= DOCK_SLIVER ? under : 0);
  return { x: workArea.x, y: workArea.y, width: workArea.width, height };
}

module.exports = { edgeWatcher, overlayArea };
