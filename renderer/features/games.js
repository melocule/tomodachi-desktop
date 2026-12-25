// Right-click a dachi, "game". It picks one of two quick ones: what is this the shadow of, or which cup is it under. Win,
// and your own dachi's next level is a little closer.
const GAME_ROUNDS = 3;
const GAME_SWAPS = [4, 6, 8]; // of the cups, each round
const GAME_SWAP_MS = [420, 330, 260]; // and how fast
const GAME_WINS = 5; // a day that count toward its next trait
const SHADOWS = ['cat', 'coffee', 'riceball', 'sun', 'moon', 'bulb', 'phone', 'heart', 'sparkle', 'shades', 'thumb', 'calendar']; // from CHAT_ICONS

const shuffled = (list, random = Math.random) => list.map((item) => [random(), item]).sort(([a], [b]) => a - b).map(([, item]) => item);
// A round of shadows: { answer, choices }.
function shadowRound(used = [], random = Math.random) {
  const answer = shuffled(SHADOWS.filter((name) => !used.includes(name)), random)[0];
  return { answer, choices: shuffled([answer, ...shuffled(SHADOWS.filter((name) => name !== answer), random).slice(0, 2)], random) };
}
// Which cups trade places: pairs of spots, never the same two twice in a row.
function cupSwaps(count, random = Math.random) {
  const pairs = [[0, 1], [1, 2], [0, 2]];
  const swaps = [];
  while (swaps.length < count) swaps.push(shuffled(pairs.filter((pair) => pair !== swaps.at(-1)), random)[0]);
  return swaps;
}

