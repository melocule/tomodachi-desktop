// Mows a time into the field: short grass inside the digits, and the tall grass left standing along their edges.
// Every blade grows up the screen, like the tufts in field.svg.
import { spread } from './timer.js';

const HEIGHT = 112;
const PAD = 12; // px around the digits for the tall grass
const BASELINE = 100;
const FONT = "700 122px Fredoka, ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";
const GAP = 4.5; // px between blades

// Random, but the same time always gets the same grass.
function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function writeText(ctx, text, middles) {
  ctx.font = FONT;
  ctx.textAlign = 'center';
  [...text].forEach((c, i) => ctx.fillText(c, PAD + middles[i], BASELINE));
}

function blade(ctx, x, y, height, lean, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x, y - height * 0.6, x + lean, y - height);
  ctx.stroke();
}

export function mow(canvas, text) {
  const { middles, width: textWidth } = spread(text);
  const width = textWidth + PAD * 2;
  const sharp = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  canvas.width = width * sharp;
  canvas.height = HEIGHT * sharp;
  canvas.style.width = `${width}px`;

  // Where the digits are, to ask point by point.
  const sheet = document.createElement('canvas');
  [sheet.width, sheet.height] = [width, HEIGHT];
  const plan = sheet.getContext('2d');
  writeText(plan, text, middles);
  const { data } = plan.getImageData(0, 0, width, HEIGHT);
  const cut = (x, y) => {
    const [px, py] = [Math.round(x), Math.round(y)];
    return px >= 0 && py >= 0 && px < width && py < HEIGHT && data[(py * width + px) * 4 + 3] > 127;
  };

  // The short grass, in the stripes a mower leaves. The digits go first, and the stripes only on top of them.
  const ctx = canvas.getContext('2d');
  ctx.scale(sharp, sharp);
  ctx.fillStyle = '#a6d991';
  writeText(ctx, text, middles);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#9ad184';
  ctx.rotate(0.35);
  for (let x = 0; x < width * 2; x += 28) ctx.fillRect(x, -width, 14, width * 3);
  ctx.restore();

  // The tall grass stands along the top and bottom of every cut: go down the field column by column, and
  // plant a blade wherever the mowing starts or stops. The ones below a cut stand in front of it.
  ctx.lineCap = 'round';
  const random = seeded(7);
  for (let x = 1; x < width; x += GAP) {
    for (let y = 1; y < HEIGHT; y++) {
      if (cut(x, y) === cut(x, y - 1)) continue;
      blade(ctx, x + random(), y + 1.5, 6 + random() * 3.5, random() * 3 - 1.5, '#7cbd67', 1.8);
    }
  }
}
