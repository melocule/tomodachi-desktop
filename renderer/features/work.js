// What counts as work. Click a laptop's screen to say that what's on it is distracting, or to give its owner props for working.
// Your dachi goes over and says it to theirs, on everybody's screen.
//
// Calling something distracting also puts it on the group's list, and what's on the list doesn't grow flowers (shop.js). It
// starts out as social media and YouTube, and the list button is where to take something off, those too. Whoever said
// something about a site last, wins. Everyone keeps the whole list and passes it on, so it outlives whoever's online.

// ---------- the rules ----------
const DISTRACTING = [
  'youtube.com', 'instagram.com', 'tiktok.com', 'facebook.com', 'x.com', 'reddit.com', 'threads.com', 'snapchat.com', 'pinterest.com',
  'tumblr.com', 'bsky.app', 'weibo.com', 'xiaohongshu.com', 'douyin.com',
];
// The same place by another name: its app, or where it used to be.
const SAME_SITE = {
  'twitter.com': 'x.com', 'threads.net': 'threads.com', 'youtu.be': 'youtube.com', 'rednote.com': 'xiaohongshu.com', 'app:X': 'x.com',
  'app:Twitter': 'x.com', 'app:Bluesky': 'bsky.app', 'app:rednote': 'xiaohongshu.com',
  ...Object.fromEntries(['YouTube', 'Instagram', 'TikTok', 'Facebook', 'Reddit', 'Threads', 'Snapchat', 'Pinterest', 'Tumblr'].map((app) => [`app:${app}`, `${app.toLowerCase()}.com`])),
};
const STILL_WORK = ['music.youtube.com', 'studio.youtube.com']; // on one of those sites, but not what they're on the list for
const LIST_MOST = 60; // sites with something said about them: the newest
const SAID_MOST = 6; // things you've said that are still going round
const SAID_KEPT = 12 * 60 * 60_000; // ms it waits for whoever it's for to be there
const SAID_SEEN = 3 * 60_000; // and for everyone else, who only happens to see it
const SAID_AGAIN = 60_000; // ms before you can say something to the same person again
const MINUTE = 60_000;

// What an activity is on the list as: a host, or 'app:Name'. '' if there's nothing to go by (a private window, a call).
function siteOf({ kind, host, app } = {}) {
  const site = kind === 'web' ? cleanSite(String(host ?? '').toLowerCase().replace(/^(www|m|mobile)\./, '')) : kind === 'app' ? cleanSite(`app:${app ?? ''}`) : '';
  return Object.hasOwn(SAME_SITE, site) ? SAME_SITE[site] : site;
}
const cleanSite = (site) => (typeof site === 'string' && (/^[a-z0-9][a-z0-9.-]{0,59}$/.test(site) || /^app:[^<>&"]{1,40}$/.test(site)) ? site : '');
const activityOf = (site) => (site.startsWith('app:') ? { kind: 'app', app: site.slice(4) } : { kind: 'web', host: site });

// list: { site: the minute it was put on, or minus the minute it was taken off }. Small, since everyone passes it on.
function cleanList(raw, now) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const most = Math.ceil(now / MINUTE); // someone whose clock is ahead doesn't get the last word forever
  const said = Object.entries(raw).filter(([site, at]) => cleanSite(site) && Number.isInteger(at) && at !== 0);
  return Object.fromEntries(said.map(([site, at]) => [site, Math.sign(at) * Math.min(Math.abs(at), most)]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, LIST_MOST));
}
function mergeLists(lists, now) {
  const all = {};
  for (const list of lists) {
    for (const [site, at] of Object.entries(cleanList(list, now))) {
      const [was, is] = [Math.abs(all[site] ?? 0), Math.abs(at)];
      if (is > was || (is === was && at > all[site])) all[site] = at; // in the same minute: on the list
    }
  }
  return cleanList(all, now);
}
function isDistracting(site, list) {
  if (!site) return false;
  if (Object.hasOwn(list, site)) return list[site] > 0;
  if (DISTRACTING.includes(site)) return true;
  if (site.startsWith('app:') || STILL_WORK.includes(site)) return false;
  // old.reddit.com is reddit.com. That's only for the ones we start with: google.com on the list isn't docs.google.com.
  const parts = site.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    if (DISTRACTING.includes(parent)) return (list[parent] ?? 1) > 0;
  }
  return false;
}
// Everything on it now, the newest first.
function onTheList(list) {
  const added = Object.keys(list).filter((site) => list[site] > 0);
  return [...added, ...DISTRACTING.filter((site) => !Object.hasOwn(list, site))];
}
// At a computer: is this work? Not with nothing open, nor in a private window, where there's no telling.
const isWork = (activity, list) => ['app', 'web', 'meeting'].includes(activity?.kind) && !isDistracting(siteOf(activity), list);

// What people say to each other: [{ id, to, what: 'props' or 'slack', site, at }].
function cleanSaid(raw, now) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((one) => one && ['id', 'to'].every((key) => typeof one[key] === 'string' && one[key] && one[key].length <= 80) && ['props', 'slack'].includes(one.what) && Number.isFinite(one.at) && now - one.at < SAID_KEPT)
    .slice(-SAID_MOST)
    .map(({ id, to, what, site, at }) => ({ id, to, what, site: cleanSite(site), at }));
}
// 0 is whoever went over to say it.
function saidScript({ what, site }) {
  if (what === 'props') return [{ who: 0, say: ['laptop', 'thumb'] }, { who: 1, say: ['happy'] }, { who: 0, say: ['sparkle', 'heart'], glee: true }];
  return [{ who: 0, say: ['eyes'] }, { who: 0, say: site ? [activityOf(site), { nope: true }] : [{ nope: true }] }, { who: 1, say: ['oops'] }, { who: 0, say: ['laptop', 'exclaim'] }];
}

