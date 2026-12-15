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
for(let s of process.argv.slice(2)){
let [id,...frames]=s.split(',').map(Number);console.log(await ev('videoExport.begin(videoExport.runs['+id+'],{fps:10})'))
for(let f of frames){console.time('frame');console.log(f,await ev('videoExport.frame('+f+')'));console.timeEnd('frame');await shot(id+'-'+f)}}
ws.close()})()

