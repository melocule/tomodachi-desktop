// Optional: set CALENDAR_ICS_URL in .env to your Google Calendar's "Secret address in iCal
// format" (Settings → your calendar → Integrate calendar). We fetch it every 5 minutes and
// only ever share "in a meeting: yes/no", never titles.
// Recurring events aren't expanded in this MVP: only one-off events and each series' first instance count.
const REFRESH_MS = 5 * 60 * 1000;
let events = [];

function parseIcsDate(v) {
  // 20261210T150000Z, 20261210T150000 (local), or 20261210 (all-day: ignored)
  const m = v.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  const args = [+y, +mo - 1, +d, +h, +mi, +s];
  return z ? new Date(Date.UTC(...args)) : new Date(...args);
}

function parseIcs(text) {
  const unfolded = text.replace(/\r?\n[ \t]/g, '');
  const out = [];
  for (const block of unfolded.split('BEGIN:VEVENT').slice(1)) {
    const start = block.match(/\nDTSTART[^:]*:(\S+)/);
    const end = block.match(/\nDTEND[^:]*:(\S+)/);
    if (!start || !end) continue;
    const s = parseIcsDate(start[1]);
    const e = parseIcsDate(end[1]);
    if (s && e) out.push({ start: s, end: e });
  }
  return out;
}

async function refresh(url) {
  try {
    const res = await fetch(url);
    if (res.ok) events = parseIcs(await res.text());
  } catch {
    // Offline or bad URL: keep the last good copy.
  }
}

function start(url) {
  if (!url) return;
  refresh(url);
  setInterval(() => refresh(url), REFRESH_MS);
}

function currentMeeting() {
  const now = Date.now();
  return events.some((e) => e.start.getTime() <= now && now < e.end.getTime());
}

module.exports = { start, currentMeeting };
