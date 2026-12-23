// Mows a time into the field. The digits are short grass, flat and striped the way a mower leaves it, and lower
// than the field around them. So at the top of each cut you see the side of the tall grass behind it, and
// at the bottom the tips of the tall grass in front stick up over it.
import { spread } from './timer.js';

const HEIGHT = 112;
const PAD = 4; // px beside the digits
const BASELINE = 100;
const FONT = "700 122px Fredoka, ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";
const DEEP = 6; // px of the tall grass's side that shows
const STRIPE = 15;
const TIP_WIDTH = 6;
const TIP_HEIGHT = 5;

export function mow(canvas, text) {
  const { middles, width: textWidth } = spread(text);
  const width = textWidth + PAD * 2;
  const sharp = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  const layer = (made = document.createElement('canvas')) => {
    [made.width, made.height] = [width * sharp, HEIGHT * sharp];
    const ctx = made.getContext('2d');
    ctx.scale(sharp, sharp);
    return ctx;
  };
  const write = (ctx, color, down = 0) => {
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    [...text].forEach((c, i) => ctx.fillText(c, PAD + middles[i], BASELINE + down));
  };
  const stack = (ctx, other, how) => {
    ctx.save();
    ctx.resetTransform();
    ctx.globalCompositeOperation = how;
    ctx.drawImage(other.canvas, 0, 0);
    ctx.restore();
  };

  // The short grass, in stripes.
  const lawn = layer();
  write(lawn, '#b4e08f', DEEP);
  lawn.globalCompositeOperation = 'source-atop'; // only on the digits
  lawn.fillStyle = '#9fd47c';
  lawn.rotate(0.3);
  for (let x = 0; x < width * 2; x += STRIPE * 2) lawn.fillRect(x, -width, STRIPE, width * 3);

  // The digits again, each thin column pushed up by as much as the tips in front of it cover.
  const plain = layer();
  write(plain, '#000');
  const uncovered = layer();
  uncovered.resetTransform();
  for (let x = 0; x < plain.canvas.width; x++) {
    const across = (x / sharp / TIP_WIDTH) % 1;
    const up = TIP_HEIGHT * (1 - Math.abs(across * 2 - 1));
    uncovered.drawImage(plain.canvas, x, 0, 1, plain.canvas.height, x, -up * sharp, 1, plain.canvas.height);
  }

  canvas.style.width = `${width}px`;
  const ctx = layer(canvas);
  write(ctx, '#6fae5c'); // the side of the tall grass, in shade
  stack(ctx, lawn, 'source-atop');
  stack(ctx, uncovered, 'destination-in');
}
