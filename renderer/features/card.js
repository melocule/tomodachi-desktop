// "Personality" in the right-click menu: a card above a dachi with everything that has been chosen about it.
// On your own, click one to choose again (that needs the unlocks feature).
const CARD_ICON = '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500q0-7 7.500-7t7.500 7z"/>';

features.add('card', {
  // Every choice it has made: [{ slot, option: { id, label, icon or pose } }], then whatever features add.
  rows(guy) {
    const rows = [];
    for (const [name, { slots }] of features.all) {
      const picks = slots && features.try(name, 'of', [guy]);
      for (const slot of picks ? slots : []) {
        const id = picks[slot.slot];
        const option = slot.options.find((o) => o.id === id) ?? (id && slot.wordOption?.(id));
        if (option) rows.push({ slot: slot.slot, order: slot.order, option });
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
    return items.toSpliced(at < 0 ? items.length : at, 0, { tile: true, label: 'Personality', icon: 'personality', color: 'pink', run: () => setTimeout(() => this.open(guy)) });
  },
  open(guy) {
    const yours = guy.id === features.world.self;
    openBubble(guy, 'card-bubble', (el, bubble) => {
      const rows = this.rows(guy);
      el.innerHTML = '<h2></h2><div class="card-rows"></div>';
      el.querySelector('h2').textContent = guy.name;
      if (!rows.length) {
        const none = document.createElement('p');
        none.textContent = yours ? 'nothing yet. a star shows up by its head when there’s something to choose' : 'nothing yet';
        el.append(none);
      }
      for (const { slot, option, note, undo } of rows) {
        const change = yours && slot && features.get('unlocks');
        const row = document.createElement(change ? 'button' : 'div');
        row.className = 'card-row';
        row.innerHTML = `<span class="card-picture">${option.pose ? '' : svgIcon(option.icon)}</span><span>${escapeHtml(option.label)}${note ? `<small>${escapeHtml(note)}</small>` : ''}</span>`;
        if (option.pose) row.firstChild.append(dachiPicture(guy.color, option.pose));
        if (change) {
          row.title = 'choose again';
          row.addEventListener('click', () => features.get('unlocks').reopen(slot));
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
    });
  },
});
