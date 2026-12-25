// The flower shop. Every flower you plant also puts one in your purse, to spend on hats, ears and wings. Buying
// something doesn't pick any flowers: the field on the phone page stays as you left it, and flowers that wilt there
// don't leave your purse.
//
// A flower is a good day's work: 4 hours of it, breaks aside (what counts as work is up to work.js), and one a day at most. On the phone page that's with the page
// open (phone/garden.js). At a computer your dachi plants one where it stands, and puts it in its purse. With one purse for both,
// it's one a day between them.
// The phone and the computer each have their own purse, until you link them: see link.js.
//
// What you wear goes to friends; what you have in your purse or your closet doesn't. Drawing it is up to outfits.js.
const SHOP_GROW = 4 * 60 * 60_000; // ms at the computer for a flower
const shopDay = () => new Date().toDateString();
const SHOP_PLANT = 7000; // ms it stands there before it's picked
const L = 'stroke="var(--line)" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"';
const twice = (drawing) => `${drawing}<g transform="translate(50 0) scale(-1 1)">${drawing}</g>`;
const wings = (drawing) => `<g class="wing wing-r">${drawing}</g><g transform="translate(50 0) scale(-1 1)"><g class="wing">${drawing}</g></g>`;
// { slot: { id: [label, price, drawing] } }, in the units of outfits.js: the head is a circle of 18 around (25, 21).
const GOODS = {
  hat: {
    catears: ['cat ears', 3, twice(`<path d="M8.500 13L9-3.500 21.500 4.500z" fill="#ffa64d" ${L}/><path d="M11.500 7.500L12 2l4.500 3z" fill="#ff9dcb"/>`)],
    bunnyears: ['bunny ears', 3, twice(`<path d="M15 6Q7-14 13-18q7 0 8 21.500z" fill="#fff" ${L}/><path d="M16 1.500Q12-10 14-13q3 3 4 13.500z" fill="#ff9dcb"/>`)],
    mushroom: ['a mushroom cap', 4, `<path d="M4 12Q5-9 25-9T46 12q-21-8-42 0z" fill="#ff8078" ${L}/><circle cx="25" cy="-2" r="3.600" fill="#fff"/><circle cx="13.500" cy="4" r="2.600" fill="#fff"/><circle cx="37" cy="4" r="2.600" fill="#fff"/>`],
    headphones: ['headphones', 5, `<path d="M6 19Q4-1.500 25-1.500T44 19" fill="none" stroke="var(--line)" stroke-width="6.400"/><path d="M6 19Q4-1.500 25-1.500T44 19" fill="none" stroke="#6cc1ff" stroke-width="2.600"/><rect x="1.500" y="15" width="8" height="14" rx="4" fill="#6cc1ff" ${L}/><rect x="40.500" y="15" width="8" height="14" rx="4" fill="#6cc1ff" ${L}/>`],
    horns: ['little horns', 5, twice(`<path d="M12 8Q5 1 9-6q2 6 11 9.500z" fill="#ff8078" ${L}/>`)],
    strawberry: ['a strawberry hat', 5, `<path d="M6.500 14Q4-9 25-9T43.500 14Q25 3 6.500 14z" fill="#ff8078" ${L}/><path d="M14-6.500q6 1 11-5 5 6 11 5-3 6-7.500 3.500Q25 1.500 21.500-3 17-.5 14-6.500z" fill="#74d680" ${L}/><path d="M14 3.500v.1M20.500 2v.1M29.500 2v.1M36 3.500v.1" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>`],
    frog: ['a frog hood', 6, `<path d="M4 20Q2-3 25-3t21 23q-3-13-21-13T4 20z" fill="#74d680" ${L}/><circle cx="13.500" cy="-3" r="5.500" fill="#74d680" ${L}/><circle cx="36.500" cy="-3" r="5.500" fill="#74d680" ${L}/><path d="M13.500-3v.1M36.500-3v.1" stroke="var(--line)" stroke-width="4.400" stroke-linecap="round"/>`],
    propeller: ['a propeller cap', 6, `<path d="M8 11.500Q9-3 25-3t17 14.500Q25 4 8 11.500z" fill="#6cc1ff" ${L}/><path d="M18 6Q18-2 25-3q7 1 7 9-7-2-14 0z" fill="#ffd93b" ${L}/><path d="M25-3v-6" ${L}/><g class="spinny"><path d="M25-9Q14-15 11-9.500 15-5 25-9zM25-9q11-6 14-.5-4 4.500-14 .5z" fill="#ff8078" ${L}/></g>`],
    halo: ['a halo', 6, `<g class="floaty"><ellipse cx="25" cy="-5" rx="13" ry="4" fill="none" stroke="var(--line)" stroke-width="6.800"/><ellipse cx="25" cy="-5" rx="13" ry="4" fill="none" stroke="#ffd93b" stroke-width="2.800"/></g>`],
    antlers: ['antlers', 7, twice(`<path d="M15 5Q13-5 6-9M12-2.500Q6-1.500 3.500-5M10-6Q12-10 10.500-14" fill="none" stroke="var(--line)" stroke-width="6.600" stroke-linecap="round"/><path d="M15 5Q13-5 6-9M12-2.500Q6-1.500 3.500-5M10-6Q12-10 10.500-14" fill="none" stroke="#c89058" stroke-width="2.600" stroke-linecap="round"/>`)],
    tophat: ['a top hat', 7, `<path d="M14 4L12.500-15q12.500-3.500 25 0L36 4z" fill="#4b4470" ${L}/><path d="M4 7.500Q25-1.500 46 7.500 25 11 4 7.500z" fill="#4b4470" ${L}/><path d="M13.800-.5Q25-4 36.200-.5" fill="none" stroke="#ff8078" stroke-width="3.600"/>`],
    pirate: ['a pirate hat', 8, `<path d="M3 10Q2-2 10-4q5-8 15-8t15 8q8 2 7 14Q25-1 3 10z" fill="#4b4470" ${L}/><circle cx="25" cy="-4.500" r="3.600" fill="#fff"/><path d="M23.500-1.500h3v2.500h-3z" fill="#fff"/><path d="M23.700-4.700v.1M26.300-4.700v.1" stroke="var(--line)" stroke-width="1.800" stroke-linecap="round"/>`],
    wizard: ['a wizard hat', 7, `<path d="M12 6Q21-6 24-20q8 4 5 8 6 8 9 18z" fill="#c3a0ff" ${L}/><path d="M2.500 9.500Q25-2 47.500 9.500 25 16 2.500 9.500z" fill="#c3a0ff" ${L}/><path d="M25-7l1.400 2.900 3.200.4-2.300 2.200.6 3.200-2.900-1.600L22.100.7l.6-3.200-2.300-2.200 3.200-.4z" fill="#ffd93b"/>`],
    tiara: ['a tiara', 8, `<path d="M10.500 10L9 1.500l6.500 3L20-4l5 6 5-6 4.500 8.500 6.500-3L39.500 10Q25 3 10.500 10z" fill="#e3f4ff" ${L}/><circle cx="25" cy="3.500" r="2.300" fill="#ff9dcb" ${L}/><circle cx="16.500" cy="6.300" r="1.300" fill="#6cc1ff"/><circle cx="33.500" cy="6.300" r="1.300" fill="#6cc1ff"/>`],
    unicorn: ['a unicorn horn', 10, `<path d="M20 3Q8-1 7 8q-6 3-3 9-4 5 1 9 5-1 4-7Q11 9 21 6z" fill="#ff9dcb" ${L}/><path d="M18 5Q11 5 10 12" fill="none" stroke="#c3a0ff" stroke-width="2.600" stroke-linecap="round"/><path d="M35.500 9L40-3l5 14z" fill="#fff" ${L}/><path d="M21.500 4.500L28.500-19 32.500 5q-5.500-2.500-11-.5z" fill="#fff3b8" ${L}/><path d="M24-3.500l7-1.500M26-10l4.300-1" stroke="#ffa64d" stroke-width="2" stroke-linecap="round"/>`],
  },
  wings: {
    fairy: ['fairy wings', 8, wings(`<path d="M31 42Q42 15 58 17q6 12-12 23z" fill="#cfeaffdd" ${L}/><path d="M31 45q19-3 23 7-5 8-17 1z" fill="#cfeaffdd" ${L}/><path d="M37 37Q46 25 54 21.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`)],
    leaves: ['leaf wings', 8, wings(`<path d="M31 43Q36 20 60 18q1 21-27 27z" fill="#74d680" ${L}/><path d="M33 43Q44 32 55 23M31 46q17 0 21 10-12 4-19-6z" fill="none" ${L}/><path d="M31 46q17 0 21 10-12 4-19-6z" fill="#b6e88c" ${L}/>`)],
    bee: ['bee wings', 9, wings(`<ellipse cx="46" cy="30" rx="15" ry="8.500" transform="rotate(-38 46 30)" fill="#fff8d8dd" ${L}/><ellipse cx="43" cy="46" rx="10" ry="5.500" transform="rotate(12 43 46)" fill="#fff8d8dd" ${L}/>`)],
    bat: ['bat wings', 10, wings(`<path d="M31 41Q42 23 60 20q-3 10 3 19-8-2-11.500 6-5.500-4.500-10 3-4-4.500-10.500-3z" fill="#9b86dd" ${L}/>`)],
    butterfly: ['butterfly wings', 12, wings(`<path d="M31 42Q41 16 59 19q8 14-10 23z" fill="#ffa64d" ${L}/><path d="M31 45q20-4 22 7-5 11-17 2z" fill="#ff9dcb" ${L}/><circle cx="51.500" cy="27.500" r="3.600" fill="#ffd93b"/><circle cx="45" cy="51" r="2.200" fill="#fff"/>`)],
    dragon: ['dragon wings', 14, wings(`<path d="M31 42Q36 22 47 14l2 5q9-3 14-1-5 4-4 10 4 1 5 5-8-1-10 4 1 4-1 6-5-4-9-2-5-3-13 1z" fill="#ff8078" ${L}/><path d="M34 40Q44 30 48.500 19M36 41q12-6 22-12" fill="none" ${L}/>`)],
    angel: ['angel wings', 15, wings(`<path d="M31 41Q43 19 63 21q2 8-5 11.500 4 5.500-4.500 9 2 5.500-7.500 6.500-7 3-15-2z" fill="#fff" ${L}/><path d="M46 33q6-1 10-4M43 41q5 0 9-2.500" fill="none" ${L}/>`)],
  },
};
const goodOf = (slot, id) => (Object.hasOwn(GOODS, slot) && Object.hasOwn(GOODS[slot], id ?? '') ? GOODS[slot][id] : null);
const priceOf = (slot, id) => goodOf(slot, id)?.[1] ?? Infinity;

