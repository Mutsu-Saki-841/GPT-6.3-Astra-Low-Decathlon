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
let times=process.argv.slice(2).map(Number)
let data=await ev('(async()=>{let c=document.createElement("canvas");c.width=1200;c.height='+Math.ceil(times.length/3)*225+';let i=0;for(let t of ['+times+']){await videoExport.frame(Math.round(t*60));let x=i%3*400,y=Math.floor(i/3)*225;i++;let ctx=c.getContext("2d");ctx.drawImage(document.querySelector("canvas"),x,y,400,225);ctx.fillStyle="white";ctx.fillText(t,x+5,y+14)}return c.toDataURL("image/jpeg",.92)})()')
if(data)fs.writeFileSync('scratch/check.jpg',Buffer.from(data.split(',')[1],'base64'));ws.close()
})()
