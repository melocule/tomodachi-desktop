// "Personality" in the right-click menu: a card above a dachi with everything that has been chosen about it.
// On your own, there's how far it is to its next level too. Levelling up is the reward: with one to spend, click something to
// choose it over again (unlocks.js).
const CARD_ICON = '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500q0-7 7.500-7t7.500 7z"/>';

const HEART_DWELL = 350; // ms the mouse has to stay on the heart, as for the colors and the camera (look.js)
const HEART = 'M25 49.600c-6.500-3.900-6.700-9.600-2.900-9.600 1.500 0 2.400 1 2.900 2 .5-1 1.400-2 2.900-2 3.800 0 3.600 5.700-2.900 9.600z';

features.add('card', {
  // On your own, there's a heart on its chest while the mouse is on its body: go to it for its personality.
  tick() {
    const me = features.me();
    const torso = me?.el.querySelector('.body > .pose-body > .pose-torso');
    if (!torso || torso.querySelector('.heart-spot')) return;
    const heart = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    heart.setAttribute('class', 'heart-spot');
    heart.innerHTML = `<circle class="heart-hit" cx="25" cy="44.500" r="7"/><path class="heart" d="${HEART}"/><path class="heart-lines" d="${HEART}"/>`;
    torso.append(heart);
    let opening = 0;
    const open = () => {
      clearTimeout(opening);
      opening = 0;
      if (openedBubble?.guy !== me) this.open(me, { quiet: true });
    };
    heart.addEventListener('mouseenter', () => me.el.classList.add('look-heart'));
    heart.addEventListener('mousemove', () => {
      if (!opening && openedBubble?.guy !== me) opening = setTimeout(open, HEART_DWELL);
    });
    heart.addEventListener('mouseleave', () => {
      me.el.classList.remove('look-heart');
      clearTimeout(opening);
      opening = 0;
    });
    heart.addEventListener('click', (e) => {
      e.stopPropagation(); // not a poke
      open();
    });
  },
  // Every choice it has made: [{ slot, option: { id, label, icon or pose } }], then whatever features add.
  rows(guy) {
    const rows = [];
    for (const [name, { slots }] of features.all) {
      const picks = slots && features.try(name, 'of', [guy]);
      for (const slot of picks ? slots : []) {
        const id = picks[slot.slot];
        const option = slot.options.find((o) => o.id === id) ?? (id && slot.wordOption?.(id));
        if (option) rows.push({ slot: slot.slot, order: slot.order, option, said: needsWords(slot, option) });
      }
    }
    rows.sort((a, b) => a.order - b.order);
    return features.change('card', rows, guy);
  },
  menu(items, asked) {
    const guy = asked ?? features.me();
    if (!guy || !upright(guy)) return items;
    ICONS.personality = CARD_ICON;
    const at = items.findIndex((item) => item === null); // above the first divider
    return items.toSpliced(at < 0 ? items.length : at, 0, { label: 'Personality', icon: 'personality', color: 'pink', run: () => setTimeout(() => this.open(guy)) });
  },
  open(guy, { quiet = false } = {}) {
    const yours = guy.id === features.world.self;
    openBubble(guy, 'card-bubble', (el, bubble) => {
      const rows = this.rows(guy);
      el.innerHTML = '<h2></h2><div class="card-rows"></div>';
      el.querySelector('h2').textContent = guy.name;
      const unlocks = features.get('unlocks');
      const ready = yours && Boolean(unlocks?.ready()); // it has levelled up
      const fresh = ready && unlocks.of(guy).offer;
      if (!rows.length && !fresh) {
        const none = document.createElement('div');
        none.className = 'card-none';
        none.title = yours ? 'nothing yet. a star shows up by its head when it levels up' : 'nothing yet';
        none.innerHTML = svgIcon(UNLOCK_STAR);
        el.append(none);
      }
      // Their picture says it all, unless what it picked is words.
      const words = ({ said, option }) => said || (isWord(option.id) && !option.sticker);
      for (const one of rows.toSorted((a, b) => words(b) - words(a))) {
        const { slot, option, note, badge, undo } = one;
        const change = ready && slot;
        const row = document.createElement(change ? 'button' : 'div');
        row.className = `card-row${words(one) ? '' : ' tile'}`;
        row.innerHTML = `<span class="card-picture">${option.sticker || (option.pose ? '' : svgIcon(option.icon))}</span>${words(one) ? `<span>${escapeHtml(option.label)}</span>` : ''}${badge ? `<span class="card-badge">${badge}</span>` : ''}`;
        row.title = [option.label, note].filter(Boolean).join(', ');
        row.setAttribute('aria-label', row.title);
        if (!change) row.setAttribute('role', 'img');
        if (option.pose) row.firstChild.append(dachiPicture(guy.color, option.pose));
        if (change) {
          row.title = `${option.label}: change this one`;
          row.setAttribute('aria-label', row.title);
          row.insertAdjacentHTML('beforeend', `<span class="card-swap">${svgIcon(PICTURES.swap)}</span>`);
          row.addEventListener('click', () => unlocks.change(slot));
        }
        // A word you typed before could do with a sticker, or another one.
        const stickers = features.get('stickers');
        if (yours && !change && !undo && isWord(option.id) && slot?.startsWith('topic') && stickers?.usable()) {
          row.removeAttribute('role');
          const button = document.createElement('button');
          button.className = 'card-sticker';
          button.title = 'pick a sticker';
          button.setAttribute('aria-label', `pick a sticker for ${option.label}`);
          button.innerHTML = svgIcon(option.sticker ? PICTURES.swap : '<path d="M12 5v14M5 12h14"/>');
          button.addEventListener('click', () => stickers.choose(guy, wordOf(option.id), () => this.open(guy)));
          row.append(button);
        }
        if (yours && undo) {
          const button = document.createElement('button');
          button.className = 'card-undo red';
          button.setAttribute('aria-label', 'take it back');
          button.innerHTML = svgIcon('<path d="M6 6l12 12M18 6L6 18"/>');
          button.addEventListener('click', () => {
            undo();
            bubble.refresh();
          });
          row.append(button);
        }
        el.querySelector('.card-rows').append(row);
      }
      if (fresh) {
        const row = document.createElement('button');
        row.className = 'card-row card-new';
        row.innerHTML = `<span class="card-picture">${svgIcon(UNLOCK_STAR)}</span>${svgIcon(PICTURES.play)}`;
        row.title = 'pick a new trait';
        row.setAttribute('aria-label', row.title);
        row.addEventListener('click', () => unlocks.open(guy));
        el.querySelector('.card-rows').prepend(row);
      }
      if (yours && unlocks && !features.world.follows()) {
        const { level, part } = unlocks.progress();
        const grown = document.createElement('div');
        grown.className = 'card-level';
        grown.innerHTML = `<b>${svgIcon(UNLOCK_STAR)}<em></em></b><i><span></span></i>${ready ? '' : `<u>${svgIcon(PICTURES.food)}${svgIcon(PICTURES.game)}${svgIcon(PICTURES.moon)}</u>`}`;
        grown.querySelector('em').textContent = level;
        grown.querySelector('span').style.width = `${Math.round(part * 100)}%`;
        const changeable = ready && rows.some(({ slot }) => slot);
        grown.title = ready
          ? `it levelled up! ${fresh ? 'pick a new trait' : ''}${fresh && changeable ? ', or ' : ''}${changeable ? 'click one it has to change it' : ''}`
          : `level ${level}. level up to choose or change a trait: feed it what it likes, and win games and dreams`;
        el.append(grown);
      }
    }, { quiet });
  },
});
