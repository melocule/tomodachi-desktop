const test = require('node:test');
const assert = require('node:assert/strict');
const { isMeetingApp } = require('../activity');

test('Zoom is a meeting, whatever name macOS shows for it', () => {
  // An update renamed it from zoom.us to Zoom, and names can also depend on the Mac's language.
  assert.ok(isMeetingApp('Zoom', 'us.zoom.xos'));
  assert.ok(isMeetingApp('zoom.us', 'us.zoom.xos'));
  assert.ok(isMeetingApp('Something New', 'us.zoom.xos'));
  assert.ok(isMeetingApp('Zoom', ''), 'even if its ID could not be read');
});

test('other call apps are meetings too, and everything else is not', () => {
  assert.ok(isMeetingApp('Microsoft Teams', 'com.microsoft.teams2'));
  assert.ok(isMeetingApp('FaceTime', 'com.apple.FaceTime'));
  for (const [name, id] of [['Slack', 'com.tinyspeck.slackmacgap'], ['Code', 'com.microsoft.VSCode'], ['', ''], ['Zoomies', 'com.example.zoomies']]) {
    assert.equal(isMeetingApp(name, id), false, name);
  }
});
