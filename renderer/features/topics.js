// What it likes to talk about: up to three things, from these or a word of your own. They come up in its
// chats, in picture bubbles, and two who like the same thing are delighted.
const TOPIC_OPTIONS = [
  { id: 'music', label: 'music', icon: '<path d="M8.500 17.500V5.500l11-2.500v12.500"/><circle cx="6" cy="17.500" r="2.800" fill="var(--pink)"/><circle cx="17" cy="15.500" r="2.800" fill="var(--pink)"/>' },
  { id: 'games', label: 'games', icon: '<path d="M7 7h10q4 0 4.500 6 .5 5.500-2.500 5.500-2 0-3.500-3h-7Q7 18.500 5 18.500 2 18.500 2.500 13 3 7 7 7z" fill="var(--violet)"/><path d="M8 9.800v3.400M6.300 11.500h3.400M15.500 10.200v.1M17.500 12.500v.1"/>' },
  { id: 'food', label: 'food', icon: '<path d="M3 11.500h18q-.5 8-7 8.500h-4q-6.500-.5-7-8.500z" fill="var(--red)"/><path d="M8.500 8.500q-1.500-2 0-3.500M12.500 8.500q-1.500-2 0-4.500M16.500 8.500q-1.500-2 0-3.500"/>' },
  { id: 'movies', label: 'movies', icon: '<path d="M3.500 10h17v10h-17z" fill="var(--blue)"/><path d="M3.500 10l-.7-4L19.500 3l.8 3.700zM8 5.200l2 3.300M13 4.300l2 3.300"/>' },
  { id: 'books', label: 'books', icon: '<path d="M12 6.500Q8 3.500 3 5v13.500q5-1.500 9 1.500 4-3 9-1.500V5q-5-1.500-9 1.500z" fill="#fff"/><path d="M12 6.500V20"/>' },
  { id: 'sports', label: 'sports', icon: '<circle cx="12" cy="12" r="9" fill="var(--orange)"/><path d="M12 3v18M3 12h18M5.500 5.500q5.500 6.500 0 13M18.500 5.500q-5.500 6.500 0 13"/>' },
  { id: 'cats', label: 'cats', icon: '<path d="M4 4.500l4.500 2.300q3.500-1 7 0L20 4.500v8.500q-.5 7-8 7t-8-7z" fill="var(--orange)"/><path d="M9 12v.1M15 12v.1M10 15.500q1 1.200 2 0 1 1.200 2 0"/>' },
  { id: 'plants', label: 'plants', icon: '<path d="M7 15h10l-1.300 6H8.300z" fill="var(--orange)"/><path d="M12 15V8M12 10.500Q5.500 10.500 5 4.500q6.500 0 7 6zM12 9q0-6 6.500-6.500Q19 9 12 9z" fill="var(--green)"/>' },
  { id: 'space', label: 'space', icon: '<circle cx="12" cy="12" r="6" fill="var(--violet)"/><path d="M6.500 14.500Q1.500 18.500 3 20q3 1.500 11-5t7-11q-1.500-1.500-6 2.200"/>' },
  { id: 'gossip', label: 'gossip', icon: '<ellipse cx="7" cy="12" rx="4.400" ry="6" fill="#fff"/><ellipse cx="17" cy="12" rx="4.400" ry="6" fill="#fff"/><path d="M8.600 13v.1M18.600 13v.1" stroke-width="4"/>' },
  { id: 'art', label: 'art', icon: '<path d="M12 3q9 .5 9 8.500 0 4-4 4-3.500 0-3 2.500.5 3-2.500 3Q3 20 3 12t9-9z" fill="var(--yellow)"/><path d="M8 8.500v.1M13.500 7v.1M7 13.500v.1M17.500 10.500v.1" stroke-width="3"/>' },
  { id: 'travel', label: 'travel', icon: '<path d="M4 8h16v11.500H4z" fill="var(--blue)"/><path d="M9 8V4.500h6V8M8 8v11.500M16 8v11.500"/>' },
  { id: 'code', label: 'code', icon: '<path d="M8 6.500L2.500 12 8 17.500M16 6.500l5.500 5.500-5.500 5.500M13.500 4.500l-3 15"/>' },
  { id: 'snow', label: 'snow', icon: '<path d="M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200L3.800 16.800M9.500 4.500l2.500 2.300 2.500-2.300M9.500 19.500l2.500-2.300 2.500 2.300" stroke="var(--line)"/>' },
];
const topicAsk = (name) => `what does ${name} like to talk about?`;
const wordOption = (id) => (isWord(id) ? { id, label: wordOf(id), icon: '<path d="M3.500 4.500h17v12H11l-4.500 4v-4h-3z" fill="var(--pink)"/><path d="M8 10.500v.1M12 10.500v.1M16 10.500v.1" stroke-width="2.600"/>' } : undefined);
const TOPIC_SLOTS = [['topic1', 2], ['topic2', 6], ['topic3', 10]].map(([slot, order]) => ({ slot, order, ask: topicAsk, options: TOPIC_OPTIONS, word: true, wordOption }));

const topics = makePicks('topics', {
  slots: TOPIC_SLOTS,
  agents: { 'npc-claude': { topic1: 'code', topic2: 'books' }, 'npc-coco': { topic1: 'snow', topic2: 'code' } },
  pretend: [{ topic1: 'music', topic2: 'w:bubble tea' }, { topic1: 'cats', topic2: 'music' }, { topic1: 'plants' }],
});

// Chats that are about something in particular stay that way.
const TOPIC_BUSY = ['meeting', 'thinking', 'incognito', 'distracted'];

// A bit of a chat about something one of them likes. who: 0 or 1, whoever brings it up.
function topicLines(who, topic, both, random = Math.random) {
  const other = 1 - who;
  const about = { topic };
  if (both) return [{ who, say: [about] }, { who: other, say: ['exclaim', about] }, { who, say: [about, 'heart'], glee: true }];
  const reply = [['eyes'], ['question'], ['happy']][Math.floor(random() * 3)];
  return [{ who, say: [about] }, { who: other, say: reply }, { who, say: [about, 'sparkle'] }];
}

features.add('topics', {
  ...topics,
  // Everything it likes to talk about. Other features may add to it: see influence.js.
  list: (guy) => [...new Set(features.change('topicsOf', Object.values(topics.of(guy)), guy))],
  lines(lines, a, b) {
    if ([a, b].some((guy) => TOPIC_BUSY.includes(guy.activity.kind))) return lines;
    const likes = [this.list(a), this.list(b)];
    const shared = likes[0].filter((topic) => likes[1].includes(topic));
    const any = likes.flatMap((list, who) => list.map((topic) => ({ who, topic })));
    if (!any.length || Math.random() < 0.25) return lines;
    const picked = shared.length && Math.random() < 0.6
      ? { who: Math.random() < 0.5 ? 0 : 1, topic: shared[Math.floor(Math.random() * shared.length)] }
      : any[Math.floor(Math.random() * any.length)];
    const { who, topic } = picked;
    // In place of the small talk, but the goodbye at the end stays: it says how close they are.
    return [...topicLines(who, topic, shared.includes(topic)), lines.at(-1)];
  },
  picture(what) {
    if (!what?.topic) return '';
    if (isWord(what.topic)) return `<span class="topic-word">${escapeHtml(wordOf(what.topic))}</span>`;
    const option = TOPIC_OPTIONS.find(({ id }) => id === what.topic);
    return option ? svgIcon(option.icon) : '';
  },
});

if (typeof module !== 'undefined') module.exports = { TOPIC_OPTIONS, TOPIC_SLOTS, topicLines };
