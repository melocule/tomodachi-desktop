const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const folder = path.join(__dirname, '../renderer/features');
const { features, cleanExtras, EXTRAS_MOST } = require('../renderer/features.js');
const { FEATURES_ON } = require('../renderer/features/on.js');
// The pages load these as plain scripts that see each other.
Object.assign(globalThis, { features, cleanExtras }, require('../renderer/features/kit.js'));

test('with no features, every hook leaves things as they were', () => {
  const all = features.all;
  features.all = new Map();
  assert.equal(features.change('pace', 1, {}), 1);
  const lines = [{ who: 0, say: ['dots'] }];
  assert.equal(features.change('lines', lines, {}, {}), lines);
  assert.equal(features.ask('arrived', {}, 0), undefined);
  assert.equal(features.news(), undefined);
  features.all = all;
});

const { fromOld, OLD_AT, progress, unlockedBy, nextOffer, offerFor, cleanUnlocks, tally, GROW_AT } = require('../renderer/features/unlocks.js');
const { TEMPERAMENTS } = require('../renderer/features/temperament.js');
const { QUIRKS } = require('../renderer/features/quirks.js');
const { TOPIC_SLOTS, topicLines } = require('../renderer/features/topics.js');
const { thoughtAbout } = require('../renderer/features/thoughts.js');
const { pickTalk } = require('../renderer/features/smalltalk.js');
const { rubOff } = require('../renderer/features/influence.js');
const { pickSolo, pairChoices } = require('../renderer/features/pastimes.js');
const { dreamUp, tellDream, DREAMS } = require('../renderer/features/dreams.js');
const { SNACKS, SNACK_FIRST, SNACK_FULL, SNACK_DIGEST, tasteOf, menuFor, tummy } = require('../renderer/features/snacks.js');
const { OUTFITS } = require('../renderer/features/outfits.js');
const { PHRASES } = require('../renderer/features/catchphrases.js');
const { squabbleLines, makeUpLines, OVER } = require('../renderer/features/squabbles.js');
const { writeNews, STORIES } = require('../renderer/features/news.js');
const { shadowRound, cupSwaps } = require('../renderer/features/games.js');
const { bandSpots, BAND_APART } = require('../renderer/features/band.js');
const { GOODS, buyGood, cleanWorn, SHOP_GROW } = require('../renderer/features/shop.js');
const { codeFor, twin, cleanCode, showCode, newCode, readLedger, linkKey, lockLedger, openLedger } = require('../renderer/features/link.js');
const { SETTINGS } = require('../renderer/features/settings.js');
const { cleanSong } = require('../renderer/features/music.js');
const { cleanBook } = require('../renderer/features/reading.js');
const { PLAY, DREAM_PLAY, newPlay, stepPlay } = require('../renderer/features/dreamplay.js');
const { swing, tether, pullTip } = require('../renderer/features/dangle.js');
const { soundPids, browsersIn, songInTitle, songOf, tabScript } = require('../browser-music.js');
const { glancePlan, glanceAt, turned, cleanWide, sumOf } = require('../renderer/features/glance.js');
const { siteOf, mergeLists, isDistracting, isWork, onTheList, cleanSaid } = require('../renderer/features/work.js');
const { EYES, eyesFrom, eyesCode, cleanEyes, eyeParts, LASHES_MOST } = require('../renderer/features/eyes.js');
const { hatFor } = require('../renderer/features/holidays.js');
const { CHAT_ICONS } = require('../renderer/chat.js');
const slots = [...TEMPERAMENTS, ...QUIRKS, ...TOPIC_SLOTS, ...OUTFITS, ...PHRASES];

