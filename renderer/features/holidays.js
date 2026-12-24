// On a few days a year, everyone without a hat of their own wears a festive one. It needs the outfits feature, and is
// only on your screen: friends' apps know the date themselves.
const HOLIDAY_LINE = 'stroke="var(--line)" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"';
const HOLIDAYS = [
  { from: [12, 24], to: [12, 25], hat: 'santa' },
  { from: [12, 31], to: [12, 31], hat: 'party' },
  { from: [1, 1], to: [1, 1], hat: 'party' },
  { from: [10, 31], to: [10, 31], hat: 'pumpkin' },
];
const HOLIDAY_HATS = {
  santa: ['a santa hat', `<path d="M9 9Q14-13 32-10q9 2 12 12-7-3-9 0 5 3 6 8z" fill="#ff8078" ${HOLIDAY_LINE}/><path d="M7 7.500q18-7 36 0v5.500q-18-6-36 0z" fill="#fff" ${HOLIDAY_LINE}/><circle cx="44.500" cy="4" r="3.600" fill="#fff" ${HOLIDAY_LINE}/>`],
  pumpkin: ['a pumpkin hat', `<path d="M25-7q-1-5 4-7" ${HOLIDAY_LINE} fill="none"/><path d="M8 10Q5-7 18-6q7-3 14 0Q45-7 42 10q-17-6-34 0z" fill="#ffa64d" ${HOLIDAY_LINE}/><path d="M18-6q-4 6-2 12.500M32-6q4 6 2 12.500" ${HOLIDAY_LINE} fill="none"/>`],
};

function hatFor(date) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  return HOLIDAYS.find(({ from, to }) => day >= from[0] * 100 + from[1] && day <= to[0] * 100 + to[1])?.hat ?? null;
}

features.add('holidays', {
  start() {
    if (typeof WEAR !== 'undefined') Object.assign(WEAR.hat, HOLIDAY_HATS);
  },
  outfitsOf(picks) {
    const hat = hatFor(new Date());
    return hat ? { hat, ...picks } : picks;
  },
});

if (typeof module !== 'undefined') module.exports = { hatFor };
