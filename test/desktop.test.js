// Joining with the desktop app from an invite: the web page (phone/desktop.js) and the app (group.js) have to agree.
const test = require('node:test');
const assert = require('node:assert/strict');
const g = require('../group');
const webPromise = import('../phone/desktop.js');

const server = { url: 'https://example.supabase.co', key: 'sb_publishable_abc+/=&#' };
const page = 'https://example.com/phone/';

test('the app reads the same group from the link the page opens it with', async () => {
  const { appLink } = await webPromise;
  const group = g.newGroup();
  const link = appLink(g.inviteLink(page, server, group));
  assert.match(link, /^dachi:\/\/join#/);
  assert.deepEqual(g.readInvite(link), { ...server, secret: group.secret });
});

test('a fresh download joins only the group it was downloaded for', async () => {
  const { copyForApp } = await webPromise;
  const invite = g.inviteLink(page, server, g.newGroup());
  const copied = copyForApp(invite);
  assert.equal(g.downloadedWith(` ${copied}\n`), copied);
  assert.deepEqual(g.readInvite(copied), g.readInvite(invite));
  // An invite you'd copied for something else, or anything else at all, is left alone.
  for (const other of [invite, '', 'a shopping list', 'https://example.com/#d=1', undefined, null]) assert.equal(g.downloadedWith(other), '');
});

test('only a Mac is offered the app: not a phone, a PC, or an iPad that says it is a Mac', async () => {
  const { canHaveDesktop } = await webPromise;
  assert.equal(canHaveDesktop({ platform: 'MacIntel', maxTouchPoints: 0 }), true);
  assert.equal(canHaveDesktop({ platform: 'MacIntel', maxTouchPoints: 5 }), false);
  for (const platform of ['iPhone', 'Win32', 'Linux armv81', '', undefined]) assert.equal(canHaveDesktop({ platform, maxTouchPoints: 0 }), false);
});
