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
  for (const host of ['notyoutube.com', 'youtube.com.evil.example', 'netflix.co', 'drive.google.com', 'aws.amazon.com', 'example.com', 'com']) {
    assert.equal(sitePreview(host), '', host);
  }
  assert.notEqual(sitePreview('mail.google.com'), sitePreview('google.com'));
});

test('a friend can send any hostname at all', () => {
  for (const host of [undefined, null, '', 'constructor', '__proto__', 'a.toString', '<img src=x>', 7, {}]) assert.equal(sitePreview(host), '');
});

test('a page only has numbers where numbers go', () => {
  for (const host of ['youtube.com', 'tiktok.com', 'instagram.com', 'x.com', 'reddit.com', 'facebook.com', 'linkedin.com', 'pinterest.com', 'netflix.com', 'twitch.tv', 'open.spotify.com', 'mail.google.com', 'docs.google.com', 'github.com', 'wikipedia.org', 'chatgpt.com', 'claude.ai', 'google.com', 'amazon.com']) {
    const svg = sitePreview(host);
    assert.ok(svg, host);
    assert.doesNotMatch(svg, /undefined|NaN|\[object/, host);
  }
});

test('someone whose app we cannot know gets a desktop, which no hostname can ask for', () => {
  assert.match(sitePreview.desktop(), /^<svg/);
  assert.doesNotMatch(sitePreview.desktop(), /undefined|NaN/);
  assert.equal(sitePreview('desktop'), '');
});
