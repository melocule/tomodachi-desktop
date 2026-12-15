// The group window: start a group, invite friends to it, or join one. The secrets and the maths stay in
// the main process (group.js); this page carries the messages between the two friends' apps, through
// one "lobby" channel that everyone pairing uses. Nothing in those messages gives the code away.
const params = new URLSearchParams(location.search);
const api = window.tomodachi;
const $ = (id) => document.getElementById(id);
const HELLO_MS = 1500; // how often a joiner asks again
const JOIN_MS = 15000; // and for how long

const canConnect = Boolean(params.get('supabaseUrl') && params.get('supabaseKey') && window.supabase);
const client = canConnect && window.supabase.createClient(params.get('supabaseUrl'), params.get('supabaseKey'));

const say = (text) => ($('message').textContent = text);

// ---------- the lobby ----------
// Resolves to send(message), once connected.
let lobby = null;
let onMessage = () => {};
function enterLobby() {
  lobby ??= new Promise((resolve, reject) => {
    const channel = client.channel('tomodachi:lobby');
    channel
      .on('broadcast', { event: 'pair' }, ({ payload }) => onMessage(payload))
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve((payload) => channel.send({ type: 'broadcast', event: 'pair', payload }));
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error(status));
      });
  }).catch((err) => {
    leaveLobby();
    throw err;
  });
  return lobby;
}
function leaveLobby() {
  onMessage = () => {};
  lobby = null;
  client.removeAllChannels();
}

// ---------- which half of the window to show ----------
function show(group) {
  $('none').hidden = Boolean(group);
  $('in').hidden = !group;
  if (!group) $('code').focus();
}

// ---------- inviting ----------
// The link that lets a phone join (phone/phone.js reads it). Everything it carries comes after the #,
// which browsers keep to themselves: it never reaches the web server hosting the page.
let phoneLink = '';
function showPhone(code) {
  const parts = { u: params.get('supabaseUrl'), k: params.get('supabaseKey'), c: code };
  phoneLink = code && `${params.get('phoneUrl')}#${new URLSearchParams(parts)}`;
  $('phone').hidden = !code;
  $('copy-link').textContent = 'Copy link';
  if (code) {
    const qr = window.qrcode(0, 'L'); // as small as the link allows, for easy scanning off a screen
    qr.addData(phoneLink);
    qr.make();
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  }
  api.fitGroup(code ? 620 : 372);
}
$('copy-link').addEventListener('click', async () => {
  await navigator.clipboard.writeText(phoneLink);
  $('copy-link').textContent = 'Copied!';
});

let countdown = null;
function endInvite(note = '') {
  clearInterval(countdown);
  countdown = null;
  leaveLobby();
  showPhone('');
  $('invite-code').hidden = true;
  $('invite-note').hidden = !note;
  $('invite-note').textContent = note;
  $('invite').textContent = 'Invite friends';
}

async function startInvite() {
  say('');
  $('invite').disabled = true;
  try {
    const send = await enterLobby();
    const { code, expires } = await api.startInvite();
    onMessage = async (message) => {
      if (message?.type !== 'hello') return;
      const { reply, closed } = await api.answerInvite(message);
      if (reply) send(reply);
      if (closed && countdown) endInvite('That code had too many tries, so it stopped working. Make a new one.');
    };
    $('invite-code').textContent = code;
    $('invite-code').hidden = false;
    showPhone(code);
    $('invite-note').hidden = false;
    $('invite').textContent = 'New code';
    const tick = () => {
      const left = Math.ceil((expires - Date.now()) / 1000);
      if (left <= 0) return endInvite('That code ran out. Make a new one to invite someone else.');
      const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      $('invite-note').textContent = `Tell your friends this code, and keep this window open while they join. Works for ${time}.`;
    };
    clearInterval(countdown);
    countdown = setInterval(tick, 1000);
    tick();
  } catch {
    say("Couldn't reach the server. Check your internet and try again.");
  }
  $('invite').disabled = false;
}
$('invite').addEventListener('click', startInvite);

// ---------- starting, joining and leaving ----------
$('create').addEventListener('click', async () => {
  show(await api.createGroup());
  startInvite(); // a group of one isn't much of a group
});

$('join').addEventListener('submit', async (e) => {
  e.preventDefault();
  const hello = await api.startJoin($('code').value);
  if (!hello) return say('A code is 4 letters or numbers.');
  say('');
  $('join-button').disabled = true;
  $('join-button').textContent = 'Joining…';
  let group = null;
  let reached = true;
  try {
    const send = await enterLobby();
    group = await new Promise((resolve) => {
      onMessage = async (message) => {
        if (message?.type !== 'reply' || message.id !== hello.id) return;
        const joined = await api.finishJoin(message);
        if (joined) resolve(joined);
      };
      send(hello);
      const again = setInterval(() => send(hello), HELLO_MS);
      setTimeout(() => {
        clearInterval(again);
        resolve(null);
      }, JOIN_MS);
    });
  } catch {
    reached = false;
  }
  leaveLobby();
  $('join-button').disabled = false;
  $('join-button').textContent = 'Join';
  if (group) {
    $('code').value = '';
    show(group);
    say('');
  } else {
    say(
      reached
        ? "That didn't match an open invite. Check the code, and that your friend's window is still open."
        : "Couldn't reach the server. Check your internet and try again.",
    );
  }
});

// Leaving can't be undone without a new invite, so it takes two clicks.
let leaving = null;
$('leave').addEventListener('click', async () => {
  if (!leaving) {
    $('leave').textContent = "Really leave? You'd need a new invite to come back";
    leaving = setTimeout(resetLeave, 4000);
    return;
  }
  resetLeave();
  endInvite();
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
  show(group);
  if (action === 'start' && !group) $('create').click();
  if (action === 'invite' && group && $('invite-code').hidden) startInvite();
  if (action === 'leave' && group && !leaving) $('leave').click(); // asks you to confirm
}

if (canConnect) {
  api.onGroupAction(act);
  act(params.get('action'));
} else say('No server set up yet: add SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY to .env.');
