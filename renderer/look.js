// Changing how your own dachi looks, right where it stands. Hover its face and a bubble opens above it: its head is either drawn,
// and then there are eyes to choose from (features/eyes.js), or a selfie, taken with a dotted circle to line your face up in. It
// goes back to the last of either. Hover its body and it gets a dotted outline, with the
// body colors beside it, and a + to mix your own. Move away and they close, and the camera turns off.
const LOOK_DWELL = 350; // ms the mouse has to stay before anything opens, so passing over doesn't
const LOOK_GRACE = 500; // ms you can be off it before it closes: time to cross the gap
const LOOK_GRACE_SNAPPED = 4000; // longer once there's a photo to lose
const LOOK_GRACE_SWITCHED = 2500; // and after switching tabs, in case the bubble moved from under the mouse
const LOOK_GRACE_MIXING = 1500; // and a bit longer while you're mixing a color
const LOOK_GAP = 8; // px between a bubble and the dachi
const LOOK_MARGIN = 8; // px kept clear at the screen's edges
const PHOTO_SIZE = 96; // px; small enough (~5 KB) to ride along in every Presence update
const GUIDE_SHARE = 0.8; // the dotted circle's share of the camera view's width (.look-guide in style.css)

// Where a bubble goes. The camera: above the head, or beside it if there's no room. Colors: beside the
// body, behind its back (away from the laptop) if there's room.
function lookSpot(kind, { box, size, screen, facingLeft }) {
  const clamp = (v, max) => Math.max(LOOK_MARGIN, Math.min(v, max - LOOK_MARGIN));
  const above = box.top - LOOK_GAP - size.height;
  if (kind === 'face' && above >= LOOK_MARGIN) {
    return { left: clamp((box.left + box.right - size.width) / 2, screen.width - size.width), top: above };
  }
  const toLeft = box.left - LOOK_GAP - size.width;
  const toRight = box.right + LOOK_GAP;
  const fitsLeft = toLeft >= LOOK_MARGIN;
  const fitsRight = toRight + size.width <= screen.width - LOOK_MARGIN;
  const left = (facingLeft ? fitsRight || !fitsLeft : !fitsLeft) ? toRight : toLeft;
  return { left, top: clamp((box.top + box.bottom - size.height) / 2, screen.height - size.height) };
}

