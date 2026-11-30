const { contextBridge, ipcRenderer } = require('electron');

// New wrap: dpsDesktop (capstone). This is Riders, not another title.
contextBridge.exposeInMainWorld('dpsDesktop', {
  host: 'electron',
  product: 'Riders of the Nine Planes',
  save: (name, json) => ipcRenderer.invoke('dps-save', name, json),
  load: (name) => ipcRenderer.invoke('dps-load', name),
  list: () => ipcRenderer.invoke('dps-list'),
  userData: () => ipcRenderer.invoke('dps-userdata'),
  packaged: () => ipcRenderer.invoke('dps-packaged'),
  onFlush: (fn) => { ipcRenderer.on('dps-flush', fn); },
  onStopMusic: (fn) => { ipcRenderer.on('dps-music-stop', fn); },
  openListen: (url, label) => ipcRenderer.invoke('dps-open-listen', url, label),
  flushed: () => ipcRenderer.invoke('dps-flushed'),
  // V1183_LEAVE_WINDOW — the title's exit asks the main process to quit.
  // before-quit still flushes the ride. Do not mark the flush done here.
  quit: () => ipcRenderer.invoke('dps-quit'),
  progress: (pct) => ipcRenderer.send('dps-progress', pct),
  // Steam Input snapshot. active:false means the Gamepad API still drives.
  steamInput: {
    poll: (mode) => {
      try { return ipcRenderer.sendSync('rnp-steam-input', mode || ''); }
      catch (_) {
        return { active: false, family: 'xbox', pressed: {}, move: { x: 0, y: 0 }, verb: { x: 0, y: 0 } };
      }
    },
  },
  // V1193_UNDER_STEAM -- { attached, deck, bigPicture, underSteam }: was this launched by Steam, and on what.
  steam: () => {
    try { return ipcRenderer.sendSync('rnp-steam-status'); }
    catch (_) { return { attached: false, deck: false, bigPicture: false, underSteam: false }; }
  },
  steamAchieve: (id) => { try { ipcRenderer.send('rnp-steam-achieve', String(id || '')); } catch (_) {} },
});
