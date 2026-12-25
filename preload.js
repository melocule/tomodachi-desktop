// The bridge between the pages and Electron. Pages get just these functions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tomodachi', {
  onActivity: (cb) => ipcRenderer.on('activity', (_e, activity) => cb(activity)),
  onTyping: (cb) => ipcRenderer.on('typing', (_e, typing) => cb(typing)),
  watchMusic: (on) => ipcRenderer.send('watch-music', on), // tell me what song is playing, or stop
  onMusic: (cb) => ipcRenderer.on('music', (_e, song) => cb(song)), // { title, artist }, or null
  watchReading: (on) => ipcRenderer.send('watch-reading', on), // tell me what I'm reading, or stop
  onReading: (cb) => ipcRenderer.on('reading', (_e, book) => cb(book)), // { title, author, cover }, or null
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  watchEdge: (on) => ipcRenderer.send('watch-edge', on), // tell me when the mouse comes to the bottom of the screen (true) and leaves (false)
  onEdge: (cb) => ipcRenderer.on('edge', (_e, near) => cb(near)),
  quit: () => ipcRenderer.send('quit'),
  onQuitting: (cb) => ipcRenderer.on('quitting', () => cb()), // say goodbye, then call saidGoodbye
  saidGoodbye: () => ipcRenderer.send('said-goodbye'),
  takeKeys: (on) => ipcRenderer.send('take-keys', on), // let the overlay be typed into, or stop
  watchEscape: (on) => ipcRenderer.send('watch-escape', on), // tell me when Escape is pressed, or stop
  onEscape: (cb) => ipcRenderer.on('escape', () => cb()),
  editText: (action) => ipcRenderer.send('edit-text', action), // 'paste', 'copy', 'cut' or 'selectAll'
  askCamera: () => ipcRenderer.invoke('ask-camera'), // resolves to whether macOS allows it
  onAgentStatus: (cb) => ipcRenderer.on('agent-status', (_e, id, state) => cb(id, state)),
  onAgentFront: (cb) => ipcRenderer.on('agent-front', (_e, id, front) => cb(id, front)),
  focusAgent: (id) => ipcRenderer.send('focus-agent', id),
  // Your friend group (group.js). Only the group window sees its secret, in the invite link; pages hand
  // over what to lock or unlock.
  findStickers: (text, who) => ipcRenderer.invoke('find-stickers', text, who), // [{ url }], or null (stickers.js)
  noteWord: (word) => ipcRenderer.send('note-word', word), // on the list of typed words, without who typed it
  getGroup: () => ipcRenderer.invoke('group'),
  onGroup: (cb) => ipcRenderer.on('group', (_e, group) => cb(group)),
  openGroup: (action) => ipcRenderer.send('open-group', action), // 'start', 'join', 'invite', 'leave' or 'phone:<code>' (features/link.js)
  onGroupAction: (cb) => ipcRenderer.on('group-action', (_e, action) => cb(action)),
  setName: (name) => ipcRenderer.invoke('set-name', name), // what friends see; resolves to what it is now
  onName: (cb) => ipcRenderer.on('name', (_e, name) => cb(name)),
  fitGroup: (height) => ipcRenderer.send('fit-group', height),
  createGroup: () => ipcRenderer.invoke('create-group'),
  leaveGroup: () => ipcRenderer.invoke('leave-group'),
  inviteLink: () => ipcRenderer.invoke('invite-link'),
  invitedTo: () => ipcRenderer.invoke('invited-to'), // the invite you opened in the browser: { link, inIt, inOther }, or null
  joinGroup: (link) => ipcRenderer.invoke('join-group', link), // resolves to what's wrong, or ''
  seal: (room, value) => ipcRenderer.invoke('seal', room, value),
  open: (room, boxes) => ipcRenderer.invoke('open', room, boxes),
  onAgentRunning: (cb) => ipcRenderer.on('agent-running', (_e, id, running) => cb(id, running)),
});
