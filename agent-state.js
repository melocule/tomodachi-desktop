const fs = require('node:fs');
const path = require('node:path');

// What an agent's chibi should act out, from the last thing its hooks reported (scripts/claude-hook.sh).
// Most tools finish in a blink, so it goes on typing a little after each one. Otherwise it would flick
// between typing and thinking, or the app (which looks once a second) would miss the tool altogether.
const WORK_LINGER_MS = 3000;

// `at` is in seconds, as the hook writes it.
function agentState({ state, at }, now = Date.now()) {
  if (state !== 'worked') return state;
  return now - at * 1000 < WORK_LINGER_MS ? 'working' : 'thinking';
}

// "done" and "waiting" make it hop until you look, i.e. until its app is in front; but for at least a
// moment, so you always see it. `seenAt` is the `at` of the last one you've seen. After that, a
// finished agent rests, and a waiting one types: you've most likely let it carry on, and nothing says
// so until the tool is finished. (If you haven't, the agent's reminder makes it hop again.)
const MIN_HOP_MS = 1500;
const AFTER_SEEN = { done: 'idle', waiting: 'working' };
function untilSeen(status, { front, seenAt }, now = Date.now()) {
  const state = agentState(status, now);
  if (!(state in AFTER_SEEN)) return { state, seenAt };
  if (front && now - status.at * 1000 > MIN_HOP_MS) seenAt = Math.max(seenAt, status.at);
  return { state: status.at <= seenAt ? AFTER_SEEN[state] : state, seenAt };
}

// One dachi acts for all of an agent's sessions. Any that wants you (waiting, then done) wins, however
// busy the others are. Otherwise it's whichever reported last: a session that was interrupted never says
// so, and would have it typing forever.
function sessionsState(statuses, { front, seenAt }, now = Date.now()) {
  const each = statuses.map((s) => ({ at: s.at, ...untilSeen(s, { front, seenAt }, now) }));
  const latest = each.reduce((a, b) => (b.at > a.at ? b : a), { at: 0, state: 'idle' });
  const wantsYou = ['waiting', 'done'].find((state) => each.some((s) => s.state === state));
  return { state: wantsYou || latest.state, seenAt: Math.max(seenAt, ...each.map((s) => s.seenAt)) };
}

// What each of an agent's sessions last reported: one file each in `dir`. Day-old ones are cleared away.
const FORGET_MS = 24 * 60 * 60 * 1000;
function readSessions(dir, now = Date.now()) {
  let files = [];
  try {
    files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  } catch {} // it hasn't reported anything yet
  return files.flatMap((f) => {
    const file = path.join(dir, f);
    try {
      const status = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (now - status.at * 1000 < FORGET_MS) return [status];
      fs.unlinkSync(file);
    } catch {}
    return [];
  });
}

// Remembers what you've seen of each agent (its `seenAt`) in `file`, so restarting the app doesn't make
// them hop over old news. The very first time, everything before now counts as seen.
function seenMemory(file, now = Date.now()) {
  let saved = {};
  try {
    saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {} // no file yet, or a broken one
  const seen = { since: Math.floor(now / 1000), ...saved };
  const save = () => {
    try {
      fs.writeFileSync(file, JSON.stringify(seen));
    } catch {} // it still remembers until you quit
  };
  if (!saved.since) save();
  return {
    get: (id) => seen[id] ?? seen.since,
    set(id, at) {
      if (at === this.get(id)) return;
      seen[id] = at;
      save();
    },
  };
}

module.exports = { agentState, untilSeen, sessionsState, readSessions, seenMemory, WORK_LINGER_MS, MIN_HOP_MS };
