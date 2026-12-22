// The group window: start a group, join one with a friend's invite link, or invite friends to yours. The
// link is all anyone needs, at any time (see group.js).
const params = new URLSearchParams(location.search);
const api = window.tomodachi;
const $ = (id) => document.getElementById(id);

const say = (text) => ($('message').textContent = text);

// ---------- which half of the window to show ----------
let link = '';
async function show(group) {
  $('none').hidden = Boolean(group);
  $('in').hidden = !group;
  api.fitGroup(group ? 555 : 372);
  if (!group) return $('link').focus();
  link = await api.inviteLink();
  const qr = window.qrcode(0, 'L'); // as small as the link allows, for easy scanning off a screen
  qr.addData(link);
  qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  $('copy-link').textContent = 'Copy invite link';
}

$('copy-link').addEventListener('click', async () => {
  await navigator.clipboard.writeText(link);
  $('copy-link').textContent = 'Copied!';
});

// ---------- starting, joining and leaving ----------
$('create').addEventListener('click', async () => {
  say('');
  show(await api.createGroup());
});

$('join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const wrong = await api.joinGroup($('link').value);
  say(wrong);
  if (wrong) return;
  $('link').value = '';
  show(await api.getGroup());
});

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

// Do what was picked from the right-click menu.
async function act(action) {
  const group = await api.getGroup();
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