test('every feature has a switch, a file and its lines in the page, and nothing else names one', () => {
  const page = fs.readFileSync(path.join(__dirname, '../renderer/index.html'), 'utf8');
  for (const name of Object.keys(FEATURES_ON)) {
    assert.ok(fs.existsSync(path.join(folder, `${name}.js`)), name);
    assert.ok(page.includes(`features/${name}.js`), name);
  }
  for (const file of ['guys.js', 'chat.js', 'friendship.js', 'friends.js', 'look.js', 'menu.js']) {
    const code = fs.readFileSync(path.join(__dirname, '../renderer', file), 'utf8');
    assert.doesNotMatch(code, /features\.get\(/, file);
  }
});

test('one that breaks is left out, and the rest go on', () => {
  const quiet = console.error;
  console.error = () => {};
  features.all.set('broken', { pace: () => { throw new Error('oops'); } });
  features.all.set('fine', { pace: (n) => n * 2 });
  assert.equal(features.change('pace', 1, { npc: true, id: 'x' }), 2);
  features.all.delete('broken');
  features.all.delete('fine');
  console.error = quiet;
});

test('what friends share is only taken if it is plain and small', () => {
  assert.deepEqual(cleanExtras({ quirks: { walk: 'skip' } }), { quirks: { walk: 'skip' } });
  for (const bad of [null, 'x', 7, ['a'], { big: 'x'.repeat(EXTRAS_MOST) }]) assert.equal(cleanExtras(bad), undefined);
});

test('growing brings one choice at a time, and never takes one back', () => {
  assert.equal(unlockedBy(0), 0);
  assert.equal(unlockedBy(GROW_AT[0]), 1);
  let before = 0;
  for (let points = 0; points < 5000; points += 10) {
    const now = unlockedBy(points);
    assert.ok(now >= before && now - before <= 1);
    before = now;
  }
  assert.ok(before >= slots.length);
});

test('choices come in order, up to 4 at a time, until there are none left', () => {
  const picks = {};
  const seen = [];
  for (let offer; (offer = nextOffer(slots, (slot) => picks[slot])); ) {
    assert.ok(offer.options.length >= 2 && offer.options.length <= 4);
    assert.ok(!Object.values(picks).includes(offer.options[0]) || !offer.slot.startsWith('topic'), 'never a topic it already has');
    picks[offer.slot] = offer.options[0];
    seen.push(offer.slot);
  }
  assert.equal(seen.length, slots.length);
  assert.equal(seen[0], 'energy');
});

test('choosing again offers something else', () => {
  const walk = QUIRKS.find(({ slot }) => slot === 'walk');
  assert.ok(!offerFor(walk, slots, (slot) => (slot === 'walk' ? 'skip' : undefined)).options.includes('skip'));
});

test("a friend's menu and votes are only taken if they make sense", () => {
  const offer = { id: 'a1', slot: 'walk', options: ['skip', 'moonwalk', 'march'] };
  assert.deepEqual(cleanUnlocks({ offer, votes: { me: ['b2', 'sway'], x: 'bad', y: [1, 2] } }, slots), {
    offer: { id: 'a1', slot: 'walk', options: ['skip', 'march'] }, // a newer app's choice is left out
    votes: { me: ['b2', 'sway'] },
  });
  for (const bad of [undefined, 7, {}, { offer: { ...offer, slot: 'nope' } }, { offer: { ...offer, options: 'skip' } }, { votes: [1] }]) {
    assert.deepEqual(cleanUnlocks(bad, slots), { offer: null, votes: {} });
  }
});

test('one vote each, for this menu, and not your own', () => {
  const offer = { id: 'now', slot: 'walk', options: ['skip', 'march'] };
  const people = [
    { id: 'owner', votes: { owner: ['now', 'skip'] } },
    { id: 'a', votes: { owner: ['now', 'march'] } },
    { id: 'b', votes: { owner: ['old', 'skip'] } },
    { id: 'c', votes: { owner: ['now', 'nope'], someone: ['now', 'skip'] } },
    { id: 'd', votes: { owner: ['now', 'march'] } },
  ];
  const votes = tally('owner', offer, people);
  assert.deepEqual(votes.get('skip'), []);
  assert.deepEqual(votes.get('march').map(({ id }) => id), ['a', 'd']);
});

test('picks and typed words are checked', () => {
  assert.equal(cleanWord('  bubble   tea '), 'bubble tea');
  assert.ok(isWord('w:bubble tea') && !isWord('w:') && !isWord('w: x') && !isWord(`w:${'x'.repeat(30)}`));
  assert.deepEqual(cleanPicks(slots, { walk: 'skip', stand: 'nope', topic1: 'w:tea', energy: 'w:tea', other: 1 }), { walk: 'skip', topic1: 'w:tea' });
  assert.deepEqual(cleanPicks(slots, null), {});
});

test('two who like the same thing are delighted', () => {
  assert.ok(topicLines(0, 'music', true).some(({ glee }) => glee));
  assert.ok(!topicLines(1, 'music', false).some(({ glee }) => glee));
  assert.equal(topicLines(1, 'music', false)[0].who, 1);
});

test('there is always something to think about', () => {
  for (const r of [0, 0.5, 0.999]) {
    assert.ok(thoughtAbout({ likes: ['music'], missed: '#fff', hour: 3 }, () => r).length);
    assert.ok(thoughtAbout({ likes: [], missed: null, hour: 12 }, () => r).length);
  }
});

test('small talk: nobody there, nothing happens; the stronger pull goes more often', () => {
  assert.equal(pickTalk([], () => 0), null);
  assert.equal(pickTalk([{ from: 'a', to: 'b', pull: 1 }], () => 0.99), null);
  const pairs = [{ from: 'a', to: 'b', pull: 0.1 }, { from: 'a', to: 'c', pull: 2 }];
  const count = { b: 0, c: 0 };
  for (let i = 0; i < 2000; i++) {
    const talk = pickTalk(pairs);
    if (talk) count[talk.to]++;
  }
  assert.ok(count.c > count.b * 5 && count.c < 1000);
});

test('friends rub off only after a few chats, never twice the same, and never what you took back', () => {
  const theirs = { topics: ['cats', 'music'], quirks: { walk: 'skip', joy: 'spin' } };
  const mine = { topics: ['music'], quirks: { walk: 'march' } };
  assert.equal(rubOff({ chats: 2, theirs, mine, refused: [] }, () => 0), null);
  assert.deepEqual(rubOff({ chats: 3, theirs, mine, refused: [] }, () => 0), { topic: 'cats' });
  assert.equal(rubOff({ chats: 3, theirs, mine, refused: ['cats'] }, () => 0), null);
  assert.deepEqual(rubOff({ chats: 3, theirs, mine, refused: [] }, () => 0.35), { slot: 'walk', id: 'skip' }); // joy isn't unlocked
  assert.equal(rubOff({ chats: 3, theirs, mine, refused: ['walk:skip'] }, () => 0.35), null);
});

test('pastimes suit whoever does them, and how far apart two are', () => {
  let hums = 0;
  for (let i = 0; i < 3000; i++) hums += pickSolo(['dreamy'], 'music') === 'hum';
  assert.ok(hums > 3000 / 2);
  assert.deepEqual(pairChoices(200, 'fun'), ['catch']);
  assert.ok(pairChoices(80, 'fun').includes('snack'));
  assert.deepEqual(pairChoices(900, 'music'), []);
  // Dancing takes music, and with music on that's all they do.
  for (let i = 0; i < 300; i++) {
    assert.ok(['dance', 'hum'].includes(pickSolo(['serious'], 'music')));
    assert.equal(pickSolo(['silly', 'dreamy'], 'back'), 'stretch');
  }
  assert.deepEqual(pairChoices(80, 'music'), ['party']);
  // With nothing to go with, they do nothing.
  assert.equal(pickSolo(['silly'], null), undefined);
  assert.deepEqual(pairChoices(80, null), []);
});

test('no two slots share a name or a place in line', () => {
  assert.equal(new Set(slots.map(({ slot }) => slot)).size, slots.length);
  assert.equal(new Set(slots.map(({ order }) => order)).size, slots.length);
});

test('a dream is only made of what it is given, and can always be told', () => {
  const friend = { name: 'Juno', color: '#fff', id: 'j' };
  for (let i = 0; i < 300; i++) {
    const dream = dreamUp({ likes: ['music'], friend: i % 2 ? friend : null });
    assert.ok(DREAMS[dream.scene]);
    assert.ok(i % 2 || dream.friend === null);
    const told = tellDream(dream, 'Mika', dream.friend?.name);
    assert.doesNotMatch(told, /[{}]|undefined|null/);
  }
  assert.equal(typeof dreamUp({ likes: [], friend: null }, () => 0).thing, 'string');
});

test('everyone has their own taste, always the same, out of each batch of food', () => {
  const [first, later] = [Object.keys(SNACKS).slice(0, SNACK_FIRST), Object.keys(SNACKS).slice(SNACK_FIRST)];
  const count = (name, ids, taste) => ids.filter((id) => tasteOf(name, id) === taste).length;
  for (const name of ['Mika', 'Juno', 'melo', 'x', '']) {
    assert.deepEqual([count(name, first, 'love'), count(name, first, 'yuck')], [2, 2]);
    assert.deepEqual([count(name, later, 'love'), count(name, later, 'yuck')], [3, 3]);
    for (const id of Object.keys(SNACKS)) assert.equal(tasteOf(name, id), tasteOf(name.toUpperCase(), id));
  }
  const loved = new Set(['Ana', 'Ben', 'Cy', 'Di', 'Eli', 'Flo'].map((name) => Object.keys(SNACKS).filter((id) => tasteOf(name, id) === 'love').join()));
  assert.ok(loved.size >= 4);
});

test('the menu is the same all day, another one tomorrow, and in time has everything; favorites are always on it', () => {
  const seen = new Set();
  let same = 0;
  for (let day = 1; day <= 40; day++) {
    const menu = menuFor(new Date(2026, 11, day, 9));
    assert.deepEqual(menu, menuFor(new Date(2026, 11, day, 23)));
    assert.equal(new Set(menu).size, 9);
    same += menu.join() === menuFor(new Date(2026, 11, day + 1)).join();
    for (const id of menu) seen.add(id);
    const loves = menuFor(new Date(2026, 11, day), ['cake', 'corn']);
    assert.ok(loves.includes('cake') && loves.includes('corn') && new Set(loves).size === loves.length);
  }
  assert.equal(same, 0);
  assert.equal(seen.size, Object.keys(SNACKS).length);
});

test('a tummy fills with each thing it eats and empties one at a time', () => {
  assert.equal(tummy([], 0), 0);
  assert.equal(tummy([0, 0, 0], 1), 3);
  assert.equal(tummy([0, 0, 0], SNACK_DIGEST + 1), 2);
  assert.equal(tummy(Array(SNACK_FULL).fill(0), 1), SNACK_FULL);
  assert.equal(tummy([0, 0], 2 * SNACK_DIGEST), 0);
  assert.equal(tummy([0, 10 * SNACK_DIGEST], 10 * SNACK_DIGEST + 1), 1);
});

test('whoever grew the old way keeps the level they had', () => {
  for (const points of [0, 0.5, ...OLD_AT, 60, 1000, 1749, 2200, 5000]) {
    const had = OLD_AT.filter((at) => points >= at).length + Math.max(0, Math.floor((points - 1750) / 450));
    assert.equal(unlockedBy(fromOld(points)), had, `${points}`);
  }
});

test('a squabble always ends in making up, and is only over what can be drawn', () => {
  for (const thing of OVER) {
    assert.ok(CHAT_ICONS[thing]);
    assert.ok(squabbleLines(thing).length > 2);
    assert.ok(makeUpLines(thing).at(-1).glee);
  }
});

test('the news: at most 3 stories, no kind twice, none on a quiet day, and no gaps in them', () => {
  const event = (what, ...who) => ({ what, who, ...(['love', 'yuck', 'bought'].includes(what) && { thing: 'cake' }) });
  assert.deepEqual(writeNews([]), []);
  assert.deepEqual(writeNews([event('dance', 'Mika')]), []);
  const everything = Object.keys(STORIES).map((what) => event(what, 'Mika', 'Juno', 'Kai'));
  for (let i = 0; i < 100; i++) {
    for (const story of writeNews(everything)) assert.doesNotMatch(story, /[{}]|undefined|someone/);
  }
  assert.equal(writeNews(everything).length, 3);
  // One chat isn't "talked 1 times".
  for (let i = 0; i < 50; i++) assert.ok(!writeNews([event('chat', 'A', 'B'), event('stretch', 'C')]).some((story) => story.includes('1 times')));
  const often = [event('chat', 'A', 'B'), event('chat', 'C', 'D'), event('chat', 'C', 'D'), event('stretch', 'E')];
  assert.match(writeNews(often, () => 0)[0], /^C and D talked 2 times/);
});

test('games can be won: the answer is always there, and every swap is seen', () => {
  const used = [];
  for (let i = 0; i < 12; i++) {
    const { answer, choices } = shadowRound(used);
    assert.ok(choices.includes(answer) && new Set(choices).size === 3);
    assert.ok(!used.includes(answer) && CHAT_ICONS[answer]);
    used.push(answer);
  }
  const swaps = cupSwaps(50);
  assert.equal(swaps.length, 50);
  for (const [i, swap] of swaps.entries()) assert.notEqual(swap, swaps[i - 1]);
});

test('the band stands side by side, on the screen, wherever they were', () => {
  for (const xs of [[0, 10, 20], [1200, 1210, 1220, 1230], [0, 600, 1300]]) {
    const spots = bandSpots(xs, 1300);
    assert.ok(spots[0] >= 0 && spots.at(-1) <= 1300 - 60);
    for (let i = 1; i < spots.length; i++) assert.equal(spots[i] - spots[i - 1], BAND_APART);
  }
});

test('festive hats only on the day', () => {
  assert.equal(hatFor(new Date(2026, 11, 24)), 'santa');
  assert.equal(hatFor(new Date(2026, 11, 26)), null);
  assert.equal(hatFor(new Date(2027, 0, 1)), 'party');
  assert.equal(hatFor(new Date(2027, 5, 5)), null);
});

test('the shop: you pay once, with flowers you have, and wear it home', () => {
  const start = { purse: 10, owned: [], worn: {} };
  const once = buyGood(start, 'hat', 'halo');
  assert.deepEqual(once, { purse: 10 - GOODS.hat.halo[1], owned: ['halo'], worn: { hat: 'halo' } });
  assert.equal(buyGood({ ...once, purse: 99 }, 'hat', 'halo'), null);
  assert.equal(buyGood({ ...start, purse: 5 }, 'hat', 'halo'), null);
  assert.equal(buyGood({ ...start, purse: 1e9 }, 'hat', 'nope'), null);
  assert.equal(buyGood({ ...start, purse: 1e9 }, 'nope', 'halo'), null);
});

test('only real goods are ever worn, whatever a friend sends', () => {
  assert.deepEqual(cleanWorn({ hat: 'halo', wings: 'bat', shoes: 'x' }), { hat: 'halo', wings: 'bat' });
  for (const bad of [null, 7, 'halo', { hat: 'constructor' }, { hat: { x: 1 } }, { wings: 'halo' }]) assert.deepEqual(cleanWorn(bad), {});
  const ids = Object.values(GOODS).flatMap((goods) => Object.keys(goods));
  const free = OUTFITS.flatMap(({ options }) => options.map(({ id }) => id));
  assert.equal(new Set([...ids, ...free]).size, ids.length + free.length);
});

test('codes: easy to copy, however they are typed, and nothing else is one', () => {
  for (let i = 0; i < 50; i++) {
    const code = newCode();
    assert.equal(cleanCode(showCode(code).toUpperCase()), code);
    assert.equal(cleanCode(` ${code} `), code);
  }
  for (const bad of ['', 'abc', 'abcdefghj', 'abcd-efg0', 'abcdefg!', null, undefined]) assert.equal(cleanCode(bad), '');
});

test('a locked purse only opens with the same code', async () => {
  const key = await linkKey('abcdefgh');
  const ledger = { id: 'phone', at: 5, purse: 3, owned: ['halo'], worn: {}, wornAt: 0 };
  const box = await lockLedger(key, ledger);
  assert.deepEqual(await openLedger(await linkKey('abcdefgh'), box), ledger);
  assert.equal(await openLedger(await linkKey('abcdefgj'), box), null);
  for (const bad of ['', 'x', '!!!', box.slice(4), `${box}AAAA`]) assert.equal(await openLedger(key, bad), null);
});

test("only the other device's news counts, and only what's new", () => {
  const news = { id: 'phone', at: 5, purse: -3, owned: ['halo', 7], worn: { hat: 'halo' }, wornAt: 2, day: 'Mon' };
  assert.deepEqual(readLedger(news, 'mac', null), { ...news, owned: ['halo'] });
  assert.equal(readLedger(news, 'phone', null), null); // our own, sent back to us
  assert.equal(readLedger(news, 'mac', { at: 5 }), null); // an old one, sent again
  for (const bad of [null, 7, {}, { ...news, purse: 1e9 }, { ...news, purse: 1.5 }, { ...news, owned: 'halo' }, { ...news, at: 'now' }]) assert.equal(readLedger(bad, 'mac', null), null);
});

test('every feature but the switches themselves has a switch in the app', () => {
  const listed = SETTINGS.flatMap(([, names]) => Object.keys(names)).sort();
  assert.deepEqual(listed, Object.keys(FEATURES_ON).filter((name) => name !== 'settings').sort());
});

test('songs: only short plain text, and nothing without a title', () => {
  assert.deepEqual(cleanSong({ title: ' A  song ', artist: 'Someone', more: 1 }), { title: 'A song', artist: 'Someone' });
  assert.deepEqual(cleanSong({ title: 'A song' }), { title: 'A song', artist: '' });
  assert.ok(cleanSong({ title: 'x'.repeat(500), artist: 'y'.repeat(500) }).title.length <= 60);
  for (const bad of [null, 7, 'song', {}, { title: '' }, { title: 7 }, { title: {}, artist: 'x' }]) assert.equal(cleanSong(bad), null);
});

test('books: a short title, and only a picture that came along', () => {
  const cover = 'data:image/jpeg;base64,AAAA';
  assert.deepEqual(cleanBook({ title: ' East  of Eden ', cover }), { title: 'East of Eden', author: '', cover });
  for (const bad of ['https://example.com/a.jpg', 'data:image/svg+xml;base64,AAAA', `${cover}") , url("x`, 'data:image/jpeg;base64,' + 'A'.repeat(20_000), 7]) assert.equal(cleanBook({ cover: bad }).cover, '');
  assert.deepEqual(cleanBook({}), { title: '', author: '', cover: '' }); // reading something, we don't know what
  for (const bad of [null, undefined, 7, 'x', []]) assert.equal(cleanBook(bad), null);
});

// Somebody who tries: goes for the nearest good thing, and keeps clear of the bad ones when it's easy.
const player = {
  sky: (s) => {
    const next = s.things.filter((t) => t.x > s.x - 10).sort((a, b) => a.x - b.x)[0];
    const to = !next ? 80 : next.bad && Math.abs(next.y - s.y) < 45 ? (next.y > 90 ? next.y - 55 : next.y + 55) : next.bad ? 80 : next.y;
    return { tap: s.y > to + 8 && s.vy > -40 };
  },
  rain: (s) => ({ x: s.things.filter((t) => !t.bad && t.y < s.y).sort((a, b) => b.y - a.y)[0]?.x ?? s.x }),
  parade: (s) => ({ tap: s.things.some((t) => !t.bad && Math.abs(t.x - 84) < 8) }),
  sea: (s) => s.things.filter((t) => !t.bad && t.y > 20).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0] ?? s,
  moon: (s) => ({ tap: s.things.some((t) => (t.bad ? t.x - s.x > 15 && t.x - s.x < 55 : t.x - s.x > 45 && t.x - s.x < 80)) }),
  sled: (s) => {
    const next = s.things.filter((t) => t.x > s.x - 10).sort((a, b) => a.x - b.x);
    const bad = next.find((t) => t.bad && t.x - s.x < 90 && Math.abs(t.y - s.y) < 30);
    return { y: bad ? (bad.y > 95 ? bad.y - 50 : bad.y + 50) : next.find((t) => !t.bad)?.y ?? 100 };
  },
  haunt: (s) => {
    const good = s.things.find((t) => !t.bad && s.time - (t.until - 1500) > 500); // it takes a moment to see
    return good ? { tap: true, x: good.x, y: good.y } : {};
  },
  bounce: (s) => ({ x: s.things.filter((t) => !t.bad && t.x > 10 && t.x < 310).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]?.x ?? 160 }),
  fishing: (s) => ({ tap: s.things.some((t) => !t.bad && Math.abs(t.x + t.vx * ((t.y - s.y - 14) / 230) - s.x) < 6) }),
};
test('every dream has a game: trying mostly wins it, and doing nothing never does', () => {
  assert.deepEqual(Object.keys(DREAM_PLAY).sort(), Object.keys(DREAMS).sort());
  const run = (scene, play) => {
    const s = newPlay(scene);
    for (let i = 0; i < 4000 && !s.over; i++) stepPlay(s, { tap: false, x: s.x, y: s.y, ...play(s) }, 16);
    assert.ok(s.over && s.time <= PLAY.ms + 16, scene);
    return s.over === 'won';
  };
  const rate = (scene, play) => Array.from({ length: 500 }, () => run(scene, play)).filter(Boolean).length / 500;
  for (const scene of Object.keys(DREAM_PLAY)) {
    const [tries, idles, mashes] = [rate(scene, player[scene]), rate(scene, () => ({})), rate(scene, () => ({ tap: true }))];
    if (process.env.RATES) console.log(scene, { tries, idles, mashes });
    assert.ok(tries > 0.6, `${scene}: ${tries}`);
    assert.ok(idles < 0.15, `${scene} by itself: ${idles}`);
    assert.ok(mashes < 0.35, `${scene} clicking all the time: ${mashes}`);
  }
});

