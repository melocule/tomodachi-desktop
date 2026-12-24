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

const { unlockedBy, nextOffer, offerFor, cleanUnlocks, tally, GROW_AT } = require('../renderer/features/unlocks.js');
const { TEMPERAMENTS } = require('../renderer/features/temperament.js');
const { QUIRKS } = require('../renderer/features/quirks.js');
const { TOPIC_SLOTS, topicLines } = require('../renderer/features/topics.js');
const { thoughtAbout } = require('../renderer/features/thoughts.js');
const { pickTalk } = require('../renderer/features/smalltalk.js');
const { rubOff } = require('../renderer/features/influence.js');
const { pickSolo, pairChoices, SOLO } = require('../renderer/features/pastimes.js');
const { dreamUp, tellDream, DREAMS } = require('../renderer/features/dreams.js');
const { SNACKS, tasteOf, trayFor } = require('../renderer/features/snacks.js');
const { OUTFITS } = require('../renderer/features/outfits.js');
const { PHRASES } = require('../renderer/features/catchphrases.js');
const { squabbleLines, makeUpLines, OVER } = require('../renderer/features/squabbles.js');
const { writeNews, STORIES } = require('../renderer/features/news.js');
const { shadowRound, cupSwaps } = require('../renderer/features/games.js');
const { bandSpots, BAND_APART } = require('../renderer/features/band.js');
const { GOODS, buyGood, cleanWorn } = require('../renderer/features/shop.js');
const { cleanCode, showCode, newCode, readLedger, linkKey, lockLedger, openLedger } = require('../renderer/features/link.js');
const { SETTINGS } = require('../renderer/features/settings.js');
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
  let reads = 0;
  for (let i = 0; i < 3000; i++) reads += pickSolo(['serious']) === 'read';
  assert.ok(reads > 3000 / Object.keys(SOLO).length);
  assert.deepEqual(pairChoices(200), ['catch']);
  assert.ok(pairChoices(80).includes('snack'));
  assert.deepEqual(pairChoices(900), []);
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

test('everyone has their own taste, and always the same', () => {
  for (const name of ['Mika', 'Juno', 'melo', 'x', '']) {
    const tastes = Object.keys(SNACKS).map((id) => tasteOf(name, id));
    assert.equal(tastes.filter((t) => t === 'love').length, 2);
    assert.equal(tastes.filter((t) => t === 'yuck').length, 2);
    assert.deepEqual(tastes, Object.keys(SNACKS).map((id) => tasteOf(name.toUpperCase(), id)));
  }
  const loved = new Set(['Ana', 'Ben', 'Cy', 'Di', 'Eli', 'Flo'].map((name) => Object.keys(SNACKS).filter((id) => tasteOf(name, id) === 'love').join()));
  assert.ok(loved.size >= 4);
});

test('the tray always has something new to try, while there is anything', () => {
  const all = Object.keys(SNACKS);
  for (let i = 0; i < 50; i++) assert.ok(trayFor(all.slice(1)).includes(all[0]));
  assert.equal(new Set(trayFor(all)).size, 4);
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
  for (let i = 0; i < 50; i++) assert.ok(!writeNews([event('chat', 'A', 'B'), event('nod', 'C')]).some((story) => story.includes('1 times')));
  const often = [event('chat', 'A', 'B'), event('chat', 'C', 'D'), event('chat', 'C', 'D'), event('nod', 'E')];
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
  const news = { id: 'phone', at: 5, purse: -3, owned: ['halo', 7], worn: { hat: 'halo' }, wornAt: 2 };
  assert.deepEqual(readLedger(news, 'mac', null), { ...news, owned: ['halo'] });
  assert.equal(readLedger(news, 'phone', null), null); // our own, sent back to us
  assert.equal(readLedger(news, 'mac', { at: 5 }), null); // an old one, sent again
  for (const bad of [null, 7, {}, { ...news, purse: 1e9 }, { ...news, purse: 1.5 }, { ...news, owned: 'halo' }, { ...news, at: 'now' }]) assert.equal(readLedger(bad, 'mac', null), null);
});

test('every feature but the switches themselves has a switch in the app', () => {
  const listed = SETTINGS.flatMap(([, names]) => Object.keys(names)).sort();
  assert.deepEqual(listed, Object.keys(FEATURES_ON).filter((name) => name !== 'settings').sort());
});
