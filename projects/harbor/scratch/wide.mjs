let pages=await(await fetch('http://127.0.0.1:9331/json')).json(),ws=new WebSocket(pages.find(p=>p.type=='page').webSocketDebuggerUrl),n=0,q={}
ws.onmessage=e=>{let {id,result,method,params}=JSON.parse(e.data);if(id)q[id](result);if(method=='Runtime.exceptionThrown')console.log(params.exceptionDetails.exception?.description||params.exceptionDetails.text);if(method=='Runtime.consoleAPICalled')console.log(params.args[0].value?.slice?.(0,700))}
await new Promise(r=>ws.onopen=r)
function call(method,params={}){return new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params}))})}
await call('Runtime.enable')
await call('Emulation.setDeviceMetricsOverride',{width:1152,height:648,deviceScaleFactor:1,mobile:false})
if(!process.argv[2]){await call('Page.navigate',{url:'http://127.0.0.1:18731/index.html'});await new Promise(r=>setTimeout(r,2500))}
for(let a of process.argv.slice(2).length?process.argv.slice(2):['init']){
console.log(await call('Runtime.evaluate',{expression:a=='init'?'typeof videoExport':a=='end'?'videoExport.end()':'(async()=>{let x=await videoExport.begin("tour",{fps:3});await videoExport.frame('+a+'*3);return x.frames})()',awaitPromise:true}))
let {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:91});(await import('node:fs')).writeFileSync('scratch/'+a+'.jpg',Buffer.from(data,'base64'))}
ws.close()

