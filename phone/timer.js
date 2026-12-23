// How long you've been focused, in hours and minutes like a lock screen's clock: 0:07, 1:02, 12:34.
export function focusTime(ms) {
  const minutes = Math.max(0, Math.floor(ms / 60_000));
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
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
