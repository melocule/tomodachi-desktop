// The right-click menu, drawn to match the dachi: one of them peeks over the top, in the color of
// whoever you clicked. app.js decides what's on it.
const MENU_MARGIN = 8; // px kept clear between the menu and the screen's edges
const PEEK = 36; // px of the peeking head above the menu
const ICONS = {
  group: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5M19 8v6M16 11h6"/>',
  join: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>',
  leave: '<path d="M10 4H5v16h5M10 12h10M16 8l4 4-4 4"/>',
  online: '<path d="M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01"/>',
  offline: '<path d="M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M12 19h.01M4 4l16 16"/>',
  show: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  hide: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>',
  hideAll: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.500 19c0-3.300 2.300-5.500 5.500-5.500 1.600 0 3 .6 4 1.600 1-1 2.400-1.600 4-1.600 3.200 0 5.500 2.200 5.500 5.500M4 4l16 16"/>',
  showAll: '<circle cx="8" cy="9" r="3"/><circle cx="16" cy="9" r="3"/><path d="M2.500 19c0-3.300 2.300-5.500 5.500-5.500 1.600 0 3 .6 4 1.600 1-1 2.400-1.600 4-1.600 3.200 0 5.500 2.200 5.500 5.500"/>',
  quit: '<path d="M12 3v8M6.5 6.5a8 8 0 1 0 11 0"/>',
};

let closeMenu = () => {};

// items: { label, icon, color, run } for a choice (color: a smartie from ui.css), { note, on, title } for a status, or null for a divider. The choices
// are pictures; the line at the bottom says what the one you're on is.
function openMenu({ x, y, color, items }) {
  closeMenu();
  // Covers the whole screen, so a click anywhere else closes the menu.
  const layer = document.createElement('div');
  layer.className = 'menu-layer';
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.setAttribute('role', 'menu');
  menu.style.setProperty('--c', color);
  menu.innerHTML = '<div class="menu-items"><output aria-hidden="true"></output></div>';
  menu.prepend(headSvg());
  const list = menu.lastElementChild;
  const says = list.firstElementChild;
  let tiles = null; // the row they're going in
  for (const item of items) {
    if (!item) {
      list.append(document.createElement('hr'));
      tiles = null;
    } else if (item.note) {
      const note = document.createElement('p');
      note.className = item.on ? 'on' : '';
      note.textContent = item.note;
      note.title = item.title;
      list.append(note);
    } else {
      const button = document.createElement('button');
      button.setAttribute('role', 'menuitem');
      button.className = item.color;
      button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[item.icon]}</svg>`;
      button.setAttribute('aria-label', item.label);
      for (const on of ['mouseenter', 'focus']) button.addEventListener(on, () => (says.textContent = item.label));
      button.addEventListener('mouseleave', () => (says.textContent = ''));
      button.addEventListener('click', (e) => {
        item.run(); // first, so closing sees what's left under the pointer
        closeMenu(e);
      });
      if (!tiles) {
        tiles = Object.assign(document.createElement('div'), { className: 'menu-tiles' });
        list.append(tiles);
      }
      tiles.append(button);
    }
  }
  list.append(says);
  layer.append(menu);
  document.body.append(layer);

  // Opens upward from the pointer (the dachi live at the bottom), nudged to stay on screen.
  const { offsetWidth: w, offsetHeight: h } = menu;
  const left = Math.max(MENU_MARGIN, Math.min(x, window.innerWidth - w - MENU_MARGIN));
  const above = y - h;
  const top = above >= PEEK + MENU_MARGIN ? above : Math.max(PEEK + MENU_MARGIN, Math.min(y, window.innerHeight - h - MENU_MARGIN));
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.style.transformOrigin = `${x - left}px ${y - top}px`; // it pops out of the spot you clicked

  holdMouse(true);
  const stop = closeOnEscape(() => closeMenu());
  closeMenu = (e) => {
    closeMenu = () => {};
    stop();
    layer.remove();
    holdMouse(false);
    // Hand clicks back to whatever's behind the overlay, unless the pointer is on something of ours.
    const under = e && document.elementFromPoint(e.clientX, e.clientY);
    captureMouse(Boolean(under?.closest('.guy, #corner')));
  };
  layer.addEventListener('mousedown', (e) => {
    if (!menu.contains(e.target)) closeMenu(e);
  });
  layer.addEventListener('contextmenu', (e) => e.preventDefault());
}
