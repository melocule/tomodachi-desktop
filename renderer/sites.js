// What popular websites and apps look like on a dachi's laptop: tiny pretend pages, like the pretend video call.
// Only the site's or app's name is ever shared, so these are the same whatever your friend is really looking at.
// Each is drawn on a 36 x 24 screen. The moving parts (flashing, doomscroll, typed...) are in style.css.
const sitePreview = (() => {
  const box = (x, y, w, h, fill, round = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}" ${more}/>`;
  const line = (x, y, w, fill = '#c9ccd3', h = 1) => box(x, y, w, h, fill, h / 2);
  const ball = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const word = (text, x, y, size, fill, font = 'sans-serif') => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="900" fill="${fill}">${text}</text>`;
  const heart = (x, y, fill) => `<path transform="translate(${x} ${y})" d="M0 1.7L-1.7 0A.95 .95 0 0 1 0-1.1 .95 .95 0 0 1 1.7 0z" fill="${fill}"/>`;
  // What can't be mirrored (see .mark in style.css).
  const mark = (...parts) => `<g class="mark">${parts.join('')}</g>`;
  const page = (color, ...parts) => box(0, 0, 36, 24, color) + parts.join('');

  // The same, for what moves: it's turned about its middle, so it needs a size that stays put.
  const still = (x, y, w, h, ...parts) => mark(box(x, y, w, h, 'none'), ...parts);
  // One thing after another, then all over again: 1 is first, 5 is last.
  const pop = (turn, ...parts) => `<g class="pop-${turn}">${parts.join('')}</g>`;
  const typed = (turn, x, y, w, fill, h = 1) => box(x, y, w, h, fill, h / 2, `class="typed-${turn}"`);
  const ink = (d, color, width = 1, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  // A logo, never mirrored (so there's no need for a mark inside it).
  const at = (x, y, size, ...parts) => `<g class="logo-of" transform="translate(${x} ${y}) scale(${size})">${mark(...parts)}</g>`;

  // A video, flashing through the rainbow like a phone does on somebody's face in the dark.
  const video = (x, y, w, h, round = 0) => box(x, y, w, h, '#ffc4c9', round, 'class="flashing"');
  const played = (x, y, w) => mark(box(x, y, w, 1, '#ffffff', 0, 'opacity="0.6"'), box(x, y, w, 1, '#f00', 0, 'class="playing"'));

  // Three posts, swiped up one at a time forever (the first two again at the end, so it can start over).
  const feed = (step, posts) =>
    `<g class="doomscroll" style="--step:${-step}px">${[...posts, posts[0], posts[1]]
      .map((post, i) => `<g transform="translate(0 ${i * step})">${post}</g>`)
      .join('')}</g>`;
  const PICTURES = ['#ffb35c', '#7cc6fe', '#b79cf7'];

  const social = (color, logo) =>
    page(
      '#eceff3',
      feed(14, PICTURES.map((picture) => box(5, 6, 26, 13, '#fff', 1) + ball(7.6, 8.4, 1.4, '#9aa0b4') + line(10, 7.9, 11) + box(5, 10.6, 26, 6.4, picture) + line(6.5, 17.6, 8, color))),
      box(0, 0, 36, 5, color),
      logo,
      line(9, 1.7, 13, '#ffffff66', 1.8),
    );
  const x = () =>
    page(
      '#000',
      feed(9, ['#5bb8f5', '#f78fb3', '#ffd166'].map((face, i) => ball(12, 3.4, 2, face) + line(15.5, 1.6, 9, '#fff', 1.2) + line(15.5, 4, 18 - i * 2, '#8b8f97') + line(15.5, 6, 12 + i * 2, '#8b8f97') + box(8, 8.4, 28, 0.4, '#33363b'))),
      box(0, 0, 8, 24, '#000'),
      box(7.8, 0, 0.4, 24, '#33363b'),
      '<path d="M2 2l4 5M6 2L2 7" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>',
      ...[11, 14.5, 18].map((y) => ball(4, y, 0.9, '#8b8f97')),
    );
  // ---------- logos: about 5 x 5, from 0,0 ----------
  const LOGO = {
    vscode: ink('M3.9 .6L1 3.4M1 1.7l2.9 2.8', '#3ea6f2', 1.1) + shape('M3.6 0L5 .6v3.9L3.6 5.1z', '#3ea6f2'),
    cursor: shape('M2.5 0L4.8 1.3v2.5L2.5 5.1.2 3.8V1.3z', '#fff') + shape('M.7 1.5h3.7L2.5 4.7V2.6z', '#111'),
    jetbrains: box(0, 0, 5, 5, '#fe2857', 0.8) + shape('M5 0v5H0z', '#7b61ff') + box(0.9, 0.9, 3.2, 3.2, '#000') + box(1.3, 3.2, 1.4, 0.5, '#fff'),
    xcode: box(0, 0, 5, 5, '#1c8ef9', 1.1) + ink('M1.3 4L3.3 1.6M2.3 1.1l1.7 1.3', '#fff', 0.8),
    zed: box(0, 0, 5, 5, '#084ccf', 0.8) + ink('M1.3 1.3h2.4L1.3 3.7h2.4', '#fff', 0.7),
    postman: ball(2.5, 2.5, 2.5, '#ff6c37') + ink('M1.3 3.7L3.5 1.5', '#fff', 0.8) + ball(3.6, 1.4, 0.7, '#fff'),
    // A good dog.
    bruno: ball(2.5, 2.7, 2, '#f4b740') + shape('M.6 1.1l1.3-.4L1 3.6Q-.2 3 .6 1.1zM4.4 1.1L3.1.7 4 3.6q1.2-.6.4-2.5z', '#8a5a2b') + ball(1.8, 2.4, 0.35, '#33261a') + ball(3.2, 2.4, 0.35, '#33261a') + ball(2.5, 3.2, 0.5, '#33261a') + box(2.15, 3.7, 0.7, 1.1, '#ff7b8a', 0.35),
    insomnia: ball(2.5, 2.5, 2.5, '#fff') + ball(2.5, 2.5, 2, '#5849be') + ball(3, 2, 0.8, '#fff'),
    slack: ink('M1.7.6v2M3.3 2.5v2', '#36c5f0', 0.95) + ink('M.6 3.3h2', '#e01e5a', 0.95) + ink('M2.6 1.7h1.9', '#2eb67d', 0.95) + ink('M3.3.6v.9', '#ecb22e', 0.95),
    discord: shape('M.9.9Q2.5.2 4.1.9 5.2 2.7 4.9 4.1L3.7 4.7 3.3 4H1.7l-.4.7L.1 4.1Q-.2 2.7.9.9z', '#fff') + ball(1.7, 2.6, 0.5, '#5865f2') + ball(3.3, 2.6, 0.5, '#5865f2'),
    claude: ink('M2.5 0v5M0 2.5h5M.7.7l3.6 3.6M4.3.7L.7 4.3', '#d97757', 0.85),
    openai: [0, 60, 120].map((turn) => `<ellipse cx="2.5" cy="2.5" rx="1" ry="2.3" transform="rotate(${turn} 2.5 2.5)" fill="none" stroke="#33363b" stroke-width="0.55"/>`).join(''),
    gemini: shape('M2.5 0Q2.7 2.3 5 2.5 2.7 2.7 2.5 5 2.3 2.7 0 2.5 2.3 2.3 2.5 0z', '#4b8bf5'),
    perplexity: ink('M2.5 0v5M.6 1.6h3.8M1 .2l1.5 1.4L4 .2M1 4.8V3.1l1.5-1.5L4 3.1v1.7', '#20808d', 0.55),
    copilot: ball(1.8, 2.5, 1.8, '#2aa7f0') + ball(3.2, 2.5, 1.8, '#c96bea') + ball(2.5, 2.5, 0.8, '#fff'),
    snowflake: ink('M2.5 0v5M.3 1.25l4.4 2.5M4.7 1.25L.3 3.75', '#29b5e8', 0.8),
    outlook: box(0, 0, 5, 5, '#0f6cbd', 0.8) + `<ellipse cx="2.5" cy="2.5" rx="1.3" ry="1.5" fill="none" stroke="#fff" stroke-width="0.7"/>`,
    mail: box(0, 0.5, 5, 4, '#2b9df4', 0.9) + ink('M.8 1.5l1.7 1.4 1.7-1.4', '#fff', 0.6),
    drive: shape('M1.7.3h1.6L5 3.2H3.4z', '#fbbc04') + shape('M1.7.3L0 3.2l.8 1.4 1.7-2.9z', '#34a853') + shape('M1.6 3.2H5l-.8 1.4H.8z', '#4285f4'),
    jira: shape('M2.5 0L5 2.5 2.5 5 0 2.5z', '#2684ff') + shape('M2.5 1.7l.8.8-.8.8-.8-.8z', '#fff'),
    trello: box(0, 0, 5, 5, '#0c66e4', 0.8) + box(0.9, 0.9, 1.3, 3.2, '#fff', 0.3) + box(2.8, 0.9, 1.3, 2, '#fff', 0.3),
    asana: ball(2.5, 1.2, 1.15, '#f06a6a') + ball(1.15, 3.6, 1.15, '#f06a6a') + ball(3.85, 3.6, 1.15, '#f06a6a'),
    monday: ink('M.8 3.8l1-2.4', '#ff3d57', 1.1) + ink('M2.5 3.8l1-2.4', '#ffcb00', 1.1) + ball(4.4, 3.8, 0.6, '#00ca72'),
    linear: ball(2.5, 2.5, 2.5, '#8b93f0') + ink('M.7 2.3l2 2M1.2 1.2l2.6 2.6', '#17181c', 0.5),
    figma: shape('M2.5 0H1.7a.85.85 0 0 0 0 1.7h.8z', '#f24e1e') + shape('M2.5 0h.8a.85.85 0 0 1 0 1.7h-.8z', '#ff7262') + shape('M2.5 1.7h-.8a.85.85 0 0 0 0 1.7h.8z', '#a259ff') + ball(3.35, 2.55, 0.85, '#1abcfe') + shape('M2.5 3.4h-.8a.85.85 0 1 0 .8.85z', '#0acf83'),
    miro: box(0, 0, 5, 5, '#ffd02f', 1) + ink('M1.3 1.2l.5 2.6M2.5 1.2l.5 2.6M3.7 1.2l.2 2.6', '#1c1c1e', 0.6),
    canva: ball(2.5, 2.5, 2.5, '#00c4cc') + shape('M5 2.5A2.5 2.5 0 0 1 .7 4.2z', '#7d2ae8') + ink('M3.4 1.9q-.6-.7-1.3 0t0 1.3 1.4.1', '#fff', 0.55),
    datadog: box(0, 0, 5, 5, '#632ca6', 0.8) + ball(2.5, 2.8, 1.4, '#fff') + shape('M1 1l1 .5-.6 1.7zM4 1l-1 .5.6 1.7z', '#fff') + ball(2, 2.6, 0.25, '#632ca6') + ball(3, 2.6, 0.25, '#632ca6'),
    grafana: ball(2.5, 2.5, 2, '#f46800') + [0, 45, 90, 135].map((turn) => `<rect x="2.1" y="0" width="0.8" height="5" rx="0.4" transform="rotate(${turn} 2.5 2.5)" fill="#f46800"/>`).join('') + ball(2.5, 2.5, 1, '#181b1f'),
    tableau: ink('M2.5 1.3v2.4M1.3 2.5h2.4', '#e8762d', 0.6) + ink('M.8.3v1M.3.8h1M.8 3.7v1M.3 4.2h1', '#5b879b', 0.45) + ink('M4.2.3v1M3.7.8h1M4.2 3.7v1M3.7 4.2h1', '#c72035', 0.45),
    analytics: box(0, 3, 1.3, 2, '#f9ab00', 0.6) + box(1.85, 1.5, 1.3, 3.5, '#f9ab00', 0.6) + box(3.7, 0, 1.3, 5, '#e37400', 0.6),
    salesforce: ball(1.5, 2.8, 1.5, '#0d9dda') + ball(2.7, 1.8, 1.6, '#0d9dda') + ball(3.8, 2.8, 1.3, '#0d9dda') + ball(2.6, 3.2, 1.4, '#0d9dda'),
    hubspot: ink('M1 .8l1.8 1.9M3.2.7v1.6', '#ff7a59', 0.7) + `<circle cx="3.2" cy="3.4" r="1.2" fill="none" stroke="#ff7a59" stroke-width="0.8"/>`,
    aws: ink('M.4 3.2q2.1 1.7 4.2 0', '#ff9900', 0.8) + ink('M.6 2l.6-1.5L1.8 2M2.2.6l.4 1.4.4-1.2.4 1.2.4-1.4', '#fff', 0.5),
    gcp: ink('M1.2 2A1.5 1.5 0 0 1 3.9 1.8', '#ea4335', 0.9) + ink('M3.9 1.9A1.1 1.1 0 0 1 3.7 4', '#4285f4', 0.9) + ink('M3.6 4H1.7', '#34a853', 0.9) + ink('M1.6 4A1.1 1.1 0 0 1 1.2 2', '#fbbc04', 0.9),
    azure: shape('M1.9.3h1.3L1.5 4.7H0z', '#3aa0f3') + shape('M3.3.3L5 4.7H2.2L3 3.7l-.7-1z', '#0f6cbd'),
    gitlab: shape('M2.5 5L0 3 .9.3 1.7 2h1.6L4.1.3 5 3z', '#fc6d26') + shape('M2.5 5L1.7 2h1.6z', '#e24329'),
    vercel: shape('M2.5.3L5 4.6H0z', '#fff'),
    stack: ink('M.6 3v1.7h3.4V3', '#8b9099', 0.6) + ink('M1.4 3.8h1.8M1.5 2.7l1.8.4M2 1.5l1.5.9M3 .4l1 1.4', '#f48024', 0.6),
    supabase: shape('M2.9 0v2H5L2.1 5V3H0z', '#3ecf8e'),
    elephant: ball(2.5, 2.3, 2.1, '#4f86b8') + box(2, 3, 1.1, 2, '#4f86b8', 0.5) + ball(1.8, 2, 0.35, '#fff') + ball(3.2, 2, 0.35, '#fff'),
    notion: box(0.2, 0.2, 4.6, 4.6, '#fff', 0.7, 'stroke="#22252b" stroke-width="0.6"') + ink('M1.6 3.6V1.5l1.8 2V1.4', '#22252b', 0.65),
    obsidian: shape('M2.9 0L4.5 2.2 3.8 5 1.2 4.4.6 2.6z', '#8b5cf6') + shape('M2.9 0L3.2 2.8 1.2 4.4.6 2.6z', '#b79cf7'),
    todoist: box(0, 0, 5, 5, '#e44332', 1) + ink('M1.2 1.8l.9.7 1.7-1.2M1.2 3.3l.9.7 1.7-1.2', '#fff', 0.5),
    docker: [[1, 1.4], [2.1, 1.4], [2.1, 0.3], [3.2, 1.4]].map(([x, y]) => box(x - 0.6, y, 0.9, 0.9, '#2496ed', 0.1)).join('') + shape('M0 2.5h4q.2-.7.9-.8Q5.2 2.4 4.6 2.9 3.8 5 1.9 5 .2 4.9 0 2.5z', '#2496ed'),
    leetcode: ink('M3.2.5L1 2.7q-.5.5 0 1l.8.8q.6.5 1.2 0l.8-.8', '#33363b', 0.7) + ink('M2.3 2.9h2.3', '#ffa116', 0.7),
  };
  const letter = (text, back, fill = '#fff') => box(0, 0, 5, 5, back, 0.8) + word(text, text === 'W' ? 0.45 : 1, 4, 4.2, fill);

  // ---------- kinds of screens ----------
  const editor = (logo, { back = '#1f2430', side = '#171b24', bar = '#2f80ed', text = '#7f8aa3', colors = ['#c792ea', '#82aaff', '#c3e88d', '#ffcb6b'], agent = false } = {}) => {
    const wide = agent ? 14 : 24;
    return page(
      back,
      box(0, 0, 8, 24, side),
      at(1.2, 1.2, 1.1, logo),
      ...[9, 11.6, 14.2, 16.8].map((y, i) => line(1.4, y, [5, 3.6, 4.6, 3][i], text)),
      still(10, 2.5, wide, 18, ...[[0, 0.6], [2, 0.8], [4, 0.65], [2, 0.5], [0, 0.35]].map(([indent, share], i) => typed(i + 1, 10 + indent, 3 + i * 3.6, 3.6, colors[i % 4], 1.4) + typed(i + 1, 14.4 + indent, 3 + i * 3.6, Math.max(2, share * wide - 5), text, 1.4))),
      agent ? box(26, 0, 10, 24, side) + pop(1, box(28, 2.5, 6.5, 3, '#3a4150', 1)) + still(27.5, 7.5, 7, 9, ...[2, 3, 4].map((turn, i) => typed(turn, 27.5, 7.8 + i * 2.6, [7, 6, 4][i], text))) + box(27.3, 18.4, 7.4, 3, '#3a4150', 0.8) : '',
      box(0, 22.4, 36, 1.6, bar),
    );
  };
  const terminal = (back = '#16181d', prompt = '#3ddc84') =>
    page(
      back,
      box(0, 0, 36, 3.4, '#3a3d46'),
      ...['#ff5f57', '#febc2e', '#28c840'].map((c, i) => ball(2.4 + i * 2.5, 1.7, 0.8, c)),
      still(
        2, 5, 32, 17,
        ...[[1, 5.6], [3, 14.6]].map(([turn, y]) => pop(turn, ink(`M2.5 ${y}l1.3 1-1.3 1`, prompt, 0.9)) + typed(turn, 5.6, y + 0.3, turn === 1 ? 15 : 11, '#f4f4f8', 1.4)),
        pop(2, line(2.5, 9, 21, '#7f8794'), line(2.5, 11.5, 15, '#7f8794')),
        pop(4, line(2.5, 18, 17, prompt), line(2.5, 20.4, 9, '#7f8794')),
        box(17.6, 14.4, 1.4, 2, '#f4f4f8', 0, 'class="blinking"'),
      ),
    );
  // Ask an API for something: type the address, and the answer comes back.
  const apiClient = (logo, color) =>
    page(
      '#fff',
      box(0, 0, 7.6, 24, '#f1f2f5'),
      at(1.2, 1.2, 1.05, logo),
      ...['#3ddc84', '#ffb35c', '#5bb8f5', '#3ddc84'].map((c, i) => box(1.3, 9 + i * 3.2, 1.6, 1.2, c, 0.4) + line(3.5, 9.1 + i * 3.2, 2.8)),
      still(9.4, 2, 25, 4.4, box(9.4, 2, 25, 4.4, '#fff', 0.8, 'stroke="#d5d8de" stroke-width="0.5"'), box(10.2, 3, 4, 2.4, '#22a06b', 0.6), typed(1, 15.4, 3.6, 11, '#5b6170', 1.2), box(29, 2.7, 4.8, 3, color, 0.7)),
      box(9.4, 8.6, 25, 14, '#f7f8fa', 0.8),
      still(10.4, 9, 23, 13, pop(2, box(10.8, 9.8, 5.4, 2.8, '#22a06b', 0.8) + word('200', 11.35, 11.95, 2.2, '#fff')), ...[[3, 1, 10, '#b79cf7'], [3, 2.8, 14, '#5bb8f5'], [4, 2.8, 11, '#ffb35c'], [5, 1, 7, '#b79cf7']].map(([turn, x, w, c], i) => pop(turn, line(10 + x, 14 + i * 2.1, w, c)))),
    );
  // Channels down the side, and people chiming in.
  const channels = (logo, side, back = '#fff', text = '#c9ccd3', name = '#33363b') =>
    page(
      back,
      box(0, 0, 10, 24, side),
      at(1.6, 1.4, 1.25, logo),
      ...[10.2, 12.8, 15.4, 18, 20.6].map((y, i) => (i === 1 ? box(0.8, y - 0.8, 8.4, 2.6, '#ffffff2e', 0.7) : '') + line(2, y, [5, 6, 4, 6, 3.5][i], '#ffffff8c')),
      ...PICTURES.concat('#8bd8a0').map((face, i) => pop(i + 1, box(12, 2 + i * 4.6, 3, 3, face, 0.8), line(16.4, 2.2 + i * 4.6, 6, name, 1.1), line(16.4, 4.2 + i * 4.6, [17, 12, 15, 9][i], text))),
      box(12, 20.6, 22, 2.4, 'none', 0.7, `stroke="${text}" stroke-width="0.5"`),
      typing(14, 21.8, text),
    );
  const typing = (x, y, fill) => [0, 1, 2].map((i) => `<circle cx="${x + i * 1.7}" cy="${y}" r="0.5" fill="${fill}" class="dotting" style="animation-delay:${i * 0.3}s"/>`).join('');
  // Two people texting.
  const texting = (color, back = '#fff', theirs = '#e4e5ea') =>
    page(
      back,
      box(0, 0, 9.5, 24, '#f1f2f5'),
      ...PICTURES.concat('#8bd8a0').map((face, i) => ball(2.8, 3.4 + i * 5.6, 1.6, face) + line(5.2, 2.9 + i * 5.6, 3.4)),
      ...[[1, 12, 10, theirs], [2, 22, 11.5, color], [3, 17, 16.5, color], [4, 12, 14, theirs]].map(([turn, x, w, c], i) => pop(turn, box(x, 2 + i * 4.7, w, 3.6, c, 1.8))),
      pop(5, box(12, 20.4, 6.6, 3, theirs, 1.5), typing(13.7, 21.9, '#8f95a3')),
    );
  // You ask, it thinks, and the answer writes itself.
  const assistant = (logo, back = '#fff', text = '#33363b', ask = '#ecedf1') =>
    page(
      back,
      pop(1, box(17, 1.8, 16.5, 4.4, ask, 2.2), line(19.6, 3.5, 11, text)),
      at(2, 7.6, 1.15, `<g class="thinking">${logo}</g>`),
      still(9.6, 8, 24, 9, ...[[2, 23], [3, 20], [4, 22], [5, 12]].map(([turn, w], i) => typed(turn, 9.6, 8.4 + i * 2.4, w, text, 1.1))),
      box(3.5, 19, 29, 3.6, back === '#fff' ? '#fff' : '#ffffff', 1.8, `stroke="${text}" stroke-opacity="0.35" stroke-width="0.5"`),
      ball(30.6, 20.8, 1.1, text),
    );
  const inbox = (logo, color) =>
    page(
      '#fff',
      at(1.6, 0.8, 0.95, logo),
      line(11, 1.9, 20, '#e8edf5', 2),
      ...[0, 1, 2, 3].map((i) => {
        const row = box(1.5, 6.2 + i * 4.4, 33, 3.7, i < 2 ? '#fff' : '#eef2f8', 0.6) + ball(4, 8 + i * 4.4, 1, ['#ea4335', '#4285f4', '#34a853', '#fbbc04'][i]) + line(6.5, 7.5 + i * 4.4, 7, i < 2 ? '#22252b' : '#a9adb7', 1.2) + line(15.5, 7.5 + i * 4.4, 17 - (i % 2) * 4);
        return i ? row : pop(2, row, box(0.6, 6.6, 0.8, 2.9, color, 0.4)); // you've got mail
      }),
    );
  const calendar = (logo, colors = ['#4285f4', '#34a853', '#fbbc04', '#ea4335', '#a78bfa']) =>
    page(
      '#fff',
      at(1.5, 0.6, 0.9, logo),
      line(8, 2.2, 10, '#33363b', 1.3),
      ...[0, 1, 2, 3, 4].map((i) => box(1.5 + i * 6.8, 6, 6, 17, '#f3f5f8', 0.5)),
      ...[[0, 7, 5], [1, 11, 3.6], [2, 8, 7], [3, 14, 4.6], [4, 7.6, 3.6]].map(([day, y, h], i) => pop(i + 1, box(1.9 + day * 6.8, y, 5.2, h, colors[i], 0.7))),
      box(2.7 + 11.6 + 3, 18.4, 3.4, 3.4, colors[1], 0.7),
      box(1.5, 13, 33.2, 0.5, '#f0384a'),
      ball(1.8, 13.2, 0.9, '#f0384a'),
    );
  const spreadsheet = (logo, color) =>
    page(
      '#fff',
      box(0, 0, 36, 5, color),
      at(1.3, 0.6, 0.76, logo),
      line(7, 2, 12, '#ffffff99'),
      box(0, 5, 36, 2.6, '#eef1f4'),
      box(0, 5, 4, 19, '#eef1f4'),
      ...[4, 12, 20, 28].map((x) => box(x, 5, 0.35, 19, '#d5d9df')),
      ...[7.6, 10.9, 14.2, 17.5, 20.8].map((y) => box(0, y, 36, 0.35, '#d5d9df')),
      ...[0, 1, 2, 3, 4].map((i) => line(5.2, 8.8 + i * 3.3, [5, 4, 5.5, 3.5, 4.5][i], '#5b6170')),
      ...[0, 1, 2, 3, 4].map((i) => pop(i + 1, line(13.2, 8.8 + i * 3.3, [4, 5, 3, 5, 4][i], '#9aa0ab') + box(20.5, 8.1 + i * 3.3, [6.8, 4, 5.4, 3, 7][i], 2.4, `${color}66`))),
      box(20, 7.6, 8.2, 3.5, 'none', 0, `stroke="${color}" stroke-width="0.8" class="stepping"`),
    );
  const paper = (logo, color, lines = '#c9ccd3') =>
    page(
      '#e6ebf2',
      box(0, 0, 36, 5, color),
      at(1.3, 0.6, 0.76, logo),
      line(7, 2, 12, '#ffffff99'),
      still(8, 6.6, 20, 18, box(8, 6.6, 20, 18, '#fff', 0.5), typed(1, 10.5, 9, 9, '#33363b', 1.5), ...[2, 3, 4, 5].map((turn, i) => typed(turn, 10.5, 12.3 + i * 2.6, [15, 14, 15, 8][i], lines))),
    );
  const slides = (logo, color) =>
    page(
      '#eceff3',
      box(0, 0, 36, 4.6, color),
      at(1.3, 0.5, 0.72, logo),
      ...[0, 1, 2].map((i) => box(1.3, 6 + i * 5.8, 7, 4.6, '#fff', 0.4, i ? '' : `stroke="${color}" stroke-width="0.7"`) + box(2.2, 7 + i * 5.8, 5, 1.6, PICTURES[i], 0.3)),
      box(10.2, 6, 24.4, 16.6, '#fff', 0.6),
      pop(1, line(12.5, 8.2, 13, '#33363b', 1.6)),
      ...[4, 6.5, 5, 9].map((h, i) => pop(i + 2, box(13 + i * 5, 21 - h, 3.4, h, [color, ...PICTURES][i], 0.4))),
    );
  const checklist = (logo, color, back = '#fff', text = '#33363b') =>
    page(
      back,
      at(2.2, 1.6, 1.1, logo),
      line(10, 3.4, 13, text, 1.8),
      ...[0, 1, 2, 3].map((i) => box(3, 9.4 + i * 3.6, 2.4, 2.4, 'none', 0.6, `stroke="${text}" stroke-opacity="0.5" stroke-width="0.5"`) + line(7.4, 10 + i * 3.6, [20, 15, 22, 12][i], '#b9bdc6', 1.1) + (i < 3 ? still(3, 9.4 + i * 3.6, 2.4, 2.4, pop(i + 2, box(3, 9.4 + i * 3.6, 2.4, 2.4, color, 0.6), ink(`M3.6 ${10.7 + i * 3.6}l.5.5.8-1.1`, '#fff', 0.5))) : '')),
    );
  // A card makes it to done.
  const board = (logo, back = '#fff', column = '#eef0f4', done = '#22a06b') =>
    page(
      back,
      at(1.6, 0.7, 0.9, logo),
      line(8, 2.3, 11, '#9aa0ab', 1.3),
      ...[0, 1, 2].map((i) => box(1.5 + i * 11.3, 6.4, 10.4, 18, column, 0.8) + line(2.8 + i * 11.3, 7.6, 4.5, ['#9aa0ab', '#4c9aff', done][i], 1.1)),
      ...[[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]].map(([at, row], i) => box(2.5 + at * 11.3, 9.9 + row * 4.7, 8.4, 3.9, '#fff', 0.6) + line(3.5 + at * 11.3, 11 + row * 4.7, 5.5) + ball(9.4 + at * 11.3, 12.4 + row * 4.7, 0.7, [...PICTURES, '#8bd8a0', '#f7a1b5'][i])),
      `<g class="moving-on">${box(13.8, 9.9, 8.4, 3.9, '#fff', 0.6, 'stroke="#4c9aff" stroke-width="0.5"')}${line(14.8, 11, 5.5, '#5b6170')}${ball(20.7, 12.4, 0.7, '#ff7eb6')}</g>`,
    );
  const linear = () =>
    page(
      '#17181c',
      box(0, 0, 8, 24, '#0e0f12'),
      at(1.5, 1.4, 1, LOGO.linear),
      ...[9.5, 12.2, 14.9].map((y, i) => line(1.6, y, [4.5, 3.5, 5][i], '#4a4d57')),
      ...[0, 1, 2, 3, 4].map((i) => `<circle cx="11.5" cy="${3 + i * 4.5}" r="1.1" fill="none" stroke="${['#f2c94c', '#f2c94c', '#8b93f0', '#6b6f7b', '#6b6f7b'][i]}" stroke-width="0.6"/>` + (i < 3 ? pop(i + 2, ball(11.5, 3 + i * 4.5, 1.4, '#5e6ad2')) : '') + line(14.5, 2.5 + i * 4.5, [16, 12, 17, 10, 14][i], '#b4b7c2', 1.1)),
    );
  const pointer = (color, name) => `<g class="${name}">${shape('M0 0l3.6 1.5-1.6.6-.6 1.6z', color)}${box(2.6, 3, 5, 1.9, color, 0.9)}</g>`;
  // Everyone's cursors, drifting about.
  const canvas = (logo, notes) =>
    page(
      '#f0f1f4',
      ...(notes
        ? ['#ffe066', '#ffb3c7', '#a5d8ff', '#b2f2bb'].map((c, i) => pop(i + 1, box([11, 21, 13, 24][i], [3, 5, 13, 14][i], 7.5, 7, c, 0.3) + line([12, 22, 14, 25][i], [5, 7, 15, 16][i], 5, '#00000040')))
        : [box(10, 3, 11, 18, '#fff', 1), box(11.5, 4.6, 8, 5.6, '#b79cf7', 0.6), line(11.5, 12, 7), line(11.5, 14.4, 5), box(11.5, 17, 8, 2.4, '#33363b', 1.2), box(24, 5, 9, 9, '#ffb35c', 4.5), box(24, 16.5, 9, 4, '#7cc6fe', 0.8), box(23.2, 4.2, 10.6, 10.6, 'none', 0, 'stroke="#0d99ff" stroke-width="0.5"')]),
      box(0, 0, 7.4, 24, '#fff'),
      at(1.1, 1.3, 1.05, logo),
      ...[10, 12.8, 15.6].map((y) => line(1.5, y, 4.4)),
      `<g transform="translate(14 9)">${pointer('#f24e8c', 'drifting')}</g>`,
      `<g transform="translate(25 14)">${pointer('#0acf83', 'drifting late')}</g>`,
    );
  // Graphs, still arriving.
  const WAVE = [5, 3.5, 4.5, 1.5, 3, 2.2, 5.5, 4];
  const dashboard = (logo, color, dark = false) => {
    const [back, card, text] = dark ? ['#181b1f', '#23272e', '#6d7480'] : ['#eef0f4', '#fff', '#c9ccd3'];
    const wave = Array.from({ length: 17 }, (_, i) => `${i ? 'L' : 'M'}${2.4 + i * 4} ${9.4 + WAVE[i % 8]}`).join('');
    return page(
      back,
      box(0, 0, 36, 6, card),
      at(1.5, 0.6, 0.95, logo),
      line(8.5, 2.4, 11, text, 1.3),
      box(1.5, 7.4, 33, 8.6, card, 0.6),
      still(2, 7.6, 32, 8.2, `<svg x="2" y="7.6" width="32" height="8.2" viewBox="2 7.6 32 8.2"><g class="streaming">${ink(wave, color, 0.9)}</g></svg>`),
      box(1.5, 17.2, 15.8, 6.8, card, 0.6),
      box(18.7, 17.2, 15.8, 6.8, card, 0.6),
      ...[0, 1, 2, 3, 4].map((i) => box(3.2 + i * 2.7, 18.4, 1.7, 5, [color, ...PICTURES, '#8bd8a0'][i], 0.4, `class="beat slow" style="animation-delay:${-i * 0.9}s"`)),
      ...[0, 1].map((i) => line(20.4, 19 + i * 2.2, [11, 8][i], text)),
    );
  };
  // Machines, humming along somewhere.
  const cloud = (logo, bar, color) =>
    page(
      '#f2f3f5',
      box(0, 0, 36, 6.2, bar),
      at(1.5, 0.6, 1, logo),
      line(9, 2.5, 15, '#ffffff59', 1.3),
      ...[0, 1, 2].map((i) => box(2 + i * 11, 8, 10, 14.5, '#fff', 0.8) + [0, 1, 2].map((n) => box(3.2 + i * 11, 9.4 + n * 4.2, 7.6, 3.2, '#3b4252', 0.5) + line(4.2 + i * 11, 10.5 + n * 4.2, 3, '#7f8aa3') + `<circle cx="${9.4 + i * 11}" cy="${11 + n * 4.2}" r="0.6" fill="${(i + n) % 3 ? '#3ddc84' : color}" class="blinking" style="animation-delay:${-((i * 5 + n * 3) % 7) * 0.4}s"/>`).join('')),
    );
  // Ask the tables something, and rows come back.
  const query = (logo, color, dark = false) => {
    const [back, side, text, row] = dark ? ['#1c1c1f', '#141416', '#8b8f97', '#2a2b30'] : ['#fff', '#f1f3f6', '#b3b8c2', '#f1f3f6'];
    return page(
      back,
      box(0, 0, 8, 24, side),
      at(1.4, 1.3, 1.05, logo),
      ...[9.6, 12.2, 14.8, 17.4].map((y, i) => box(1.5, y, 1.2, 1.2, color, 0.3) + line(3.4, y + 0.1, [3.4, 2.6, 3.2, 2][i], text)),
      still(9.8, 2, 24, 6, typed(1, 9.8, 2.4, 5, color, 1.4), typed(1, 15.6, 2.4, 11, text, 1.4), typed(2, 9.8, 5.2, 4, color, 1.4), typed(2, 14.6, 5.2, 8, text, 1.4)),
      box(8, 8.8, 28, 2.6, color, 0, 'opacity="0.3"'),
      ...[0, 1, 2].map((i) => pop(i + 3, box(8, 11.4 + i * 4.2, 28, 2.1, row), ...[0, 1, 2, 3].map((n) => line(9.8 + (n % 2) * 13, 12 + i * 4.2 + (n > 1 ? 2.1 : 0), [7, 9, 9, 6][n], text)))),
    );
  };
  // Checks going green, one by one.
  const pipeline = (logo, back = '#fff', text = '#c9ccd3') =>
    page(
      back,
      at(1.7, 1, 1.05, logo),
      line(9.5, 3, 14, text, 1.4),
      box(6, 13.1, 24, 0.7, text),
      ...[0, 1, 2, 3].map((i) => ball(6 + i * 8, 13.4, 2.7, text) + ball(6 + i * 8, 13.4, 1.9, back) + still(3.3 + i * 8, 10.7, 5.4, 5.4, pop(i + 1, ball(6 + i * 8, 13.4, 2.7, '#22a06b'), ink(`M${4.9 + i * 8} 13.5l.9.9 1.5-1.9`, '#fff', 0.8))) + line(4 + i * 8, 18, 4, text)),
      pop(5, box(12, 20.4, 12, 2.4, '#22a06b', 1.2)),
    );
  const containers = () =>
    page(
      '#eaf4fd',
      at(1.5, 1.2, 1.2, LOGO.docker),
      line(10, 3.4, 13, '#a9c8e4', 1.5),
      ...[0, 1, 2].map((i) => box(2, 9.4 + i * 4.8, 32, 4, '#fff', 0.7) + box(3.2, 10.4 + i * 4.8, 2, 2, '#2496ed', 0.4) + line(6.6, 10.9 + i * 4.8, [13, 9, 11][i], '#5b6170', 1.1) + pop(i + 1, ball(30.5, 11.4 + i * 4.8, 1.1, '#3ddc84'), line(24, 10.9 + i * 4.8, 4.5, '#b5e8c8'))),
    );
  // Whatever you're building.
  const localhost = () =>
    page(
      '#fff',
      box(0, 0, 36, 3.6, '#e4e6eb'),
      ...['#ff5f57', '#febc2e', '#28c840'].map((c, i) => ball(2.2 + i * 2.3, 1.8, 0.7, c)),
      box(10, 0.8, 23, 2, '#fff', 1),
      pop(1, box(0, 3.6, 36, 3, '#6f8df0'), ball(3, 5.1, 0.8, '#fff')),
      pop(2, line(3, 9, 15, '#33363b', 2), line(3, 12.2, 12)),
      pop(3, box(3, 14.8, 7, 2.6, '#ff7eb6', 1.3)),
      pop(4, box(21, 8.6, 12.5, 9, '#ffd166', 1), ball(27.2, 13.2, 2.4, '#fff')),
      pop(5, ...[0, 1, 2].map((i) => box(3 + i * 10.4, 20, 9.6, 4, PICTURES[i], 0.7))),
    );
  const player = (color, back, logo) =>
    page(back, at(2.5, 3.5, 2.4, logo), ...[0, 1, 2, 3, 4].map((i) => box(19 + i * 3, 4, 2, 12, color, 0.8, `class="beat" style="animation-delay:${-i * 0.37}s"`)), still(3, 20, 30, 1, line(3, 20, 30, '#8f95a366'), box(3, 20, 30, 1, color, 0.5, 'class="playing"')));

  const LIGHT_CODE = { back: '#fff', side: '#eef0f4', text: '#a9afbb', colors: ['#ad3da4', '#3474c9', '#2f9e6e', '#d9822b'] };
  const notes = () => page('#fff', box(0, 0, 11, 24, '#f6f2e6'), box(0, 0, 36, 4.4, '#ffd54a'), box(1, 6, 9, 4, '#ffe38a', 0.7), ...[7, 12.4, 16.8].map((y) => line(2, y, 6, '#8d8468')), still(13.5, 7, 20, 14, typed(1, 13.5, 7.4, 10, '#33363b', 1.6), ...[2, 3, 4, 5].map((turn, i) => typed(turn, 13.5, 11 + i * 2.7, [19, 17, 18, 9][i], '#c9ccd3'))));
  const graph = () => {
    const dots = [[16, 12, 2], [22, 6, 1.4], [28, 11, 1.6], [24, 18, 1.4], [13, 19, 1.2], [12, 5, 1.2], [32, 18, 1.1]];
    return page('#1e1e24', box(0, 0, 8, 24, '#26262e'), at(1.5, 1.5, 1, LOGO.obsidian), ...[10, 12.6, 15.2].map((y) => line(1.6, y, 4.6, '#565664')), ...[[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [2, 6], [1, 2], [3, 6]].map(([a, b]) => ink(`M${dots[a][0]} ${dots[a][1]}L${dots[b][0]} ${dots[b][1]}`, '#4b4b5a', 0.4)), ...dots.map(([x, y, r], i) => ball(x, y, r, '#6b6b7c') + pop((i % 5) + 1, ball(x, y, r, '#a88bfa'))));
  };
  const answers = () =>
    page('#fff', box(0, 0, 36, 1, '#f48024'), at(1.6, 1.9, 1, LOGO.stack), line(9, 3.8, 20, '#33363b', 1.5), ...[0, 1].map((i) => shape(`M4 ${9.4 + i * 7.5}l1.8 2.2H2.2z`, '#c9ccd3') + line(9, 9.6 + i * 7.5, [22, 19][i]) + line(9, 11.9 + i * 7.5, [16, 22][i]) + box(9, 13.6 + i * 7.5, [14, 11][i], 1.6, '#eceff3', 0.4)), still(2, 13, 4, 3, pop(3, ink('M2.5 14.2l1.2 1.2 2.2-2.6', '#22a06b', 1.1))));
  const news = () => page('#f6f6ef', feed(9, [0, 1, 2].map((i) => [0, 1].map((n) => shape(`M3.6 ${7 + n * 4.5}l1 1.3H2.6z`, '#9a9a90') + line(6.5, 7 + n * 4.5, [24, 18, 21][(i + n) % 3], '#33363b', 1.2) + line(6.5, 9.1 + n * 4.5, [11, 14, 9][(i + n) % 3], '#bdbdb2')).join(''))), box(0, 0, 36, 5, '#ff6600'), box(1.5, 0.8, 3.4, 3.4, 'none', 0, 'stroke="#fff" stroke-width="0.5"'), mark(ink('M2.3 1.7l.9 1 .9-1M3.2 2.7v.9', '#fff', 0.5)), line(7, 2, 14, '#33363b', 1.1));
  const files = () => page('#fff', at(1.5, 0.8, 1, LOGO.drive), line(9, 2.2, 20, '#e8edf5', 2), ...[0, 1, 2, 3, 4, 5].map((i) => { const [x, y] = [1.8 + (i % 3) * 11.3, 7.6 + Math.floor(i / 3) * 8.2]; const card = box(x, y, 9.8, 7, '#eef2f8', 0.8) + box(x + 1, y + 1, 7.8, 3.6, '#fff', 0.3) + box(x + 1, y + 5.2, 1.1, 1.1, ['#4285f4', '#34a853', '#fbbc04'][i % 3], 0.2) + line(x + 2.8, y + 5.3, 5, '#8f95a3'); return i === 5 ? pop(2, card) : card; }));

  const SITES = {
    'youtube.com': () =>
      page(
        '#fff',
        mark(box(1.5, 0.9, 5.2, 3.6, '#f00', 1.1), '<path d="M3.4 1.7v2l1.8-1z" fill="#fff"/>'),
        line(10, 1.8, 16, '#e4e4e8', 1.8),
        video(1.5, 5.6, 22.5, 12.6, 0.8),
        played(1.5, 17.2, 22.5),
        line(1.5, 19.6, 18, '#33363b', 1.2),
        line(1.5, 21.8, 11),
        ...PICTURES.map((picture, i) => box(25.6, 5.6 + i * 6.2, 9, 4.8, picture, 0.6)),
      ),
    'tiktok.com': () =>
      page(
        '#0b0b0f',
        feed(24, [0, 1, 2].map((i) => video(11, 0.5, 14, 23, 1) + line(12.5, 19, 7 + i, '#fff') + line(12.5, 21, 5, '#fff'))),
        mark(...['#25f4ee', '#fe2c55', '#fff'].map((c, i) => `<path transform="translate(${[-0.5, 0.5, 0][i]} 0)" d="M5.2 2v5.2a1.4 1.4 0 1 1-1.4-1.4M5.2 2q.3 2 2.2 2.2" fill="none" stroke="${c}" stroke-width="1.1"/>`)),
        heart(29, 9.5, '#fe2c55'),
        ball(29, 14, 1.3, '#fff'),
        ball(29, 18.3, 1.3, '#fff'),
      ),
    'instagram.com': () =>
      page(
        '#fff',
        feed(18, PICTURES.map((picture) => ball(10.5, 8.2, 1.2, '#e1306c') + line(12.8, 7.7, 8) + box(9, 10.2, 18, 11, picture) + heart(11, 23, '#ff3040'))),
        box(0, 0, 36, 6.4, '#fff'),
        ...['#feda75', '#fa7e1e', '#d62976', '#962fbf', '#4f5bd5'].map((ring, i) => ball(6 + i * 6, 3.2, 2.4, ring) + ball(6 + i * 6, 3.2, 1.5, '#fff')),
      ),
    'x.com': x,
    'twitter.com': x,
    'reddit.com': () =>
      page(
        '#dfe5ea',
        feed(11, PICTURES.map((picture, i) => box(3, 6, 30, 10, '#fff', 1) + `<path d="M6 7.2l2 2.4h-1.2v1.6h-1.6v-1.6H4z" fill="#ff4500"/>` + line(10, 7.6, 15 - i * 2, '#33363b', 1.2) + line(10, 10, 11 + i) + line(10, 12.2, 8) + box(26, 7.5, 5.5, 6.5, picture, 0.8))),
        box(0, 0, 36, 5.2, '#fff'),
        ball(4.2, 2.7, 2, '#ff4500'),
        ball(3.4, 2.6, 0.5, '#fff'),
        ball(5, 2.6, 0.5, '#fff'),
        line(9, 1.8, 18, '#dfe5ea', 1.8),
      ),
    'facebook.com': () => social('#1877f2', mark(word('f', 3, 4.6, 5.5, '#fff'))),
    'linkedin.com': () => social('#0a66c2', mark(word('in', 2, 4.2, 4.5, '#fff'))),
    'pinterest.com': () =>
      page(
        '#fff',
        feed(14, [0, 1, 2].map((i) => [0, 1, 2].map((column) => box(2 + column * 11, 0.5 + column * 2.5, 10, 12.8, [...PICTURES, '#8bd8a0', '#f7a1b5'][(i * 2 + column) % 5], 1.6)).join(''))),
        ball(4.5, 4.5, 3, '#e60023'),
        mark(word('P', 3.2, 6.2, 4.6, '#fff')),
      ),
    'netflix.com': () =>
      page('#141414', video(8, 0, 28, 14.5), mark('<path d="M2.5 7V1.5l3 5.5V1.5" fill="none" stroke="#e50914" stroke-width="1.5"/>'), ...['#e50914', ...PICTURES].map((picture, i) => box(1.5 + i * 8.6, 16.2, 7.4, 6.3, picture, 0.6))),
    'twitch.tv': () =>
      page(
        '#18181b',
        video(0, 4, 24, 14),
        line(1.5, 19.6, 14, '#fff'),
        line(1.5, 21.7, 9, '#a970ff'),
        feed(9, [0, 1, 2].map((i) => [0, 1, 2].map((n) => line(25.5, 5 + n * 3, 2.5, ['#a970ff', '#3ddc84', '#ffb35c'][(i + n) % 3]) + line(28.8, 5 + n * 3, 3 + ((i + n * 2) % 3) * 1.3, '#d5d5dc')).join(''))),
        box(0, 0, 36, 4, '#9146ff'),
        line(2, 1.4, 6, '#fff', 1.3),
      ),
    'open.spotify.com': () =>
      page(
        '#121212',
        ball(9, 10, 6, '#1ed760'),
        ...[0, 1, 2].map((i) => `<path d="M${5.6 + i * 0.6} ${8 + i * 2.3}q3.6-1.2 ${6.8 - i * 1.2} ${0.8 - i * 0.2}" fill="none" stroke="#121212" stroke-width="1.1" stroke-linecap="round"/>`),
        ...[0, 1, 2, 3, 4].map((i) => box(19 + i * 3, 4, 2, 12, '#1ed760', 0.8, `class="beat" style="animation-delay:${-i * 0.37}s"`)),
        mark(line(3, 20, 30, '#4d4d4d'), line(3, 20, 13, '#fff')),
      ),
    'mail.google.com': () => inbox(ink('M.5 4.5V.7l2.2 1.8L4.9.7v3.8', '#ea4335', 1.1), '#ea4335'),
    'docs.google.com': () =>
      page(
        '#e6ebf2',
        box(1.5, 1, 3.6, 4.6, '#4285f4', 0.6),
        line(7, 2.5, 10, '#8f95a3', 1.2),
        mark(
          box(7, 7, 22, 18, '#fff', 0.5),
          line(9.5, 9.5, 10, '#33363b', 1.4),
          ...[12.7, 15.3, 17.9].map((y) => line(9.5, y, 17)),
          box(9.5, 20.5, 13, 1, '#c9ccd3', 0.5, 'class="writing"'),
        ),
      ),
    'github.com': () =>
      page(
        '#0d1117',
        ball(4, 4, 2.4, '#fff'),
        '<path d="M2.2 3.2V1l1.3.9M5.8 3.2V1l-1.3.9" fill="#fff"/>',
        line(8.5, 3.4, 14, '#6e7681', 1.2),
        ...Array.from({ length: 50 }, (_, i) => box(2.2 + (i % 10) * 3.2, 8.2 + Math.floor(i / 10) * 3.1, 2.5, 2.5, ['#1c2430', '#0e6b33', '#26a641', '#1c2430', '#39d353'][(i * 7 + Math.floor(i / 3)) % 5], 0.5)),
        // Today, greener with every push.
        ...['#0e6b33', '#26a641', '#39d353'].map((green, i) => pop(i + 2, box(2.2 + 7 * 3.2, 8.2 + 2 * 3.1, 2.5, 2.5, green, 0.5))),
        ...[[2, 1], [4, 3], [8, 4], [5, 0]].map(([x, y], i) => pop(i + 2, box(2.2 + x * 3.2, 8.2 + y * 3.1, 2.5, 2.5, '#39d353', 0.5))),
      ),
    'wikipedia.org': () =>
      page('#fff', mark(word('W', 1.5, 6.2, 6.5, '#22252b', 'serif')), line(11, 2.5, 13, '#22252b', 1.3), box(1.5, 7.5, 33, 0.4, '#a2a9b1'), box(24, 9.5, 10.5, 9, '#dfe5ea'), ball(29.2, 14, 2.7, '#8fb7d9'), ...[0, 1, 2, 3, 4].map((i) => line(2, 9.7 + i * 2.8, 20 - (i % 2) * 4, i % 2 ? '#3366cc' : '#b3b7c0'))),
    'chatgpt.com': () => assistant(LOGO.openai),
    'claude.ai': () => assistant(LOGO.claude, '#f7f3ea', '#4a433b', '#ebe4d5'),
    'gemini.google.com': () => assistant(LOGO.gemini, '#fff', '#3c4a66', '#e6eefc'),
    'perplexity.ai': () => assistant(LOGO.perplexity, '#f8f7f2', '#2f3b3d', '#e5e8e3'),
    'copilot.microsoft.com': () => assistant(LOGO.copilot, '#fdf6f0', '#4b4350', '#f1e5dc'),
    'calendar.google.com': () => calendar(box(0, 0, 5, 5, '#4285f4', 0.8) + box(1.1, 1.1, 2.8, 2.8, '#fff')),
    'drive.google.com': files,
    'outlook.com': () => inbox(LOGO.outlook, '#0f6cbd'),
    'slack.com': () => channels(LOGO.slack, '#4a154b'),
    'discord.com': () => channels(LOGO.discord, '#5865f2', '#313338', '#80848e', '#f2f3f5'),
    'web.whatsapp.com': () => texting('#a7e8b0', '#efeae2', '#fff'),
    'messenger.com': () => texting('#4a8cff'),
    'notion.so': () => checklist(LOGO.notion, '#2f80ed'),
    'todoist.com': () => checklist(LOGO.todoist, '#e44332'),
    'atlassian.net': () => board(LOGO.jira),
    'trello.com': () => board(LOGO.trello, '#cfe1fb', '#f1f2f4'),
    'asana.com': () => board(LOGO.asana, '#fff', '#f7efee'),
    'monday.com': () => board(LOGO.monday),
    'linear.app': linear,
    'figma.com': () => canvas(LOGO.figma),
    'miro.com': () => canvas(LOGO.miro, true),
    'canva.com': () => canvas(LOGO.canva),
    'airtable.com': () => spreadsheet(shape('M0 1.3L2.5.3 5 1.3 2.5 2.3z', '#ffd166') + shape('M2.8 2.8L5 1.9v2L2.8 4.8z', '#7cc6fe') + shape('M0 1.9l2.2.9L0 4.2z', '#ff7eb6'), '#6b5bd2'),
    'stackoverflow.com': answers,
    'news.ycombinator.com': news,
    'leetcode.com': () => editor(LOGO.leetcode, { ...LIGHT_CODE, bar: '#ffa116' }),
    'gitlab.com': () => pipeline(LOGO.gitlab),
    'vercel.com': () => pipeline(LOGO.vercel, '#000', '#4a4d57'),
    'vscode.dev': () => editor(LOGO.vscode),
    'postman.com': () => apiClient(LOGO.postman, '#ff6c37'),
    'postman.co': () => apiClient(LOGO.postman, '#ff6c37'),
    'aws.amazon.com': () => cloud(LOGO.aws, '#232f3e', '#ff9900'),
    'console.cloud.google.com': () => cloud(LOGO.gcp, '#e3ecfb', '#4285f4'),
    'portal.azure.com': () => cloud(LOGO.azure, '#dceaf8', '#3aa0f3'),
    'datadoghq.com': () => dashboard(LOGO.datadog, '#8a4fd3'),
    'datadoghq.eu': () => dashboard(LOGO.datadog, '#8a4fd3'),
    'grafana.net': () => dashboard(LOGO.grafana, '#f8a13f', true),
    'grafana.com': () => dashboard(LOGO.grafana, '#f8a13f', true),
    'tableau.com': () => dashboard(LOGO.tableau, '#e8762d'),
    'analytics.google.com': () => dashboard(LOGO.analytics, '#f9ab00'),
    'salesforce.com': () => dashboard(LOGO.salesforce, '#0d9dda'),
    'force.com': () => dashboard(LOGO.salesforce, '#0d9dda'),
    'hubspot.com': () => dashboard(LOGO.hubspot, '#ff7a59'),
    'snowflake.com': () => query(LOGO.snowflake, '#29b5e8'),
    'snowflakecomputing.com': () => query(LOGO.snowflake, '#29b5e8'),
    'supabase.com': () => query(LOGO.supabase, '#3ecf8e', true),
    localhost,
    '127.0.0.1': localhost,
  };
  // These have a site per country, and other things entirely on their subdomains.
  const google = () =>
    page(
      '#fff',
      mark(...['#4285f4', '#ea4335', '#fbbc04', '#4285f4', '#34a853', '#ea4335'].map((c, i) => ball(8.5 + i * 3.8, 4.6, 1.6, c))),
      // Type a little, and it guesses the rest.
      pop(2, box(4, 9, 28, 14, '#fff', 2.3, 'stroke="#dfe2e7" stroke-width="0.6"')),
      box(4, 9, 28, 4.6, '#fff', 2.3, 'stroke="#c9ccd3" stroke-width="0.7"'),
      '<path d="M7.2 10.4a1 1 0 1 0 .1 0M8 11.7l.8.8" fill="none" stroke="#4285f4" stroke-width="0.6"/>',
      still(11, 10.7, 17, 1.2, typed(1, 11, 10.7, 13, '#33363b', 1.2)),
      ...[0, 1, 2].map((i) => pop(i + 2, ball(7.6, 15.6 + i * 2.7, 0.6, '#c9ccd3'), line(11, 15.1 + i * 2.7, [16, 13, 15][i], '#a9adb7', 1.1))),
    );
  const amazon = () =>
    page('#fff', box(0, 0, 36, 5.5, '#232f3e'), '<path d="M2 2.6q3 2.2 6 0" fill="none" stroke="#ff9900" stroke-width="1.2" stroke-linecap="round"/>', box(11, 1.5, 21, 2.5, '#fff', 0.6), box(29, 1.5, 3, 2.5, '#ff9900', 0.6), ...[0, 1, 2].map((i) => box(1.8 + i * 11.3, 7.5, 9.8, 8.5, PICTURES[i], 0.6) + line(1.8 + i * 11.3, 17.6, 8, '#33363b') + line(1.8 + i * 11.3, 20, 5, '#ff9900', 1.3)));

  // Apps, by the name macOS gives them. Many are a website too.
  const same = (site, ...names) => names.map((name) => [name, SITES[site]]);
  const all = (screen, ...names) => names.map((name) => [name, screen]);
  const APPS = new Map([
    ...same('vscode.dev', 'Code', 'Visual Studio Code', 'Code - Insiders', 'Visual Studio Code - Insiders', 'VSCodium'),
    ...all(() => editor(LOGO.cursor, { back: '#141414', side: '#1c1c1c', bar: '#2a2a2a', agent: true }), 'Cursor'),
    ...all(() => editor(letter('W', '#0b9f8f'), { back: '#141b1e', side: '#1b2427', bar: '#0b9f8f', agent: true }), 'Windsurf'),
    ...all(() => editor(LOGO.zed, { bar: '#2b3140' }), 'Zed'),
    ...all(() => editor(LOGO.xcode, { ...LIGHT_CODE, bar: '#dfe3ea' }), 'Xcode'),
    ...all(() => editor(letter('S', '#ff9800', '#33363b'), { back: '#2b333b', side: '#222930', bar: '#3a444e' }), 'Sublime Text'),
    ...all(() => editor(LOGO.jetbrains, { back: '#1e1f22', side: '#2b2d30', bar: '#2b2d30' }), 'IntelliJ IDEA', 'IntelliJ IDEA CE', 'IntelliJ IDEA Ultimate', 'IntelliJ IDEA Community Edition', 'PyCharm', 'PyCharm CE', 'PyCharm Professional Edition', 'WebStorm', 'GoLand', 'RubyMine', 'PhpStorm', 'CLion', 'Rider', 'RustRover', 'Android Studio'),
    ...all(() => terminal(), 'Terminal', 'iTerm2', 'iTerm', 'Ghostty', 'kitty', 'Alacritty', 'WezTerm', 'Hyper'),
    ...all(() => terminal('#1b1230', '#ff8f70'), 'Warp'),
    ...same('postman.com', 'Postman'),
    ...all(() => apiClient(LOGO.bruno, '#f4b740'), 'Bruno'),
    ...all(() => apiClient(LOGO.insomnia, '#5849be'), 'Insomnia'),
    ...same('slack.com', 'Slack'),
    ...same('discord.com', 'Discord'),
    ...all(() => texting('#3b9cff'), 'Messages'),
    ...same('web.whatsapp.com', 'WhatsApp', '\u200eWhatsApp'),
    ...all(() => texting('#8fd0ff', '#dcebf5', '#fff'), 'Telegram'),
    ...all(() => texting('#3a76f0'), 'Signal'),
    ...same('claude.ai', 'Claude'),
    ...same('chatgpt.com', 'ChatGPT'),
    ...same('perplexity.ai', 'Perplexity'),
    ...all(() => editor(LOGO.snowflake, { back: '#10202b', side: '#0c1820', bar: '#29b5e8', agent: true }), 'Cortex Code'),
    ...same('outlook.com', 'Microsoft Outlook', 'Outlook'),
    ...all(() => inbox(LOGO.mail, '#2b9df4'), 'Mail', 'Spark', 'Superhuman'),
    ...all(() => calendar(box(0, 0, 5, 5, '#f3f5f8', 0.9) + box(0, 0, 5, 1.7, '#f0384a', 0.8) + word('1', 1.6, 4.5, 3, '#33363b')), 'Calendar'),
    ...same('calendar.google.com', 'Notion Calendar', 'Fantastical'),
    ...all(() => spreadsheet(letter('X', '#0b5c33'), '#1d8f52'), 'Microsoft Excel'),
    ...all(() => spreadsheet(letter('N', '#1a8f43'), '#30c060'), 'Numbers'),
    ...all(() => paper(letter('W', '#103f91'), '#2b67c9'), 'Microsoft Word'),
    ...all(() => paper(letter('P', '#d9730d'), '#ff9d3b'), 'Pages'),
    ...all(() => slides(letter('P', '#8f2a10'), '#d35230'), 'Microsoft PowerPoint'),
    ...all(() => slides(letter('K', '#0a5fc4'), '#3b9cff'), 'Keynote'),
    ...all(notes, 'Notes', 'Stickies', 'TextEdit'),
    ...same('notion.so', 'Notion'),
    ...same('todoist.com', 'Todoist'),
    ...all(() => checklist(ball(1, 1, 0.9, '#3b9cff') + ball(1, 3.8, 0.9, '#ff9d3b') + line(2.8, 0.6, 2.2) + line(2.8, 3.4, 2.2), '#ff9d3b'), 'Reminders', 'Things'),
    ...all(graph, 'Obsidian'),
    ...same('linear.app', 'Linear'),
    ...same('atlassian.net', 'Jira'),
    ...same('figma.com', 'Figma'),
    ...same('miro.com', 'Miro', 'Freeform'),
    ...same('canva.com', 'Canva'),
    ...all(containers, 'Docker', 'Docker Desktop', 'OrbStack'),
    ...same('github.com', 'GitHub Desktop'),
    ...all(() => query(LOGO.elephant, '#4f86b8'), 'TablePlus', 'DBeaver', 'DBeaver Community', 'pgAdmin 4', 'Postico', 'Postico 2', 'DataGrip'),
    ...same('tableau.com', 'Tableau Desktop'),
    ...same('open.spotify.com', 'Spotify'),
    ...all(() => player('#fa3c55', '#fff', ink('M1.7 4V1L4 .5v3', '#fa3c55', 0.6) + ball(1.2, 4, 0.7, '#fa3c55') + ball(3.5, 3.5, 0.7, '#fa3c55')), 'Music'),
  ]);

  // Not a website: a Mac's desktop with nothing open, for someone at work on we don't know what.
  const folder = (x, y) => box(x, y, 1.8, 1, '#5fb4ee', 0.4) + box(x, y + 0.5, 3.6, 2.4, '#8bd0fb', 0.4);
  const desktop = () =>
    page(
      '#8f7bea',
      '<path d="M0 11q9-6 18-2t18-3v18H0z" fill="#e48bc0"/>',
      '<path d="M0 16q10-6 20-1t16-3v12H0z" fill="#f7b58c"/>',
      '<path d="M0 20q12-4 22-1t14-1v6H0z" fill="#6f8df0"/>',
      box(0, 0, 36, 2.4, '#ffffffb3'),
      ball(1.8, 1.2, 0.7, '#33363b'),
      line(3.6, 0.8, 3, '#33363b', 0.8),
      line(7.4, 0.8, 2, '#33363b99', 0.8),
      line(31, 0.8, 3.8, '#33363b', 0.8),
      folder(3, 4.4),
      folder(3, 9),
      box(7.2, 18.6, 21.6, 4.4, '#ffffff99', 1.3),
      ...['#4aa8ff', '#3ddc84', '#ffb35c', '#ff5f6d', '#b79cf7', '#f4f4f8'].map((app, i) => box(8.2 + i * 3.4, 19.4, 2.7, 2.7, app, 0.7)),
    );

  // The page for a website's hostname, or '' if there's none for it. Subdomains count too (old.reddit.com).
  const preview = (host) => {
    const name = String(host || '').toLowerCase();
    if (/^google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(name)) return drawn(google);
    if (/^amazon\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(name)) return drawn(amazon);
    if (Object.hasOwn(SITES, name)) return drawn(SITES[name]); // localhost, too
    const parts = name.split('.');
    for (let i = 0; i < parts.length - 1; i++) {
      const site = parts.slice(i).join('.');
      if (Object.hasOwn(SITES, site)) return drawn(SITES[site]);
    }
    return '';
  };
  // The same for an app, by its name.
  preview.app = (name) => (APPS.has(name) ? drawn(APPS.get(name)) : '');
  preview.all = () => [...Object.keys(SITES), 'google.com', 'amazon.com'];
  preview.apps = () => [...APPS.keys()];
  preview.desktop = () => drawn(desktop);
  return preview;
  function drawn(site) {
    return `<svg class="site" viewBox="0 0 36 24" aria-hidden="true">${site()}</svg>`;
  }
})();

if (typeof module !== 'undefined') module.exports = { sitePreview };
