// The dachi news: the day after, a paper turns up by your dachi's head. Click it for a few very important stories about
// what they got up to on your screen: who danced, who chatted, who can't stand broccoli. Never about what anyone did
// on their computer, and nobody else sees it.
const NEWS_MOST = 3; // stories in one paper
const NEWS_LEAST = 2; // fewer, and there's no paper that day
const NEWS_KEEP = 60; // things to remember of a day
const NEWS_PAPER = '<path d="M3.500 4.500h14v15.500h-12q-2 0-2-2z" fill="#fff"/><path d="M17.500 9h3v9q0 2-2 2t-1-2"/><path d="M6.500 8h8M6.500 12h3.500M6.500 15.500h3.500M13 12h1.500v3.500H13z"/>';
// {a}, {b}, {c}: who. {what}: a snack, say. {n}: how many times that day.
const STORIES = {
  band: ['{a}, {b} and {c} played a concert. it sold out', 'live tonight: {a}, {b} and {c}'],
  squabble: ['{a} and {b} fell out, then made up. experts are relieved'],
  bought: ['{a} has {what} now. heads are turning', 'fashion: {a} was seen in {what}'],
  love: ['{a} tried {what} and wants it on every menu', '{a} and {what}: a love story'],
  yuck: ['{a} says no to {what}. “never again”'],
  catch: ['{a} and {b} played catch. nobody kept score', 'sports: {a} 1, {b} 1'],
  party: ['{a} and {b} danced together. the floor is recovering'],
  share: ['{a} shared a rice ball with {b}. half each, exactly'],
  chat: ['{a} and {b} talked {n} times. sources won’t say what about', '{a} and {b}: still talking'],
  dream: ['{a} woke up from the best dream ever and told everyone'],
  nightmare: ['{a} had a bad dream about socks. {a} is fine'],
  dance: ['{a} was seen dancing alone. witnesses clapped'],
  read: ['{a} read a whole page. a review is expected'],
  nod: ['{a} fell asleep standing up, and denies it'],
  hum: ['{a} has had the same song in its head all day'],
  stretch: ['{a} stretched. {a} feels great'],
};

// The stories for a day's events ([{ what, who: [names], thing }]): the rarest kinds first, no kind twice.
function writeNews(events, random = Math.random) {
  const stories = [];
  for (const kind of Object.keys(STORIES)) {
    const all = events.filter(({ what }) => what === kind);
    if (!all.length || stories.length >= NEWS_MOST) continue;
    // Whoever did it most.
    const counts = new Map();
    for (const event of all) {
      const key = JSON.stringify([event.who, event.thing]);
      counts.set(key, { event, n: (counts.get(key)?.n ?? 0) + 1 });
    }
    const { event, n } = [...counts.values()].reduce((best, one) => (one.n > best.n ? one : best));
    const fits = STORIES[kind].filter((text) => n > 1 || !text.includes('{n}'));
    const text = fits[Math.floor(random() * fits.length)];
    if (!text) continue;
    const words = { a: event.who[0], b: event.who[1], c: event.who[2], what: event.thing, n };
    stories.push(text.replace(/\{(\w+)\}/g, (_, word) => words[word] ?? 'someone'));
  }
  return stories.length >= NEWS_LEAST ? stories : [];
}

features.add('news', {
  day: '', // the one being written down
  events: [],
  paper: null, // { day, stories }: not read yet

  start() {
    const saved = features.load('news');
    if (Array.isArray(saved?.events)) {
      this.events = saved.events.filter((e) => typeof e?.what === 'string' && Array.isArray(e.who)).slice(-NEWS_KEEP);
      this.day = String(saved.day ?? '');
    }
    if (Array.isArray(saved?.paper?.stories)) this.paper = { stories: saved.paper.stories.map(String) };
  },
  keep() {
    features.save('news', { day: this.day, events: this.events, paper: this.paper });
  },
  happened(what, guys, thing) {
    if (!Object.hasOwn(STORIES, what)) return;
    this.events = [...this.events, { what, who: guys.map(({ name }) => name), ...(thing && { thing }) }].slice(-NEWS_KEEP);
    this.keep();
  },
  chatted(a, b) {
    // The same two, whoever went over.
    this.happened('chat', [a, b].sort((x, y) => (x.name < y.name ? -1 : 1)));
  },
  tick() {
    const today = new Date().toDateString();
    if (this.day !== today) {
      const stories = this.day ? writeNews(this.events) : [];
      if (stories.length) this.paper = { stories };
      this.day = today;
      this.events = [];
      this.keep();
    }
    const me = features.me();
    if (!me) return;
    const shown = me.el.querySelector('.news-paper');
    if (!this.paper) return shown?.remove();
    if (shown) return;
    const button = document.createElement('button');
    button.className = 'news-paper';
    button.setAttribute('aria-label', 'the dachi news');
    button.innerHTML = svgIcon(NEWS_PAPER);
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.read(me);
    });
    me.el.append(button);
  },
  read(me) {
    const { stories } = this.paper;
    const opened = openBubble(me, 'news-bubble', (el) => {
      el.innerHTML = '<h2>the dachi news</h2><hr>';
      for (const story of stories) {
        const p = document.createElement('p');
        p.textContent = story;
        el.append(p);
      }
    });
    if (!opened) return;
    this.paper = null;
    this.keep();
  },
});

if (typeof module !== 'undefined') module.exports = { writeNews, STORIES };
