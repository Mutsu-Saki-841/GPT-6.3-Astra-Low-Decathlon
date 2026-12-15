const fs=require("fs")
;(async()=>{
let url=(await (await fetch('http://127.0.0.1:19333/json')).json()).find(t=>t.type==='page').webSocketDebuggerUrl
let ws=new WebSocket(url),q={},i=0;await new Promise(r=>ws.onopen=r)
ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id)q[m.id](m.result);else if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'||m.method==='Log.entryAdded')console.log(JSON.stringify(m.params).slice(0,500))}
let send=(method,params={})=>new Promise(r=>{q[++i]=r;ws.send(JSON.stringify({method,params,id:i}))})
await send('Page.navigate',{url:'http://127.0.0.1:18733/index.html'});await new Promise(r=>setTimeout(r,300));await send('Runtime.enable');await send('Log.enable')
let ev=async expression=>{let r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});return r.result.value??r.exceptionDetails?.exception?.description}
await new Promise(r=>setTimeout(r,1100))
let shot=async name=>fs.writeFileSync('scratch/'+name+'.jpg',Buffer.from((await send('Page.captureScreenshot',{format:'jpeg',quality:87})).data,'base64'))
await shot('home')

await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false})
for(let j of [0,1,2,3]){
for(let fps of [3,5]){
let n=await ev('videoExport.begin(videoExport.runs['+j+'],{fps:'+fps+'})')
console.log(j,fps,n)
for(let i=0;i<=(j===1?4:2)*fps;i++){
let error=await ev('videoExport.frame('+i+')');if(error)console.log(error)
if(i%fps===0){
let img=await ev('document.querySelector("canvas").toDataURL()')
console.log(i/fps,require('crypto').createHash('sha256').update(img).digest('hex').slice(0,10))
if(fps===3)await shot('check'+j+'-'+i/fps)
}}
console.log(await ev('videoExport.end();document.body.className'))}}
await shot('tankUI')
await ev('document.getElementById("j").click()')
await new Promise(r=>setTimeout(r,300))
await shot('gelUI')
await send('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
console.log(await ev('videoExport.begin("tank-full",{fps:24})'));console.log(await ev('videoExport.frame(0).then(()=>[document.querySelector("canvas").width,document.querySelector("canvas").height])'))
await send('Emulation.clearDeviceMetricsOverride')
ws.close()})()
