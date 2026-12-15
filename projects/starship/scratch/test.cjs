const fs=require('fs');
(async()=>{
let tab=(await(await fetch('http://127.0.0.1:9335/json/list')).json())[0],ws=new WebSocket(tab.webSocketDebuggerUrl),id=0,q={}
ws.onmessage=e=>{let m=JSON.parse(e.data);if(q[m.id])q[m.id](m.result);else if(m.method==='Runtime.exceptionThrown'||m.method==='Log.entryAdded')console.log(e.data.slice(0,900))}
await new Promise(r=>ws.onopen=r)
let call=(method,params={})=>new Promise(r=>{q[++id]=r;ws.send(JSON.stringify({method,id,params}))}),ev=async expression=>(await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result.value
await call('Runtime.enable');await call('Log.enable')
await call('Emulation.setDeviceMetricsOverride',{width:640,height:360,deviceScaleFactor:1,mobile:false})
await call('Page.navigate',{url:'http://127.0.0.1:18735/index.html'})
await new Promise(r=>setTimeout(r,1700))
console.log(await ev('videoExport.begin("tour",{fps:60})'))

console.log(await ev('import("./scratch/probe.js").then(()=>window.hits)'))
console.log(await ev('(async()=>{let v=videoExport,s=()=>document.querySelector("canvas").toDataURL(),a=await v.begin("tour",{fps:3});await v.frame(183);let p=s();await v.frame(28);await v.frame(183);let same=p===s();await v.begin("tour",{fps:60});await v.frame(3660);return [a,same,p===s()]})()'))
await call('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
await new Promise(r=>setTimeout(r,400));console.log(await ev('(async()=>{await videoExport.frame(153);let c=document.querySelector("canvas");return [c.width,c.height,c.toDataURL("image/jpeg").length,c.getContext("webgl2").getError()]})()'))
ws.close()})()
