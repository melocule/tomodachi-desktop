// Your dachi grows up a little at a time: it levels up from being fed, the more so with what it likes, and from
// winning games, in its dreams too. Each level is one reward, and that's the only way to choose anything about it: something new, or something it has over again. A star
// pops up by its head, and clicking it opens a menu of choices right above it. Friends see the star
// too, on their screens, and can open the same menu and vote. You see the votes as they come in, and
// it's you who picks.
//
// What there is to choose comes from the other features' slots (makePicks in kit.js), whichever are there.
//
// The first half is the rules, which the tests run too.
const GROW_FED = { love: 8, like: 5, meh: 3, yuck: 1 }; // for something to eat, by what it thinks of it
const GROW_MEALS = 10; // a day that count
const GROW_WON = 9; // for each game you win (games.js and dreams.js say how many a day count)
const GROW_AT = [5, 20, 45, 80, 125, 180, 245, 320, 405, 500, 600]; // each brings one more choice
const GROW_AFTER = 100; // and then one every so many
// It used to grow just from being on screen. Whoever did keeps their level.
const OLD_AT = [1, 15, 45, 90, 180, 300, 480, 700, 1000, 1350, 1750];
const OLD_AFTER = 450;
const OFFER_MOST = 4; // choices at a time

const unlockedBy = (points) => {
  const last = GROW_AT[GROW_AT.length - 1];
  return GROW_AT.filter((at) => points >= at).length + (points > last ? Math.floor((points - last) / GROW_AFTER) : 0);
};

// How far along it is: { level, part: 0 to 1 of the way to the next }.
function progress(points) {
  const level = unlockedBy(points);
  const at = (n) => (n <= 0 ? 0 : n <= GROW_AT.length ? GROW_AT[n - 1] : GROW_AT.at(-1) + (n - GROW_AT.length) * GROW_AFTER);
  return { level, part: Math.min(1, Math.max(0, (points - at(level)) / (at(level + 1) - at(level)))) };
}

function fromOld(points) {
  const level = OLD_AT.filter((at) => points >= at).length + Math.max(0, Math.floor((points - OLD_AT.at(-1)) / OLD_AFTER));
  return level <= GROW_AT.length ? GROW_AT[level - 1] ?? 0 : GROW_AT.at(-1) + (level - GROW_AT.length) * GROW_AFTER;
}

// The next thing to choose: { slot, options: [ids] }, or null once it has everything. chosen(slot): what it has.
function nextOffer(slots, chosen, random = Math.random) {
  const next = [...slots].sort((a, b) => a.order - b.order).find(({ slot }) => !chosen(slot));
  return next ? offerFor(next, slots, chosen, random) : null;
}
function offerFor(slot, slots, chosen, random = Math.random) {
  // Not what it already has, here or in a slot with the same choices.
  const has = new Set(slots.filter(({ options }) => options === slot.options).map((other) => chosen(other.slot)));
  const left = slot.options.map(({ id }) => id).filter((id) => !has.has(id));
  while (left.length > OFFER_MOST) left.splice(Math.floor(random() * left.length), 1);
  return { slot: slot.slot, options: left };
}

const shortText = (value) => typeof value === 'string' && value.length > 0 && value.length <= 40;
// What a friend shared, as { offer: { id, slot, options } or null, votes: { owner: [offer, option] } }.
function cleanUnlocks(raw, slots) {
  const votes = {};
  if (raw?.votes && typeof raw.votes === 'object') {
    for (const [owner, vote] of Object.entries(raw.votes)) {
      if (Array.isArray(vote) && shortText(vote[0]) && shortText(vote[1])) votes[owner] = [vote[0], vote[1]];
    }
  }
  const slot = slots.find((s) => s.slot === raw?.offer?.slot);
  if (!slot || !shortText(raw.offer.id) || !Array.isArray(raw.offer.options)) return { offer: null, votes };
  // Their app may be newer and know choices that ours doesn't.
  const options = raw.offer.options.filter((id) => slot.options.some((option) => option.id === id)).slice(0, OFFER_MOST);
  return { offer: options.length ? { id: raw.offer.id, slot: slot.slot, options } : null, votes };
}

