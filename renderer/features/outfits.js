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
    beret: ['a beret', `<path d="M7 8.500Q3 2 14-3.500 27-9 40-1.500 48 5 41 8.500 25 1.500 7 8.500z" fill="#ff8078" ${line}/><path d="M23-6.500q0-3 2.500-4.500" fill="none" ${line}/>`],
    bucket: ['a bucket hat', `<path d="M12 7L15.500-6.500q9.500-3 19 0L38 7q-13-4-26 0z" fill="#ffd93b" ${line}/><path d="M4 13q3-8 21-8t21 8q-21-7-42 0z" fill="#ffd93b" ${line}/>`],
    chef: ['a chef hat', `<path d="M12.500 3Q3-1 9-8q5-4 8-1 2-7 8.500-7T34-9q4-3 8 1 6 7-4.500 11z" fill="#fff" ${line}/><path d="M12 2.500q13-4.500 26 0l.5 6q-13.500-4.500-27 0z" fill="#fff" ${line}/>`],
    straw: ['a straw hat', `<path d="M13 5Q14-8 25-8T37 5z" fill="#f3d58b" ${line}/><path d="M1.500 9.500Q8 1 25 1t23.500 8.500Q25 3 1.500 9.500z" fill="#f3d58b" ${line}/><path d="M13.500 1.500Q25-2 36.500 1.500" fill="none" stroke="#ff8078" stroke-width="3.400"/>`],
    party: ['a party hat', `<path d="M16 5L26-15 35 5.500q-9-3.500-19-.5z" fill="#c3a0ff" ${line}/><path d="M20-3l11 3.500" stroke="#ffd93b" stroke-width="2.600"/><g class="dangle" data-most="1.800"><circle cx="26" cy="-15.500" r="2.800" fill="#ffd93b" ${line}/></g>`],
  },
  specs: {
    round: ['round glasses', `<g fill="none" ${line}><circle cx="16" cy="22" r="7"/><circle cx="34" cy="22" r="7"/><path d="M23 21q2-1.500 4 0" fill="none"/></g>`],
    shades: ['shades', `<path d="M8 17.500h34M9 17.500h14.500q0 9-7.200 9T9 17.500zM26.500 17.500H41q0 9-7.200 9t-7.300-9z" fill="#363333" ${line}/>`],
    stars: ['star glasses', `<g fill="#ffd93bcc" ${line}><path d="M16 13.500l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8zM34 13.500l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/></g>`],
    monocle: ['a monocle', `<circle cx="34" cy="22" r="7.500" fill="#cfeaff66" ${line}/><path d="M41 25q3.500 6-1 13" fill="none" ${line}/>`],
    patch: ['an eye patch', `<path d="M8.500 13.500L42 27" fill="none" ${line}/><path d="M27 17.500q7-2.500 14 1.500 0 9-7 9t-7-10.500z" fill="#363333" ${line}/>`],
    hearts: ['heart glasses', `<g fill="#ff9dcbaa" ${line}><path d="M16 28q-8-5.500-7-9.500 2-3.500 7 0 5-3.500 7 0 1 4-7 9.500zM34 28q-8-5.500-7-9.500 2-3.500 7 0 5-3.500 7 0 1 4-7 9.500z"/></g>`],
  },
  neck: {
    scarf: ['a scarf', `<path d="M13 36.500q12 5 24 0l1 5q-13 5.500-26 0z" fill="#ff8078" ${line}/><path d="M29 41l1 10h6l-1.500-11z" fill="#ff8078" ${line}/>`],
    bow: ['a bow tie', `<path d="M25 41.500l-7.500-4v8zM25 41.500l7.500-4v8z" fill="#ffd93b" ${line}/><circle cx="25" cy="41.500" r="1.800" fill="#ffd93b" ${line}/>`],
    pearls: ['pearls', `<g fill="#fff" ${line}><circle cx="14.500" cy="38" r="2.300"/><circle cx="18.500" cy="40.500" r="2.500"/><circle cx="25" cy="41.800" r="2.800"/><circle cx="31.500" cy="40.500" r="2.500"/><circle cx="35.500" cy="38" r="2.300"/></g>`],
    lei: ['a flower chain', `<g ${line}><circle cx="14" cy="38" r="3.400" fill="#ff9dcb"/><circle cx="19" cy="41" r="3.400" fill="#ffd93b"/><circle cx="25" cy="42.500" r="3.400" fill="#ff8078"/><circle cx="31" cy="41" r="3.400" fill="#c3a0ff"/><circle cx="36" cy="38" r="3.400" fill="#6cc1ff"/></g>`],
    tie: ['a tie', `<path d="M22 38.500h6l-1.500 4h-3z" fill="#6cc1ff" ${line}/><path d="M23.500 42.500h3l3 11.500-4.500 4-4.500-4z" fill="#6cc1ff" ${line}/>`],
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
