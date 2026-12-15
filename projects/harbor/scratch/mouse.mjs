let pages=await(await fetch('http://127.0.0.1:9331/json')).json(),ws=new WebSocket(pages.find(p=>p.type=='page').webSocketDebuggerUrl),n=0,q={}
ws.onmessage=e=>{let {id,result,method,params}=JSON.parse(e.data);if(id)q[id](result);if(method=='Runtime.exceptionThrown')console.log(params.exceptionDetails.exception?.description||params.exceptionDetails.text);if(method=='Runtime.consoleAPICalled')console.log(params.args[0].value?.slice?.(0,700))}
await new Promise(r=>ws.onopen=r)
function call(method,params={}){return new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params}))})}
await call('Runtime.enable')
await call('Emulation.setDeviceMetricsOverride',{width:960,height:660,deviceScaleFactor:1,mobile:false})
let ev=async expression=>{let r=await call('Runtime.evaluate',{expression,awaitPromise:true});console.log(r.result.value)}
await ev(`(async()=>{await videoExport.begin('tour',{fps:3});for(let i=0;i<180;i++)await videoExport.frame(i);videoExport.end();return document.querySelector('canvas').getContext('webgl2').getError()})()`)
let input=(type,x,y,extra={})=>call('Input.dispatchMouseEvent',{type,x,y,...extra})
await input('mousePressed',410,300,{button:'left',buttons:1,clickCount:1})
await input('mouseMoved',510,389,{button:'left',buttons:1})
await input('mouseReleased',510,389,{button:'left',buttons:0,clickCount:1})
await input('mouseWheel',450,303,{deltaY:-370,deltaX:0})
await new Promise(r=>setTimeout(r,300))
let {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:88})
;(await import('node:fs')).writeFileSync('scratch/drag.jpg',Buffer.from(data,'base64'))
await ev("videoExport.end();true")
ws.close()
