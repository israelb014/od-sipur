// Minimal, safe bridge between the web app and Electron.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('odSipur', {
  isElectron: true,
  onUpdateReady: (cb) => ipcRenderer.on('update-ready', (_e, info) => cb(info)),
  restartToUpdate: () => ipcRenderer.invoke('restart-to-update'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  version: () => ipcRenderer.invoke('app-version'),
});
