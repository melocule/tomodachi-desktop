// The time of day, the way a lock screen shows it: 9:41 or 21:41, whichever the phone's language uses, and no AM or PM.
export function timeOfDay(date, language) {
  const parts = new Intl.DateTimeFormat(language, { timeStyle: 'short', numberingSystem: 'latn' }).formatToParts(date);
  const part = (type) => parts.find((p) => p.type === type).value;
  return `${part('hour')}:${part('minute')}`;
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