// guy: your own. onColor and onFace get what you pick. lastMixed: the last color you mixed, or ''.
// onHead: gets 'drawn' or
// 'photo'. myPhoto: your last selfie, or ''. askCamera: resolves to whether macOS allows it. takeKeys: lets the overlay be typed into, or stops.
function setUpLook(guy, { onColor, onFace, onHead, myPhoto, lastMixed, askCamera, takeKeys }) {
  const { el } = guy;
  let hovered = null; // 'face', 'body' or null: what the mouse is on
  let open = null; // { kind, bubble, x, stream, snap, snapped, mixing, busy } for the bubble that's showing
  let opening = 0;
  let closing = 0;
  let mouse = ''; // where it last was on the screen

  const canEdit = () => !held && !guy.holds.has('bubble') && !AWAY_MODES.has(guy.mode) && !['held', 'fall', 'run', 'doze', 'rouse'].includes(guy.mode) && el.isConnected;
  const partAt = (target) => (target.closest?.('.face-hit') ? 'face' : target.closest?.('.body .fill') ? 'body' : null);

  // The dotted lines: around what the bubble is for, or else what the mouse is on.
  function showLines() {
    const part = open?.kind ?? (canEdit() ? hovered : null);
    el.classList.toggle('look-face', part === 'face');
    el.classList.toggle('look-body', part === 'body');
    el.classList.toggle('editing', Boolean(open)); // stands still, without its name tag
  }

  function hover(part) {
    if (part !== hovered) {
      hovered = part;
      clearTimeout(opening);
      opening = 0;
      showLines();
    }
    clearTimeout(closing);
    if (part || !open || open.busy) return; // busy: dragging in it, or typing
    closing = setTimeout(close, open.snapped ? LOOK_GRACE_SNAPPED : open.mixing ? LOOK_GRACE_MIXING : Date.now() - open.switched < LOOK_GRACE_SWITCHED ? LOOK_GRACE_SWITCHED : LOOK_GRACE);
  }
  // Only a mouse you're moving opens anything: a dachi that walks under a resting one mustn't turn on
  // your camera.
  el.addEventListener('mousemove', (e) => {
    const at = `${e.screenX},${e.screenY}`;
    const moved = mouse && at !== mouse;
    mouse = at;
    const part = partAt(e.target);
    hover(part);
    if (moved && part && part !== open?.kind && !opening) {
      opening = setTimeout(() => {
        opening = 0;
        show(part);
      }, LOOK_DWELL);
    }
  });
  document.addEventListener('mousemove', (e) => {
    mouse = `${e.screenX},${e.screenY}`;
  });
  el.addEventListener('mouseleave', () => hover(null));
  document.addEventListener('dachi-menu', close);
  // Clicking the face takes the photo, or opens the camera without waiting.
  document.addEventListener('face-click', () => {
    if (open?.kind !== 'face') show('face');
    else if (open.snap) open.snap();
  });

  function show(kind) {
    if (!canEdit()) return;
    close();
    const bubble = document.createElement('div');
    bubble.className = `look-bubble look-${kind}-bubble`;
    bubble.addEventListener('mouseenter', () => {
      captureMouse(true);
      clearTimeout(closing);
    });
    bubble.addEventListener('mouseleave', () => {
      if (open?.busy === 'dragging') return; // it still needs the mouse
      captureMouse(Boolean(held));
      hover(null);
    });
    open = { kind, bubble, x: guy.x, stop: closeOnEscape(close), check: setInterval(() => (!canEdit() || Math.abs(guy.x - open.x) > 2) && close(), 100) };
    document.body.append(bubble);
    if (kind === 'face') showHead(open);
    else showColors(open);
    showLines();
    placeBubble();
  }

  function placeBubble() {
    if (!open) return;
    const box = open.kind === 'face' ? headBox(el) : el.querySelector('svg.body').getBoundingClientRect();
    const torso = el.querySelector('.fill .torso').getBoundingClientRect();
    const spot = lookSpot(open.kind, {
      box: open.kind === 'face' ? box : { left: box.left, right: box.right, top: torso.top, bottom: torso.bottom },
      size: { width: open.bubble.offsetWidth, height: open.bubble.offsetHeight },
      screen: { width: window.innerWidth, height: window.innerHeight },
      facingLeft: el.classList.contains('left'),
    });
    open.bubble.style.left = `${spot.left}px`;
    open.bubble.style.top = `${spot.top}px`;
  }

  function close() {
    clearTimeout(opening);
    clearTimeout(closing);
    opening = 0;
    if (!open) return;
    const { bubble, stream, check, busy, stop } = open;
    stop();
    if (busy === 'typing') takeKeys(false);
    const overBubble = bubble.matches(':hover');
    open = null;
    clearInterval(check);
    stream?.getTracks().forEach((track) => track.stop()); // the camera's light goes off
    bubble.remove();
    showLines();
    if (overBubble) captureMouse(false); // clicks go to what's behind again
  }

  // ---------- colors ----------
  function showColors(mine) {
    const { bubble } = mine;
    bubble.innerHTML = '<div class="look-dots"></div>';
    const dots = bubble.firstChild;
    const addDot = (label, onClick) => {
      const dot = document.createElement('button');
      dot.setAttribute('aria-label', label);
      dot.addEventListener('click', onClick);
      dots.append(dot);
      return dot;
    };
    const pick = (color) => {
      onColor(color);
      mark();
      mine.show?.(color);
    };
    for (const [name, color] of Object.entries(COLORS)) {
      const dot = addDot(name, () => pick(color));
      dot.dataset.color = color;
      dot.style.setProperty('--smartie', color);
    }
    // Wears the last color you mixed. Clicking it puts that on and opens the picker.
    const plus = addDot('your own color', () => {
      if (lastMixed()) pick(lastMixed());
      if (!mine.mixing) showPicker(mine, pick);
    });
    plus.className = 'look-plus';
    const mark = () => {
      for (const dot of dots.children) dot.setAttribute('aria-pressed', String(dot.dataset.color === guy.color));
      const mixed = lastMixed();
      plus.setAttribute('aria-pressed', String(!PALETTE.includes(guy.color)));
      plus.style.setProperty('--smartie', mixed || 'var(--paper)');
      plus.classList.toggle('dark', Boolean(mixed) && isDark(mixed));
    };
    mine.mark = mark;
    mark();
  }

  // The picker is vanilla-colorful's <hex-color-picker>: a square of shades and a slider of hues, dressed
  // up in style.css. The box under it shows the code, and takes one you type or paste.
  function showPicker(mine, pick) {
    mine.mixing = true;
    const { bubble } = mine;
    bubble.insertAdjacentHTML('afterbegin', `
      <hex-color-picker></hex-color-picker>
      <input class="exact look-hex" aria-label="Color code" maxlength="9" spellcheck="false" autocomplete="off">`);
    const [picker, code] = bubble.children;
    // A color from anywhere else (the dots, or typing) moves the picker.
    mine.show = (color, { typing = false } = {}) => {
      picker.color = color;
      if (!typing) code.value = color;
      code.removeAttribute('aria-invalid');
    };
    import('../node_modules/vanilla-colorful/hex-color-picker.js').catch(() => picker.remove()); // not installed: the box still works
    mine.show(guy.color);
    placeBubble();

    picker.addEventListener('color-changed', (e) => pick(e.detail.value));
    picker.addEventListener('pointerdown', () => {
      if (mine.busy === 'typing') code.blur();
      mine.busy = 'dragging';
      const done = (e) => {
        window.removeEventListener('pointerup', done);
        window.removeEventListener('pointercancel', done);
        if (open !== mine) return;
        mine.busy = null;
        if (bubble.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
        captureMouse(false);
        hover(null);
      };
      window.addEventListener('pointerup', done);
      window.addEventListener('pointercancel', done);
    });

    code.addEventListener('pointerdown', () => takeKeys(true)); // before the click puts the cursor in it
    code.addEventListener('click', () => {
      if (mine.busy === 'typing') return; // already in it: just moving the cursor
      mine.busy = 'typing';
      clearTimeout(closing);
      code.select(); // so what you type or paste replaces it
    });
    code.addEventListener('blur', () => {
      if (open !== mine || mine.busy !== 'typing') return;
      mine.busy = null;
      takeKeys(false);
      mine.show(guy.color); // half a code: back to the color it is
      if (!bubble.matches(':hover')) hover(null);
    });
    code.addEventListener('input', () => {
      const color = parseHex(code.value);
      code.setAttribute('aria-invalid', String(!color));
      if (!color) return;
      onColor(color);
      mine.show(color, { typing: true });
      mine.mark();
    });
    code.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === 'Escape') code.blur();
      const action = { v: 'paste', c: 'copy', x: 'cut', a: 'selectAll' }[e.key.toLowerCase()];
      if (!e.metaKey || !action || !window.tomodachi) return;
      e.preventDefault();
      window.tomodachi.editText(action);
    });
  }

  // ---------- its head ----------
  function showHead(mine) {
    const { bubble } = mine;
    bubble.innerHTML = `
      <div class="look-tabs"></div>
      <div class="look-pane"></div>`;
    const pane = bubble.lastElementChild;
    for (const [head, picture, label] of [['drawn', 'drawn', 'drawn head'], ['photo', 'camera', 'photo head']]) {
      const button = pictureButton(picture, label);
      button.dataset.head = head;
      bubble.firstElementChild.append(button);
    }
    const tab = (kind) => {
      stopCamera(mine);
      for (const button of bubble.querySelectorAll('[data-head]')) button.setAttribute('aria-pressed', String(button.dataset.head === kind));
      pane.replaceChildren();
      if (kind === 'drawn') pane.append(features.ask('drawnFace', guy) ?? '');
      else if (myPhoto()) showPhoto(mine, pane);
      else showCamera(mine, pane);
      placeBubble();
    };
    for (const button of bubble.querySelectorAll('[data-head]')) {
      button.addEventListener('click', () => {
        const kind = button.dataset.head;
        mine.switched = Date.now();
        if (kind === 'drawn' ? guy.face : myPhoto() && !guy.face) onHead(kind); // back to the last one
        tab(kind);
      });
    }
    tab(guy.face ? 'photo' : 'drawn');
  }
  // The one it's wearing. The camera's only on once you ask for it.
  function showPhoto(mine, pane) {
    pane.innerHTML = '<div class="look-view"><img alt="your selfie"></div><div class="look-buttons"></div>';
    pane.lastElementChild.append(pictureButton('again', 'new photo', 'yellow'));
    pane.querySelector('img').src = myPhoto();
    pane.querySelector('button').addEventListener('click', () => {
      showCamera(mine, pane);
      placeBubble();
    });
  }
  function stopCamera(mine) {
    mine.stream?.getTracks().forEach((track) => track.stop()); // its light goes off
    mine.stream = mine.snap = mine.snapped = null;
    mine.camera = (mine.camera ?? 0) + 1; // whatever was still opening is too late
  }
  async function showCamera(mine, pane) {
    stopCamera(mine);
    const { camera } = mine;
    const gone = () => open !== mine || mine.camera !== camera;
    const bubble = pane;
    bubble.innerHTML = `
      <div class="look-view"><video autoplay playsinline muted></video><img alt="" hidden><div class="look-guide"></div></div>
      <input type="range" aria-label="Zoom" min="1" max="2.5" step="0.05" value="1.2">
      <div class="look-buttons"></div>`;
    for (const [name, picture, label, color] of [['snap', 'camera', 'take it', 'yellow'], ['retake', 'again', 'take another', 'orange'], ['use', 'check', 'use it', 'green']]) {
      const one = pictureButton(picture, label, color);
      one.dataset.do = name;
      one.disabled = name === 'snap';
      one.hidden = name !== 'snap';
      bubble.lastElementChild.append(one);
    }
    const [video, img, zoom] = ['video', 'img', 'input'].map((tag) => bubble.querySelector(tag));
    const button = (name) => bubble.querySelector(`[data-do=${name}]`);
    const zoomed = () => (video.style.transform = `scaleX(-1) scale(${zoom.value})`); // mirrored, like a selfie camera
    zoom.addEventListener('input', zoomed);
    zoomed();

    const snapped = (photo) => {
      mine.snapped = photo;
      img.hidden = !photo;
      if (photo) img.src = photo.round;
      button('snap').hidden = Boolean(photo);
      zoom.style.visibility = photo ? 'hidden' : '';
      button('retake').hidden = button('use').hidden = !photo;
    };
    button('snap').addEventListener('click', () => mine.snap());
    button('retake').addEventListener('click', () => snapped(null));
    button('use').addEventListener('click', () => {
      onFace(mine.snapped.round, mine.snapped.wide);
      close();
    });

    const fail = (what) => {
      if (gone()) return;
      bubble.innerHTML = '<p class="oops" role="status"></p>';
      bubble.firstChild.textContent = `${what} Allow Dachi Desktop (or Electron) in System Settings → Privacy & Security → Camera, then quit and reopen Dachi Desktop.`;
      placeBubble();
    };
    try {
      if (!(await askCamera())) return fail("macOS hasn't given Dachi Desktop camera access.");
      if (gone()) return; // you've moved away since
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640, facingMode: 'user' } });
      if (gone()) return stream.getTracks().forEach((track) => track.stop());
      mine.stream = stream;
      video.srcObject = stream;
      await video.play();
    } catch (err) {
      return fail(`Couldn't open the camera (${err.name}).`);
    }
    if (gone()) return;
    button('snap').disabled = false;
    mine.snap = () => {
      if (!mine.snapped) snapped(takePhoto(video, Number(zoom.value)));
    };
  }
}

