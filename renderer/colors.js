// Dachi bodies only come in these colors. One from the palette is kept (you can pick yours by hovering
// over your dachi's body); anything else is replaced by a palette color picked from the name, so every friend
// sees the same color for a person.
const COLORS = { mint: '#b6e3c4', lime: '#e0ee99', lemon: '#fbf39f', peach: '#f6c7a7', pink: '#fbb4c7' };
const PALETTE = Object.values(COLORS);
function bodyColor(name, color) {
  const wanted = String(color || '').toLowerCase();
  if (PALETTE.includes(wanted)) return wanted;
  let hash = 0;
  for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

if (typeof module !== 'undefined') module.exports = { COLORS, PALETTE, bodyColor };
