// The bridge between the pages and Electron. Pages get just these functions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tomodachi', {
  onActivity: (cb) => ipcRenderer.on('activity', (_e, activity) => cb(activity)),
  onTyping: (cb) => ipcRenderer.on('typing', (_e, typing) => cb(typing)),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  watchEdge: (on) => ipcRenderer.send('watch-edge', on), // tell me when the mouse comes to the bottom of the screen (true) and leaves (false)
  onEdge: (cb) => ipcRenderer.on('edge', (_e, near) => cb(near)),
  quit: () => ipcRenderer.send('quit'),
  // The window for your dachi's color and photo (camera.html), which starts from how it looks now.
  openLook: (look) => ipcRenderer.send('open-look', look), // { color, face }
  getLook: () => ipcRenderer.invoke('look'),
  saveColor: (color) => ipcRenderer.send('save-color', color),
  onColor: (cb) => ipcRenderer.on('color', (_e, color) => cb(color)),
  askCamera: () => ipcRenderer.invoke('ask-camera'), // resolves to whether macOS allows it
  saveFace: (dataUrl) => ipcRenderer.send('save-face', dataUrl),
  onFace: (cb) => ipcRenderer.on('face', (_e, dataUrl) => cb(dataUrl)),
  onAgentStatus: (cb) => ipcRenderer.on('agent-status', (_e, id, state) => cb(id, state)),
  onAgentFront: (cb) => ipcRenderer.on('agent-front', (_e, id, front) => cb(id, front)),
  focusAgent: (id) => ipcRenderer.send('focus-agent', id),
  // Your friend group (group.js). Only the group window sees its secret, in the invite link; pages hand
  // over what to lock or unlock.
  getGroup: () => ipcRenderer.invoke('group'),
  onGroup: (cb) => ipcRenderer.on('group', (_e, group) => cb(group)),
  openGroup: (action) => ipcRenderer.send('open-group', action), // 'start', 'join', 'invite' or 'leave'
  onGroupAction: (cb) => ipcRenderer.on('group-action', (_e, action) => cb(action)),
  fitGroup: (height) => ipcRenderer.send('fit-group', height),
  createGroup: () => ipcRenderer.invoke('create-group'),
  leaveGroup: () => ipcRenderer.invoke('leave-group'),
  inviteLink: () => ipcRenderer.invoke('invite-link'),
  joinGroup: (link) => ipcRenderer.invoke('join-group', link), // resolves to what's wrong, or ''
  seal: (room, value) => ipcRenderer.invoke('seal', room, value),
  open: (room, boxes) => ipcRenderer.invoke('open', room, boxes),
  onAgentRunning: (cb) => ipcRenderer.on('agent-running', (_e, id, running) => cb(id, running)),
});