// ---------- doing it ----------
const NOPE = '<circle cx="12" cy="12" r="8.500" fill="none" stroke="var(--red)" stroke-width="4"/><path d="M6.500 6.500l11 11" stroke="var(--red)" stroke-width="4"/>';
const WORK_LIST = '<path d="M9 6h11M9 12h11M9 18h11M4.500 6v.1M4.500 12v.1M4.500 18v.1"/>';
const nameOfSite = (site) => (site.startsWith('app:') ? site.slice(4) : site.replace(/\.com$/, ''));

features.add('work', {
  mine: { list: {}, said: [], heard: [] }, // heard: the last things others said that have been acted out here
  waiting: [], // to be acted out: { key, from, to, say, mine }
  checked: 0,

  start() {
    const now = Date.now();
    const saved = features.load('work');
    this.mine = {
      list: cleanList(saved?.list, now),
      said: cleanSaid(saved?.said, now),
      heard: Array.isArray(saved?.heard) ? saved.heard.filter((key) => typeof key === 'string').slice(-100) : [],
    };
  },
  keep() {
    features.save('work', this.mine);
  },
  share() {
    const said = cleanSaid(this.mine.said, Date.now());
    const { list } = this.mine;
    if (!said.length && !Object.keys(list).length) return undefined;
    return { ...(said.length && { said }), ...(Object.keys(list).length && { list }) };
  },

  // ---------- the list ----------
  distracting(activity) {
    return isDistracting(siteOf(activity), this.mine.list);
  },
  // For shop.js: does this grow flowers?
  working(activity) {
    return isWork(activity, this.mine.list);
  },
  // For the phone page: it's lying there open, but you're watching YouTube on your computer.
  slacking() {
    const me = features.me();
    return Boolean(me && this.distracting(me.activity));
  },
  mark(site, on) {
    if (!cleanSite(site)) return;
    this.mine.list = mergeLists([{ ...this.mine.list, [site]: (on ? 1 : -1) * Math.ceil(Date.now() / MINUTE) }], Date.now());
    this.keep();
    features.world.changed();
  },

  // ---------- telling someone ----------
  whose: (id) => features.world.whose?.(id) ?? id,
  tell(guy, what) {
    const now = Date.now();
    const to = guy.id;
    if (this.mine.said.some((one) => one.to === to && now - one.at < SAID_AGAIN)) return false;
    const site = what === 'slack' ? siteOf(guy.activity) : '';
    const one = { id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, to, what, site, at: now };
    this.mine.said = cleanSaid([...this.mine.said.filter((other) => other.to !== to), one], now);
    if (site && !isDistracting(site, this.mine.list)) this.mine.list = mergeLists([{ ...this.mine.list, [site]: Math.ceil(now / MINUTE) }], now);
    this.waiting.push({ key: one.id, from: features.world.self, to, say: one });
    this.keep();
    features.world.changed();
    return true;
  },
  listen(now) {
    const lists = [this.mine.list];
    for (const [id, friend] of features.world.everyone()) {
      const theirs = friend.extras?.work;
      if (!theirs) continue;
      lists.push(theirs.list);
      for (const say of cleanSaid(theirs.said, now)) {
        const key = `${id}/${say.id}`;
        if (this.mine.heard.includes(key) || this.waiting.some((one) => one.key === key)) continue;
        this.waiting.push({ key, from: id, to: say.to, say });
      }
    }
    const list = mergeLists(lists, now);
    if (JSON.stringify(list) === JSON.stringify(this.mine.list)) return;
    this.mine.list = list; // friends get it along with whatever's shared next
    this.keep();
  },
  done(one) {
    this.waiting = this.waiting.filter((other) => other !== one);
    this.mine.heard = [...this.mine.heard, one.key].slice(-100);
    this.keep();
  },
  tick(at, guys) {
    if (at - this.checked < 1000) return;
    this.checked = at;
    const now = Date.now();
    this.listen(now);
    const guyOf = (id) => guys.find((guy) => guy.id === this.whose(id));
    for (const one of [...this.waiting]) {
      const forMe = this.whose(one.to) === features.world.self;
      if (now - one.say.at > (forMe ? SAID_KEPT : SAID_SEEN)) {
        this.done(one);
        continue;
      }
      const [from, to] = [guyOf(one.from), guyOf(one.to)];
      if (!from || !to || from === to || !canTell(from) || !canTell(to) || from.errand || to.errand) continue;
      from.errand = { to, casual: true, script: saidScript(one.say), said: () => this.done(one) };
    }
  },
  picture: (what) => (what?.nope ? svgIcon(NOPE) : ''),

  // ---------- the bubble ----------
  // You clicked a dachi's laptop.
  laptop(guy) {
    if (guy.npc || !upright(guy)) return false;
    openBubble(guy, 'work-bubble', (el, bubble) => this.draw(el, bubble, guy), { may: (one) => upright(one) && one.mode === 'sit' });
    return true;
  },
  draw(el, bubble, guy) {
    const mine = guy.id === features.world.self;
    const site = siteOf(guy.activity);
    const name = nameOfSite(site);
    el.innerHTML = '<div class="work-buttons"></div><output aria-hidden="true"></output>';
    const says = el.lastChild;
    const button = (html, label, color, run) => {
      const one = document.createElement('button');
      one.className = color;
      one.innerHTML = html;
      one.setAttribute('aria-label', label);
      for (const on of ['mouseenter', 'focus']) one.addEventListener(on, () => (says.textContent = label));
      one.addEventListener('mouseleave', () => (says.textContent = ''));
      one.addEventListener('click', () => run(one));
      el.firstChild.append(one);
      return one;
    };
    const say = (what) => (one) => {
      if (!this.tell(guy, what)) {
        says.textContent = 'you just told them';
        return shake(one);
      }
      return bubble.close();
    };
    if (!mine) button(chatPicture('thumb'), 'good work!', 'green', say('props'));
    // Not a call, nor the phone page: those aren't what's distracting them.
    if (mine ? site : site || guy.activity.kind === 'incognito') {
      const on = isDistracting(site, this.mine.list);
      const picture = `<span class="work-nope">${site ? `<span class="work-site">${this.siteScreen(guy.activity)}</span>` : chatPicture('eyes')}${svgIcon(NOPE)}</span>`;
      const red = button(picture, mine ? (on ? `${name} is work` : `${name} is distracting`) : 'that’s distracting', 'red', mine ? () => {
        this.mark(site, !on);
        bubble.refresh();
      } : say('slack'));
      if (mine) red.setAttribute('aria-pressed', String(on));
    }
    button(svgIcon(WORK_LIST), 'what’s distracting', 'white', () => this.openList(guy));
  },
  // What it looks like on a laptop, or a globe if we don't know.
  siteScreen(activity) {
    const known = safeImage(activity.icon) || (activity.kind === 'web' ? sitePreview(activity.host) || SITE_ICONS[activity.host] : true);
    return known ? screenFor(activity, '#fff') : chatPicture('globe');
  },
  // Everything on the list. Click one to take it off; it stays there, faded, so you can put it back.
  openList(guy) {
    const { list } = this.mine;
    const sites = onTheList(list);
    openBubble(guy, 'work-bubble work-listed', (el) => {
      el.innerHTML = '<div class="work-list"></div>';
      for (const site of sites) {
        const button = document.createElement('button');
        const activity = activityOf(site);
        const known = site.startsWith('app:') ? sitePreview.app(activity.app) : sitePreview(site) || SITE_ICONS[site];
        button.innerHTML = `<span class="work-site">${this.siteScreen(activity)}</span>`;
        if (!known) {
          const name = document.createElement('small'); // the only way to tell
          name.textContent = nameOfSite(site);
          button.append(name);
        }
        const draw = () => {
          const on = isDistracting(site, this.mine.list);
          button.setAttribute('aria-pressed', String(on));
          button.title = `${nameOfSite(site)}: ${on ? 'distracting' : 'work'}`;
          button.setAttribute('aria-label', button.title);
        };
        button.addEventListener('click', () => {
          this.mark(site, !isDistracting(site, this.mine.list));
          draw();
        });
        draw();
        el.firstChild.append(button);
      }
    });
  },
  leaving(guy) {
    if (openedBubble?.guy === guy) openedBubble.close();
  },
});

// They can be walked up to, or walk up, whatever they're doing: only not while they're away, busy with someone, or in your hand.
const canTell = (guy) => canChat(guy) && guy !== held && !guy.paused && ['walk', 'sit', 'think', 'distracted'].includes(guy.mode) && !['away', 'afk'].includes(guy.activity.kind) && !guy.el.classList.contains('editing');

if (typeof module !== 'undefined') module.exports = { siteOf, cleanList, mergeLists, isDistracting, isWork, onTheList, cleanSaid, saidScript, DISTRACTING };
