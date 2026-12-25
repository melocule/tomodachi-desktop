// Right-click a dachi, "food", and pick something from today's menu. Everyone has their own taste: some things they love, some
// they can't stand. You find out by feeding them, and the menu and the Personality card remember. Feeding your own, with what it
// likes above all, is half of how it levels up (unlocks.js); the other half is winning games.
//
// The menu is a different one each day, the same for everybody, plus whatever you know it loves.
//
// Taste comes from the name, so a friend's dachi likes the same things on everybody's screen without anyone
// having to send a thing.
const SNACKS = {
  riceball: { label: 'rice ball', icon: '<path d="M12 3.500q2 0 3.200 2l5.300 10.300q1.300 4.200-2.700 4.200H6.200q-4 0-2.700-4.200L8.800 5.500q1.200-2 3.200-2z" fill="#fff"/><path d="M8.500 13.500h7V20h-7z" fill="currentColor"/>' },
  boba: { label: 'bubble tea', icon: '<path d="M13 8l2.500-6"/><path d="M5.500 8h13l-1.500 13H7z" fill="#e8c9a0"/><path d="M4.500 8h15"/><path d="M9.500 17.500v.1M12.500 18.500v.1M14.800 16.500v.1M11.500 15v.1" stroke-width="3"/>' },
  ramen: { label: 'noodles', icon: '<path d="M3 11h18q-.5 8.500-7 9h-4q-6.500-.5-7-9z" fill="var(--red)"/><path d="M6 11q1.500-3 3 0 1.500-3 3 0 1.500-3 3 0 1.500-3 3 0" /><path d="M14 8.500L20 2.500M16.500 9l5-5"/>' },
  dumpling: { label: 'dumpling', icon: '<path d="M2.500 17q1-10 9.500-10t9.500 10q-9.500 4-19 0z" fill="#fff"/><path d="M8 8.200l1.500 3.300M12 7v3.800M16 8.200l-1.500 3.300"/>' },
  cake: { label: 'cake', icon: '<path d="M3.500 12L14 6.500q6 0 6.500 5.500z" fill="#fff"/><path d="M3.500 12h17v7.500h-17z" fill="var(--yellow)"/><path d="M3.500 15.700h17" stroke="var(--red)"/><circle cx="14.500" cy="5" r="2" fill="var(--red)"/>' },
  apple: { label: 'apple', icon: '<path d="M12 8q-7-3-8 4 0 6 4.500 8.500 2 .5 3.500-.5 1.500 1 3.500.5Q20 18 20 12q-1-7-8-4z" fill="var(--red)"/><path d="M12 8q0-3 2.500-5"/>' },
  sushi: { label: 'sushi', icon: '<path d="M4 13h16v4q0 3-3 3H7q-3 0-3-3z" fill="#fff"/><path d="M2.500 13q1-6 7-6h6q5 0 6 6z" fill="var(--orange)"/><path d="M8 7.500l-1.500 5M13 7l-1 6M17.500 7.800l-.5 5.200" stroke="#fff"/>' },
  carrot: { label: 'carrot', icon: '<path d="M4 20.500Q6 12 13 8l3 3q-4 7-12 9.500z" fill="var(--orange)"/><path d="M14.500 9.500q-1-5 2-7M14.500 9.500q5 1 7-2M14.500 9.500l5.500-5.500" stroke="var(--line)"/>' },
  pizza: { label: 'pizza', icon: '<path d="M3 6.500q9-5 18 0L12 21.500z" fill="var(--yellow)"/><path d="M3 6.500q9-5 18 0"  stroke-width="3.500"/><path d="M10 10.500v.1M14 11.500v.1M11.800 15.500v.1" stroke="var(--red)" stroke-width="3.600"/>' },
  icecream: { label: 'ice cream', icon: '<path d="M7 11.500h10L12 22z" fill="var(--orange)"/><path d="M5.500 11.500q0-8.500 6.500-8.500t6.500 8.500z" fill="var(--pink)"/>' },
  cheese: { label: 'cheese', icon: '<path d="M2.500 13L15 5q6.500 1.500 6.500 8z" fill="var(--yellow)"/><path d="M2.500 13h19v6.500h-19z" fill="var(--yellow)"/><path d="M8 16.300v.1M14.500 15.800v.1" stroke-width="3.400"/>' },
  broccoli: { label: 'broccoli', icon: '<path d="M10 13h4l1.500 8h-7z" fill="#cfeaa8"/><path d="M6 14q-4-1-2.500-5 1-2 3-1.500Q7.500 3 12 3t5.500 4.500q2-.5 3 1.500 1.500 4-2.500 5z" fill="var(--green)"/>' },
  // Newer ones. Each batch has its own loves and hates (tasteOf), so nobody's taste changes when more are added.
  taiyaki: { label: 'fish pastry', icon: '<path d="M2.500 7l5 3.500Q12 6 17 7.500q4.500 1.500 4.500 4.500t-4.500 4.500q-5 1.500-9.500-3L2.500 17q1.500-5 0-10z" fill="#e0a35c"/><path d="M17.500 10.800v.1M11 9.500q2 2.500 0 5M14 9q2 3 0 6"/>' },
  pancakes: { label: 'pancakes', icon: '<path d="M3 17q0-3 9-3t9 3-9 3-9-3z" fill="#e0a35c"/><path d="M3 13.500q0-3 9-3t9 3-9 3-9-3z" fill="#e0a35c"/><path d="M3 10q0-3 9-3t9 3-9 3-9-3z" fill="#f3c98b"/><path d="M9.500 8.500h5v3h-5z" fill="var(--yellow)"/>' },
  taco: { label: 'taco', icon: '<path d="M4 13q1-5 4-5.500Q9 4 12 5q3-1.500 4.500 2Q20 8 20 13z" fill="var(--green)"/><path d="M2.500 18.500q0-9 9.500-9t9.500 9z" fill="var(--yellow)"/><path d="M8 14.500v.1M13 13.500v.1M16.500 16v.1" stroke-width="2.600"/>' },
  strawberry: { label: 'strawberry', icon: '<path d="M12 21.500Q3 15.500 4.500 9.500 6 6 12 7.500 18 6 19.500 9.500 21 15.500 12 21.500z" fill="var(--red)"/><path d="M7 7.500q3 .5 5-4.500 2 5 5 4.500-2 3-5 1.500-3 1.500-5-1.500z" fill="var(--green)"/><path d="M9 12.500v.1M15 12.500v.1M12 16v.1" stroke="#fff"/>' },
  fries: { label: 'fries', icon: '<path d="M6.500 12V5h3v-2h3.500v2h3v-1h2v8z" fill="var(--yellow)"/><path d="M9.500 5v6M13 5v6M16 5v6"/><path d="M4.500 10.500q7.500 4 15 0L18 21H6z" fill="var(--red)"/>' },
  curry: { label: 'curry', icon: '<path d="M2 13h20q-1 7.500-7 7.500H9q-6 0-7-7.500z" fill="#fff"/><path d="M12 13q-1-6 4-6t5 6z" fill="#c07a3a"/><path d="M3 13q.5-5 5-5t4.500 5z" fill="#fff"/><path d="M16 10v.1M18.500 11v.1" stroke="var(--orange)" stroke-width="3"/>' },
  donut: { label: 'donut', icon: '<circle cx="12" cy="12" r="9" fill="#e0a35c"/><path d="M12 4.500q7 0 7.500 7 0 3-2 2.500t-2.500 2-3 1.500-3-1-3-1.500-1.500-3.500q0-7 7.500-7z" fill="var(--pink)"/><circle cx="12" cy="11.500" r="2.500" fill="#fffdf6"/>' },
  egg: { label: 'fried egg', icon: '<path d="M8 4.500q4-2.500 7.500.5 1.500 1.500 4 2.500 3 2.500 1 6.500-1.500 2-2 4-2.500 4-7 2-3-1.500-5.500-1Q1.500 17 3 12.500 4.500 11 4.500 9q0-3 3.500-4.500z" fill="#fff"/><circle cx="12" cy="12" r="3.800" fill="var(--yellow)"/>' },
  watermelon: { label: 'watermelon', icon: '<path d="M2 9q10 6 20 0-1.500 11-10 11T2 9z" fill="var(--green)"/><path d="M5 10q7 3 14 0-1.500 7-7 7t-7-7z" fill="var(--red)" stroke="none"/><path d="M9.500 13.300v.1M14.500 13.300v.1M12 15v.1"/>' },
  mochi: { label: 'mochi on a stick', icon: '<path d="M4 20.500L20.500 4"/><circle cx="8" cy="16.500" r="3.600" fill="var(--green)"/><circle cx="12.500" cy="12" r="3.600" fill="#fff"/><circle cx="17" cy="7.500" r="3.600" fill="var(--pink)"/>' },
  burger: { label: 'burger', icon: '<path d="M3.500 10q0-6.500 8.500-6.500t8.500 6.500z" fill="#e0a35c"/><path d="M3 13q2.500 2.500 4.500 0 2.500 2.500 4.500 0 2.500 2.500 4.500 0 2.500 2.500 4.500 0V10.500H3z" fill="var(--green)"/><path d="M4 15h16v2q0 3-3 3H7q-3 0-3-3z" fill="#e0a35c"/>' },
  soup: { label: 'miso soup', icon: '<path d="M3 11.500h18q-.5 8-6 8.500v1H9v-1q-5.500-.5-6-8.500z" fill="var(--line)"/><path d="M4.500 11.500q7.500 3.500 15 0" stroke="#e8c9a0" stroke-width="2.600"/><path d="M9 8q-1.500-2 0-4M13 8q-1.500-2 0-4"/>' },
  chocolate: { label: 'chocolate', icon: '<path d="M5 3h14v18H5z" fill="#8a5a3c"/><path d="M12 3v11M5 8.500h14"/><path d="M5 13l3.500 2 3.500-2 3.500 2 3.500-2v8H5z" fill="var(--violet)"/>' },
  corn: { label: 'corn', icon: '<path d="M12 2.500q5 2.500 4.500 10T12 20q-4 0-4.500-7.500T12 2.500z" fill="var(--yellow)"/><path d="M12 3v14M8 8h8M7.800 12h8.500"/><path d="M12 21.500q-7-1-7.500-10Q10 13 12 21.500zM12 21.500q7-1 7.500-10Q14 13 12 21.500z" fill="var(--green)"/>' },
  shrimp: { label: 'fried shrimp', icon: '<path d="M18.500 6q3 3 0 8-4 6-12.500 6.500-3-2-1-4Q11 15 12 10.500 13.500 5.500 18.500 6z" fill="#f0b860"/><path d="M18.500 6l-1-3.500M18.500 6l3-2.500" stroke="var(--red)"/><path d="M9 17v.1M13 14.500v.1M15.500 10v.1"/>' },
  olives: { label: 'olives', icon: '<ellipse cx="8" cy="14" rx="5" ry="6" fill="var(--green)"/><ellipse cx="16.500" cy="13" rx="4.500" ry="5.500" fill="var(--violet)"/><circle cx="8" cy="10.800" r="1.400" fill="var(--red)"/><circle cx="16.500" cy="10" r="1.300" fill="var(--red)"/>' },
};
const SNACK_FIRST = 12; // how many were in the first batch
const SNACK_MENU = 9; // new ones a day
const SNACK_FULL = 5; // in its tummy, and it's had enough
const SNACK_DIGEST = 25 * 60_000; // ms for each to go down
const HUNGRY_ASK = [12 * 60_000, 25 * 60_000]; // with nothing in it, your own dachi asks for food this often
const SNACK_EAT = 2600; // ms
const SNACK_SHOW = 2200; // and what it thinks of it
const TASTES = { love: { say: ['heart', 'sparkle'], note: 'loves it' }, like: { say: ['happy'], note: 'likes it' }, meh: { say: ['dots'], note: 'it’s all right' }, yuck: { say: ['tired'], note: 'can’t stand it' } };

