// Something to wear: on its head, on its nose and around its neck. They unlock like its other traits, with friends'
// votes, and friends see what it's wearing. Drawn on the head, so they go wherever that does.
//
// Units are the body drawing's (guys.js): the head is a circle of 18 around (25, 21).
const line = 'stroke="var(--line)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
const WEAR = {
  hat: {
    cap: ['a cap', `<path d="M8.500 12Q10 1 25 1t16.500 11z" fill="#6cc1ff" ${line}/><path d="M27 12q12-2.500 20 1.500-9 3-20-1.500z" fill="#6cc1ff" ${line}/>`],
    beanie: ['a beanie', `<path d="M8 12Q8-1 25-1t17 13z" fill="#ff8078" ${line}/><path d="M6.500 9.500h37v5h-37z" fill="#ffdcd8" ${line}/><g class="dangle" data-most="1.800"><circle cx="25" cy="-3" r="3.600" fill="#ffdcd8" ${line}/></g>`],
    crown: ['a crown', `<path d="M12 9L10-4l8 6 7-9 7 9 8-6-2 13q-13-4.500-26 0z" fill="#ffd93b" ${line}/>`],
    flower: ['a flower', `<g transform="translate(38 6)"><g fill="#ff9dcb" ${line}><circle cy="-4.500" r="3.400"/><circle cx="4.300" cy="-1.400" r="3.400"/><circle cx="2.700" cy="3.700" r="3.400"/><circle cx="-2.700" cy="3.700" r="3.400"/><circle cx="-4.300" cy="-1.400" r="3.400"/></g><circle r="2.600" fill="#ffd93b"/></g>`],
    leaf: ['a sprout', `<path d="M25 3v-6M25-3q-9 1-10-7 9-1 10 7zM25-3q0-9 9.500-9 0 9-9.500 9z" fill="#74d680" ${line}/>`],
    party: ['a party hat', `<path d="M16 5L26-15 35 5.500q-9-3.500-19-.5z" fill="#c3a0ff" ${line}/><path d="M20-3l11 3.500" stroke="#ffd93b" stroke-width="2.600"/><g class="dangle" data-most="1.800"><circle cx="26" cy="-15.500" r="2.800" fill="#ffd93b" ${line}/></g>`],
  },
  specs: {
    round: ['round glasses', `<g fill="none" ${line}><circle cx="16" cy="22" r="7"/><circle cx="34" cy="22" r="7"/><path d="M23 21q2-1.500 4 0" fill="none"/></g>`],
    shades: ['shades', `<path d="M8 17.500h34M9 17.500h14.500q0 9-7.200 9T9 17.500zM26.500 17.500H41q0 9-7.200 9t-7.300-9z" fill="#363333" ${line}/>`],
    hearts: ['heart glasses', `<g fill="#ff9dcbaa" ${line}><path d="M16 28q-8-5.500-7-9.500 2-3.500 7 0 5-3.500 7 0 1 4-7 9.500zM34 28q-8-5.500-7-9.500 2-3.500 7 0 5-3.500 7 0 1 4-7 9.500z"/></g>`],
  },
  neck: {
    scarf: ['a scarf', `<path d="M13 36.500q12 5 24 0l1 5q-13 5.500-26 0z" fill="#ff8078" ${line}/><path d="M29 41l1 10h6l-1.500-11z" fill="#ff8078" ${line}/>`],
    bow: ['a bow tie', `<path d="M25 41.500l-7.500-4v8zM25 41.500l7.500-4v8z" fill="#ffd93b" ${line}/><circle cx="25" cy="41.500" r="1.800" fill="#ffd93b" ${line}/>`],
    bandana: ['a bandana', `<path d="M13 37q12 4.500 24 0-2 4-6 5l-6 7-6-7q-4-1-6-5z" fill="#6cc1ff" ${line}/>`],
  },
};
const wears = (slot) => Object.entries(WEAR[slot]).map(([id, [label]]) => ({ id, label, pose: { data: { [slot]: id } } }));
const OUTFITS = [
  { slot: 'hat', order: 3.5, ask: (name) => `what does ${name} wear on its head?`, options: wears('hat') },
  { slot: 'specs', order: 7.5, ask: (name) => `what does ${name} wear on its nose?`, options: wears('specs') },
  { slot: 'neck', order: 9.5, ask: (name) => `and around ${name === 'your dachi' ? 'its' : `${name}’s`} neck?`, options: wears('neck') },
];

const outfits = makePicks('outfits', { slots: OUTFITS, pretend: [{ hat: 'beanie' }, { specs: 'round' }, { hat: 'leaf', neck: 'scarf' }, {}] });
features.add('outfits', {
  ...outfits,
  // Whatever its data attributes say, drawn on: wings behind it all, the rest on top. Other features may add things to
  // wear to WEAR: see shop.js.
  dressed(el) {
    const wearing = JSON.stringify(Object.keys(WEAR).map((slot) => el.dataset[slot]));
    if (el.wearing === wearing) return;
    el.wearing = wearing;
    for (const old of el.querySelectorAll('.outfit')) old.remove();
    const draw = (slot) => (Object.hasOwn(WEAR[slot] ?? {}, el.dataset[slot] ?? '') ? WEAR[slot][el.dataset[slot]][1] : '');
    const group = (html, className) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', className);
      g.innerHTML = html;
      return g;
    };
    const head = el.querySelector('.face').parentElement;
    if (draw('wings')) el.querySelector('.pose-body').prepend(group(draw('wings'), 'outfit outfit-wings pose-torso'));
    if (draw('neck')) head.after(group(draw('neck'), 'outfit outfit-neck pose-torso'));
    if (draw('specs') || draw('hat')) head.append(group(draw('specs') + draw('hat'), 'outfit'));
    if (typeof dangle === 'function') dangle(el); // the ball on it, if it has one
  },
  dress(guy) {
    const picks = features.change('outfitsOf', outfits.of(guy), guy); // holidays.js, say
    for (const slot of Object.keys(WEAR)) {
      if (picks[slot]) guy.el.dataset[slot] = picks[slot];
      else delete guy.el.dataset[slot];
    }
    this.dressed(guy.el);
  },
});

if (typeof module !== 'undefined') module.exports = { OUTFITS, WEAR };