test('a phone and a computer by the same name find each other, but not with a third around', async () => {
  const [phone, computer] = [{ name: 'Melo', phone: true }, { name: ' melo ', phone: false }];
  assert.ok(twin('Melo', false, [phone, { name: 'Juno', phone: false }]) && twin('Melo', true, [computer]));
  assert.ok(!twin('Melo', false, [computer]) && !twin('Melo', true, [phone])); // two of a kind are two people
  assert.ok(!twin('Melo', false, [phone, phone]) && !twin('Melo', false, [phone, computer]) && !twin('', false, [{ name: '', phone: true }]));
  assert.equal(await codeFor('Melo'), await codeFor(' MELO '));
  assert.notEqual(await codeFor('Melo'), await codeFor('Mela'));
  assert.equal(cleanCode(await codeFor('Melo')), await codeFor('Melo'));
});

test('the ball on a hat follows it, overshoots, and comes to rest where it is sewn on', () => {
  let s = { at: { x: 0, y: 0 }, speed: { x: 0, y: 0 } };
  let past = 0;
  for (let i = 0; i < 500; i++) {
    s = swing(s.at, s.speed, { x: 10, y: 0 }, 0.008);
    past = Math.max(past, s.at.x);
  }
  assert.ok(past > 11 && past < 18, `${past}`);
  assert.ok(Math.abs(s.at.x - 10) < 0.05 && Math.abs(s.speed.x) < 0.5);
  assert.ok(Math.abs(Math.hypot(...Object.values(tether({ x: 30, y: 40 }, 5))) - 5) < 1e-9);
  assert.equal(pullTip('M1 2C~[4 4] [6 -6]z', { x: 2, y: 1 }), 'M1 2C5.00 4.50 8.00 -5.00z');
});

