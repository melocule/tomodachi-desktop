// Right-click a dachi, "give a snack", and pick one from the tray. Everyone has their own taste: some things they
// love, some they can't stand. You find out by feeding them, and the Personality card remembers.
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
};
const SNACK_TRAY = 4; // on it at a time
const SNACK_FULL = 3; // in an hour, and it's had enough
const SNACK_HOUR = 3_600_000;
const SNACK_EAT = 2600; // ms
const SNACK_SHOW = 2200; // and what it thinks of it
const TASTES = { love: { say: ['heart', 'sparkle'], note: 'loves it' }, like: { say: ['happy'], note: 'likes it' }, meh: { say: ['dots'], note: 'it’s all right' }, yuck: { say: ['tired'], note: 'can’t stand it' } };

// Everyone loves 2 things, likes 5, thinks 3 are all right, and can't stand 2.
function tasteOf(name, snack) {
  const rank = (id) => {
    let hash = 7;
    for (const ch of `${String(name).toLowerCase()}/${id}`) hash = Math.imul(hash ^ ch.codePointAt(0), 16777619) >>> 0;
    return Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;
  };
  const at = Object.keys(SNACKS).sort((a, b) => rank(a) - rank(b)).indexOf(snack);
  return at < 2 ? 'love' : at < 7 ? 'like' : at < 10 ? 'meh' : 'yuck';
}
// What's on the tray: one it hasn't tried first, if there is one.
function trayFor(tried, random = Math.random) {
  const shuffled = Object.keys(SNACKS).map((id) => [random(), id]).sort(([a], [b]) => a - b).map(([, id]) => id);
  const fresh = shuffled.find((id) => !tried.includes(id));
  return [...new Set([fresh, ...shuffled].filter(Boolean))].slice(0, SNACK_TRAY);
}

features.add('snacks', {
  tried: {}, // name -> [snacks]: only on this computer
  eaten: new Map(), // id -> when, lately
  eating: new Set(),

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
    return items.toSpliced(at < 0 ? items.length : at, 0, { label: 'Give a snack', icon: 'snack', color: 'orange', run: () => setTimeout(() => this.open(guy)) });
  },
  open(guy) {
    const tray = trayFor(this.tried[guy.name] ?? []);
    openBubble(guy, 'snack-tray', (el, bubble) => {
      el.innerHTML = '<div></div>';
      for (const id of tray) {
        const button = document.createElement('button');
        button.title = SNACKS[id].label;
        button.setAttribute('aria-label', SNACKS[id].label);
        button.innerHTML = svgIcon(SNACKS[id].icon);
        button.addEventListener('click', () => {
          bubble.close();
          this.give(guy, id);
        });
        el.firstChild.append(button);
      }
    });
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
    const lately = (this.eaten.get(guy.id) ?? []).filter((at) => now - at < SNACK_HOUR);
    if (lately.length >= SNACK_FULL) return this.say(guy, ['oops'], SNACK_SHOW); // it couldn't possibly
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
      features.tell('fed', guy);
      if (taste === 'love' || taste === 'yuck') features.tell('happened', taste, [guy], SNACKS[id].label);
    }, SNACK_EAT);
  },
  // The strong feelings you've found out about.
  card(rows, guy) {
    const found = (this.tried[guy.name] ?? []).map((id) => [id, tasteOf(guy.name, id)]).filter(([, taste]) => taste === 'love' || taste === 'yuck');
    return [...rows, ...found.map(([id, taste]) => ({ option: { ...SNACKS[id], id }, note: TASTES[taste].note }))];
  },
});

if (typeof module !== 'undefined') module.exports = { SNACKS, tasteOf, trayFor };
