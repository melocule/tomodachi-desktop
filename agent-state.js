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

module.exports = { agentState, untilSeen, WORK_LINGER_MS, MIN_HOP_MS };
