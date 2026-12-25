// What it's like: how much energy it has, how it is with others, and what goes on inside. This changes how
// fast it walks, how long it stays put, how much it seeks company, and a little of what it says.
const calmFace = (more) => `<circle cx="12" cy="12" r="9" fill="var(--yellow)"/>${more}`;
const TEMPERAMENTS = [
  {
    slot: 'energy', order: 1, said: true, ask: (name) => `how much energy does ${name} have?`,
    options: [
      { id: 'zippy', label: 'zippy', pace: 1.4, rest: 0.6, icon: '<path d="M13.500 2.500L5 13.500h5.500L9.500 21.500 19 10h-6z" fill="var(--yellow)"/>' },
      { id: 'steady', label: 'steady', pace: 1, rest: 1, icon: '<path d="M12 20.500V10M12 12Q5 12.500 4 5.500q7-.5 8 6.500M12 10q0-6.500 8-6.500.5 7-8 8.500z" fill="var(--green)"/>' },
      { id: 'lazy', label: 'lazy', pace: 0.72, rest: 1.8, icon: '<path d="M4 14.500q-1-6 5-6 1.500-4.500 6-3 3.500 1 3 5 4 .5 3.500 4.500-.5 3.500-4 3.500H7q-3 0-3-4z" fill="#fff"/><path d="M8.500 13h2M13.500 13h2"/>' },
    ],
  },
  {
    slot: 'company', order: 4, said: true, ask: (name) => `how is ${name} with others?`,
    options: [
      { id: 'chatty', label: 'chatty', alone: 0.45, icon: '<path d="M3.500 5h13v9H9l-3.500 3.500V14h-2z" fill="var(--pink)"/><path d="M19 9h2v9h-2v3l-3-3h-4.500"/>' },
      { id: 'warm', label: 'warm-hearted', alone: 0.7, icon: '<path d="M12 20Q2.500 13.500 3.500 8.300 5 4 8.800 4.500 11 5 12 7.600 13 5 15.200 4.500 19 4 20.500 8.300 21.500 13.500 12 20z" fill="var(--red)"/>' },
      { id: 'shy', label: 'shy', alone: 1.7, icon: calmFace('<path d="M7.500 10.500h2.500M14 10.500h2.500M10.500 15.500q1.500 1 3 0"/><path d="M5.800 13.500h2M16.200 13.500h2" stroke="var(--red)"/>') },
      { id: 'loner', label: 'does its own thing', alone: 3, icon: '<path d="M4 20.500q8-6 16 0zM12 17V7" fill="var(--yellow)"/><path d="M12 7Q7 3.500 4.500 8M12 7q5-3.500 7.500 1M12 7q-3 0-4 4.500M12 7q3 0 4 4.500" stroke="var(--line)"/>' },
    ],
  },
  {
    slot: 'spirit', order: 8, said: true, ask: (name) => `what is ${name} like, deep down?`,
    options: [
      { id: 'silly', label: 'silly', say: 'laugh', icon: calmFace('<path d="M7.400 10l1.600-1.800 1.600 1.800M13.400 10l1.600-1.800 1.600 1.800M7.500 13.500h9"/><path d="M12 13.500h3.500v3q-1.700 2.500-3.500 0z" fill="var(--red)"/>') },
      { id: 'dreamy', label: 'dreamy', say: 'moon', icon: '<path d="M14.500 3Q8.500 9.500 19.500 16.500 15 21.800 9 19.800 3 17 3.800 10.500 5.500 3.500 14.500 3z" fill="var(--violet)"/><path d="M18.500 4v4M16.500 6h4"/>' },
      { id: 'serious', label: 'serious', say: 'bulb', icon: calmFace('<path d="M7 8.500l3.500 1M17 8.500l-3.500 1M9 12.200v.1M15 12.200v.1M9 16.200h6"/>') },
      { id: 'curious', label: 'curious', say: 'question', icon: '<circle cx="10" cy="10" r="6.500" fill="var(--blue)"/><path d="M15 15l6 6" stroke-width="3.400"/>' },
    ],
  },
];

const temperament = makePicks('temperament', {
  slots: TEMPERAMENTS,
  agents: { 'npc-claude': { energy: 'steady', company: 'warm', spirit: 'curious' }, 'npc-coco': { energy: 'zippy', company: 'shy', spirit: 'serious' } },
  pretend: [{ energy: 'zippy', company: 'chatty' }, { energy: 'lazy', company: 'warm', spirit: 'dreamy' }, { energy: 'steady', spirit: 'silly' }],
});
features.add('temperament', {
  ...temperament,
  trait(guy, slot) {
    const id = temperament.of(guy)[slot];
    return TEMPERAMENTS.find((t) => t.slot === slot).options.find((option) => option.id === id);
  },
  pace(n, guy) {
    return n * (this.trait(guy, 'energy')?.pace ?? 1);
  },
  rest(n, guy) {
    return n * (this.trait(guy, 'energy')?.rest ?? 1);
  },
  alone(n, guy) {
    return n * (this.trait(guy, 'company')?.alone ?? 1);
  },
  dress(guy) {
    const { energy } = temperament.of(guy);
    if (energy) guy.el.dataset.energy = energy;
    else delete guy.el.dataset.energy;
  },
  // Now and then, just before the end of a chat, one shows what it's like.
  lines(lines, a, b) {
    if (lines.length < 4 || lines.length > 6 || Math.random() < 0.5) return lines;
    const who = Math.random() < 0.5 ? 0 : 1;
    const say = this.trait([a, b][who], 'spirit')?.say;
    return say ? lines.toSpliced(-1, 0, { who, say: [say] }) : lines;
  },
});

if (typeof module !== 'undefined') module.exports = { TEMPERAMENTS };
