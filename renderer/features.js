// The hooks that optional features (renderer/features/) hang on. The rest of the app never names one of
// them: it asks here, and with none there, everything goes on as it would without.
//
// A feature is an object with any of these, all optional:
//   share()              what friends get to know of it: plain data, sent locked like the rest
//   of(guy)              its side of a dachi, read from what that friend shared (never trust its shape)
//   dress(guy)           a dachi's news just came in: put it on
//   tick(now, guys)      four times a second
//   dressed(el)          a little picture of a dachi was made (kit.js): dress that too
//   chatted(a, b)        two finished a chat
//   fed(guy), won(guy)   it was given a snack; you beat it at a game
//   planted()            on the phone page: one of your flowers came up
//   poked(guy)           you clicked its body, and it's running off
//   happened(what, guys) something for the news: see news.js
//   arrived(guy, now)    it got where it was walking; true if there's something to do here
//   leaving(guy, now)    it's being walked off the phone's screen: let go of it
//   interrupted(guy, now)  you've given it something else to do
//   menu(items, guy)     the right-click menu, to add to
//   lines(lines, a, b)   what two are about to say in a chat, to change
//   picture(what)        the HTML for a picture in a bubble that chat.js doesn't know
//   pace, rest, alone (n, guy)   how fast it walks, how long it stays put, how much it likes being on its own
//   pretend(before, i)   what demo friend number i shares
const EXTRAS_MOST = 4000; // characters: more than this from a friend is ignored
const FEATURE_TICK = 250; // ms

const features = {
  all: new Map(),
  // self: your dachi's id on this screen. myId(): your id in the group. guys(): every dachi on screen.
  // planted(): on the phone page, how many flowers you've grown there.
  // kept: whether to remember things. changed(): friends should hear. takeKeys(on): let the page be typed into.
  world: { self: 'me', name: 'me', myId: () => 'me', guys: () => [], kept: false, changed() {}, takeKeys() {}, planted: null },
  ticked: -Infinity,
  broken: new Set(),

  add(name, feature) {
    if (typeof FEATURES_ON === 'undefined' || FEATURES_ON[name]) this.all.set(name, feature);
  },
  get(name) {
    return this.all.get(name);
  },
  // One that breaks mustn't take the dachi down with it.
  try(name, hook, args) {
    const feature = this.all.get(name);
    if (typeof feature?.[hook] !== 'function') return undefined;
    try {
      return feature[hook](...args);
    } catch (error) {
      const what = `${name}.${hook}: ${error}`;
      if (!this.broken.has(what)) console.error(what, error.stack); // once, not every frame
      this.broken.add(what);
      return undefined;
    }
  },
  tell(hook, ...args) {
    for (const name of this.all.keys()) this.try(name, hook, args);
  },
  // The first answer anyone gives.
  ask(hook, ...args) {
    for (const name of this.all.keys()) {
      const answer = this.try(name, hook, args);
      if (answer) return answer;
    }
    return undefined;
  },
  // Pass something along for each to change.
  change(hook, value, ...args) {
    for (const name of this.all.keys()) value = this.try(name, hook, [value, ...args]) ?? value;
    return value;
  },

  setUp(world) {
    Object.assign(this.world, world);
    this.tell('start');
  },
  tick(now) {
    if (now - this.ticked < FEATURE_TICK) return;
    this.ticked = now;
    if (this.all.size) this.tell('tick', now, this.world.guys());
  },
  me() {
    return this.world.guys().find((guy) => guy.id === this.world.self);
  },

  // Everything the features share with friends, or undefined if that's nothing.
  news() {
    const extras = {};
    for (const name of this.all.keys()) {
      const shared = this.try(name, 'share', []);
      if (shared !== undefined) extras[name] = shared;
    }
    return Object.keys(extras).length ? extras : undefined;
  },
  pretend(before, i) {
    const extras = {};
    for (const name of this.all.keys()) {
      const shared = this.try(name, 'pretend', [before?.[name], i]);
      if (shared !== undefined) extras[name] = shared;
    }
    return extras;
  },

  // Kept on this computer, per feature and per name.
  load(name) {
    if (!this.world.kept) return null;
    try {
      return JSON.parse(localStorage.getItem(`feature:${name}:${this.world.name}`));
    } catch {
      return null;
    }
  },
  save(name, value) {
    if (this.world.kept) localStorage.setItem(`feature:${name}:${this.world.name}`, JSON.stringify(value));
  },
};

// What a friend's features shared, if it's sane.
function cleanExtras(extras) {
  if (!extras || typeof extras !== 'object' || Array.isArray(extras)) return undefined;
  return JSON.stringify(extras).length <= EXTRAS_MOST ? extras : undefined;
}

if (typeof module !== 'undefined') module.exports = { features, cleanExtras, EXTRAS_MOST };