// Who voted for what: option -> [voters]. owner: whose menu it is, by their id in the group.
// people: [{ id, votes }], everyone else. Nobody votes on their own.
function tally(owner, offer, people) {
  const counts = new Map(offer.options.map((id) => [id, []]));
  for (const person of people) {
    const vote = person.votes[owner];
    if (person.id !== owner && vote?.[0] === offer.id) counts.get(vote[1])?.push(person);
  }
  return counts;
}

// ---------- on screen ----------
const HINT_MS = 14_000; // how long the first star says what it's for
const UNLOCK_STAR = '<path d="M12 2.800l2.8 5.900 6.4.8-4.700 4.500 1.200 6.400L12 17.200l-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z" fill="var(--yellow)"/>';

features.add('unlocks', {
  mine: { points: 0, given: 0, offer: null, votes: {}, rolled: {}, today: {} }, // rolled: slot -> what this reward has offered for it, so looking again doesn't change it
  was: null, // whether there was a reward, a moment ago
  hinted: {}, // mine, theirs: whether you've been told what a star is for
  hint: null, // { el, until }

  start() {
    this.hinted = features.load('hints') ?? {};
    const saved = features.load('unlocks');
    const number = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
    const { offer, votes } = cleanUnlocks(saved, this.allSlots());
    this.mine = { points: saved?.meals ? number(saved.points) : fromOld(number(saved?.points)), given: number(saved?.given), offer, votes, rolled: {}, today: saved?.today ?? {} };
    // One without a reward behind it is from when choosing again was free.
    if (offer && this.ready()) this.mine.rolled[offer.slot] = offer;
    else this.mine.offer = null;
  },
  save() {
    const { rolled, ...kept } = this.mine;
    features.save('unlocks', { ...kept, meals: true }); // meals: its points are from food and games
  },
  // Whether it has levelled up and there's a reward to choose.
  ready() {
    return !features.world.follows() && unlockedBy(this.mine.points) > this.mine.given;
  },
  progress() {
    return progress(this.mine.points);
  },
  // Only so many of a kind count in a day.
  grow(kind, points, most) {
    const day = new Date().toDateString();
    if (this.mine.today.day !== day) this.mine.today = { day };
    this.mine.today[kind] = (this.mine.today[kind] ?? 0) + 1;
    if (this.mine.today[kind] <= most && !features.world.follows()) this.mine.points += points;
    this.save();
  },
  share() {
    const { offer, votes } = this.mine;
    if (!offer && !Object.keys(votes).length) return undefined;
    return { ...(offer && { offer: { id: offer.id, slot: offer.slot, options: offer.options } }), votes };
  },
  // Traits are chosen on the laptop; you can vote from either.
  both: (laptop, phone) => ({ ...(laptop?.offer && { offer: laptop.offer }), votes: { ...phone?.votes, ...laptop?.votes } }),
  // Demo friends: the first has something to vote on, and the second votes on yours.
  pretend(before, i) {
    const me = features.me();
    const offer = me && this.mine.offer;
    const votes = offer && i > 0 ? { [features.world.myId()]: [offer.id, offer.options[i % offer.options.length]] } : {};
    const slot = i === 0 && this.allSlots()[0];
    return { votes, ...(slot && { offer: before?.offer ?? { id: 'demo', slot: slot.slot, options: slot.options.slice(0, OFFER_MOST).map(({ id }) => id) } }) };
  },

  // Every slot of every feature that has any, each knowing which that is.
  allSlots() {
    return [...features.all].flatMap(([feature, { slots }]) => (slots ?? []).map((slot) => ({ ...slot, feature })));
  },
  slot(id) {
    return this.allSlots().find(({ slot }) => slot === id);
  },
  chosen(guy, id) {
    const slot = this.slot(id);
    return slot && features.try(slot.feature, 'of', [guy])?.[id];
  },
  of(guy) {
    if (guy.npc) return { offer: null, votes: {} };
    return guy.id === features.world.self ? this.mine : cleanUnlocks(guy.extras?.unlocks, this.allSlots());
  },
  idOf: (guy) => (guy.id === features.world.self ? features.world.myId() : guy.id),

  tick(now, guys) {
    const me = features.me();
    if (features.world.follows()) this.mine.offer = null; // your laptop's the one that grows
    else if (me) {
      const ready = this.ready();
      if (ready && this.was === false) this.cheer(me);
      this.was = ready;
      if (!this.mine.offer && this.ready()) {
        const slots = this.allSlots();
        this.setOffer(nextOffer(slots, (slot) => this.chosen(me, slot)));
      }
    }
    if (me) {
      // Votes on a menu that's gone are done with.
      for (const guy of guys) {
        const vote = this.mine.votes[guy.id];
        if (vote && !guy.dropped && this.of(guy).offer?.id !== vote[0]) this.vote(guy, null);
      }
    }
    for (const guy of guys) this.showStar(guy);
    this.showHint(now, guys);
  },
  // The first star on your own dachi, and the first on a friend's, say what to do. Once each.
  showHint(now, guys) {
    if (this.hint) {
      if (now < this.hint.until && this.hint.el.isConnected && !openedBubble) return;
      this.hint.el.remove();
      this.hint = null;
      return;
    }
    if (openedBubble) return;
    const kind = (guy) => (guy.id === features.world.self ? 'mine' : 'theirs');
    const guy = guys.find((one) => !this.hinted[kind(one)] && this.has(one) && upright(one) && one.el.querySelector('.unlock-star'));
    if (!guy) return;
    const press = features.world.planted ? 'tap' : 'click';
    const el = document.createElement('span');
    el.className = 'star-hint by-head';
    el.textContent = kind(guy) === 'mine' ? `${press} the star: it levelled up` : `${press} the star to vote for ${guy.name}`;
    guy.el.append(el);
    this.hint = { el, until: now + HINT_MS };
    this.hinted = { ...this.hinted, [kind(guy)]: true };
    features.save('hints', this.hinted);
  },
  fed(guy, taste) {
    if (guy.id === features.world.self) this.grow('meals', GROW_FED[taste] ?? GROW_FED.meh, GROW_MEALS);
  },
  // Whoever you beat, it's yours that had the fun.
  won() {
    this.grow('games', GROW_WON, Infinity);
  },
  // Levelled up!
  cheer(me) {
    if (!upright(me) || me.chat || ['meeting', 'incognito'].includes(me.activity.kind)) return;
    me.el.classList.add('glee');
    setTimeout(() => !me.chat && me.el.classList.remove('glee'), 1400);
  },
  leaving(guy) {
    if (openedBubble?.guy === guy) openedBubble.close();
  },

  setOffer(offer) {
    if (!offer?.options.length) return;
    this.mine.offer = this.mine.rolled[offer.slot] ??= { id: Math.random().toString(36).slice(2, 10), ...offer };
    this.save();
    features.world.changed();
  },
  // From the personality card: spend the reward on choosing this one over again. Friends get to vote again too.
  change(id) {
    const me = features.me();
    const slots = this.allSlots();
    const slot = slots.find((s) => s.slot === id);
    if (!me || !slot || !this.ready()) return;
    this.setOffer(offerFor(slot, slots, (s) => this.chosen(me, s)));
    this.open(me);
  },
  pick(option) {
    const { offer } = this.mine;
    if (!offer || !this.ready()) return;
    this.mine.given += 1;
    this.mine.offer = null;
    this.mine.rolled = {};
    this.save();
    features.try(this.slot(offer.slot).feature, 'pick', [offer.slot, option]); // which tells friends
    features.world.changed();
    openedBubble?.close();
    const { el } = features.me();
    el.classList.add('glee');
    setTimeout(() => el.classList.remove('glee'), 1400);
  },
  // null takes it back.
  vote(guy, option) {
    const { offer } = this.of(guy);
    if (option && offer) this.mine.votes[guy.id] = [offer.id, option];
    else delete this.mine.votes[guy.id];
    this.save();
    features.world.changed();
  },
  votes(guy) {
    const { offer } = this.of(guy);
    const people = features.world.guys().filter((other) => !other.npc).map((other) => ({ id: this.idOf(other), guy: other, votes: this.of(other).votes }));
    return tally(this.idOf(guy), offer, people);
  },

  // Something to choose, or, once it has one of everything, a reward to change something with.
  has(guy) {
    return Boolean(this.of(guy).offer) || (guy.id === features.world.self && this.ready() && Boolean(features.get('card')));
  },
  // The star by its head, with how many have voted.
  showStar(guy) {
    const { offer } = this.of(guy);
    let star = guy.el.querySelector('.unlock-star');
    if (!this.has(guy)) {
      star?.remove();
      if (openedBubble?.guy === guy && openedBubble.el.matches('.unlock-menu')) openedBubble.close();
      return;
    }
    if (!star) {
      star = document.createElement('button');
      star.className = 'unlock-star by-head';
      star.setAttribute('aria-label', 'something new to choose');
      star.innerHTML = `${svgIcon(UNLOCK_STAR)}<b></b>`;
      star.addEventListener('click', (e) => {
        e.stopPropagation(); // not a poke
        if (this.of(guy).offer) this.open(guy);
        else features.get('card')?.open(guy);
      });
      guy.el.append(star);
    }
    const count = offer ? [...this.votes(guy).values()].flat().length : 0;
    const text = count ? String(count) : '';
    if (star.lastChild.textContent !== text) star.lastChild.textContent = text;
    star.classList.toggle('voted', Boolean(this.mine.votes[guy.id]));
    if (offer && openedBubble?.guy === guy && openedBubble.el.matches('.unlock-menu')) {
      const seen = JSON.stringify([offer.id, [...this.votes(guy)].map(([id, who]) => [id, who.map((w) => w.id)])]);
      if (seen !== openedBubble.seen) openedBubble.refresh();
      openedBubble.seen = seen;
    }
  },

  open(guy) {
    const yours = guy.id === features.world.self;
    openBubble(guy, 'unlock-menu', (el, bubble) => {
      const { offer } = this.of(guy);
      if (!offer) return;
      const slot = this.slot(offer.slot);
      const votes = this.votes(guy);
      el.innerHTML = `${slot.about ? `<div class="unlock-about">${svgIcon(slot.about)}</div>` : ''}<div class="unlock-choices" role="group"></div>`;
      el.querySelector('.unlock-choices').setAttribute('aria-label', slot.ask(yours ? 'your dachi' : guy.name));
      const list = el.querySelector('.unlock-choices');
      for (const id of offer.options) {
        const option = slot.options.find((o) => o.id === id);
        const button = document.createElement('button');
        const picture = document.createElement('span');
        picture.className = 'unlock-picture';
        if (option.pose) picture.append(dachiPicture(guy.color, option.pose));
        else picture.innerHTML = svgIcon(option.icon);
        const voters = document.createElement('span');
        voters.className = 'unlock-voters';
        for (const { guy: voter } of votes.get(id)) {
          const head = headSvg();
          head.style.setProperty('--c', voter.color);
          voters.append(head);
        }
        button.append(picture, needsWords(slot, option) ? option.label : '', voters);
        button.title = option.label;
        button.setAttribute('aria-label', option.label);
        const mine = this.mine.votes[guy.id]?.[1] === id;
        if (!yours) button.setAttribute('aria-pressed', String(mine));
        button.addEventListener('click', () => {
          if (yours) return this.pick(id);
          this.vote(guy, mine ? null : id);
          bubble.refresh();
        });
        list.append(button);
      }
      if (yours && slot.word) {
        const topic = slot.slot.startsWith('topic');
        const box = typeBox(bubble, { hint: 'or type your own', most: WORD_MOST }, (text) => {
          const word = cleanWord(text);
          if (!word) return;
          if (!topic) return this.pick(`w:${word}`);
          features.get('words')?.note(word);
          const stickers = features.get('stickers');
          if (stickers?.usable()) stickers.choose(guy, word, () => this.pick(`w:${word}`));
          else this.pick(`w:${word}`);
        });
        list.after(box);
        if (topic) box.after(this.notice ??= wordNotice());
      }
      const card = features.get('card');
      if (yours && card?.rows(guy).some((row) => row.slot)) {
        const other = pictureButton('swap', 'or change something it has', 'unlock-other');
        other.addEventListener('click', () => card.open(guy));
        el.append(other);
      }
    });
  },
});

if (typeof module !== 'undefined') module.exports = { fromOld, OLD_AT, progress, unlockedBy, nextOffer, offerFor, cleanUnlocks, tally, GROW_AT };
