const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktopUpdater', {
  async check(onProgress, startup = false) {
    const listener = (_, percent) => onProgress(percent)
    ipcRenderer.on('update:progress', listener)
    try {
      return await ipcRenderer.invoke('update:check', startup)
    } finally {
      ipcRenderer.removeListener('update:progress', listener)
    }
  },
  cancel: () => ipcRenderer.send('update:cancel'),
})
