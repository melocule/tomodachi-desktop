// Something it always says: when a chat begins, now and then, and when you poke it. Pick one or type your own.
const PHRASE_SHOW = 1500; // ms, when poked
const PHRASE_CHANCE = 0.45; // of a chat starting with it
const PHRASE_ICON = '<path d="M3.500 4.500h17v12H11l-4.500 4v-4h-3z" fill="var(--blue)"/><path d="M8 8.500v5M12 8.500v5M16 8.500v3M16 13.600v.1"/>';
const phrase = (id, label) => ({ id, label, icon: PHRASE_ICON });
const PHRASES = [
  { slot: 'phrase', order: 6.5, said: true, about: PHRASE_ICON, ask: (name) => `what does ${name} always say?`, word: true,
    options: [phrase('gooo', 'let’s gooo'), phrase('hehe', 'hehe'), phrase('nice', 'nice nice nice'), phrase('ohno', 'oh no'), phrase('five', 'five more minutes'), phrase('snack', 'is it snack time?')],
    wordOption: (id) => (isWord(id) ? { id, label: wordOf(id), icon: PHRASE_ICON } : undefined) },
];
const phrases = makePicks('catchphrases', { slots: PHRASES, agents: { 'npc-claude': { phrase: 'w:good question' }, 'npc-coco': { phrase: 'w:brrr' } }, pretend: [{ phrase: 'gooo' }, { phrase: 'five' }, {}] });

features.add('catchphrases', {
  ...phrases,
  text(guy) {
    const id = phrases.of(guy).phrase;
    return isWord(id) ? wordOf(id) : PHRASES[0].options.find((option) => option.id === id)?.label ?? '';
  },
  lines(lines, a, b) {
    if (a.activity.kind === 'meeting' || b.activity.kind === 'meeting' || Math.random() >= PHRASE_CHANCE) return lines;
    const saying = [a, b].map((guy) => this.text(guy));
    const who = saying[0] && (!saying[1] || Math.random() < 0.5) ? 0 : 1;
    return saying[who] ? [{ who, say: [{ phrase: saying[who] }] }, ...lines] : lines;
  },
  poked(guy) {
    const text = this.text(guy);
    if (!text) return;
    guy.el.querySelector('.phrase-say')?.remove();
    const el = document.createElement('div');
    el.className = 'say phrase-say';
    el.innerHTML = chatPicture({ phrase: text });
    guy.el.append(el);
    setTimeout(() => el.remove(), PHRASE_SHOW);
  },
  picture: (what) => (what?.phrase ? `<span class="phrase">${escapeHtml(what.phrase)}</span>` : ''),
});

if (typeof module !== 'undefined') module.exports = { PHRASES };
