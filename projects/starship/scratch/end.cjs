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
console.log(await ev('(async()=>{let v=videoExport;await v.frame(116);let canvas=document.querySelector("canvas"),p=canvas.toDataURL();v.end();await new Promise(r=>setTimeout(r,550));return {playing:canvas.toDataURL()!==p,errors:canvas.getContext("webgl2").getError(),assets:performance.getEntriesByType("resource").map(e=>e.name)}})()'))
ws.close()})()
