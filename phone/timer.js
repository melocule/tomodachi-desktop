// How long you've been focused: 0:07, 12:34, or 1:02:03 from an hour on.
export function focusTime(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const two = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

// Where each character's middle goes. Every digit gets the same room, so the time doesn't wobble as it
// counts (a 1 is narrower than a 0).
const DIGIT = 71;
const COLON = 30;
export function spread(text) {
  let width = 0;
  const middles = [...text].map((c) => {
    const room = c === ':' ? COLON : DIGIT;
    width += room;
    return width - room / 2;
  });
  return { middles, width };
}
