// The bridge between the pages and Electron. Pages get just these functions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tomodachi', {
  onActivity: (cb) => ipcRenderer.on('activity', (_e, activity) => cb(activity)),
  onTyping: (cb) => ipcRenderer.on('typing', (_e, typing) => cb(typing)),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  watchEdge: (on) => ipcRenderer.send('watch-edge', on), // tell me when the mouse comes to the bottom of the screen (true) and leaves (false)
  onEdge: (cb) => ipcRenderer.on('edge', (_e, near) => cb(near)),
  quit: () => ipcRenderer.send('quit'),
  openCamera: () => ipcRenderer.send('open-camera'),
  saveFace: (dataUrl) => ipcRenderer.send('save-face', dataUrl),
  onFace: (cb) => ipcRenderer.on('face', (_e, dataUrl) => cb(dataUrl)),
  onAgentStatus: (cb) => ipcRenderer.on('agent-status', (_e, id, state) => cb(id, state)),
  onAgentFront: (cb) => ipcRenderer.on('agent-front', (_e, id, front) => cb(id, front)),
  focusAgent: (id) => ipcRenderer.send('focus-agent', id),
  // Your friend group (group.js). Pages never see the group's secret; they hand over what to lock or unlock.
  getGroup: () => ipcRenderer.invoke('group'),
  onGroup: (cb) => ipcRenderer.on('group', (_e, group) => cb(group)),
  openGroup: (action) => ipcRenderer.send('open-group', action), // 'start', 'join', 'invite' or 'leave'
  onGroupAction: (cb) => ipcRenderer.on('group-action', (_e, action) => cb(action)),
  fitGroup: (height) => ipcRenderer.send('fit-group', height),
  createGroup: () => ipcRenderer.invoke('create-group'),
  leaveGroup: () => ipcRenderer.invoke('leave-group'),
  startInvite: () => ipcRenderer.invoke('start-invite'),
  answerInvite: (hello) => ipcRenderer.invoke('answer-invite', hello),
  startJoin: (code) => ipcRenderer.invoke('start-join', code),
  finishJoin: (reply) => ipcRenderer.invoke('finish-join', reply),
  seal: (room, value) => ipcRenderer.invoke('seal', room, value),
  open: (room, boxes) => ipcRenderer.invoke('open', room, boxes),
  onAgentRunning: (cb) => ipcRenderer.on('agent-running', (_e, id, running) => cb(id, running)),
});
