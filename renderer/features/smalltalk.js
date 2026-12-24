// They chat by themselves: with nobody busy, one walks over to another for a talk, just as when you drop one
// by the other. Who depends on how close they are, how long it's been (friendship.js), and what
// they're like.
const TALK_LOOK = 15_000; // ms between chances
const TALK_GAP = 90_000; // after one starts, at least this long until the next
const TALK_LEAST = 0.12; // even two who have just seen each other might
const TALK_OFTEN = 0.35; // the most likely a chance is to be taken

// pairs: [{ from, to, pull }]. Returns one of them, or null for none this time.
function pickTalk(pairs, random = Math.random) {
  const total = pairs.reduce((sum, { pull }) => sum + pull, 0);
  if (!total || random() >= Math.min(TALK_OFTEN, total * 0.25)) return null;
  let at = random() * total;
  return pairs.find(({ pull }) => (at -= pull) < 0) ?? pairs.at(-1);
}

features.add('smalltalk', {
  next: 0,
  tick(now, guys) {
    this.next ||= now + TALK_LOOK;
    if (now < this.next) return;
    this.next = now + TALK_LOOK;
    if (guys.some((guy) => guy.errand || guy.chat)) return;
    const free = guys.filter((guy) => canGreet(guy) && guy.activity.kind !== 'thinking' && !guy.goodbye && !guy.el.matches('.show-tag, [data-busy]'));
    // At its laptop, it's less up for it.
    const keen = (guy) => (guy.mode === 'sit' ? 0.35 : 1) / features.change('alone', 1, guy);
    const pairs = [];
    for (const from of free) {
      for (const to of free) {
        if (from === to || !mayMeet(from, to)) continue;
        if (features.ask('apart', from, to)) continue; // not on speaking terms: squabbles.js
        const pull = Math.max(TALK_LEAST, pullTo(friendships, from.id, { id: to.id, npc: to.npc }, Date.now()));
        pairs.push({ from, to, pull: (pull * keen(from) * Math.min(1, keen(to))) / 2 });
      }
    }
    const talk = pickTalk(pairs);
    if (!talk) return;
    talk.from.errand = { to: talk.to, both: false, casual: true };
    this.next = now + TALK_GAP;
  },
});

if (typeof module !== 'undefined') module.exports = { pickTalk };
