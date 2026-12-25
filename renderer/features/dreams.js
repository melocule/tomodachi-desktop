// Asleep, it dreams: now and then a little cloud comes up over a sleeper. Click the cloud to look inside, and join in: every
// dream has a little game (dreamplay.js). Then you can wake it up, and how it feels about that depends on how you did.
// The dream is made up here, out of what it likes to talk about and who it last chatted with on your
// screen. It knows nothing about what that friend was really doing.
const DREAM_MS = 14_000; // how long a cloud stays, for you to notice
const REACT_MS = 4600; // how long it stays up, once you've woken it
const DREAM_WINS = 3; // a day that count toward your own dachi's next trait
const DREAM_GAP = 45_000; // ms from one to the next, at least...
const DREAM_MORE = 75_000; // ...and up to this much more
const DREAM_THINGS = {
  riceball: '<path d="M12 3.500q2 0 3.200 2l5.300 10.300q1.300 4.200-2.700 4.200H6.200q-4 0-2.700-4.200L8.800 5.500q1.200-2 3.200-2z" fill="#fff"/><path d="M8.500 13.500h7V20h-7z" fill="currentColor"/>',
  star: '<path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.200l-5.700 3.200 1.200-6.400L2.800 9.500l6.400-.8z" fill="var(--yellow)"/>',
  fish: '<path d="M3 12q4.500-6 10.500-5t7.500 5q-1.500 4-7.500 5T3 12zM3 12L1.500 7.500M3 12l-1.500 4.500" fill="var(--orange)"/><path d="M16.500 11v.1"/>',
};
// What to stay away from in each, and what it makes of having had enough of them.
const DREAM_BAD = {
  sky: '<path d="M6 14.500q-4 0-4-3.500t4-3.500q1-4.500 5.500-4.500t5.500 4q5 0 5 4t-4 3.500z" fill="#8d90a8"/><path d="M12.500 11l-3 5h4l-2.500 5.500" fill="none" stroke="var(--yellow)" stroke-width="3"/>',
  rain: '<path d="M8 3h7v10l5 3q2 4-2 5H9q-2 0-2-3z" fill="#9fb58a"/><path d="M8 7h7"/>', // a wet sock
  sea: '<path d="M4 12q0-8.500 8-8.500t8 8.500z" fill="var(--pink)"/><path d="M6.500 12q-2 3 0 5t0 4M12 12q-2 3 0 5t0 4M17.500 12q-2 3 0 5t0 4"/>',
  moon: '<path d="M3 20l2.500-9 5-5.500 6.500 2L21 20z" fill="#a7a3b8"/><path d="M10 11l3 2.500"/>',
};
DREAM_BAD.parade = DREAM_BAD.sky;
DREAM_BAD.bounce = DREAM_BAD.sky;
DREAM_BAD.fishing = DREAM_BAD.rain;
DREAM_BAD.sled = '<path d="M12 2l5 6h-2.500l4 5.500H15l4.500 5.500h-15L9 13.500H5.500l4-5.500H7z" fill="var(--green)"/><path d="M12 19v3"/>'; // a tree
DREAM_BAD.haunt = '<path d="M4.500 21V11Q4.500 3 12 3t7.500 8v10L17 18.500 14.500 21 12 18.500 9.500 21 7 18.500z" fill="#fff"/><path d="M9.500 10.500v.1M14.500 10.500v.1" stroke-width="3"/><path d="M12 14v.1" stroke-width="3.400"/>';
// Each scene: how it's told, and who's in it. {name} is the dreamer, {friend} whoever it dreams of.
const DREAMS = {
  sky: { alone: '{name} can fly', both: '{name} and {friend} can fly' },
  rain: { alone: 'it’s raining the good stuff', both: 'it’s raining the good stuff' },
  parade: { alone: 'a parade, just for {name}', both: '{friend} is leading the parade' },
  sea: { alone: '{name} lives in the sea now', both: '{name} and {friend} live in the sea now' },
  sled: { alone: '{name} is on a hill that never ends', both: '{name} and {friend} are on a hill that never ends' },
  haunt: { alone: 'a big old house, and somebody’s in', both: '{name} and {friend} are staying the night in a big old house' },
  bounce: { alone: 'the ground is a trampoline', both: 'the ground is a trampoline, and {friend} is on it too' },
  fishing: { alone: '{name} has a boat', both: '{name} and {friend} have a boat' },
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
  woken: null, // { guy, won, thing, until, el }: up for a moment, because of you
  wins: { day: '', count: 0 },
  lastChat: {}, // id -> who it last talked to

  chatted(a, b) {
    this.lastChat[a.id] = b.id;
    this.lastChat[b.id] = a.id;
  },
  asleep: (guy) => guy.mode === 'sleep' && !guy.hidden && !guy.chat && guy.el.isConnected,

  tick(now, guys) {
    if (this.woken) this.react(now);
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
    el.className = 'dream-cloud by-head';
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
    openBubble(guy, 'dream-bubble', (el, bubble) => {
      el.innerHTML = `<div class="dream dream-${dream.scene}" role="img"></div>`;
      const stage = el.firstChild;
      stage.title = tellDream(dream, guy.name, dream.friend?.name);
      stage.setAttribute('aria-label', stage.title);
      const things = dream.scene === 'moon' ? 3 : dream.scene === 'haunt' ? 8 : 7;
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
      const join = pictureButton('play', 'join the dream', 'green');
      join.addEventListener('click', () => this.play(guy, dream, bubble));
      el.append(join);
    }, { may: (one) => this.asleep(one) });
  },
  // ---------- joining in ----------
  play(guy, dream, bubble) {
    const { el } = bubble;
    const { how, goal, ring, hook } = DREAM_PLAY[dream.scene];
    const s = newPlay(dream.scene);
    el.innerHTML = `<div class="dream dream-play dream-${dream.scene}"><span class="dream-score"></span><span class="dream-hearts"></span><i class="dream-time"></i></div><div class="dream-how" role="img"></div>`;
    const doIt = features.world.planted ? how.replace('click', 'tap').replace('your mouse', 'your finger').replace('move the mouse', 'slide your finger') : how; // on the phone page
    // What to do, what to go for, and what to stay away from.
    const told = el.querySelector('.dream-how');
    told.title = `${doIt}. ${goal} ${PLAY.goal} before ${guy.name} wakes up`;
    told.setAttribute('aria-label', told.title);
    told.innerHTML = `<b>${svgIcon(PICTURES[how.includes('click') ? 'click' : 'move'])}</b><b class="good">${this.thing(dream)}</b><b class="bad">${svgIcon(DREAM_BAD[dream.scene])}</b>`;
    const stage = el.firstChild;
    if (dream.scene === 'moon') stage.insertAdjacentHTML('afterbegin', '<span class="dream-ground"></span>');
    if (hook) stage.insertAdjacentHTML('beforeend', '<span class="dream-hook"></span>');
    if (ring) stage.insertAdjacentHTML('afterbegin', `<span class="dream-ring" style="left:${RING}px"></span>`);
    const player = this.actor(guy);
    const friend = dream.friend && this.actor(dream.friend);
    if (friend) stage.append(friend);
    stage.append(player);
    const input = { tap: false, x: s.x, y: s.y };
    const point = (e) => {
      const box = stage.getBoundingClientRect();
      input.x = ((e.clientX - box.left) / box.width) * PLAY.width;
      input.y = ((e.clientY - box.top) / box.height) * PLAY.height;
    };
    stage.addEventListener('pointermove', point);
    stage.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      point(e);
      input.tap = true;
    });
    bubble.playing = true; // it stays open, wherever the mouse goes
    bubble.place();
    const drawn = new Map(); // thing id -> its element
    const trail = []; // where it's been, for the friend coming along
    let last = null;
    const frame = (at) => {
      if (openedBubble !== bubble || !stage.isConnected) return;
      const [got, hearts] = [s.got, s.hearts];
      let ms = last === null ? 0 : Math.min(at - last, 100);
      last = at;
      // In small steps, so a slow screen doesn't make it any harder.
      for (; ms > 0 && !s.over; ms -= 17) {
        stepPlay(s, input, Math.min(ms, 17));
        input.tap = false;
      }
      this.drawPlay({ s, stage, player, friend, trail, drawn, dream });
      if (s.got > got) this.pop(player, 'got');
      if (s.hearts < hearts) this.pop(player, 'hurt');
      if (!s.over) return requestAnimationFrame(frame);
      return this.finish(guy, dream, bubble, s);
    };
    requestAnimationFrame(frame);
  },
  // Someone in the game: a small one of them, on a spot of its own that's moved about.
  actor({ color, id }) {
    const real = features.world.guys().find((other) => other.id === id);
    const el = document.createElement('span');
    el.className = 'dream-player';
    el.append(dachiPicture(color, { data: { ...real?.el.dataset } }));
    return el;
  },
  pop(el, how) {
    el.classList.remove('got', 'hurt');
    void el.offsetWidth; // from the start again
    el.classList.add(how);
  },
  drawPlay({ s, stage, player, friend, trail, drawn, dream }) {
    const put = (el, x, y) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    put(player, s.x, s.y);
    player.style.setProperty('--lean', `${Math.max(-25, Math.min(30, s.vy / 7))}deg`);
    player.classList.toggle('safe', s.time < s.safeUntil);
    trail.push([s.x, s.y]);
    if (trail.length > 14) trail.shift();
    if (friend) put(friend, trail[0][0] - (s.x > 60 ? 46 : -46), trail[0][1]);
    const here = new Set();
    for (const thing of s.things) {
      here.add(thing.id);
      if (!drawn.has(thing.id)) {
        const el = document.createElement('span');
        el.className = `dream-bit${thing.bad ? ' bad' : ''}`;
        el.innerHTML = thing.bad ? svgIcon(DREAM_BAD[s.scene]) : this.thing(dream);
        stage.append(el);
        drawn.set(thing.id, el);
      }
      put(drawn.get(thing.id), thing.x, thing.y);
    }
    for (const [id, el] of drawn) {
      if (here.has(id)) continue;
      el.remove();
      drawn.delete(id);
    }
    if (s.hook) stage.querySelector('.dream-hook').style.height = `${14 + s.hook.down}px`;
    stage.querySelector('.dream-ring')?.classList.toggle('beat', s.time - s.beat < 140);
    const score = `${s.got}/${PLAY.goal}`;
    if (stage.querySelector('.dream-score').textContent !== score) stage.querySelector('.dream-score').textContent = score;
    const hearts = stage.querySelector('.dream-hearts');
    if (hearts.childElementCount !== Math.max(0, s.hearts)) hearts.innerHTML = svgIcon(CHAT_ICONS.heart).repeat(Math.max(0, s.hearts));
    stage.querySelector('.dream-time').style.scale = `${1 - s.time / PLAY.ms} 1`;
  },
  finish(guy, dream, bubble, s) {
    const won = s.over === 'won';
    bubble.playing = false;
    bubble.stay();
    const { el } = bubble;
    el.firstChild.classList.add(won ? 'won' : 'lost');
    const told = el.querySelector('.dream-how');
    told.title = won ? `best dream ever! wake ${guy.name} up to hear about it` : `it’s turning into a bad dream. ${s.got} of ${PLAY.goal}. ${guy.name} may hold it against you`;
    told.setAttribute('aria-label', told.title);
    told.innerHTML = `<b class="${won ? 'good' : 'bad'}">${svgIcon(won ? CHAT_ICONS.heart : PICTURES.storm)}</b>`;
    const buttons = document.createElement('div');
    buttons.className = 'dream-buttons';
    const button = (picture, text, color, run) => {
      const one = pictureButton(picture, text, color);
      one.addEventListener('click', run);
      buttons.append(one);
    };
    if (!won) button('again', 'try again', 'green', () => this.play(guy, dream, bubble));
    button('bell', `wake ${guy.name} up`, won ? 'green' : 'orange', () => {
      bubble.close();
      this.wake(guy, dream, won);
    });
    el.append(buttons);
    bubble.place();
    if (!won) return;
    const day = new Date().toDateString();
    this.wins = { day, count: this.wins.day === day ? this.wins.count + 1 : 1 };
    if (this.wins.count <= DREAM_WINS && features.me()) features.tell('won', features.me());
  },

  // ---------- waking it up ----------
  // Only here, on your screen. Whoever it belongs to is still away, so in a moment it lies down again.
  wake(guy, dream, won) {
    if (!this.asleep(guy)) return;
    this.settle(); // one at a time
    guy.holds.add('dreams');
    guy.setMode('rouse');
    // You were in its dream, so it thinks of you when it wakes, and how you did changes how close it is to your dachi.
    const me = features.me();
    const you = me && me !== guy ? me : null;
    if (you) noteDream(you, guy, won);
    this.woken = { guy, won, you, thing: this.thing(dream), until: null, el: null };
    features.tell('happened', won ? 'dream' : 'nightmare', [guy]);
  },
  react(now) {
    const { guy, won, you, thing, until } = this.woken;
    if (until === null) {
      if (guy.mode === 'rouse') return;
      if (guy.mode !== 'walk' || !guy.el.isConnected) return this.settle();
      this.woken.until = now + REACT_MS;
      guy.el.classList.add(won ? 'glee' : 'sad');
      const el = document.createElement('div');
      el.className = 'say dream-told';
      el.innerHTML = won ? `${thing}${chatPicture('heart')}` : `${svgIcon(DREAM_BAD.sky)}${chatPicture('tired')}`;
      if (you) {
        const head = headSvg();
        head.style.setProperty('--c', you.color);
        el.prepend(head);
        guy.el.classList.toggle('left', you.x < guy.x); // and looks at you
      }
      guy.el.append(el);
      this.woken.el = el;
    } else if (now >= until || guy.mode !== 'walk' || guy.hidden || !guy.el.isConnected) this.settle();
  },
  settle() {
    if (!this.woken) return;
    const { guy, el } = this.woken;
    this.woken = null;
    el?.remove();
    guy.el.classList.remove('glee', 'sad');
    guy.holds.delete('dreams');
    guy.nextDecision = 0; // back to bed
  },

  leaving(guy) {
    if (this.woken?.guy === guy) this.settle();
    if (this.now?.guy !== guy) return;
    this.now.el.remove();
    this.now = null;
  },
});

if (typeof module !== 'undefined') module.exports = { dreamUp, tellDream, DREAMS };