test('music in a browser: only what is playing, and only songs', async () => {
  const pmset = `Listed by owning process:
   pid 178(coreaudiod): [0x000f1b] 00:00:21 PreventUserIdleSystemSleep named: "com.apple.audio.BuiltInSpeakerDevice.context.preventuseridlesleep"
\tCreated for PID: 1825.
   pid 99(caffeinate): [0x01] 00:00:21 PreventUserIdleSystemSleep named: "caffeinate command-line tool"
\tCreated for PID: 7.`;
  assert.deepEqual(soundPids(pmset), ['1825']);
  assert.deepEqual(browsersIn('/Applications/Google Chrome.app/Contents/Frameworks/x/Google Chrome Helper --type=utility'), ['Google Chrome']);
  assert.deepEqual(browsersIn('/Applications/Slack.app/Contents/MacOS/Slack'), []);
  const yt = 'https://music.youtube.com/watch?v=abcdefghijk&list=x';
  assert.deepEqual(songInTitle(yt, '(2) Paper Boats | YouTube Music'), { title: 'Paper Boats', artist: '' });
  assert.equal(songInTitle(yt, 'YouTube Music'), null);
  assert.deepEqual(songInTitle('https://open.spotify.com/album/1', 'Paper Boats • The Moon Club'), { title: 'Paper Boats', artist: 'The Moon Club' });
  assert.equal(songInTitle('https://open.spotify.com/', 'Spotify – Web Player'), null);
  assert.deepEqual(songInTitle('https://soundcloud.com/a/b', 'Stream Paper Boats by The Moon Club | Listen online'), { title: 'Paper Boats', artist: 'The Moon Club' });
  assert.equal(songInTitle('nonsense', 'x'), null);
  const about = (info) => async () => info;
  assert.deepEqual(await songOf([[yt, 'Paper Boats | YouTube Music']], about({ title: 'Paper Boats', author_name: 'The Moon Club - Topic' })), { title: 'Paper Boats', artist: 'The Moon Club' });
  assert.deepEqual(await songOf([[yt, 'Paper Boats | YouTube Music']], about({ title: 'The one before', author_name: 'Someone' })), { title: 'Paper Boats', artist: '' });
  const video = ['https://www.youtube.com/watch?v=abcdefghijk', 'Paper Boats (Official Video) - YouTube'];
  assert.equal((await songOf([video], about({ title: 'Paper Boats (Official Video)', author_name: 'moonclub' }))).artist, 'moonclub');
  assert.equal(await songOf([['https://www.youtube.com/watch?v=abcdefghijk', 'my morning routine - YouTube']], about({ title: 'my morning routine', author_name: 'someone' })), null);
  assert.ok(tabScript('Google Chrome').includes('incognito') && !tabScript('Safari').includes('mode of'));
});

