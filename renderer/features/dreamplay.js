// The rules of the little games inside dreams (dreams.js): one for each kind of dream. They're all the same at heart: grab
// enough of what it's dreaming of before the dream runs out, and mind the bad ones. This half is only numbers, and the
// tests play it too; dreams.js draws it. It isn't a feature of its own: it goes when dreams do.
const PLAY = { width: 320, height: 180, ms: 30_000, goal: 8, hearts: 3, safe: 1300, near: 25, hurt: 19 };
const RING = 84; // px from the left: where you hit things in the parade
const RING_NEAR = 24;
const MOON_FLOOR = PLAY.height - 48;

// how: what you do. at: where it starts. every: ms between things. bad: the share of them that are.
// thing(bad, random): where one comes in and how it moves. move(s, input, dt): how the dachi does.
// input: { tap: just pressed, x, y: where the mouse is on the stage }.
const towards = (from, to, most) => from + Math.max(-most, Math.min(most, to - from));
const DREAM_PLAY = {
  sky: {
    how: 'click to flap', goal: 'catch', at: { x: 84, y: 80 }, every: 800, bad: 0.3,
    thing: (bad, random) => ({ x: PLAY.width + 20, y: 24 + random() * 112, vx: -105, vy: 0 }),
    move(s, { tap }, dt) {
      s.vy = tap ? -175 : s.vy + 430 * dt;
      s.y += s.vy * dt;
      if (s.y < 16) [s.y, s.vy] = [16, 0];
      if (s.y > PLAY.height - 18) {
        [s.y, s.vy] = [PLAY.height - 18, -200]; // bounces off the clouds, but that hurts
        ouch(s);
      }
    },
  },
  rain: {
    how: 'move the mouse to run about', goal: 'catch', at: { x: 160, y: PLAY.height - 46 }, every: 820, bad: 0.3,
    thing: (bad, random) => ({ x: 22 + random() * (PLAY.width - 44), y: -18, vx: 0, vy: 95 }),
    move(s, { x }, dt) {
      s.x = towards(s.x, Math.max(20, Math.min(PLAY.width - 20, x)), 260 * dt);
    },
  },
  parade: {
    how: 'click when one’s in the ring', goal: 'hit', at: { x: 40, y: PLAY.height - 46 }, every: 900, bad: 0.22, ring: true,
    thing: () => ({ x: PLAY.width + 20, y: 62, vx: -118, vy: 0 }),
    move(s, { tap }) {
      if (!tap) return;
      if (s.time < s.stumble) return void (s.stumble = s.time + 500);
      const hit = s.things.find((thing) => Math.abs(thing.x - RING) <= RING_NEAR);
      s.beat = s.time;
      if (hit) take(s, hit);
      else s.stumble = s.time + 500; // so clicking all the time doesn't work
    },
  },
  sea: {
    how: 'it swims after your mouse', goal: 'catch', at: { x: 160, y: 90 }, every: 750, bad: 0.38,
    thing: (bad, random) => ({ x: 22 + random() * (PLAY.width - 44), y: PLAY.height + 18, vx: (random() - 0.5) * 34, vy: bad ? -58 : -44 }),
    move(s, { x, y }, dt) {
      const [dx, dy] = [x - s.x, y - s.y];
      const far = Math.hypot(dx, dy) || 1;
      const go = Math.min(far, 150 * dt);
      s.x = Math.max(18, Math.min(PLAY.width - 18, s.x + (dx / far) * go));
      s.y = Math.max(18, Math.min(PLAY.height - 18, s.y + (dy / far) * go));
    },
  },
  moon: {
    how: 'click to jump, and again to drop', goal: 'catch', at: { x: 76, y: MOON_FLOOR }, every: 700, bad: 0.55,
    // Rocks on the ground, a jump apart. The good ones float where a jump gets to.
    thing: (bad, random) => ({ x: PLAY.width + 20, y: bad ? MOON_FLOOR + 20 : MOON_FLOOR - 32 - random() * 36, vx: -105, vy: 0 }),
    apart: 1200,
    move(s, { tap }, dt) {
      if (tap) s.vy = s.y >= MOON_FLOOR ? -205 : 260; // again on the way: straight back down
      s.vy += 270 * dt;
      s.y = Math.min(MOON_FLOOR, s.y + s.vy * dt);
      if (s.y >= MOON_FLOOR) s.vy = 0;
    },
  },
};

function newPlay(scene) {
  const { x, y } = DREAM_PLAY[scene].at;
  return { scene, x, y, vy: 0, time: 0, got: 0, hearts: PLAY.hearts, things: [], next: 500, lastBad: -Infinity, safeUntil: 0, stumble: 0, beat: -Infinity, made: 0, over: null };
}
function ouch(s) {
  if (s.time < s.safeUntil) return;
  s.hearts -= 1;
  s.safeUntil = s.time + PLAY.safe;
}
function take(s, thing) {
  if (thing.bad && s.time < s.safeUntil) return; // it goes on by
  s.things = s.things.filter((other) => other !== thing);
  if (thing.bad) ouch(s);
  else s.got += 1;
}
// One moment of it: changes s. over becomes 'won' or 'lost'.
function stepPlay(s, input, ms, random = Math.random) {
  if (s.over) return s;
  const game = DREAM_PLAY[s.scene];
  const dt = ms / 1000;
  s.time += ms;
  if (s.time >= s.next) {
    const bad = random() < game.bad && s.time - s.lastBad >= (game.apart ?? 0);
    if (bad) s.lastBad = s.time;
    s.things.push({ id: s.made++, bad, ...game.thing(bad, random) });
    s.next = s.time + game.every;
  }
  game.move(s, input, dt);
  for (const thing of [...s.things]) {
    thing.x += thing.vx * dt;
    thing.y += thing.vy * dt;
    if (!game.ring && Math.hypot(thing.x - s.x, thing.y - s.y) < (thing.bad ? PLAY.hurt : PLAY.near)) take(s, thing);
  }
  s.things = s.things.filter(({ x, y }) => x > -30 && x < PLAY.width + 40 && y > -40 && y < PLAY.height + 40);
  if (s.got >= PLAY.goal) s.over = 'won';
  else if (s.hearts <= 0 || s.time >= PLAY.ms) s.over = 'lost';
  return s;
}

if (typeof module !== 'undefined') module.exports = { PLAY, RING, DREAM_PLAY, newPlay, stepPlay };
