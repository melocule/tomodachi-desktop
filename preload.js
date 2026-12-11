// The bridge between the pages and Electron. Pages get just these functions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tomodachi', {
  onActivity: (cb) => ipcRenderer.on('activity', (_e, activity) => cb(activity)),
  onTyping: (cb) => ipcRenderer.on('typing', (_e, typing) => cb(typing)),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  openCamera: () => ipcRenderer.send('open-camera'),
  saveFace: (dataUrl) => ipcRenderer.send('save-face', dataUrl),
  onFace: (cb) => ipcRenderer.on('face', (_e, dataUrl) => cb(dataUrl)),
  onAgentStatus: (cb) => ipcRenderer.on('agent-status', (_e, id, state) => cb(id, state)),
  onAgentFront: (cb) => ipcRenderer.on('agent-front', (_e, id, front) => cb(id, front)),
  focusAgent: (id) => ipcRenderer.send('focus-agent', id),
  onAgentRunning: (cb) => ipcRenderer.on('agent-running', (_e, id, running) => cb(id, running)),
});