test('a glance starts and ends looking straight ahead, never jumps, and goes either way', () => {
  const ways = new Set();
  for (let n = 0; n < 60; n++) {
    const plan = glancePlan();
    const long = plan.at(-1).at;
    assert.ok(long > 2000 && long < 8000);
    let [was] = [glanceAt(plan, 0)];
    assert.deepEqual([was.yaw, was.pitch], [0, 0]);
    for (let ms = 16; ms <= long; ms += 16) {
      const now = glanceAt(plan, ms);
      assert.ok(Math.abs(now.yaw - was.yaw) < 0.03 && Math.abs(now.pitch - was.pitch) < 0.03);
      if (Math.abs(now.yaw) > 0.4) ways.add(Math.sign(now.yaw));
      was = now;
    }
    const end = glanceAt(plan, long + 1);
    assert.ok(Math.abs(end.yaw) < 1e-9 && Math.abs(end.pitch) < 1e-9);
  }
  assert.equal(ways.size, 2);
});

test('a photo turned on its ball: as it was when straight, and never past the wide photo', () => {
  for (const [x, y] of [[0, 0], [0.5, -0.3], [0.99, 0], [0, 1]]) assert.deepEqual(turned(x, y, 0, 0), [x, y]);
  for (let a = 0; a < 6.28; a += 0.1) for (const yaw of [-0.6, 0.6]) assert.ok(Math.hypot(...turned(Math.cos(a), Math.sin(a), yaw, 0.12)) <= 1.3);
  assert.ok(turned(0, 0, 0.5, 0)[0] < -0.1); // looking right, the middle shows what was to the left of it
});

