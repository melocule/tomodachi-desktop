// What you're reading, for features/reading.js: the book that's open in Apple's Books or in Kindle, with its cover.
//
// Books and Kindle each keep a list of your books on this computer. The one you opened last is the one you're reading. The
// first time, macOS may ask "allow Dachi Desktop to access data from other apps?". Only the title, the author and a small
// picture of the cover go to friends. On reading websites, friends only see that you're reading, not what.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFile } = require('node:child_process');

const READER_HOSTS = [
  /^read\.amazon\./, /(^|\.)libbyapp\.com$/, /(^|\.)archiveofourown\.org$/, /(^|\.)wattpad\.com$/, /(^|\.)royalroad\.com$/, /(^|\.)webtoons\.com$/,
  /(^|\.)webnovel\.com$/, /(^|\.)mangadex\.org$/, /^mangaplus\.shueisha\.co\.jp$/, /(^|\.)everand\.com$/, /(^|\.)gutenberg\.org$/,
];
const OTHER_READERS = ['Kobo', 'Adobe Digital Editions', 'Thorium', 'Thorium Reader', 'Readest'];
const isKindle = (app) => app === 'Kindle' || app === 'Amazon Kindle';
const isReader = (app) => app === 'Books' || isKindle(app) || OTHER_READERS.includes(app);
const isReading = ({ kind, app, host }) => (kind === 'app' && isReader(app)) || (kind === 'web' && READER_HOSTS.some((site) => site.test(host ?? '')));

const APART = '\u001f'; // between columns: nothing a title has in it
const LISTS = {
  books: {
    dir: 'Library/Containers/com.apple.iBooksX/Data/Documents/BKLibrary',
    file: /^BKLibrary.*\.sqlite$/,
    ask: `SELECT ZASSETID || char(31) || ZTITLE || char(31) || coalesce(ZAUTHOR, '') || char(31) || coalesce(ZPATH, '')
      FROM ZBKLIBRARYASSET WHERE ZTITLE IS NOT NULL AND ZLASTOPENDATE IS NOT NULL ORDER BY ZLASTOPENDATE DESC LIMIT 1`,
  },
  // Its authors aren't in a plain column, so Kindle books go by their title.
  kindle: {
    dir: 'Library/Containers/com.amazon.Lassen/Data/Library/Protected',
    file: /^BookData\.sqlite$/,
    ask: `SELECT ZBOOKID || char(31) || ZDISPLAYTITLE || char(31) || '' || char(31) || ''
      FROM ZBOOK WHERE ZDISPLAYTITLE IS NOT NULL AND ZRAWLASTACCESSTIME > 0 ORDER BY ZRAWLASTACCESSTIME DESC LIMIT 1`,
  },
};

const sh = (cmd, args, options) =>
  new Promise((resolve) => execFile(cmd, args, { timeout: 4000, maxBuffer: 20_000_000, ...options }, (error, out) => resolve(error ? null : out)));

// The book that was opened last: { id, title, author, file }, or null.
async function lastOpened(list, home = os.homedir()) {
  const { dir, file, ask } = LISTS[list];
  let name;
  try {
    name = fs.readdirSync(path.join(home, dir)).find((one) => file.test(one));
  } catch {} // not there, or macOS said no
  if (!name) return null;
  const out = await sh('sqlite3', ['-readonly', path.join(home, dir, name), ask]);
  const [id, title, author, where] = String(out ?? '').trim().split(APART);
  return title ? { id, title, author, file: where } : null;
}

// ---------- its cover ----------
// The ID that Kindle gives a book, "A:B00546SXO0-0", has Amazon's own number for it in the middle. Yours (a PDF you sent it) don't.
const asinOf = (id) => /^A:(B[0-9A-Z]{9}|\d{9}[\dX])-/.exec(id ?? '')?.[1] ?? '';
const asinIn = (url) => /[?&]asin=(B[0-9A-Z]{9}|\d{9}[\dX])\b/.exec(url ?? '')?.[1] ?? '';
const amazonCover = (asin) => `https://images-na.ssl-images-amazon.com/images/P/${asin}.01.LZZZZZZZ.jpg`;