// What's inside the dotted circle, as a small round picture (PNG keeps the corners see-through), and the square around it
// with a bit more on every side, for when its head turns (features/glance.js).
const WIDE = 1.3; // times the circle
const WIDE_SIZE = 116; // px
function takePhoto(video, zoom) {
  const { videoWidth: w, videoHeight: h } = video;
  const side = (Math.min(w, h) / zoom) * GUIDE_SHARE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.arc(PHOTO_SIZE / 2, PHOTO_SIZE / 2, PHOTO_SIZE / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(PHOTO_SIZE, 0); // mirrored, so it matches what you saw
  ctx.scale(-1, 1);
  ctx.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);
  const round = canvas.toDataURL('image/png');

  const more = document.createElement('canvas');
  more.width = more.height = WIDE_SIZE;
  const wide = more.getContext('2d');
  const all = Math.min(side * WIDE, w, h); // no more than the camera saw
  const size = (WIDE_SIZE * all) / (side * WIDE);
  wide.translate(WIDE_SIZE, 0);
  wide.scale(-1, 1);
  wide.drawImage(video, (w - all) / 2, (h - all) / 2, all, all, 0, 0, WIDE_SIZE, WIDE_SIZE); // under it, should it fall short
  wide.drawImage(video, (w - all) / 2, (h - all) / 2, all, all, (WIDE_SIZE - size) / 2, (WIDE_SIZE - size) / 2, size, size);
  return { round, wide: more.toDataURL('image/jpeg', 0.72) };
}

if (typeof module !== 'undefined') module.exports = { lookSpot };
