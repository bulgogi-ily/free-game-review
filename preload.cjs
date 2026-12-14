// The only native features the page can use: fetching from chess.com / lichess, and reading
// the clipboard (to offer reviewing a copied game link).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  get: (url, accept) => ipcRenderer.invoke('net:get', url, accept),
  readClipboard: () => ipcRenderer.invoke('clipboard:read'),
  setBusy: (on) => ipcRenderer.send('power:busy', !!on),
  platform: process.platform,
});
