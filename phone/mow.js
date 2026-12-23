// Mows a time into the field: medium green digits, jagged like a row of little mountains. All the peaks point
// up the screen, the way the grass grows.
import { spread } from './timer.js';

const HEIGHT = 112;
const PAD = 4; // px beside the digits
const BASELINE = 104;
const FONT = "700 122px Fredoka, ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";
const PEAK_WIDTH = 8;
const PEAK_HEIGHT = 7;
const BAND = 13; // px between the ridges inside the digits

export function mow(canvas, text) {
  const { middles, width: textWidth } = spread(text);
  const width = textWidth + PAD * 2;
  const sharp = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  canvas.width = width * sharp;
  canvas.height = HEIGHT * sharp;
  canvas.style.width = `${width}px`;

  // First the digits with smooth edges, in level bands of two greens.
  const smooth = document.createElement('canvas');
  [smooth.width, smooth.height] = [canvas.width, canvas.height];
  const flat = smooth.getContext('2d');
  flat.scale(sharp, sharp);
  flat.font = FONT;
  flat.textAlign = 'center';
  flat.fillStyle = '#9ad184';
  [...text].forEach((c, i) => flat.fillText(c, PAD + middles[i], BASELINE));
  flat.globalCompositeOperation = 'source-atop'; // only on the digits
  flat.fillStyle = '#8cc775';
  for (let y = 0; y < HEIGHT; y += BAND * 2) flat.fillRect(0, y, width, BAND);

  // Then copy them over one thin column at a time, each pushed up a bit more until the peak, then a bit
  // less. That turns every level edge into peaks, and leaves the upright sides clean.
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < canvas.width; x++) {
    const across = (x / sharp / PEAK_WIDTH) % 1;
    const up = PEAK_HEIGHT * (1 - Math.abs(across * 2 - 1));
    ctx.drawImage(smooth, x, 0, 1, canvas.height, x, -up * sharp, 1, canvas.height);
  }
}
