// "Features" in the right-click menu: a switch for each of these, just for you on this device. It's on top of on.js,
// which is for everyone. Features only start with the app, so it starts over when you close the list. (On the phone page
// that would take you out of the group for a moment, so there it waits until the next time you open it.)
const SETTINGS = [
  ['its personality', { unlocks: 'new traits and votes', card: 'personality card', temperament: 'temperament', quirks: 'its own animations', glance: 'photo heads look around', eyes: 'other eyes', topics: 'favorite topics', stickers: 'stickers for words', words: 'save typed words, no name', catchphrases: 'catchphrases', influence: 'friends rub off' }],
  ['by themselves', { thoughts: 'thoughts', smalltalk: 'small talk', pastimes: 'pastimes', music: 'share your music', reading: 'share your book', dreams: 'dreams', squabbles: 'squabbles', band: 'the band', news: 'the dachi news' }],
  ['to do', { snacks: 'food', games: 'games', outfits: 'outfits', shop: 'flower shop', work: 'props and distractions', link: 'shared purse', holidays: 'festive hats' }],
];

features.add('settings', {
  menu(items, asked) {
    const me = features.me();
    if (!me || !upright(me) || (asked && asked !== me)) return items;
    ICONS.features = '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>';
    const at = items.findIndex((item) => item === null);
    return items.toSpliced(at < 0 ? items.length : at, 0, { label: 'Features', icon: 'features', color: 'violet', run: () => setTimeout(() => this.open(me)) });
  },
  // The phone page has no right-click: it's at the bottom of the shop.
  shopFooter(me) {
    if (!features.world.planted) return undefined;
    const button = pictureButton('sliders', 'features');
    button.addEventListener('click', () => this.open(me));
    return button;
  },
  open(me) {
    const off = new Set(features.off);
    const before = [...off].sort().join();
    const phone = Boolean(features.world.planted);
    const bubble = openBubble(me, 'settings-bubble', (el) => {
      el.innerHTML = '<h2>features</h2><div class="settings-groups"></div><p></p>';
      el.querySelector('p').textContent = phone ? 'just for you. it counts the next time you open this page' : 'just for you. your dachi start over when you close this';
      for (const [title, names] of SETTINGS) {
        const group = document.createElement('div');
        group.innerHTML = `<h3>${title}</h3>`;
        for (const [name, label] of Object.entries(names)) {
          if (!FEATURES_ON[name]) continue; // off for everyone
          const needs = { shop: 'outfits', link: 'shop' }[name];
          const row = document.createElement('button');
          row.className = 'switch';
          row.setAttribute('role', 'switch');
          row.setAttribute('aria-checked', String(!off.has(name)));
          row.innerHTML = `<span>${label}</span><i></i>`;
          if (needs) row.title = `needs ${needs === 'shop' ? 'the flower shop' : needs}`;
          row.addEventListener('click', () => {
            if (off.has(name)) off.delete(name);
            else off.add(name);
            row.setAttribute('aria-checked', String(!off.has(name)));
            localStorage.setItem(FEATURES_OFF, JSON.stringify([...off]));
          });
          group.append(row);
        }
        el.querySelector('.settings-groups').append(group);
      }
    });
    if (!bubble) return;
    bubble.closed = () => {
      if ([...off].sort().join() === before) return;
      features.off = off;
      if (phone) return;
      captureMouse(false); // the page that starts doesn't know the mouse was ours
      location.reload();
    };
  },
});

if (typeof module !== 'undefined') module.exports = { SETTINGS };
