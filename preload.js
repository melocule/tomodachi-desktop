// The bridge between the pages and Electron. Pages get just these functions.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('tomodachi', {
  onActivity: (cb) => ipcRenderer.on('activity', (_e, activity) => cb(activity)),
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  openCamera: () => ipcRenderer.send('open-camera'),
  saveFace: (dataUrl) => ipcRenderer.send('save-face', dataUrl),
  onFace: (cb) => ipcRenderer.on('face', (_e, dataUrl) => cb(dataUrl)),
  onClaude: (cb) => ipcRenderer.on('claude', (_e, state) => cb(state)),
  focusClaude: () => ipcRenderer.send('focus-claude'),
  onClaudeFront: (cb) => ipcRenderer.on('claude-front', (_e, front) => cb(front)),
});
