// When it's on its own for a while, you can see what's on its mind: something it likes to talk about, a
// friend it hasn't seen for a bit, or nothing much.
const THOUGHT_MS = 4500; // how long one shows
const THOUGHT_GAP = 25_000; // ms between any two on the screen, at least...
const THOUGHT_MORE = 50_000; // ...and up to this much more

// Pictures to think in. likes: its topics. missed: someone it's friends with and not standing by, or null.
function thoughtAbout({ likes, missed, hour }, random = Math.random) {
  const idle = [['dots'], [hour >= 6 && hour < 18 ? 'sun' : 'moon'], ['coffee'], ['riceball', 'question']];
  const all = [...likes.map((topic) => [{ topic }]), ...(missed ? [[{ head: missed }], [{ head: missed }, 'heart']] : []), idle[Math.floor(random() * idle.length)]];
  return all[Math.floor(random() * all.length)];
}

features.add('thoughts', {
  next: 0,
  showing: null, // { guy, el, until }

  tick(now, guys) {
    if (this.showing) {
      const { guy, el, until } = this.showing;
      if (now < until && this.free(guy)) return;
      el.remove();
      guy.el.classList.remove('thinking-of');
      this.showing = null;
      this.next = now + THOUGHT_GAP + Math.random() * THOUGHT_MORE;
      return;
    }
    this.next ||= now + 8000; // let everyone arrive
    if (now < this.next) return;
    const thinkers = guys.filter((guy) => this.free(guy));
    if (!thinkers.length) return;
    this.think(thinkers[Math.floor(Math.random() * thinkers.length)], now, guys);
  },
  // Up, in nobody's company, and not doing something that matters.
  free: (guy) =>
    guy.el.isConnected && !guy.hidden && !guy.chat && !guy.errand && !guy.goodbye && !guy.activity.done && ['walk', 'sit'].includes(guy.mode) &&
    !['meeting', 'incognito', 'away', 'afk'].includes(guy.activity.kind) && !guy.el.matches('.has-bubble, .editing, .show-tag, .glee'),
  think(guy, now, guys) {
    const friends = guys.filter((other) => other !== guy && levelBetween(guy, other) > 0 && Math.abs(other.x - guy.x) > 200);
    const missed = friends[Math.floor(Math.random() * friends.length)];
    const likes = features.get('topics')?.list(guy) ?? [];
    const pictures = thoughtAbout({ likes, missed: missed?.color ?? null, hour: new Date().getHours() });
    const el = document.createElement('div');
    el.className = 'say thought';
    el.innerHTML = pictures.map(chatPicture).join('');
    guy.el.append(el);
    guy.el.classList.add('thinking-of');
    this.showing = { guy, el, until: now + THOUGHT_MS };
  },
  // Someone's head, in their color.
  picture(what) {
    if (!what?.head) return '';
    const head = headSvg();
    head.style.setProperty('--c', what.head);
    return head.outerHTML;
  },
});

if (typeof module !== 'undefined') module.exports = { thoughtAbout };
