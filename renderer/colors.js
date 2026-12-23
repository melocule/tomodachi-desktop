// Dachi bodies come in these colors, or any you mix yourself (hover over your dachi's body: look.js).
// Someone who hasn't picked gets a palette color from their name, so every friend sees the same one.
const COLORS = { mint: '#b6e3c4', lime: '#e0ee99', lemon: '#fbf39f', peach: '#f6c7a7', pink: '#fbb4c7' };
const PALETTE = Object.values(COLORS);

// A hex code as people write or paste it (#FCBA03, fcba03, #fb0) as #rrggbb, or '' if it isn't one.
function parseHex(text) {
  const digits = /^\s*#?([0-9a-f]{3}|[0-9a-f]{6})\s*$/i.exec(typeof text === 'string' ? text : '')?.[1].toLowerCase();
  if (!digits) return '';
  return `#${digits.length === 3 ? digits.replace(/./g, '$&$&') : digits}`;
}

// `custom` is a color someone mixed. It's sent next to `color`, not as it, because older versions of the
// app only know the palette: they show `color`, the nearest one.
function bodyColor(name, color, custom) {
  const mixed = parseHex(custom);
  if (mixed) return mixed;
  const wanted = String(color || '').toLowerCase();
  if (PALETTE.includes(wanted)) return wanted;
  let hash = 0;
  for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

const channels = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
function nearestPalette(hex) {
  const mine = channels(hex);
  const far = (color) => Math.hypot(...channels(color).map((c, i) => c - mine[i]));
  return PALETTE.reduce((best, color) => (far(color) < far(best) ? color : best));
}
// A picked color as the two that are sent: { color, custom }.
const pickedColor = (hex) => (PALETTE.includes(hex) ? { color: hex, custom: '' } : { color: nearestPalette(hex), custom: hex });
// Too dark to read the line color on.
const isDark = (hex) => {
  const [r, g, b] = channels(hex);
  return 0.3 * r + 0.59 * g + 0.11 * b < 115;
};

if (typeof module !== 'undefined') module.exports = { COLORS, PALETTE, bodyColor, parseHex, pickedColor, isDark };
