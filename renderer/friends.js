// Who to show, from who's in the room. Mostly that's simply everyone in it, except friends on the phone
// page (phone/). Once they leave the page, the phone soon cuts its connection, so they vanish from the
// room. That isn't quitting: they're on their phone, looking at something else. So they stay on screen,
// distracted, until they come back, they say "bye" (the page's Leave button), or it's been hours.
const DISTRACTED_MS = 3 * 60 * 60 * 1000;

const distracted = (friend, since) => ({ ...friend, typing: false, since, activity: { kind: 'distracted', label: 'distracted' } });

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
    const { name, color, custom, activity, face, typing, phone } = friend;
    if (activity.kind === 'bye') continue;
    const clean = { name, color, custom, activity, face, typing: typing === true, phone: phone === true };
    // They say when they started. If not (an older app, or a phone, which can't say when it was put away),
    // it's when we first heard. Their clock may be ahead of ours.
    const since = Number.isFinite(friend.since) ? Math.min(friend.since, now) : sinceWhen(before.get(id), activity, now);
    const away = clean.phone && activity.kind === 'distracted';
    friends.set(id, away ? distracted(clean, since) : { ...clean, since });
  }
  for (const [id, friend] of before) {
    if (here.has(id) || !friend.phone) continue;
    const since = friend.activity.kind === 'distracted' ? friend.since : now;
    if (now - since < DISTRACTED_MS) friends.set(id, distracted(friend, since));
  }
  return friends;
}

// Between news from the room: being distracted runs out after a few hours.
function ageFriends(friends, now) {
  const here = [...friends].filter(([, f]) => f.activity.kind !== 'distracted');
  return mergeFriends(friends, here, now);
}

if (typeof module !== 'undefined') module.exports = { mergeFriends, ageFriends, sinceWhen, howLong, DISTRACTED_MS };
