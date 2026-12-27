'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('launcherAPI', {
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  getState: () => ipcRenderer.invoke('get-state'),
  checkUpdates: () => ipcRenderer.invoke('check-updates'),
  installOrUpdate: () => ipcRenderer.invoke('install-or-update'),
  playGame: () => ipcRenderer.invoke('play-game'),
  openGameFolder: () => ipcRenderer.invoke('open-game-folder'),
  onProgress: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('launcher-progress', listener);
    return () => ipcRenderer.removeListener('launcher-progress', listener);
  },
});