test('the wide photo is used only with the face it belongs to', () => {
  const face = 'data:image/png;base64,AAAABBBBCCCC';
  const wide = 'data:image/jpeg;base64,AAAA';
  assert.equal(cleanWide({ wide, of: sumOf(face) }, face), wide);
  assert.equal(cleanWide({ wide, of: sumOf(face) }, `${face}DDDD`), '');
  for (const bad of [null, 7, {}, { wide: 'https://example.com/a.jpg', of: sumOf(face) }, { wide: wide + 'A'.repeat(20_000), of: sumOf(face) }]) assert.equal(cleanWide(bad, face), '');
});

test('levels: the bar fills from one to the next, for good', () => {
  assert.deepEqual(progress(0), { level: 0, part: 0 });
  let was = 0;
  for (let points = 0; points < 6000; points += 0.5) {
    const { level, part } = progress(points);
    assert.equal(level, unlockedBy(points));
    assert.ok(part >= 0 && part < 1 && level + part >= was, `${points}`);
    was = level + part;
  }
  assert.deepEqual(progress(GROW_AT[2]), { level: 3, part: 0 });
});

test('eyes: every pair can be drawn, with any lashes and a sparkle, and nothing else is ever worn', () => {
  for (const [eye, { shine: spot }] of Object.entries(EYES)) {
    for (let lashes = 0; lashes <= LASHES_MOST; lashes++) {
      for (const shine of [false, true]) {
        const code = eyesCode({ eye, lashes, shine });
        assert.equal(cleanEyes(code), code);
        for (const side of ['l', 'r']) {
          const drawing = eyeParts(code, side);
          assert.doesNotMatch(drawing, /NaN|undefined/, code);
          assert.equal((drawing.match(/\dl-?\d/g) ?? []).length, lashes, code);
          assert.equal(drawing.includes('<circle'), shine && Boolean(spot), code);
        }
      }
    }
  }
  assert.deepEqual(eyesFrom('lashes'), { eye: 'classic', lashes: 2, shine: true }); // from before they were separate
  for (const bad of ['classic', 'constructor', 'doe-5-0', 'doe-1-2', 'doe-<b>', '<b>', null, 7, {}, []]) assert.equal(cleanEyes(bad), '');
});

