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
  { id: 'dogs', label: 'dogs', icon: '<path d="M6 6q6-3.500 12 0 1.500 3 1 8-1 6-7 6t-7-6q-.5-5 1-8z" fill="#e8c9a0"/><path d="M6 6Q2 6 2 11.500 2.500 14 5 13zM18 6q4 0 4 5.500-.5 2.500-3 1.500z" fill="#a8744a"/><path d="M9 11.500v.1M15 11.500v.1"/><path d="M10.800 14.500h2.400L12 16z" fill="currentColor"/>' },
  { id: 'coffee', label: 'coffee', icon: '<path d="M4 9.500h12.500v6q0 5-6.250 5T4 15.500z" fill="#fff"/><path d="M16.500 11.500q4-.5 4 2.500t-4 3"/><path d="M8 6.500q-1.500-2 0-3.500M12.500 6.500q-1.500-2 0-3.500"/>' },
  { id: 'dinos', label: 'dinosaurs', icon: '<path d="M13 3.500h6q3 1 2 5l-5 1q0 3 2 5.500l-1 6h-3l-.5-3.500h-3L10 21H7l-.5-5Q3 15 2 10q3 3 6 1 3.500-2 5-7.500z" fill="var(--green)"/><path d="M17.500 6.200v.1"/>' },
  { id: 'robots', label: 'robots', icon: '<path d="M4.500 8.500h15V20h-15z" fill="var(--blue)"/><path d="M12 8.500V4M9 16.500h6M2.500 12.500v4M21.500 12.500v4"/><circle cx="12" cy="3.500" r="1.200" fill="var(--red)"/><path d="M9 12.500v.1M15 12.500v.1" stroke-width="3"/>' },
  { id: 'photos', label: 'photos', icon: '<path d="M3 7.500h4.500L9 5h6l1.500 2.500H21V19H3z" fill="var(--violet)"/><circle cx="12" cy="13" r="3.800" fill="#cfeaff"/>' },
  { id: 'dancing', label: 'dancing', icon: '<circle cx="13" cy="5" r="2.600" fill="var(--pink)"/><path d="M12.500 8.500l-1 6-4 5.500M11.500 14.500l5 2 1 4.500M12.500 9.500L6.500 8 5 4M12.500 9.500l5 1.500 3-3.500"/>' },
  { id: 'clothes', label: 'clothes', icon: '<path d="M8.500 4L2.500 7.500l2 4.500 2.500-1V20h10v-9l2.500 1 2-4.500-6-3.500q-3.500 3-7 0z" fill="var(--pink)"/>' },
  { id: 'baking', label: 'baking', icon: '<path d="M6 12.500h12L16.500 21h-9z" fill="var(--violet)"/><path d="M5 12.500Q2.500 8 7 7q1-4.500 5-4.500T17 7q4.500 1 2 5.500z" fill="#f3c98b"/><path d="M10 15v3M14 15v3"/><path d="M12 6v.1M9 9v.1M15 9v.1" stroke-width="2.600"/>' },
  { id: 'ghosts', label: 'ghosts', icon: '<path d="M4.500 21V11Q4.500 3 12 3t7.500 8v10L17 18.500 14.500 21 12 18.500 9.500 21 7 18.500z" fill="#fff"/><path d="M9.500 10.500v.1M14.500 10.500v.1" stroke-width="3"/><path d="M12 14v.1" stroke-width="3"/>' },
  { id: 'beach', label: 'the beach', icon: '<path d="M2.500 12.500Q4 4 12.500 4T21 13q-4.500-3-9 0-4.500-3.500-9.500-.5z" fill="var(--red)"/><path d="M12.500 4q-3 4-.5 9M12 13l1.500 8"/><path d="M3 21q9-4 18 0" fill="var(--yellow)"/>' },
  { id: 'trains', label: 'trains', icon: '<path d="M5 4.500Q12 1.500 19 4.500V17H5z" fill="var(--green)"/><path d="M7.500 7h9v4.500h-9z" fill="#cfeaff"/><path d="M8.500 14.300v.1M15.500 14.300v.1" stroke="var(--yellow)" stroke-width="3"/><path d="M7.500 17L5 21M16.500 17l2.500 4"/>' },
  { id: 'science', label: 'science', icon: '<path d="M9.500 3v6.500L4 18.500q-1 2.500 2 2.500h12q3 0 2-2.500L14.500 9.500V3" fill="#fff"/><path d="M6.800 14.500h10.400l2.600 4q.7 2-1.800 2H6q-2.500 0-1.800-2z" fill="var(--green)" stroke="none"/><path d="M8.500 3h7M10 17.500v.1M14 18v.1"/>' },
  { id: 'naps', label: 'naps', icon: '<path d="M2.500 19V7M2.500 15.500h19V19M21.500 15.500q0-5-5-5H9v5" fill="var(--blue)"/><circle cx="6" cy="12.500" r="2" fill="#fff"/><path d="M14 3.500h4L14 8h4"/>' },
  { id: 'frogs', label: 'frogs', icon: '<path d="M3 13.500q0-4 3-5.500 0-4 3-4t3 3q0-3 3-3t3 4q3 1.500 3 5.500 0 6.500-9 6.500t-9-6.500z" fill="var(--green)"/><path d="M9 7v.1M15 7v.1" stroke-width="2.800"/><path d="M7 14q5 3.500 10 0"/>' },
  { id: 'money', label: 'money', icon: '<circle cx="12" cy="12" r="9" fill="var(--yellow)"/><path d="M15 8.500q-1-1.500-3-1.500-3 0-3 2.300T12 12t3 2.700T12 17q-2 0-3-1.500M12 5v14"/>' },
  { id: 'anime', label: 'cartoons', icon: '<path d="M3 7h18v12.500H3z" fill="var(--orange)"/><path d="M5.500 9.500h9.500V17H5.500z" fill="#cfeaff"/><path d="M8 3l4 4 4-4M18 10.500v.1M18 14v.1"/>' },
];
const topicAsk = (name) => `what does ${name} like to talk about?`;
const WORD_ICON = '<path d="M3.500 4.500h17v12H11l-4.500 4v-4h-3z" fill="var(--pink)"/><path d="M8 10.500v.1M12 10.500v.1M16 10.500v.1" stroke-width="2.600"/>';
const wordOption = (id) => (isWord(id) ? { id, label: wordOf(id), icon: WORD_ICON, sticker: features.get('stickers')?.html(wordOf(id)) } : undefined);
const TOPIC_ABOUT = '<path d="M3.500 4h17v12.500H11L6.500 20.500v-4h-3z" fill="#fff"/><path d="M12 13.800Q7.500 10.800 8 8.500 8.600 6.700 10.500 7 11.500 7.200 12 8.200 12.500 7.200 13.500 7 15.400 6.700 16 8.500 16.500 10.800 12 13.800z" fill="var(--pink)" stroke-width="1.600"/>'; // what they talk about, and like
const TOPIC_SLOTS = [['topic1', 2], ['topic2', 6], ['topic3', 10]].map(([slot, order]) => ({ slot, order, about: TOPIC_ABOUT, ask: topicAsk, options: TOPIC_OPTIONS, word: true, wordOption }));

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
    if (isWord(what.topic)) return features.get('stickers')?.html(wordOf(what.topic)) || `<span class="topic-word">${escapeHtml(wordOf(what.topic))}</span>`;
    const option = TOPIC_OPTIONS.find(({ id }) => id === what.topic);
    return option ? svgIcon(option.icon) : '';
  },
});

if (typeof module !== 'undefined') module.exports = { TOPIC_OPTIONS, TOPIC_SLOTS, topicLines };