// Out of the first batch, everyone loves 2 things, likes 5, thinks 3 are all right, and can't stand 2; and much the same share of
// the rest.
function tasteOf(name, snack) {
  const rank = (id) => {
    let hash = 7;
    for (const ch of `${String(name).toLowerCase()}/${id}`) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619) >>> 0;
    return Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;
  };
  const all = Object.keys(SNACKS);
  const first = all.indexOf(snack) < SNACK_FIRST;
  const batch = first ? all.slice(0, SNACK_FIRST) : all.slice(SNACK_FIRST);
  const [love, like, meh] = first ? [2, 7, 10] : [3, 10, 13];
  const at = batch.sort((a, b) => rank(a) - rank(b)).indexOf(snack);
  return at < love ? 'love' : at < like ? 'like' : at < meh ? 'meh' : 'yuck';
}
// What there is to eat on a day (a Date), and then its favorites that aren't on it.
function menuFor(date, loves = []) {
  const all = Object.keys(SNACKS);
  let seed = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0; // mulberry32
    let mix = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mix = (mix + Math.imul(mix ^ (mix >>> 7), 61 | mix)) ^ mix;
    return (mix ^ (mix >>> 14)) >>> 0;
  };
  const today = all.map((id) => [random(), id]).sort(([a], [b]) => a - b).slice(0, SNACK_MENU).map(([, id]) => id);
  return [...today, ...loves.filter((id) => !today.includes(id))];
}
// How much is in its tummy, from when it ate: one goes down at a time, in turn.
function tummy(times, now) {
  let empty = -Infinity; // when it will be
  for (const at of [...times].sort((a, b) => a - b)) empty = Math.max(empty, at) + SNACK_DIGEST;
  return Math.max(0, Math.ceil((empty - now) / SNACK_DIGEST));
}

