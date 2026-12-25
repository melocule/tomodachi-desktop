// Friends rub off on each other. After a few chats with someone, your dachi may start talking about what they
// talk about, or pick up a way they do things. The personality card says who it got it from (only on your
// screen), and you can take it back there.
//
// It only ever changes your own dachi: your friends' change on their own computers.
const INFLUENCE_CHATS = 3; // with someone, before any of it rubs off
const INFLUENCE_TOPIC = 0.3; // how likely each chat after that is to
const INFLUENCE_QUIRK = 0.1;
const INFLUENCE_MOST = 3; // topics at a time: a new one takes the place of the oldest

// What rubs off this time: { topic } or { slot, id }, or null.
// theirs, mine: { topics: [ids], quirks: { slot: id } }. refused: what you've taken back before.
function rubOff({ chats, theirs, mine, refused }, random = Math.random) {
  if (chats < INFLUENCE_CHATS) return null;
  const any = (list) => list[Math.floor(random() * list.length)];
  const roll = random();
  if (roll < INFLUENCE_TOPIC) {
    const topic = any(theirs.topics.filter((t) => !mine.topics.includes(t) && !refused.includes(t)));
    return topic ? { topic } : null;
  }
  if (roll < INFLUENCE_TOPIC + INFLUENCE_QUIRK) {
    // Only ways of doing things it has one for already: the rest are still to be unlocked.
    const quirk = any(Object.entries(theirs.quirks).filter(([slot, id]) => mine.quirks[slot] && mine.quirks[slot] !== id && !refused.includes(`${slot}:${id}`)));
    return quirk ? { slot: quirk[0], id: quirk[1] } : null;
  }
  return null;
}

// Who it's from, as a little head in their color; grey if they're not around.
function headOf(name) {
  const head = headSvg();
  head.style.setProperty('--c', features.world.guys().find((guy) => guy.name === name)?.color ?? '#d9d6e0');
  return head.outerHTML;
}

features.add('influence', {
  mine: { topics: [], quirk: null, chats: {}, refused: [] }, // topics: [{ topic, from }], quirk: { slot, id, from }

  start() {
    const saved = features.load('influence');
    if (!saved) return;
    this.mine = {
      topics: (Array.isArray(saved.topics) ? saved.topics : []).filter((t) => this.isTopic(t?.topic)).slice(-INFLUENCE_MOST),
      quirk: this.isQuirk(saved.quirk) ? saved.quirk : null,
      chats: saved.chats ?? {},
      refused: Array.isArray(saved.refused) ? saved.refused : [],
    };
  },
  keep() {
    features.save('influence', this.mine);
    features.world.changed();
  },
  isTopic: (topic) => isWord(topic) || Boolean(features.get('topics')?.slots[0].options.some(({ id }) => id === topic)),
  isQuirk: (quirk) => Boolean(features.get('quirks')?.slots.find(({ slot }) => slot === quirk?.slot)?.options.some(({ id }) => id === quirk.id)),

  // Friends see what it picked up, not who from: that may be an AI agent, and those are only on your screen.
  share() {
    const { topics, quirk } = this.mine;
    if (!topics.length && !quirk) return undefined;
    return { topics: topics.map(({ topic }) => topic), ...(quirk && { quirk: { slot: quirk.slot, id: quirk.id } }) };
  },
  of(guy) {
    if (guy.npc) return { topics: [], quirk: null };
    const { topics, quirk } = guy.extras?.influence ?? {};
    return {
      topics: (Array.isArray(topics) ? topics : []).filter((topic) => this.isTopic(topic)).slice(0, INFLUENCE_MOST),
      quirk: this.isQuirk(quirk) ? { slot: quirk.slot, id: quirk.id } : null,
    };
  },
  topicsOf(list, guy) {
    return [...list, ...this.of(guy).topics];
  },
  quirksOf(picks, guy) {
    const { quirk } = this.of(guy);
    return quirk ? { ...picks, [quirk.slot]: quirk.id } : picks;
  },

  chatted(a, b) {
    const self = features.world.self;
    if (a.id !== self && b.id !== self) return;
    const [me, friend] = a.id === self ? [a, b] : [b, a];
    this.mine.chats[friend.id] = (this.mine.chats[friend.id] ?? 0) + 1;
    const side = (guy) => {
      const quirks = features.get('quirks');
      return { topics: features.get('topics')?.list(guy) ?? [], quirks: quirks ? this.quirksOf(quirks.of(guy), guy) : {} };
    };
    const got = rubOff({ chats: this.mine.chats[friend.id], theirs: side(friend), mine: side(me), refused: this.mine.refused });
    if (got?.topic) this.mine.topics = [...this.mine.topics, { topic: got.topic, from: friend.name }].slice(-INFLUENCE_MOST);
    else if (got) this.mine.quirk = { ...got, from: friend.name };
    if (got) this.keep();
    else features.save('influence', this.mine);
  },

  card(rows, guy) {
    const yours = guy.id === features.world.self;
    const { topics, quirk } = yours ? this.mine : this.of(guy);
    const more = [];
    for (const entry of topics) {
      const { topic, from } = yours ? entry : { topic: entry };
      const slot = features.get('topics')?.slots[0];
      const option = slot?.options.find(({ id }) => id === topic) ?? slot?.wordOption(topic);
      if (!option) continue;
      const undo = () => {
        this.mine.topics = this.mine.topics.filter((t) => t !== entry);
        this.mine.refused.push(topic);
        this.keep();
      };
      more.push({ option, note: from ? `from ${from}` : 'from a friend', badge: headOf(from), undo });
    }
    if (quirk && this.isQuirk(quirk)) {
      const option = features.get('quirks').slots.find(({ slot }) => slot === quirk.slot).options.find(({ id }) => id === quirk.id);
      const undo = () => {
        this.mine.refused.push(`${quirk.slot}:${quirk.id}`);
        this.mine.quirk = null;
        this.keep();
      };
      more.push({ option, note: quirk.from ? `from ${quirk.from}` : 'from a friend', undo });
    }
    return [...rows, ...more];
  },
});

if (typeof module !== 'undefined') module.exports = { rubOff };
