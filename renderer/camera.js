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

function showError(message) {
  errorEl.hidden = false;
  errorEl.textContent = message;
  snapBtn.hidden = true;
}

const PERMISSION_HELP =
  'Allow Electron in System Settings → Privacy & Security → Camera, then quit and reopen Tomodachi.';
if (new URLSearchParams(location.search).get('allowed') === 'false') {
  showError(`macOS hasn't given Tomodachi camera access. ${PERMISSION_HELP}`);
}

navigator.mediaDevices
  .getUserMedia({ video: { width: 640, height: 640, facingMode: 'user' } })
  .then((stream) => {
    video.srcObject = stream;
  })
  .catch((err) => showError(`Couldn't open the camera (${err.name}). ${PERMISSION_HELP}`));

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
