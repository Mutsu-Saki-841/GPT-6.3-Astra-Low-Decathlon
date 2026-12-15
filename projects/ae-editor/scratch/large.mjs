import fs from 'node:fs'
let ws=new WebSocket((await(await fetch('http://127.0.0.1:9421/json')).json())[0].webSocketDebuggerUrl),i=0,q={}
ws.onmessage=e=>{let r=JSON.parse(e.data);if(r.id)q[r.id](r.result);if(r.method=='Runtime.exceptionThrown')console.log(r.params.exceptionDetails.exception?.description)}
await new Promise(r=>ws.onopen=r)
let cmd=(method,params={})=>new Promise(r=>{q[++i]=r;ws.send(JSON.stringify({method,id:i,params}))})
await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
if(!process.argv[2]){await cmd('Page.navigate',{url:'http://127.0.0.1:18732/index.html'});await new Promise(r=>setTimeout(r,2000))}
else console.log(await cmd('Runtime.evaluate',{expression:process.argv[2],awaitPromise:true,returnByValue:true}))
fs.writeFileSync('scratch/s.jpg',Buffer.from((await cmd('Page.captureScreenshot',{format:'jpeg',quality:90,clip:{x:0,y:0,width:3840,height:2160,scale:.36}})).data,'base64'));ws.close()

