// A sticker for a word you typed ("mahjong"), instead of the word. You pick it from a few that KLIPY finds (stickers.js in the main
// folder); friends just see it. Without a KLIPY_KEY in .env there's nothing to pick from and it stays a word, but you still
// see the ones your friends picked.
const STICKER_PLACE = /^https:\/\/static\d?\.klipy\.com\/[\w\-./%?=&~+,:@]{1,400}$/; // the only place one may come from
const STICKERS_MOST = 8; // words with one, kept and shared
const STICKER_WAIT = 500; // ms after you stop typing before it looks

// { word: address }, out of whatever was sent or saved.
function cleanStickers(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return Object.fromEntries(Object.entries(raw).filter(([word, url]) => word && cleanWord(word) === word && typeof url === 'string' && STICKER_PLACE.test(url)).slice(-STICKERS_MOST));
}

features.add('stickers', {
  mine: {},
  who: '', // this computer, to KLIPY: made up, and nothing else knows it

  start() {
    const saved = features.load('stickers');
    this.mine = cleanStickers(saved?.words);
    this.who = typeof saved?.who === 'string' ? saved.who : Math.random().toString(36).slice(2, 14);
    // One that won't load (taken down, or no internet) is the word after all.
    document.addEventListener('error', (e) => {
      if (!e.target.matches?.('img.sticker')) return;
      const word = document.createElement('span');
      word.className = 'topic-word';
      word.textContent = e.target.alt;
      e.target.replaceWith(word);
    }, true);
  },
  keep() {
    features.save('stickers', { words: this.mine, who: this.who });
  },
  share() {
    return Object.keys(this.mine).length ? this.mine : undefined;
  },
  pretend: () => undefined,
  // The one for a word: yours, or whoever's here who picked one. A topic can rub off, and its sticker comes along.
  of(word) {
    if (Object.hasOwn(this.mine, word)) return this.mine[word];
    for (const guy of features.world.guys()) {
      const theirs = cleanStickers(guy.extras?.stickers);
      if (Object.hasOwn(theirs, word)) return theirs[word];
    }
    return '';
  },
  html(word) {
    const url = this.of(word);
    return url ? `<img class="sticker" src="${escapeHtml(url)}" alt="${escapeHtml(word)}" referrerpolicy="no-referrer" draggable="false">` : '';
  },
  // Something that rubbed off from a friend keeps its sticker when they're gone.
  chatted() {
    const me = features.me();
    const words = (features.get('topics')?.list(me) ?? []).filter(isWord).map(wordOf);
    const next = cleanStickers({ ...this.mine, ...Object.fromEntries(words.map((word) => [word, this.of(word)])) });
    if (JSON.stringify(next) === JSON.stringify(this.mine)) return;
    this.mine = next;
    this.keep();
  },

  // Whether there's anywhere to look.
  usable: () => Boolean(window.tomodachi?.findStickers && new URLSearchParams(location.search).get('stickers')),
  // Pick one for a word. done(): it's picked, or it stays a word.
  choose(guy, word, done = () => {}) {
    let looked = 0;
    let waiting = 0;
    const bubble = openBubble(guy, 'sticker-bubble', (el, opened) => {
      if (el.childElementCount) return;
      const box = typeBox(opened, { hint: 'Search KLIPY', most: 40 }, (text) => look(text));
      box.lastChild.replaceWith(asWord());
      el.append(box, Object.assign(document.createElement('div'), { className: 'sticker-grid' }), Object.assign(document.createElement('small'), { textContent: 'Powered by KLIPY' })); // they ask for that
      box.firstChild.value = word;
      box.firstChild.addEventListener('input', () => {
        clearTimeout(waiting);
        waiting = setTimeout(() => look(box.firstChild.value), STICKER_WAIT);
      });
    });
    if (!bubble) return;
    const grid = bubble.el.querySelector('.sticker-grid');
    const finish = (url) => {
      if (url) {
        const { [word]: _, ...rest } = this.mine;
        this.mine = cleanStickers({ ...rest, [word]: url }); // the newest last: it's the oldest that goes
      } else delete this.mine[word];
      this.keep();
      bubble.close();
      done();
      features.world.changed();
    };
    function asWord() {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sticker-word';
      button.title = 'just the word';
      button.setAttribute('aria-label', button.title);
      button.innerHTML = svgIcon(WORD_ICON);
      button.addEventListener('click', () => finish(''));
      return button;
    }
    const look = async (text) => {
      const mine = ++looked;
      bubble.stay();
      grid.innerHTML = '<i></i>'.repeat(STICKERS_MOST);
      grid.className = 'sticker-grid looking';
      const found = await window.tomodachi.findStickers(cleanWord(text) || word, this.who);
      if (mine !== looked || !bubble.el.isConnected) return;
      grid.className = 'sticker-grid';
      grid.replaceChildren();
      for (const { url } of found ?? []) {
        if (!STICKER_PLACE.test(url)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `sticker ${grid.childElementCount + 1} for ${word}`);
        const picture = document.createElement('img');
        Object.assign(picture, { src: url, alt: '', referrerPolicy: 'no-referrer', draggable: false });
        picture.addEventListener('error', () => button.remove());
        button.append(picture);
        button.addEventListener('click', () => finish(url));
        grid.append(button);
      }
      if (!grid.childElementCount) {
        const none = document.createElement('div');
        none.className = 'sticker-none';
        none.title = found ? 'nothing for that' : 'couldn’t look just now';
        none.setAttribute('role', 'status');
        none.setAttribute('aria-label', none.title);
        none.innerHTML = svgIcon(found ? CHAT_ICONS.question : PICTURES.storm);
        grid.append(none);
      }
      bubble.place();
    };
    look(word);
  },
});

if (typeof module !== 'undefined') module.exports = { cleanStickers };