features.add('games', {
  wins: { day: '', count: 0 },

  menu(items, asked) {
    const guy = asked ?? null;
    if (!guy || !upright(guy) || guy.activity.kind === 'meeting') return items;
    ICONS.game = '<path d="M4 4h16v16H4z"/><path d="M8.500 8.500v.1M15.500 15.500v.1M12 12v.1" stroke-width="3.400"/>';
    const at = items.findIndex((item) => item === null);
    return items.toSpliced(at < 0 ? items.length : at, 0, { label: 'Game', icon: 'game', color: 'blue', run: () => setTimeout(() => this.play(guy)) });
  },
  // The phone page has no right-click: it's at the bottom of the shop.
  shopFooter(me) {
    if (!features.world.planted || features.world.follows()) return undefined;
    const button = pictureButton('game', 'game');
    button.addEventListener('click', () => this.play(me));
    return button;
  },
  play(guy, game = Math.random() < 0.5 ? 'shadow' : 'cups') {
    const state = { round: 0, right: 0, marks: [], used: [], timers: [] };
    const bubble = openBubble(guy, 'game-bubble', (el) => {
      el.innerHTML = '<div class="game-stage"></div><div class="game-rounds" role="status"></div>';
    });
    if (bubble) this[game](guy, bubble, state);
  },
  // Still being played? (Its bubble may have closed.)
  on: (bubble) => openedBubble === bubble,
  // A mark for each round: right, wrong, or still to come. said: the same in words, for a screen reader.
  tell(bubble, { marks }, said) {
    const row = bubble.el.querySelector('.game-rounds');
    row.innerHTML = Array.from({ length: GAME_ROUNDS }, (_, i) => `<i class="${i in marks ? (marks[i] ? 'right' : 'wrong') : i === marks.length ? 'now' : ''}">${i in marks ? svgIcon(marks[i] ? PICTURES.check : PICTURES.cross) : ''}</i>`).join('');
    row.setAttribute('aria-label', said);
  },
  round: ({ round }) => `round ${round + 1} of ${GAME_ROUNDS}`,
  answer(guy, bubble, state, right, next) {
    state.right += right;
    state.round += 1;
    state.marks.push(right);
    this.tell(bubble, state, `${right ? 'yes!' : 'nope'} ${state.right} right so far`);
    setTimeout(() => {
      if (!this.on(bubble)) return;
      if (state.round < GAME_ROUNDS) next();
      else this.finish(guy, bubble, state);
    }, 1100);
  },
  finish(guy, bubble, state) {
    const { right } = state;
    const won = right >= 2;
    bubble.el.querySelector('.game-stage').innerHTML = '';
    bubble.el.querySelector('.game-stage').append(dachiPicture(guy.color, { classes: won ? 'glee' : 'sad', data: { ...guy.el.dataset } }));
    this.tell(bubble, state, `${won ? 'you win!' : `${guy.name} wins!`} ${right} of ${GAME_ROUNDS}`);
    const again = pictureButton('again', 'again', 'green');
    again.addEventListener('click', () => this.play(guy));
    bubble.el.append(again);
    if (!won) return;
    const day = new Date().toDateString();
    this.wins = { day, count: this.wins.day === day ? this.wins.count + 1 : 1 };
    if (this.wins.count <= GAME_WINS) features.tell('won', guy);
  },

  shadow(guy, bubble, state) {
    const { answer, choices } = shadowRound(state.used);
    state.used.push(answer);
    this.tell(bubble, state, `what’s this shadow? ${this.round(state)}`);
    const stage = bubble.el.querySelector('.game-stage');
    stage.innerHTML = `<span class="game-shadow">${svgIcon(CHAT_ICONS[answer])}</span><div class="game-choices"></div>`;
    let done = false;
    for (const name of choices) {
      const button = document.createElement('button');
      button.innerHTML = svgIcon(CHAT_ICONS[name]);
      button.setAttribute('aria-label', name);
      button.addEventListener('click', () => {
        if (done) return;
        done = true;
        stage.firstChild.classList.add('shown');
        button.classList.add(name === answer ? 'right' : 'wrong');
        this.answer(guy, bubble, state, name === answer, () => this.shadow(guy, bubble, state));
      });
      stage.lastChild.append(button);
    }
  },

  cups(guy, bubble, state) {
    const stage = bubble.el.querySelector('.game-stage');
    stage.innerHTML = '<div class="game-cups"></div>';
    this.tell(bubble, state, `keep an eye on it. ${this.round(state)}`);
    const under = Math.floor(Math.random() * 3);
    const speed = GAME_SWAP_MS[state.round];
    const cups = [0, 1, 2].map((spot) => {
      const cup = document.createElement('button');
      cup.className = 'game-cup up';
      cup.style.setProperty('--spot', spot);
      cup.style.setProperty('--speed', `${speed}ms`);
      cup.setAttribute('aria-label', `cup ${spot + 1}`);
      cup.disabled = true;
      cup.innerHTML = `${spot === under ? `<span>${svgIcon(CHAT_ICONS.riceball)}</span>` : ''}<svg viewBox="0 0 40 44" class="cup"><path d="M9 4h22l6 36H3z" fill="var(--pink)" stroke="var(--line)" stroke-width="3" stroke-linejoin="round"/><path d="M6.500 26h27" stroke="var(--line)" stroke-width="2.500"/></svg>`;
      stage.firstChild.append(cup);
      return { cup, spot, right: spot === under };
    });
    const swaps = cupSwaps(GAME_SWAPS[state.round]);
    const step = (i) => {
      if (!this.on(bubble)) return;
      if (i === swaps.length) {
        this.tell(bubble, state, `which one? ${this.round(state)}`);
        for (const { cup } of cups) cup.disabled = false;
        stage.firstChild.classList.add('asking');
        return;
      }
      const [from, to] = swaps[i].map((spot) => cups.find((one) => one.spot === spot));
      [from.spot, to.spot] = [to.spot, from.spot];
      for (const one of [from, to]) one.cup.style.setProperty('--spot', one.spot);
      from.cup.style.zIndex = 2;
      to.cup.style.zIndex = 1;
      setTimeout(() => step(i + 1), speed + 40);
    };
    for (const one of cups) {
      one.cup.addEventListener('click', () => {
        stage.firstChild.classList.remove('asking');
        for (const { cup } of cups) cup.disabled = true;
        for (const { cup, right } of cups) cup.classList.toggle('up', right || cup === one.cup);
        this.answer(guy, bubble, state, one.right, () => this.cups(guy, bubble, state));
      });
    }
    setTimeout(() => {
      for (const { cup } of cups) cup.classList.remove('up');
      setTimeout(() => step(0), 420);
    }, 900);
  },
});

if (typeof module !== 'undefined') module.exports = { shadowRound, cupSwaps, SHADOWS };
