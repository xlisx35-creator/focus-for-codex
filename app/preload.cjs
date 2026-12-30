const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('focusAPI',{call:(op,data)=>ipcRenderer.invoke('focus',op,data)})


