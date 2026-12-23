// Your dachi's look: a body color, picked from the palette and used right away, and a photo for its face.
// Selfie → small circular face image → sent back to the overlay.
const OUT_SIZE = 96; // px; small enough (~4 KB) to ride along in every Presence update
const GUIDE_FRACTION = 220 / 300; // the circle guide's share of the preview's width

const video = document.getElementById('video');
const zoom = document.getElementById('zoom');
const shot = document.getElementById('shot');
const guide = document.getElementById('guide');
const errorEl = document.getElementById('error');
const snapBtn = document.getElementById('snap');
const retakeBtn = document.getElementById('retake');
const useBtn = document.getElementById('use');
let photo = null;

function applyZoom() {
  video.style.transform = `scaleX(-1) scale(${zoom.value})`;
}
zoom.addEventListener('input', applyZoom);
applyZoom();

// ---------- how it looks now, and its color ----------
const dachi = document.getElementById('dachi');
const colors = document.getElementById('colors');
const takeBtn = document.getElementById('take');
dachi.innerHTML = `<div class="rig">${CHIBI_SVG.replaceAll('__N__', 'look')}</div>`;
applyFace(dachi);

function showColor(color) {
  dachi.style.setProperty('--c', color);
  for (const dot of colors.children) {
    const on = dot.dataset.color === color;
    dot.setAttribute('aria-checked', String(on));
    dot.tabIndex = on ? 0 : -1;
  }
}
function pick(color) {
  showColor(color);
  window.tomodachi?.saveColor(color);
}
for (const [name, color] of Object.entries(COLORS)) {
  const dot = document.createElement('button');
  dot.dataset.color = color;
  dot.title = name;
  dot.setAttribute('role', 'radio');
  dot.setAttribute('aria-label', name);
  dot.style.setProperty('--smartie', color);
  dot.addEventListener('click', () => pick(color));
  colors.append(dot);
}
colors.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const dots = [...colors.children];
  const next = dots.at((dots.indexOf(document.activeElement) + step) % dots.length);
  next.focus();
  pick(next.dataset.color);
});
showColor(PALETTE[0]);
window.tomodachi?.getLook().then(({ color, face }) => {
  showColor(color);
  if (!face) return;
  dachi.querySelector('.photo').setAttribute('href', face);
  dachi.classList.add('has-face');
  takeBtn.textContent = 'Change photo';
});
document.getElementById('done').addEventListener('click', () => window.close());

// ---------- the photo ----------
function showError(message) {
  errorEl.hidden = false;
  errorEl.textContent = message;
}

const PERMISSION_HELP =
  'Allow Electron in System Settings → Privacy & Security → Camera, then quit and reopen Tomodachi.';

// The camera stays off until you ask for it.
async function startCamera() {
  takeBtn.disabled = true;
  try {
    if ((await window.tomodachi?.askCamera()) === false) {
      return showError(`macOS hasn't given Tomodachi camera access. ${PERMISSION_HELP}`);
    }
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640, facingMode: 'user' } });
  } catch (err) {
    return showError(`Couldn't open the camera (${err.name}). ${PERMISSION_HELP}`);
  }
  document.getElementById('title').textContent = '📸 Fit your face in the circle';
  document.getElementById('stage').classList.remove('still');
  for (const id of ['dachi', 'colors', 'take', 'done']) document.getElementById(id).hidden = true;
  for (const id of ['video', 'guide', 'zoom-row', 'snap']) document.getElementById(id).hidden = false;
}
takeBtn.addEventListener('click', startCamera);

function snap() {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw) return;
  // What's visible in the square preview (object-fit: cover), shrunk by the zoom,
  // then the part inside the circle guide.
  const visible = Math.min(vw, vh) / Number(zoom.value);
  const side = visible * GUIDE_FRACTION;
  const sx = (vw - side) / 2;
  const sy = (vh - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = OUT_SIZE;
  canvas.height = OUT_SIZE;
  const ctx = canvas.getContext('2d');
  ctx.beginPath();
  ctx.arc(OUT_SIZE / 2, OUT_SIZE / 2, OUT_SIZE / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(OUT_SIZE, 0); // mirror so the photo matches what you saw
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, side, side, 0, 0, OUT_SIZE, OUT_SIZE);
  // PNG keeps the corners outside the circle transparent.
  photo = canvas.toDataURL('image/png');

  shot.src = photo;
  shot.style.display = 'block';
  video.style.visibility = 'hidden';
  guide.hidden = true;
  snapBtn.hidden = true;
  retakeBtn.hidden = false;
  useBtn.hidden = false;
}

function retake() {
  photo = null;
  shot.style.display = 'none';
  video.style.visibility = 'visible';
  guide.hidden = false;
  snapBtn.hidden = false;
  retakeBtn.hidden = true;
  useBtn.hidden = true;
}

snapBtn.addEventListener('click', snap);
retakeBtn.addEventListener('click', retake);
useBtn.addEventListener('click', () => {
  if (photo) window.tomodachi?.saveFace(photo);
});