features.add('snacks', {
  tried: {}, // name -> [snacks]: only on this computer
  eaten: new Map(), // id -> when, lately
  eating: new Set(),
  ask: 0, // when your own will next say it's hungry

  start() {
    const saved = features.load('snacks');
    for (const [name, list] of Object.entries(saved && typeof saved === 'object' ? saved : {})) {
      if (Array.isArray(list)) this.tried[name] = list.filter((id) => Object.hasOwn(SNACKS, id));
    }
  },
  can(guy) {
    return upright(guy) && !this.eating.has(guy) && !guy.errand && !guy.el.dataset.busy && !guy.activity.done && ['walk', 'sit'].includes(guy.mode);
  },
  menu(items, asked) {
    const guy = asked ?? null;
    if (!guy || !this.can(guy)) return items;
    ICONS.snack = '<path d="M4 9h16q0 9-8 11Q4 18 4 9zM8 9q0-5 4-5t4 5"/>';
    const at = items.findIndex((item) => item === null);
    return items.toSpliced(at < 0 ? items.length : at, 0, { tile: true, label: 'Food', icon: 'snack', color: 'orange', run: () => setTimeout(() => this.open(guy)) });
  },
  full(guy) {
    return tummy(this.eaten.get(guy.id) ?? [], Date.now());
  },
  open(guy) {
    openBubble(guy, 'snack-tray', (el, bubble) => {
      const tried = this.tried[guy.name] ?? [];
      const full = this.full(guy);
      el.innerHTML = '<h2></h2><div class="snack-menu"></div><div class="snack-tummy"></div><p></p>';
      const who = guy.id === features.world.self ? 'your dachi' : guy.name;
      el.querySelector('h2').textContent = `what’s for ${who}?`;
      for (const id of menuFor(new Date(), tried.filter((one) => tasteOf(guy.name, one) === 'love'))) {
        const button = document.createElement('button');
        const taste = tried.includes(id) ? tasteOf(guy.name, id) : null;
        button.title = `${SNACKS[id].label}${taste ? `: ${TASTES[taste].note}` : ''}`;
        button.setAttribute('aria-label', button.title);
        button.disabled = full >= SNACK_FULL;
        button.innerHTML = `${svgIcon(SNACKS[id].icon)}<span>${SNACKS[id].label}</span>${taste ? `<i>${chatPicture(TASTES[taste].say[0])}</i>` : ''}`;
        button.addEventListener('click', () => {
          bubble.close();
          this.give(guy, id);
        });
        el.querySelector('.snack-menu').append(button);
      }
      el.querySelector('.snack-tummy').innerHTML = Array.from({ length: SNACK_FULL }, (_, i) => `<b class="${i < full ? 'eaten' : ''}"></b>`).join('');
      el.querySelector('p').textContent = full >= SNACK_FULL ? `${who} is full. try again in a bit` : full ? 'a new menu every day' : `${who} is hungry`;
    });
  },
  // Your own, with an empty tummy, asks now and then.
  tick(now) {
    const me = features.me();
    if (!me || features.world.follows()) return;
    const again = () => (this.ask = now + HUNGRY_ASK[0] + Math.random() * (HUNGRY_ASK[1] - HUNGRY_ASK[0]));
    if (!this.ask) again();
    if (now < this.ask) return;
    again();
    if (this.full(me) || !this.can(me) || me.paused || me.chat || ['away', 'afk', 'meeting', 'incognito'].includes(me.activity.kind)) return;
    this.say(me, ['riceball', 'question'], SNACK_SHOW * 2);
  },
  // The phone page has no right-click: it's at the bottom of the shop.
  shopFooter(me) {
    if (!features.world.planted || features.world.follows()) return undefined;
    const button = document.createElement('button');
    button.textContent = 'food';
    button.addEventListener('click', () => this.open(me));
    return button;
  },
  say(guy, pictures, ms) {
    guy.el.querySelector('.snack-say')?.remove();
    const el = document.createElement('div');
    el.className = 'say snack-say';
    el.innerHTML = pictures.map(chatPicture).join('');
    guy.el.append(el);
    setTimeout(() => el.remove(), ms);
  },
  give(guy, id) {
    if (!this.can(guy)) return;
    const now = Date.now();
    const lately = (this.eaten.get(guy.id) ?? []).filter((at) => now - at < SNACK_FULL * SNACK_DIGEST);
    if (tummy(lately, now) >= SNACK_FULL) return this.say(guy, ['oops'], SNACK_SHOW); // it couldn't possibly
    this.eaten.set(guy.id, [...lately, now]);
    this.eating.add(guy);
    const seated = guy.mode === 'sit';
    features.tell('interrupted', guy, performance.now()); // no humming with its mouth full
    if (!seated) guy.holds.add('snack');
    const food = document.createElement('div');
    food.className = 'snack-food';
    food.innerHTML = svgIcon(SNACKS[id].icon);
    guy.el.querySelector('.rig').append(food);
    setTimeout(() => {
      food.remove();
      this.eating.delete(guy);
      guy.holds.delete('snack');
      if (!guy.el.isConnected || !upright(guy)) return; // off to something else meanwhile
      const taste = tasteOf(guy.name, id);
      this.say(guy, TASTES[taste].say, SNACK_SHOW);
      if (taste === 'love') {
        guy.el.classList.add('glee');
        setTimeout(() => !guy.chat && guy.el.classList.remove('glee'), 1400);
      }
      this.tried[guy.name] = [...new Set([...(this.tried[guy.name] ?? []), id])];
      features.save('snacks', this.tried);
      features.tell('fed', guy, taste);
      if (taste === 'love' || taste === 'yuck') features.tell('happened', taste, [guy], SNACKS[id].label);
    }, SNACK_EAT);
  },
  // The strong feelings you've found out about.
  card(rows, guy) {
    const found = (this.tried[guy.name] ?? []).map((id) => [id, tasteOf(guy.name, id)]).filter(([, taste]) => taste === 'love' || taste === 'yuck');
    return [...rows, ...found.map(([id, taste]) => ({ option: { ...SNACKS[id], id }, note: TASTES[taste].note }))];
  },
});

if (typeof module !== 'undefined') module.exports = { SNACKS, SNACK_FIRST, SNACK_FULL, SNACK_DIGEST, tasteOf, menuFor, tummy };
