const {app,BrowserWindow}=require('electron'),path=require('path')
function arg(k,d){let i=process.argv.indexOf('--'+k);return i<0?process.argv.find(v=>v.startsWith('--'+k+'='))?.split('=')[1]||d:process.argv[i+1]}
app.setPath('userData',path.resolve(arg('data-dir',app.getPath('userData'))))
for(let flag of ['mute-audio','disable-background-timer-throttling','disable-renderer-backgrounding','disable-backgrounding-occluded-windows'])app.commandLine.appendSwitch(flag)
app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion')
app.commandLine.appendSwitch('remote-debugging-address','127.0.0.1')
let win
app.whenReady().then(()=>{
const work=require('electron').screen.getPrimaryDisplay().workAreaSize
const width=+arg('width',Math.min(1500,work.width-26)),height=+arg('height',Math.min(930,work.height-64))
win=new BrowserWindow({width,height,enableLargerThanScreen:true,useContentSize:true,autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.cjs'),webviewTag:true,backgroundThrottling:false,sandbox:true}})
win.webContents.on('will-navigate',e=>e.preventDefault())
win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
win.webContents.on('will-attach-webview',(e,p,a)=>{delete p.preload;Object.assign(p,{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false});if(!/^https?:/.test(a.src))e.preventDefault()})
win.webContents.on('did-attach-webview',(e,c)=>{c.setAudioMuted(true);c.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))win.webContents.send('tab',url);return {action:'deny'}});c.on('will-navigate',(e,url)=>{if(!/^https?:/.test(url))e.preventDefault()})})
win.setContentSize(width,height);win.loadFile('index.html')
})
const fs=require('fs'),{ipcMain}=require('electron')
const statePath=path.join(app.getPath('userData'),'strata-v1.json')
ipcMain.on('state-load',e=>{e.returnValue=e.sender===win.webContents&&fs.existsSync(statePath)?fs.readFileSync(statePath,'utf8'):null})
ipcMain.on('state-write',(e,data)=>{
 if(e.sender!==win.webContents||typeof data!='string'){e.returnValue=false;return}
 try{fs.mkdirSync(path.dirname(statePath),{recursive:true});fs.writeFileSync(statePath+'.tmp',data);fs.renameSync(statePath+'.tmp',statePath);e.returnValue=true}catch{e.returnValue=false}
})
ipcMain.on('fixtures',e=>{
 if(e.sender!==win.webContents){e.returnValue=null;return}
 const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/^\uFEFF/,'')
 e.returnValue={guide:read('启动说明.md'),sceneData:read('resources/helicopter-24.scene'),bookData:read('resources/sample.sheet')}
})