// The cover inside an EPUB, which is a zip, or a folder once Books has unpacked it: the picture's bytes, or null.
async function epubCover(file) {
  let unpacked;
  try {
    unpacked = fs.statSync(file).isDirectory();
  } catch {
    return null;
  }
  const root = path.resolve(file);
  const read = async (inside) => {
    if (!unpacked) return sh('unzip', ['-p', file, inside.replace(/[[\]*?\\]/g, '\\$&')], { encoding: 'buffer' });
    const at = path.resolve(root, inside);
    if (!at.startsWith(root + path.sep)) return null; // a book's own say on where its files are: only inside it
    return fs.promises.readFile(at).catch(() => null);
  };
  const opf = /full-path=["']([^"']+)["']/.exec(String((await read('META-INF/container.xml')) ?? ''))?.[1];
  if (!opf) return null;
  const items = String((await read(opf)) ?? '');
  const tags = items.match(/<(?:opf:)?item\s[^>]*>/g) ?? [];
  const get = (tag, name) => new RegExp(`\\s${name}=["']([^"']*)["']`).exec(tag ?? '')?.[1];
  const meta = (items.match(/<(?:opf:)?meta\s[^>]*>/g) ?? []).find((tag) => get(tag, 'name') === 'cover');
  const cover =
    tags.find((tag) => /\bcover-image\b/.test(get(tag, 'properties') ?? '')) ??
    tags.find((tag) => meta && get(tag, 'id') === get(meta, 'content')) ??
    tags.find((tag) => /^image\//.test(get(tag, 'media-type') ?? '') && /cover/i.test(`${get(tag, 'id')} ${get(tag, 'href')}`));
  const href = get(cover, 'href');
  if (!href || !/^image\/(jpe?g|png)$/.test(get(cover, 'media-type') ?? '')) return null;
  let plain = href;
  try {
    plain = decodeURIComponent(href);
  } catch {} // a stray %: as it is
  return read(path.posix.join(path.posix.dirname(opf), plain));
}

// A small JPEG of it, as a data URL, or ''. Small enough to go along with your dachi's news.
const COVER_HEIGHT = 132; // px
const COVER_MOST = 12_000; // characters
async function smallCover(file) {
  for (const [height, quality] of [[COVER_HEIGHT, 65], [100, 50]]) {
    const out = path.join(os.tmpdir(), `tomodachi-cover-${process.pid}-${Date.now()}.jpg`);
    await sh('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', String(quality), '--resampleHeight', String(height), file, '--out', out]);
    try {
      const jpeg = fs.readFileSync(out);
      fs.rmSync(out, { force: true });
      const url = `data:image/jpeg;base64,${jpeg.toString('base64')}`;
      if (url.length <= COVER_MOST) return url;
    } catch {
      return '';
    }
  }
  return '';
}

const covers = new Map(); // by book: asked for once each
async function coverFor(key, find) {
  if (!key) return '';
  if (!covers.has(key)) covers.set(key, (await find()) ?? '');
  return covers.get(key);
}

// download(url): fetches a picture to a file, '' if there's none (activity.js).
async function fetchCover(url, download) {
  const file = url && (await download(url));
  if (!file) return '';
  // Amazon answers with a dot when it has no cover.
  const cover = fs.statSync(file).size > 1000 ? await smallCover(file) : '';
  fs.rmSync(file, { force: true });
  return cover;
}

async function appleCover({ id, file }, download) {
  if (/\.pdf$/i.test(file)) return smallCover(file); // its first page
  const picture = file && (await epubCover(file));
  if (picture?.length) {
    const temp = path.join(os.tmpdir(), `tomodachi-epub-${process.pid}-${Date.now()}`);
    fs.writeFileSync(temp, picture);
    const cover = await smallCover(temp);
    fs.rmSync(temp, { force: true });
    if (cover) return cover;
  }
  if (!/^\d{6,12}$/.test(id)) return ''; // not from Apple's shop
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${id}`, { signal: AbortSignal.timeout(3000) });
    const { results } = await res.json();
    return fetchCover(results?.[0]?.artworkUrl100?.replace('100x100bb', '400x400bb'), download);
  } catch {
    return '';
  }
}

// What you're reading, given what you're doing (detect in activity.js): { title, author, cover }, any of them '', or null
// if you aren't. tabUrl(app): the page a browser's on.
async function nowReading(activity, { download, tabUrl }) {
  if (!isReading(activity)) return null;
  const { kind, app, host } = activity;
  if (kind === 'web') {
    const asin = /^read\.amazon\./.test(host) ? asinIn(await tabUrl(app)) : '';
    return { title: '', author: '', cover: await coverFor(asin, () => fetchCover(amazonCover(asin), download)) };
  }
  const book = app === 'Books' ? await lastOpened('books') : isKindle(app) ? await lastOpened('kindle') : null;
  if (!book) return { title: '', author: '', cover: '' };
  const asin = asinOf(book.id);
  const cover = await coverFor(book.id, () => (app === 'Books' ? appleCover(book, download) : asin ? fetchCover(amazonCover(asin), download) : ''));
  return { title: book.title, author: book.author, cover };
}

module.exports = { nowReading, isReading, isReader, lastOpened, epubCover, asinOf, asinIn, LISTS };
