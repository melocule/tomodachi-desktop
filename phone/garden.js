// Everyone's flowers. The field starts out bare. You grow one for a good day's work: 4 hours with the page open, all in one go or
// not, and one a day at most. You lose one for every 24 hours you're away. There's no server to keep them: your phone keeps yours
// and tells friends about them, and remembers what it last heard of theirs.
//
// Flowers are counted, not listed: numbers `lost` up to `grown` are standing, and `seed` says where each
// one grows, so it's in the same spot on every phone. `moved` has the spots of the ones you've dragged somewhere
// else (number -> [x, y]). Their color isn't kept: it's always their owner's.
export const GROW_MS = 4 * 60 * 60_000; // the same as SHOP_GROW in shop.js
export const WILT_MS = 24 * 60 * 60_000;
const MOST_DRAWN = 300; // per person

export const newFlowers = (now) => ({ seed: Math.floor(Math.random() * 2 ** 32), grown: 0, lost: 0, seenAt: now, moved: {} });

const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
export function isFlowers(f) {
  return isCount(f?.seed) && isCount(f.grown) && isCount(f.lost) && f.lost <= f.grown && Number.isFinite(f.seenAt);
}

// Spots go from 0 to 1 across the field, and down it. Above 0 is up beside the clock.
const TOP = -1;
const within = (low, n, high) => Math.min(Math.max(n, low), high);
const isSpot = (s) => Array.isArray(s) && s.length === 2 && s.every(Number.isFinite);

// The moved ones that are still worth keeping: real spots, of flowers that are drawn.
function movedOf({ moved, grown }, lost) {
  const kept = {};
  for (let n = Math.max(lost, grown - MOST_DRAWN); n < grown; n++) {
    if (isSpot(moved?.[n])) kept[n] = [within(0, moved[n][0], 1), within(TOP, moved[n][1], 1)];
  }
  return kept;
}

// Put a flower (its `key` from standing) somewhere else. Rounded, since friends get sent all of them.
export function move(flowers, key, x, y) {
  const spot = [within(0, x, 1), within(TOP, y, 1)].map((n) => Math.round(n * 1000) / 1000);
  return { ...flowers, moved: { ...flowers.moved, [key.split(':')[1]]: spot } };
}

// How many are gone by now: the oldest go first.
function lostBy(flowers, now) {
  const days = Math.max(0, Math.floor((now - flowers.seenAt) / WILT_MS));
  return Math.min(flowers.grown, flowers.lost + days);
}

// You're here: settle what you lost while away, and count the next time away from now.
export function visit(flowers, now) {
  const lost = lostBy(flowers, now);
  return { ...flowers, lost, seenAt: now, moved: movedOf(flowers, lost) };
}

export const grow = (flowers) => ({ ...flowers, grown: flowers.grown + 1 });

// Another `ms` of being here, toward the next flower. toward: { ms, day }, day being the last one that brought a flower. Once it
// has, the rest of that day doesn't count.
export function stay(toward, ms, today) {
  if (toward.day === today) return { toward, flower: false };
  const sum = toward.ms + Math.max(0, ms);
  return sum < GROW_MS ? { toward: { ...toward, ms: sum }, flower: false } : { toward: { ms: 0, day: today }, flower: true };
}
export const cleanToward = (raw) => ({ ms: Number.isFinite(raw?.ms) ? Math.min(Math.max(0, raw.ms), GROW_MS) : 0, day: typeof raw?.day === 'string' ? raw.day : '' });

// What to remember of friends' flowers (id -> { name, color, custom, flowers }), given who's in the room now
// ([id, message]). Friends who aren't there keep the flowers they had, which wilt.
export function remember(garden, opened, now) {
  const next = { ...garden };
  for (const [id, friend] of opened) {
    if (friend?.activity?.kind === 'bye') delete next[id]; // left the group, and took their flowers along
    else if (friend?.activity && isFlowers(friend.flowers)) {
      const { seed, grown, lost, seenAt } = friend.flowers;
      const here = friend.activity.kind !== 'distracted';
      const last = here ? now : Math.min(now, Math.max(seenAt, next[id]?.flowers.seenAt ?? 0));
      next[id] = { name: friend.name, color: friend.color, custom: friend.custom, flowers: { seed, grown, lost, seenAt: last, moved: movedOf(friend.flowers, lost) } };
    }
  }
  for (const [id, { flowers }] of Object.entries(next)) if (lostBy(flowers, now) === flowers.grown) delete next[id];
  return next;
}

// The flowers standing now, and where. Stepping by these two numbers (the "R2
// sequence") looks scattered, but keeps one person's flowers from landing on each other.
export function standing(flowers, now) {
  const [startX, startY] = [(flowers.seed % 65536) / 65536, (Math.floor(flowers.seed / 65536) % 65536) / 65536];
  const spots = [];
  const moved = movedOf(flowers, lostBy(flowers, now));
  for (let n = Math.max(lostBy(flowers, now), flowers.grown - MOST_DRAWN); n < flowers.grown; n++) {
    const [x, y] = moved[n] ?? [(startX + n * 0.7548776662466927) % 1, (startY + n * 0.5698402909980532) % 1];
    spots.push({
      key: `${flowers.seed}:${n}`,
      x,
      y,
      turn: (n * 47) % 72,
    });
  }
  return spots;
}
