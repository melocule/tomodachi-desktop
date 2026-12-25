const test = require('node:test');
const assert = require('node:assert/strict');
const { sitePreview } = require('../renderer/sites.js');

test('popular sites have a page of their own, on their subdomains too', () => {
  for (const host of ['youtube.com', 'tiktok.com', 'instagram.com', 'x.com', 'reddit.com', 'google.com']) assert.match(sitePreview(host), /^<svg/);
  assert.equal(sitePreview('m.youtube.com'), sitePreview('youtube.com'));
  assert.equal(sitePreview('old.reddit.com'), sitePreview('reddit.com'));
  assert.equal(sitePreview('en.wikipedia.org'), sitePreview('wikipedia.org'));
  assert.equal(sitePreview('twitter.com'), sitePreview('x.com'));
  assert.equal(sitePreview('amazon.co.uk'), sitePreview('amazon.com'));
});

test("other sites don't get somebody else's page", () => {
  // Their names only look alike, or it's a different thing on the same site (it keeps its own tab icon).
  for (const host of ['notyoutube.com', 'youtube.com.evil.example', 'netflix.co', 'photos.google.com', 'music.amazon.com', 'atlassian.net.evil.example', 'localhost.example', 'example.com', 'com']) {
    assert.equal(sitePreview(host), '', host);
  }
  assert.notEqual(sitePreview('mail.google.com'), sitePreview('google.com'));
});

test('a friend can send any hostname at all', () => {
  for (const host of [undefined, null, '', 'constructor', '__proto__', 'a.toString', '<img src=x>', 7, {}]) assert.equal(sitePreview(host), '');
});

test('every page and app screen is drawn whole, and only moves in ways style.css knows', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '../renderer/style.css'), 'utf8');
  const screens = [...sitePreview.all().map((host) => [host, sitePreview(host)]), ...sitePreview.apps().map((app) => [app, sitePreview.app(app)])];
  assert.ok(screens.length > 100);
  for (const [name, svg] of screens) {
    assert.match(svg, /^<svg/, name);
    assert.doesNotMatch(svg, /undefined|NaN|\[object/, name);
    for (const [, classes] of svg.matchAll(/class="([^"]+)"/g)) for (const one of classes.split(' ')) assert.ok(one === 'logo-of' || css.includes(`.${one}`), `${name}: ${one}`);
  }
});

test('tools people work in have a screen of their own', () => {
  for (const app of ['Code', 'Cursor', 'iTerm2', 'Bruno', 'Postman', 'Slack', 'Claude', 'Docker', 'Microsoft Excel']) assert.match(sitePreview.app(app), /^<svg/, app);
  // The app and the website look alike, wherever a company keeps its own (acme.slack.com).
  assert.equal(sitePreview.app('Slack'), sitePreview('acme.slack.com'));
  assert.equal(sitePreview.app('Claude'), sitePreview('claude.ai'));
  assert.equal(sitePreview('acme.atlassian.net'), sitePreview('atlassian.net'));
  assert.match(sitePreview('localhost'), /^<svg/);
});

test("other apps keep their own icon, and a friend can send any name at all", () => {
  for (const app of [undefined, null, '', 'constructor', '__proto__', 'Slack ', 'slack', '<img src=x>', 7, {}]) assert.equal(sitePreview.app(app), '');
});

test('someone whose app we cannot know gets a desktop, which no hostname can ask for', () => {
  assert.match(sitePreview.desktop(), /^<svg/);
  assert.doesNotMatch(sitePreview.desktop(), /undefined|NaN/);
  assert.equal(sitePreview('desktop'), '');
});

test("a logo isn't mirrored when the dachi faces right, and what's in it isn't turned back twice", () => {
  // The page is flipped then, and .mark flips its own part back (style.css): so each logo needs exactly one.
  for (const [name, svg] of [...sitePreview.apps().map((app) => [app, sitePreview.app(app)]), ...sitePreview.all().map((host) => [host, sitePreview(host)])]) {
    const open = [];
    for (const [tag, close, attributes] of svg.matchAll(/<(\/?)g\b([^>]*)>/g)) {
      if (close) open.pop();
      else open.push(attributes);
      const marks = open.filter((one) => one.includes('class="mark"')).length;
      assert.ok(marks <= 1, `${name}: turned back twice`);
      if (!close && /class="logo-of"/.test(attributes)) assert.ok(svg.slice(svg.indexOf(tag) + tag.length).startsWith('<g class="mark">'), `${name}: its logo is mirrored`);
    }
  }
  assert.match(sitePreview.app('Notion'), /class="logo-of"/);
});
