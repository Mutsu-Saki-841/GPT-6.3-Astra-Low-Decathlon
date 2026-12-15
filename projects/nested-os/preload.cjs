require('electron').ipcRenderer.on('tab',(_,url)=>window.postMessage({tab:url},'*'))
const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('stateFile',{resources:()=>ipcRenderer.sendSync('fixtures'),load:()=>ipcRenderer.sendSync('state-load'),write:data=>ipcRenderer.sendSync('state-write',data)})

