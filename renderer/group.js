// The group window: start a group, join one with a friend's invite link, or invite friends to yours. The
// link is all anyone needs, at any time (see group.js).
const params = new URLSearchParams(location.search);
const api = window.tomodachi;
const $ = (id) => document.getElementById(id);

const say = (text) => ($('message').textContent = text);

// ---------- which half of the window to show ----------
let link = '';
function drawQr(where, text) {
  const qr = window.qrcode(0, 'L'); // as small as the link allows, for easy scanning off a screen
  qr.addData(text);
  qr.make();
  $(where).innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
}
async function show(group) {
  $('mine').hidden = true;
  $('who').hidden = false;
  $('none').hidden = Boolean(group);
  $('in').hidden = !group;
  api.fitGroup(group ? 700 : 500);
  if (!group) return $('link').focus();
  link = await api.inviteLink();
  drawQr('qr', link);
  $('copy-link').textContent = 'Copy invite link';
}

$('copy-link').addEventListener('click', async () => {
  await navigator.clipboard.writeText(link);
  $('copy-link').textContent = 'Copied!';
});

// ---------- starting, joining and leaving ----------
$('create').addEventListener('click', async () => {
  say('');
  await saveName(); // typed but not saved: they meant it
  show(await api.createGroup());
});

$('join').addEventListener('submit', async (e) => {
  e.preventDefault();
  await saveName();
  const wrong = await api.joinGroup($('link').value);
  say(wrong);
  if (wrong) return;
  $('link').value = '';
  show(await api.getGroup());
});

// ---------- your name ----------
$('name').value = (params.get('name') || '').slice(0, 20);
async function saveName() {
  $('name').value = await api.setName($('name').value);
}
$('who').addEventListener('submit', async (e) => {
  e.preventDefault();
  await saveName();
  $('name-button').textContent = 'Saved!';
});
$('name').addEventListener('input', () => ($('name-button').textContent = 'Save'));

// Leaving can't be undone without an invite link, so it takes two clicks.
let leaving = null;
$('leave').addEventListener('click', async () => {
  if (!leaving) {
    $('leave').textContent = "Really leave? You'd need an invite link to come back";
    leaving = setTimeout(resetLeave, 4000);
    return;
  }
  resetLeave();
  await api.leaveGroup();
  show(null);
});
function resetLeave() {
  clearTimeout(leaving);
  leaving = null;
  $('leave').textContent = 'Leave group';
}

// For your own phone: the invite, with your name and the code that links the two (features/link.js) after it.
const MY_PHONE = /^phone:([a-z2-9]{8})$/;
async function showMine(code) {
  $('who').hidden = $('none').hidden = $('in').hidden = true;
  $('mine').hidden = false;
  api.fitGroup(500);
  drawQr('my-qr', `${await api.inviteLink()}&${new URLSearchParams({ p: code, n: $('name').value })}`);
}

// Do what was picked from the right-click menu.
async function act(action) {
  const group = await api.getGroup();
  const code = MY_PHONE.exec(action)?.[1];
  if (code && group) return showMine(code);
  await show(group);
  if (action === 'start' && !group) $('create').click();
  if (action === 'leave' && group && !leaving) $('leave').click(); // asks you to confirm
}

if (params.get('ready')) {
  api.onGroupAction(act);
  act(params.get('action'));
} else {
  const exact = (text) => Object.assign(document.createElement('code'), { textContent: text });
  $('message').append('No server set up yet: add ', exact('SUPABASE_URL'), ' and ', exact('SUPABASE_PUBLISHABLE_KEY'), ' to ', exact('.env'), '.');
}
