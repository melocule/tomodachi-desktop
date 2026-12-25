// It reads when you do: in Books or Kindle, it stands there with your book, cover and all. On a reading website it's a
// plain book, or your Kindle book's cover. Friends see it too, and the title when they point at your dachi. Turn this off
// and nobody looks at your books, and it goes back to its laptop.
const TITLE_MOST = 80; // characters
const COVER_LONGEST = 12_000;
const CLOTHS = ['--red', '--blue', '--green', '--violet', '--orange', '--pink']; // for a book with no picture of its cover

function cleanBook(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const text = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, TITLE_MOST).trim() : '');
  // Only ever a picture that came along, never an address to fetch one from.
  const cover = typeof raw.cover === 'string' && raw.cover.length <= COVER_LONGEST && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(raw.cover) ? raw.cover : '';
  return { title: text(raw.title), author: text(raw.author), cover };
}
// The same title always gets the same cloth.
const clothOf = (title) => CLOTHS[[...title].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % CLOTHS.length];

features.add('reading', {
  live: true,
  mine: null,

  start() {
    window.tomodachi?.onReading?.((book) => {
      const next = cleanBook(book);
      if (JSON.stringify(next) === JSON.stringify(this.mine)) return;
      this.mine = next;
      features.world.changed();
    });
    window.tomodachi?.watchReading?.(true);
  },
  share() {
    return this.mine ?? undefined;
  },
  pretend: (before, i) => (i % 4 === 2 ? { title: 'the lighthouse cat', author: 'p. marlowe', cover: '' } : undefined),
  of: (guy) => (guy.npc || !['app', 'web'].includes(guy.activity.kind) ? null : cleanBook(guy.extras?.reading)),
  tag(guy) {
    const book = this.of(guy);
    return book?.title ? `reading ${book.title}${book.author ? ` by ${book.author}` : ''}` : book ? 'reading' : '';
  },

  tick(now, guys) {
    for (const guy of guys) {
      const book = this.of(guy);
      const has = guy.holds.has('reading');
      if (has && (!book || guy.mode !== 'walk' || guy.chat || guy.hidden)) this.stop(guy, now);
      else if (book && has) this.draw(guy, book); // on to the next one, maybe
      else if (book && this.free(guy) && (guy.mode === 'sit' || !guy.el.classList.contains('walk') || clearToStand(guy, guy))) this.begin(guy, book);
    }
  },
  arrived(guy) {
    const book = this.of(guy);
    if (!book || !this.free(guy)) return false;
    this.begin(guy, book);
    return true;
  },
  free: (guy) =>
    ['walk', 'sit'].includes(guy.mode) && !guy.paused && !guy.chat && !guy.errand && !guy.hidden && !guy.activity.done && guy.lift === 0 && !guy.el.matches('.editing, [data-busy]'),
  begin(guy, book) {
    guy.setMode('walk');
    guy.seat = null;
    guy.target = guy.x;
    guy.targetDepth = guy.depth;
    guy.el.classList.remove('walk');
    guy.holds.add('reading');
    guy.el.dataset.reading = '';
    this.draw(guy, book);
    features.tell('happened', 'read', [guy]);
  },
  // Held open in front of it, so it's the outside you see: the front cover, the spine and the back.
  draw(guy, book) {
    const key = JSON.stringify(book);
    let el = guy.el.querySelector('.book');
    if (el?.book === key) return;
    el?.remove();
    el = document.createElement('div');
    el.className = 'book';
    el.book = key;
    el.innerHTML = '<i class="book-pages"></i><i class="book-turning"></i><i class="book-back"></i><i class="book-front"></i><i class="book-spine"></i><i class="book-hand"></i><i class="book-hand"></i>';
    el.style.setProperty('--cloth', `var(${clothOf(book.title)})`);
    const front = el.querySelector('.book-front');
    if (book.cover) {
      el.classList.add('has-cover');
      el.style.setProperty('--cover', `url("${book.cover}")`);
    } else {
      front.textContent = book.title;
      const longest = Math.max(1, ...book.title.split(' ').map((word) => word.length));
      front.style.fontSize = `${Math.min(4.8, 26 / longest).toFixed(2)}px`; // so a word fits
    }
    guy.el.querySelector('.rig').append(el);
  },
  stop(guy, now) {
    guy.el.querySelector('.book')?.remove();
    delete guy.el.dataset.reading;
    guy.holds.delete('reading');
    guy.nextDecision = Math.min(guy.nextDecision, now + 800);
  },
  leaving(guy, now) {
    if (guy.holds.has('reading')) this.stop(guy, now);
  },
  interrupted(guy, now) {
    this.leaving(guy, now);
  },
});

if (typeof module !== 'undefined') module.exports = { cleanBook, clothOf };
