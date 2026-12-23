// What popular websites look like on a dachi's laptop: tiny pretend pages, like the pretend video call. Only the
// site's name is ever shared, so these are the same whatever your friend is really looking at.
// Each is drawn on a 36 x 24 screen. The moving parts (flashing, doomscroll...) are in style.css.
const sitePreview = (() => {
  const box = (x, y, w, h, fill, round = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}" ${more}/>`;
  const line = (x, y, w, fill = '#c9ccd3', h = 1) => box(x, y, w, h, fill, h / 2);
  const ball = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const word = (text, x, y, size, fill, font = 'sans-serif') => `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="900" fill="${fill}">${text}</text>`;
  const heart = (x, y, fill) => `<path transform="translate(${x} ${y})" d="M0 1.7L-1.7 0A.95 .95 0 0 1 0-1.1 .95 .95 0 0 1 1.7 0z" fill="${fill}"/>`;
  // What can't be mirrored (see .mark in style.css).
  const mark = (...parts) => `<g class="mark">${parts.join('')}</g>`;
  const page = (color, ...parts) => box(0, 0, 36, 24, color) + parts.join('');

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
  const chat = (color, ink, logo) =>
    page(color, box(17, 3, 16, 5, ink, 2.5, 'opacity="0.14"'), line(19.5, 5, 11, ink), logo, ...[11, 13.6, 16.2].map((y, i) => line(8.5, y, [22, 19, 12][i], ink)), box(4, 19.5, 28, 3, '#fff', 1.5, `stroke="${ink}" stroke-width="0.4"`));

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
    'mail.google.com': () =>
      page(
        '#fff',
        '<path d="M2 5V1.3l2.7 2.1 2.7-2.1V5" fill="none" stroke="#ea4335" stroke-width="1.2"/>',
        line(11, 1.9, 20, '#e8edf5', 2),
        ...[0, 1, 2, 3].map((i) => box(1.5, 6.2 + i * 4.4, 33, 3.7, i < 2 ? '#fff' : '#eef2f8', 0.6) + ball(4, 8 + i * 4.4, 1, ['#ea4335', '#4285f4', '#34a853', '#fbbc04'][i]) + line(6.5, 7.5 + i * 4.4, 7, i < 2 ? '#22252b' : '#a9adb7', 1.2) + line(15.5, 7.5 + i * 4.4, 17 - (i % 2) * 4)),
      ),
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
      ),
    'wikipedia.org': () =>
      page('#fff', mark(word('W', 1.5, 6.2, 6.5, '#22252b', 'serif')), line(11, 2.5, 13, '#22252b', 1.3), box(1.5, 7.5, 33, 0.4, '#a2a9b1'), box(24, 9.5, 10.5, 9, '#dfe5ea'), ball(29.2, 14, 2.7, '#8fb7d9'), ...[0, 1, 2, 3, 4].map((i) => line(2, 9.7 + i * 2.8, 20 - (i % 2) * 4, i % 2 ? '#3366cc' : '#b3b7c0'))),
    'chatgpt.com': () => chat('#fff', '#33363b', ball(5, 12, 1.9, '#33363b')),
    'claude.ai': () => chat('#f7f3ea', '#4a433b', '<path d="M5 9.5v5M2.5 12h5M3.2 10.2l3.6 3.6M6.8 10.2l-3.6 3.6" stroke="#d97757" stroke-width="1" stroke-linecap="round"/>'),
  };
  // These have a site per country, and other things entirely on their subdomains.
  const google = () =>
    page('#fff', mark(...['#4285f4', '#ea4335', '#fbbc04', '#4285f4', '#34a853', '#ea4335'].map((c, i) => ball(8.5 + i * 3.8, 8, 1.6, c)), box(4, 13, 28, 4.6, '#fff', 2.3, 'stroke="#c9ccd3" stroke-width="0.7"'), '<path d="M7.2 14.9a1 1 0 1 0 .1 0M8 16l.8.8" fill="none" stroke="#8f95a3" stroke-width="0.6"/>', line(11, 14.8, 10)));
  const amazon = () =>
    page('#fff', box(0, 0, 36, 5.5, '#232f3e'), '<path d="M2 2.6q3 2.2 6 0" fill="none" stroke="#ff9900" stroke-width="1.2" stroke-linecap="round"/>', box(11, 1.5, 21, 2.5, '#fff', 0.6), box(29, 1.5, 3, 2.5, '#ff9900', 0.6), ...[0, 1, 2].map((i) => box(1.8 + i * 11.3, 7.5, 9.8, 8.5, PICTURES[i], 0.6) + line(1.8 + i * 11.3, 17.6, 8, '#33363b') + line(1.8 + i * 11.3, 20, 5, '#ff9900', 1.3)));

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
    const parts = name.split('.');
    for (let i = 0; i < parts.length - 1; i++) {
      const site = parts.slice(i).join('.');
      if (Object.hasOwn(SITES, site)) return drawn(SITES[site]);
    }
    return '';
  };
  preview.desktop = () => drawn(desktop);
  return preview;
  function drawn(site) {
    return `<svg class="site" viewBox="0 0 36 24" aria-hidden="true">${site()}</svg>`;
  }
})();

if (typeof module !== 'undefined') module.exports = { sitePreview };
