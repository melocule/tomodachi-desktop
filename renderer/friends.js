// Who to show, from who's in the room. Mostly that's simply everyone in it, except friends on the phone
// page (phone/). Once they leave the page, the phone soon cuts its connection, so they vanish from the
// room. That isn't quitting: they're on their phone, looking at something else. So they stay on screen,
// distracted, until they come back, they say "bye" (the page's Leave button), or it's been hours.
const DISTRACTED_MS = 3 * 60 * 60 * 1000;

function distracted(friend, since, now) {
  const minutes = Math.floor((now - since) / 60_000);
  const label = minutes >= 1 ? `distracted for ${minutes} min` : 'distracted';
  return { ...friend, typing: false, since, activity: { kind: 'distracted', label } };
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
    const away = clean.phone && activity.kind === 'distracted';
    friends.set(id, away ? distracted(clean, before.get(id)?.since ?? now, now) : clean);
  }
  for (const [id, friend] of before) {
    if (here.has(id) || !friend.phone) continue;
    const since = friend.since ?? now;
    if (now - since < DISTRACTED_MS) friends.set(id, distracted(friend, since, now));
  }
  return friends;
}

// Between news from the room: "distracted for 5 min" counts up, and runs out after a few hours.
function ageFriends(friends, now) {
  const here = [...friends].filter(([, f]) => f.activity.kind !== 'distracted');
  return mergeFriends(friends, here, now);
}

if (typeof module !== 'undefined') module.exports = { mergeFriends, ageFriends, DISTRACTED_MS };