// They're plain scripts that share one set of names: the same one twice, and the second script doesn't run at all.
test('no two scripts on a page use the same name', () => {
  for (const page of ['renderer/index.html', 'phone/index.html']) {
    const root = require('node:path').join(__dirname, '..');
    const html = require('node:fs').readFileSync(`${root}/${page}`, 'utf8');
    const files = [...html.matchAll(/<script src="([^"]+)"/g)].map(([, src]) => require('node:path').join(root, page, '..', src)).filter((file) => !file.includes('node_modules') && require('node:fs').existsSync(file));
    assert.ok(files.length > 20, page);
    const all = files.map((file) => require('node:fs').readFileSync(file, 'utf8')).join('\n;\n');
    assert.doesNotThrow(() => new (require('node:vm').Script)(all), page);
  }
});

test('a flower takes as long on a computer as on the phone page', async () => {
  const { GROW_MS } = await import('../phone/garden.js');
  assert.equal(SHOP_GROW, GROW_MS);
});

test('what counts as work: not social media or YouTube, nor what the group put on the list', () => {
  const web = (host) => ({ kind: 'web', host });
  const work = (activity, list = {}) => isWork(activity, list);
  for (const host of ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'old.reddit.com', 'x.com', 'instagram.com', 'twitter.com', 'youtu.be']) assert.equal(work(web(host)), false, host);
  for (const host of ['music.youtube.com', 'docs.google.com', 'github.com', 'netflix.com', 'notx.com', '']) assert.equal(work(web(host)), true, host);
  assert.equal(work({ kind: 'app', app: 'Figma' }), true);
  assert.equal(work({ kind: 'app', app: 'TikTok' }), false);
  assert.equal(work({ kind: 'app', app: 'YouTube' }, { 'youtube.com': -100 }), true); // the app goes with the site
  assert.equal(work({ kind: 'meeting' }), true);
  for (const kind of ['idle', 'afk', 'away', 'incognito', 'phone', 'distracted']) assert.equal(work({ kind }), false, kind);
  // Reported: that host, and not everything under it.
  const list = { 'google.com': 100, 'netflix.com': 100, 'app:Steam': 100, 'youtube.com': -100 };
  assert.equal(work(web('google.com'), list), false);
  assert.equal(work(web('docs.google.com'), list), true);
  assert.equal(work({ kind: 'app', app: 'Steam' }, list), false);
  assert.equal(work(web('m.youtube.com'), list), true); // taken off
  assert.deepEqual(onTheList(list).slice(0, 3), ['google.com', 'netflix.com', 'app:Steam']);
  assert.ok(!onTheList(list).includes('youtube.com'));
});

