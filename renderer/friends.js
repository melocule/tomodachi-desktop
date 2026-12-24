// Who to show, from who's in the room. Mostly that's simply everyone in it, but some vanish from the room
// without having quit, so they stay on screen until they come back, they say "bye", or it's been hours:
// - Friends on the phone page (phone/). Once they leave the page, the phone soon cuts its connection. They're
//   on their phone, looking at something else: distracted.
// - Friends on a laptop that went to sleep: asleep too. (Older apps don't say "bye" when they quit, so
//   theirs just go. `saysBye` is how an app tells us that it does.)
// - Friends who said on the phone page that they're ditching. They're not on screen, but we remember it, so their sleeping
//   laptop doesn't bring their dachi back (people.js): gone.
const DISTRACTED_MS = 3 * 60 * 60 * 1000;
const ASLEEP_MS = 24 * 60 * 60 * 1000;

// What friends get to know about you: this, and nothing else. Where your dachi is, who it's chatting or friends
// with, and the AI agents are all only on your own screen. `extras` is its personality, and your votes on
// theirs: what the features share (features.js). `person` is the same on your phone and laptop once you've linked them,
// so you get one dachi (people.js).
const newsOf = ({ name, color, custom, activity, face, typing, since, extras, person }) =>
  ({ name, color, custom, activity, face, typing, since, saysBye: true, ...(extras && { extras }), ...(person && { person }) });
const plainExtras = (extras) => (typeof cleanExtras === 'function' ? cleanExtras(extras) : undefined);

const distracted = (friend, since) => ({ ...friend, typing: false, since, activity: { kind: 'distracted', label: 'distracted' } });

const asleep = (friend, since) =>
  ({ ...friend, typing: false, since, dropped: true, activity: { kind: 'away', label: 'asleep' }, ...(friend.extras && { extras: lastingExtras(friend.extras) }) });
// What's still true of someone who isn't there: not the song that was on.
const lastingExtras = (extras) => (typeof stillExtras === 'function' ? stillExtras(extras) : extras);

// When someone started what they're doing now. `before`: them as of a moment ago, if known.
function sinceWhen(before, activity, now) {
  const same = before?.activity.kind === activity.kind && before.activity.label === activity.label;
  return (same ? before.since : now) ?? now;
}

// "8 min", "1 hr 20 min", "2 days". Nothing for the first minute, or if nobody knows.
function howLong(since, now) {
  const minutes = Math.floor((now - since) / 60_000);
  if (!(minutes >= 1)) return '';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 day' : `${days} days`;
}

// `before`: what this returned last time (id -> friend). `opened`: [id, friend] for everyone in the room
// now, with null for messages our group's key didn't open.
function mergeFriends(before, opened, now) {
  const friends = new Map();
  const here = new Set();
  for (const [id, friend] of opened) {
    if (!friend?.activity) continue; // not locked with our group's secret: not one of us
    here.add(id);
    const { name, color, custom, activity, face, typing, phone, saysBye } = friend;
    const extras = plainExtras(friend.extras);
    if (activity.kind === 'bye' && !(phone && friend.ditched)) continue;
    const clean = { name, color, custom, activity, face, typing: typing === true, phone: phone === true, saysBye: saysBye === true, ...(extras && { extras }) };
    if (typeof friend.person === 'string' && friend.person.length <= 64) clean.person = friend.person;
    if (activity.kind === 'bye') {
      const known = before.get(id);
      friends.set(id, { ...clean, activity: { kind: 'gone', label: 'gone' }, since: known?.activity.kind === 'gone' ? known.since : now });
      continue;
    }
    // They say when they started. If not (an older app, or a phone, which can't say when it was put away),
    // it's when we first heard. Their clock may be ahead of ours.
    const since = Number.isFinite(friend.since) ? Math.min(friend.since, now) : sinceWhen(before.get(id), activity, now);
    const away = clean.phone && activity.kind === 'distracted';
    friends.set(id, away ? distracted(clean, since) : { ...clean, since });
  }
  for (const [id, friend] of before) {
    if (here.has(id)) continue;
    const { kind } = friend.activity;
    if (kind === 'gone') {
      if (now - friend.since < ASLEEP_MS) friends.set(id, friend);
    } else if (friend.phone) {
      const since = kind === 'distracted' ? friend.since : now;
      if (now - since < DISTRACTED_MS) friends.set(id, distracted(friend, since));
    } else if (friend.saysBye) {
      const since = kind === 'away' ? friend.since : now; // it was already napping
      if (now - since < ASLEEP_MS) friends.set(id, asleep(friend, since));
    }
  }
  return friends;
}

// Between news from the room: being distracted runs out after a few hours, and so does being asleep.
function ageFriends(friends, now) {
  const here = [...friends].filter(([, f]) => f.activity.kind !== 'distracted' && f.activity.kind !== 'gone' && !f.dropped);
  return mergeFriends(friends, here, now);
}

if (typeof module !== 'undefined') module.exports = { newsOf, mergeFriends, ageFriends, sinceWhen, howLong, DISTRACTED_MS, ASLEEP_MS };
