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
  santa: ['a santa hat', `<path class="dangle-tip" d="M9 8C7-7 15-18.500 28-18.500C45-18.500 56-4 53 12C50 5 46 2 41.500 3C42 5 42 7 41.500 8z" data-pull="M9 8C7-7 15-18.500 28-18.500C45-18.500 ~[56 -4] [53 12]C~[50 5] 46 2 41.500 3C42 5 42 7 41.500 8z" fill="#ff8078" ${HOLIDAY_LINE}/><path d="M41.500 3Q40-4 35-7" fill="none" ${HOLIDAY_LINE}/><g fill="#fff" stroke="var(--line)" stroke-width="4.4"><circle cx="8.5" cy="10" r="4.4"/><circle cx="14.6" cy="7.8" r="4.9"/><circle cx="21.5" cy="6.9" r="5.1"/><circle cx="28.5" cy="6.9" r="5.1"/><circle cx="35.4" cy="7.8" r="4.9"/><circle cx="41.5" cy="10" r="4.4"/></g><g fill="#fff"><circle cx="8.5" cy="10" r="4.4"/><circle cx="14.6" cy="7.8" r="4.9"/><circle cx="21.5" cy="6.9" r="5.1"/><circle cx="28.5" cy="6.9" r="5.1"/><circle cx="35.4" cy="7.8" r="4.9"/><circle cx="41.5" cy="10" r="4.4"/></g><g class="dangle"><g fill="#fff" stroke="var(--line)" stroke-width="4.4"><circle cx="49.7" cy="13.8" r="3.1"/><circle cx="55.1" cy="13.4" r="3.1"/><circle cx="55.6" cy="17.7" r="3.1"/><circle cx="51.5" cy="18.7" r="3.1"/><circle cx="48.9" cy="17.0" r="2.7"/><circle cx="52.5" cy="15.5" r="3"/></g><g fill="#fff"><circle cx="49.7" cy="13.8" r="3.1"/><circle cx="55.1" cy="13.4" r="3.1"/><circle cx="55.6" cy="17.7" r="3.1"/><circle cx="51.5" cy="18.7" r="3.1"/><circle cx="48.9" cy="17.0" r="2.7"/><circle cx="52.5" cy="15.5" r="3"/></g></g>`],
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
