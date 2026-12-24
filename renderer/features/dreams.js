// Asleep, it dreams: now and then a little cloud comes up over a sleeper. Click the cloud to look inside.
// The dream is made up here, out of what it likes to talk about and who it last chatted with on your
// screen. It knows nothing about what that friend was really doing.
const DREAM_MS = 14_000; // how long a cloud stays, for you to notice
const DREAM_GAP = 45_000; // ms from one to the next, at least...
const DREAM_MORE = 75_000; // ...and up to this much more
const DREAM_THINGS = {
  riceball: '<path d="M12 3.500q2 0 3.200 2l5.300 10.300q1.300 4.200-2.700 4.200H6.200q-4 0-2.700-4.200L8.800 5.500q1.200-2 3.200-2z" fill="#fff"/><path d="M8.500 13.500h7V20h-7z" fill="currentColor"/>',
  star: '<path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.200l-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z" fill="var(--yellow)"/>',
  fish: '<path d="M3 12q4.500-6 10.500-5t7.500 5q-1.500 4-7.500 5T3 12zM3 12L1.500 7.500M3 12l-1.500 4.500" fill="var(--orange)"/><path d="M16.500 11v.1"/>',
};
// Each scene: how it's told, and who's in it. {name} is the dreamer, {friend} whoever it dreams of.
const DREAMS = {
  sky: { alone: '{name} can fly', both: '{name} and {friend} can fly' },
  rain: { alone: 'it’s raining the good stuff', both: 'it’s raining the good stuff' },
  parade: { alone: 'a parade, just for {name}', both: '{friend} is leading the parade' },
  sea: { alone: '{name} lives in the sea now', both: '{name} and {friend} live in the sea now' },
  moon: { alone: '{name} has the moon to itself', both: 'tea on the moon with {friend}' },
};

// { scene, thing, friend }: likes: its topics that have a picture. friend: someone's id, or null.
function dreamUp({ likes, friend }, random = Math.random) {
  const any = (list) => list[Math.floor(random() * list.length)];
  return {
    scene: any(Object.keys(DREAMS)),
    thing: likes.length && random() < 0.75 ? { topic: any(likes) } : any(Object.keys(DREAM_THINGS)),
    friend: friend && random() < 0.7 ? friend : null,
  };
}
const tellDream = ({ scene }, name, friend) => DREAMS[scene][friend ? 'both' : 'alone'].replace('{name}', name).replace('{friend}', friend);

features.add('dreams', {
  next: 0,
  now: null, // { guy, el, until, dream }
  lastChat: {}, // id -> who it last talked to

  chatted(a, b) {
    this.lastChat[a.id] = b.id;
    this.lastChat[b.id] = a.id;
  },
  asleep: (guy) => guy.mode === 'sleep' && !guy.hidden && !guy.chat && guy.el.isConnected,

  tick(now, guys) {
    if (this.now) {
      const { guy, el, until } = this.now;
      const looking = openedBubble?.guy === guy;
      if (this.asleep(guy) && (now < until || looking)) return;
      el.remove();
      this.now = null;
      this.next = now + DREAM_GAP + Math.random() * DREAM_MORE;
      return;
    }
    this.next ||= now + 10_000;
    const sleepers = now >= this.next ? guys.filter((guy) => this.asleep(guy)) : [];
    if (sleepers.length) this.begin(sleepers[Math.floor(Math.random() * sleepers.length)], now);
  },
  begin(guy, now) {
    const likes = (features.get('topics')?.list(guy) ?? []).filter((topic) => !isWord(topic));
    const friend = features.world.guys().find((other) => other.id === this.lastChat[guy.id]);
    const dream = dreamUp({ likes, friend: friend && { name: friend.name, color: friend.color, id: friend.id } });
    const el = document.createElement('button');
    el.className = 'dream-cloud';
    el.setAttribute('aria-label', `look at ${guy.name}'s dream`);
    el.innerHTML = this.thing(dream);
    el.addEventListener('click', (e) => {
      e.stopPropagation(); // not a poke: let it sleep
      this.look(guy, dream);
    });
    guy.el.append(el);
    this.now = { guy, el, until: now + DREAM_MS, dream };
  },
  thing: ({ thing }) => (typeof thing === 'string' ? svgIcon(DREAM_THINGS[thing]) : chatPicture(thing) || svgIcon(DREAM_THINGS.star)),

  look(guy, dream) {
    openBubble(guy, 'dream-bubble', (el) => {
      el.innerHTML = `<div class="dream dream-${dream.scene}" aria-hidden="true"></div><p></p>`;
      el.querySelector('p').textContent = tellDream(dream, guy.name, dream.friend?.name);
      const stage = el.firstChild;
      const things = dream.scene === 'moon' ? 3 : 7;
      for (let i = 0; i < things; i++) {
        const thing = document.createElement('span');
        thing.className = 'dream-thing';
        thing.style.setProperty('--i', i);
        thing.innerHTML = this.thing(dream);
        stage.append(thing);
      }
      const cast = dream.friend ? [dream.friend, guy] : [guy];
      if (dream.scene === 'moon') stage.insertAdjacentHTML('beforeend', '<span class="dream-ground"></span>');
      cast.forEach(({ color, id }, i) => {
        // As they look: with what they wear and how they walk.
        const real = features.world.guys().find((other) => other.id === id);
        const actor = dachiPicture(color, { classes: dream.scene === 'parade' ? 'walk' : '', data: { ...real?.el.dataset } });
        actor.classList.add('dream-actor');
        actor.style.setProperty('--i', i);
        stage.append(actor);
      });
    }, { may: (one) => this.asleep(one) });
  },
  leaving(guy) {
    if (this.now?.guy !== guy) return;
    this.now.el.remove();
    this.now = null;
  },
});

if (typeof module !== 'undefined') module.exports = { dreamUp, tellDream, DREAMS };
