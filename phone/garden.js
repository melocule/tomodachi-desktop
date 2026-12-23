// Everyone's flowers. The field starts out bare. You grow one for every 30 minutes you stay without leaving
// the page, and lose one for every 24 hours you're away. There's no server to keep them: your phone keeps yours
// and tells friends about them, and remembers what it last heard of theirs.
//
// Flowers are counted, not listed: numbers `lost` up to `grown` are standing, and `seed` says where each
// one grows, so it's in the same spot on every phone. Their color isn't kept: it's always their owner's.
export const GROW_MS = 30 * 60_000;
export const WILT_MS = 24 * 60 * 60_000;
const MOST_DRAWN = 300; // per person

export const newFlowers = (now) => ({ seed: Math.floor(Math.random() * 2 ** 32), grown: 0, lost: 0, seenAt: now });

const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
export function isFlowers(f) {
  return isCount(f?.seed) && isCount(f.grown) && isCount(f.lost) && f.lost <= f.grown && Number.isFinite(f.seenAt);
}

// How many are gone by now: the oldest go first.
function lostBy(flowers, now) {
  const days = Math.max(0, Math.floor((now - flowers.seenAt) / WILT_MS));
  return Math.min(flowers.grown, flowers.lost + days);
}

// You're here: settle what you lost while away, and count the next time away from now.
export const visit = (flowers, now) => ({ ...flowers, lost: lostBy(flowers, now), seenAt: now });

export const grow = (flowers) => ({ ...flowers, grown: flowers.grown + 1 });

// How many flowers staying this long has earned.
export const earned = (ms) => Math.max(0, Math.floor(ms / GROW_MS));

// What to remember of friends' flowers (id -> { name, color, flowers }), given who's in the room now
// ([id, message]). Friends who aren't there keep the flowers they had, which wilt.
export function remember(garden, opened, now) {
  const next = { ...garden };
  for (const [id, friend] of opened) {
    if (friend?.activity?.kind === 'bye') delete next[id]; // left the group, and took their flowers along
    else if (friend?.activity && isFlowers(friend.flowers)) {
      const { seed, grown, lost, seenAt } = friend.flowers;
      const here = friend.activity.kind !== 'distracted';
      const last = here ? now : Math.min(now, Math.max(seenAt, next[id]?.flowers.seenAt ?? 0));
      next[id] = { name: friend.name, color: friend.color, flowers: { seed, grown, lost, seenAt: last } };
    }
  }
  for (const [id, { flowers }] of Object.entries(next)) if (lostBy(flowers, now) === flowers.grown) delete next[id];
  return next;
}

// The flowers standing now. x and y go from 0 to 1 across the field. Stepping by these two numbers (the "R2
// sequence") looks scattered, but keeps one person's flowers from landing on each other.
export function standing(flowers, now) {
  const [startX, startY] = [(flowers.seed % 65536) / 65536, (Math.floor(flowers.seed / 65536) % 65536) / 65536];
  const spots = [];
  for (let n = Math.max(lostBy(flowers, now), flowers.grown - MOST_DRAWN); n < flowers.grown; n++) {
    spots.push({
      key: `${flowers.seed}:${n}`,
      x: (startX + n * 0.7548776662466927) % 1,
      y: (startY + n * 0.5698402909980532) % 1,
      turn: (n * 47) % 72,
      kind: (flowers.seed + n) % 3,
      size: 1.05 + ((n * 7) % 10) / 30,
    });
  }
  return spots;
}