test('the list: the last word on a site wins, whoever passes it on, and nonsense never gets in', () => {
  const now = 1000 * 60_000;
  const [a, b] = [{ 'netflix.com': 500, 'youtube.com': -700 }, { 'netflix.com': -600, 'youtube.com': 650, 'twitch.tv': 300 }];
  const merged = { 'netflix.com': -600, 'youtube.com': -700, 'twitch.tv': 300 };
  assert.deepEqual(mergeLists([a, b], now), merged);
  assert.deepEqual(mergeLists([b, a, merged], now), merged);
  assert.deepEqual(mergeLists([{ 'a.com': 99_999_999 }], now), { 'a.com': 1000 }); // a clock that's ahead
  assert.deepEqual(mergeLists([null, [], 'x', { '<img src=x>': 5, 'ok.com': 'yes', 'b.com': 0.5, 'app:<b>': 5 }], now), {});
  assert.equal(isDistracting(siteOf({ kind: 'web', host: 'constructor' }), {}), false);
  const many = Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`s${i}.com`, i + 1]));
  assert.equal(Object.keys(mergeLists([many], now)).length, 60);
});

test('props and the rest: only what makes sense, and not from yesterday', () => {
  const now = 1e12;
  const one = { id: 'a', to: 'ben', what: 'slack', site: 'netflix.com', at: now - 1000 };
  assert.deepEqual(cleanSaid([one], now), [one]);
  assert.deepEqual(cleanSaid([{ ...one, site: '<b>' }], now), [{ ...one, site: '' }]);
  assert.deepEqual(cleanSaid([{ ...one, what: 'rude' }, { ...one, to: 5 }, { ...one, at: now - 13 * 60 * 60_000 }, null], now), []);
  for (const bad of [null, 'x', {}, 5]) assert.deepEqual(cleanSaid(bad, now), []);
});