// What someone's wearing from here, out of whatever was sent or saved.
function cleanWorn(raw) {
  const worn = {};
  for (const slot of Object.keys(GOODS)) if (typeof raw?.[slot] === 'string' && goodOf(slot, raw[slot])) worn[slot] = raw[slot];
  return worn;
}
// Buy one: a new { purse, owned, worn }, or null if it's too dear or already yours.
function buyGood({ purse, owned, worn }, slot, id) {
  const price = priceOf(slot, id);
  if (price > purse || owned.includes(id)) return null;
  return { purse: purse - price, owned: [...owned, id], worn: { ...worn, [slot]: id } };
}

const flowerSvg = (color) =>
  `<svg class="shop-flower" viewBox="-13 -13 26 26" aria-hidden="true"><g fill="${escapeHtml(color)}" stroke="var(--line)" stroke-width="2.200">${[0, 72, 144, 216, 288].map((turn) => `<circle cy="-6.200" r="4.800" transform="rotate(${turn})"/>`).join('')}</g><circle r="3.400" fill="#f0b03f"/></svg>`;

// Not enough flowers.
function shake(...els) {
  for (const el of els) {
    el.classList.remove('nope');
    void el.offsetWidth; // from the start again
    el.classList.add('nope');
  }
}

features.add('shop', {
  // purse: what was earned here, less what was spent here. Below 0 if you spent flowers from a linked purse.
  // wornAt: when you last changed what it wears. grown: ms toward the next flower, at a computer.
  // day: the last one that brought a flower.
  mine: { purse: 0, owned: [], worn: {}, wornAt: 0, grown: 0, day: '' },
  since: null,

  start() {
    // Things to wear are drawn by outfits.js, which knows its own; these are more of the same.
    if (typeof WEAR !== 'undefined') {
      for (const [slot, goods] of Object.entries(GOODS)) {
        WEAR[slot] ??= {};
        for (const [id, [label, , drawing]] of Object.entries(goods)) WEAR[slot][id] = [label, drawing];
      }
    }
    const saved = features.load('shop');
    const number = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
    const ids = Object.values(GOODS).flatMap((goods) => Object.keys(goods));
    const owned = (Array.isArray(saved?.owned) ? saved.owned : []).filter((id) => ids.includes(id));
    const worn = cleanWorn(saved?.worn);
    for (const [slot, id] of Object.entries(worn)) if (!owned.includes(id)) delete worn[slot];
    // The first time, whatever you've already planted counts. In the demo, enough to try it out.
    const purse = saved ? Math.floor(Number.isFinite(saved.purse) ? saved.purse : 0) : features.world.kept ? number(features.world.planted?.()) : 25;
    this.mine = { purse, owned, worn, wornAt: number(saved?.wornAt), grown: number(saved?.grown), day: typeof saved?.day === 'string' ? saved.day : '' };
    this.addButton();
  },
  keep() {
    features.save('shop', this.mine);
  },
  usable: () => Boolean(features.get('outfits')),
  // What you can spend: this purse, and a linked one's.
  total() {
    return Math.max(0, features.change('purse', this.mine.purse));
  },
  // What the other device needs to know, and what it said.
  ledger() {
    const { purse, owned, worn, wornAt, day } = this.mine;
    return { purse, owned, worn, wornAt, day };
  },
  heard({ owned, worn, wornAt, day }) {
    if (day === shopDay()) this.mine.day = day; // it's had today's flower
    const ids = Object.values(GOODS).flatMap((goods) => Object.keys(goods));
    this.mine.owned = [...new Set([...this.mine.owned, ...owned.filter((id) => ids.includes(id))])];
    const newer = wornAt > this.mine.wornAt;
    if (newer) Object.assign(this.mine, { worn: cleanWorn(worn), wornAt });
    this.keep();
    this.addButton();
    if (newer) features.world.changed();
    if (openedBubble?.el.matches('.shop-bubble')) openedBubble.refresh();
  },

  // ---------- friends ----------
  share() {
    return Object.keys(this.mine.worn).length ? { ...this.mine.worn } : undefined;
  },
  both: (laptop, phone) => laptop ?? phone,
  pretend: (before, i) => [{ wings: 'fairy' }, { hat: 'catears' }, {}, { hat: 'halo', wings: 'angel' }][i % 4],
  of: (guy) => (guy.npc ? {} : cleanWorn(guy.extras?.shop)),
  outfitsOf(picks, guy) {
    return { ...picks, ...this.of(guy) };
  },
  card(rows, guy) {
    const worn = Object.entries(this.of(guy)).map(([slot, id]) => ({ option: { id, label: goodOf(slot, id)[0], pose: { data: { [slot]: id } } } }));
    return [...rows, ...worn];
  },

  // ---------- earning ----------
  earn(n = 1) {
    this.mine.purse += n;
    this.keep();
    this.addButton();
    if (openedBubble?.el.matches('.shop-bubble')) openedBubble.refresh();
  },
  // On the phone page, where phone.js drew the flower.
  planted() {
    if (this.mine.day === shopDay()) return; // the computer's had today's
    this.mine.day = shopDay();
    this.earn();
  },
  tick(now) {
    const me = features.me();
    if (!me || features.world.planted) return; // the phone page grows its own
    const awake = this.counts(me);
    const done = this.mine.day === shopDay();
    if (awake && !done && this.since !== null) this.mine.grown += Math.min(now - this.since, 5000);
    this.since = awake ? now : null;
    if (now - (this.savedAt ?? 0) > 60_000) {
      this.savedAt = now;
      this.keep();
    }
    if (done || this.mine.grown < SHOP_GROW) return;
    this.mine.grown = 0;
    this.mine.day = shopDay();
    this.sprout(me);
  },
  counts({ activity }) {
    const work = features.get('work');
    return work ? work.working(activity) : !['away', 'afk'].includes(activity.kind);
  },
  // It comes up beside your dachi, stands there a moment, and goes in the purse.
  sprout(me) {
    this.earn();
    if (!me || me.hidden || !me.el.parentElement) return;
    const el = document.createElement('div');
    el.className = 'shop-sprout';
    el.innerHTML = `${flowerSvg(me.color)}<i></i>`;
    el.style.left = `${Math.min(me.x + BODY_MIDDLE + 34, window.innerWidth - 30)}px`;
    el.style.bottom = `${GROUND + me.depth}px`;
    el.style.zIndex = String(50000 - Math.round(me.depth));
    me.el.parentElement.append(el);
    setTimeout(() => el.remove(), SHOP_PLANT);
  },

  // How much of a flower there is so far, up to 1: today's is in.
  nextPart() {
    if (this.mine.day === shopDay()) return 1;
    return features.world.planted ? features.world.toward?.() ?? 0 : Math.min(this.mine.grown / SHOP_GROW, 1);
  },
  nextFlower() {
    if (this.mine.day === shopDay()) return 'you got today’s flower. more tomorrow!';
    if (features.ask('slacking')) return 'today’s flower: only work grows it';
    const minutes = Math.ceil(((1 - this.nextPart()) * SHOP_GROW) / 60_000);
    const left = [minutes >= 60 && `${Math.floor(minutes / 60)}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ');
    return `today’s flower: ${left} to go`;
  },

  // ---------- the shop ----------
  menu(items, asked) {
    const me = features.me();
    if (!this.usable() || !me || !upright(me) || (asked && asked !== me)) return items;
    ICONS.shop = '<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-6h6v6"/>';
    const at = items.findIndex((item) => item === null);
    return items.toSpliced(at < 0 ? items.length : at, 0, { label: 'Shop', icon: 'shop', color: 'green', run: () => setTimeout(() => this.open(me)) });
  },
  // The phone page has no right-click, so there it's a button with what's in your purse.
  addButton() {
    const room = document.getElementById('room');
    if (!room || !features.world.planted || !this.usable()) return;
    let button = document.getElementById('shop-button');
    if (!button) {
      button = document.createElement('button');
      button.id = 'shop-button';
      button.addEventListener('click', () => {
        const me = features.me();
        if (me) this.open(me);
      });
      room.append(button);
    }
    button.setAttribute('aria-label', `flower shop: you have ${this.total()}`);
    button.innerHTML = `${flowerSvg('#ff9dcb')}<b>${this.total()}</b>`;
  },
  open(me) {
    let asking = null; // clicked once: click again to buy
    openBubble(me, 'shop-bubble', (el, bubble) => {
      const { owned, worn } = this.mine;
      const purse = this.total();
      el.innerHTML = `<h2><span class="shop-purse">${flowerSvg(me.color)}${purse}</span><span class="shop-next"><i><b></b></i>${flowerSvg(me.color)}</span></h2><div class="shop-goods"></div>`;
      const part = this.nextPart();
      const next = el.querySelector('.shop-next');
      next.title = this.nextFlower();
      next.setAttribute('role', 'img');
      next.setAttribute('aria-label', next.title);
      next.classList.toggle('done', part >= 1);
      next.classList.toggle('waiting', part < 1 && Boolean(features.ask('slacking')));
      next.querySelector('b').style.width = `${Math.round(part * 100)}%`;
      const list = el.querySelector('.shop-goods');
      for (const [slot, goods] of Object.entries(GOODS)) {
        for (const [id, [label, price]] of Object.entries(goods)) {
          const has = owned.includes(id);
          const on = worn[slot] === id;
          const button = document.createElement('button');
          button.className = has ? 'owned' : price > purse ? 'dear' : '';
          button.setAttribute('aria-pressed', String(on));
          button.append(dachiPicture(me.color, { data: { [slot]: id } }));
          const tag = document.createElement('span');
          if (has) tag.innerHTML = svgIcon(on ? PICTURES.check : PICTURES.hanger);
          else tag.innerHTML = `${flowerSvg(me.color)}${price}${asking === id ? svgIcon(PICTURES.check) : ''}`;
          button.classList.toggle('asking', asking === id);
          button.append(tag);
          button.title = `${label}: ${has ? (on ? 'take it off' : 'wear it') : price > purse ? `${price - purse} more to go` : asking === id ? 'click again to buy it' : `${price} flowers`}`;
          button.setAttribute('aria-label', button.title);
          button.addEventListener('click', () => {
            if (has) this.wear(slot, on ? null : id);
            else if (price > purse) return shake(tag, el.querySelector('.shop-purse'));
            else if (asking !== id) asking = id;
            else {
              asking = null;
              this.buy(slot, id);
            }
            const { scrollTop } = list;
            bubble.refresh();
            el.querySelector('.shop-goods').scrollTop = scrollTop;
          });
          list.append(button);
        }
      }
      const footer = document.createElement('div');
      footer.className = 'shop-footer';
      for (const name of features.all.keys()) footer.append(features.try(name, 'shopFooter', [me]) ?? '');
      el.append(footer);
    });
  },
  buy(slot, id) {
    const bought = buyGood({ ...this.mine, purse: this.total() }, slot, id);
    if (!bought) return;
    Object.assign(this.mine, bought, { purse: this.mine.purse - priceOf(slot, id), wornAt: Date.now() });
    this.keep();
    this.addButton();
    features.world.changed();
    features.tell('happened', 'bought', [features.me()], goodOf(slot, id)[0]);
  },
  wear(slot, id) {
    const { [slot]: _, ...rest } = this.mine.worn;
    this.mine.worn = id ? { ...rest, [slot]: id } : rest;
    this.mine.wornAt = Date.now();
    this.keep();
    features.world.changed();
  },
  leaving(guy) {
    if (openedBubble?.guy === guy) openedBubble.close();
  },
});

if (typeof module !== 'undefined') module.exports = { SHOP_GROW, GOODS, buyGood, cleanWorn };
