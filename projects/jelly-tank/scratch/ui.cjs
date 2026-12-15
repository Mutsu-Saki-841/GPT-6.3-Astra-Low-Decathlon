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

for(let i of [1,2]){
console.log(await ev('sample.selectedIndex='+i+';sample.onchange()'))
await new Promise(r=>setTimeout(r,300));await shot('target'+i)
await ev('go.click()');await new Promise(r=>setTimeout(r,2300))
await ev('play.click()');await shot('result'+i)}
for(let j of [0,1,2,3]){
console.log(await ev('videoExport.begin(videoExport.runs['+j+'],{fps:1})'))
for(let k=0;k<[6,7,5,19][j];k++){
let e=await ev('videoExport.frame('+k+')');if(e)console.log(e)
if(k===[2,4,2,13][j])await shot('key'+j)}
await shot('last'+j)
await ev('videoExport.end()')}
ws.close()})()
