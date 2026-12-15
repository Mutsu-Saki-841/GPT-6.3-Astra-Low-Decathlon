const fs=require('fs');(async()=>{let tab=(await(await fetch('http://127.0.0.1:19334/json/list')).json())[0],w=new WebSocket(tab.webSocketDebuggerUrl),id=0,pending={}
await new Promise(r=>w.onopen=r);w.onmessage=({data})=>{let v=JSON.parse(data);if(v.id)pending[v.id](v.result);else if(v.method==='Runtime.exceptionThrown')console.log(v.params.exceptionDetails.exception?.description)}
let call=(method,params={})=>new Promise(r=>{pending[++id]=r;w.send(JSON.stringify({id,method,params}))})
let evaluate=async expression=>{let a=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});console.log(a.exceptionDetails?.exception?.description||a.result.value)}
await call('Runtime.enable');await call('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
for(let a of process.argv.slice(2))if(a==='reload'){await call('Page.navigate',{url:'http://127.0.0.1:18734/index.html'});await new Promise(r=>setTimeout(r,1500))}else if(a.startsWith('@')){await new Promise(r=>setTimeout(r,200));fs.writeFileSync('scratch/'+a.slice(1)+'.jpg',Buffer.from((await call('Page.captureScreenshot',{format:'jpeg',quality:88})).data,'base64'))}else if(a.startsWith('!')){
let [type,x,y]=a.slice(1).split(',');let pos=await call('Runtime.evaluate',{expression:x.startsWith('#')?'(()=>{let b=document.querySelector("'+x+'").getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()':'debug().project(debug().tile('+x+','+y+'),.2)',returnByValue:true})
if(!pos.result.value){console.log('missing',x);continue}
let [px,py]=pos.result.value
for(let cmd of type==='click'?['Pressed','Released']:[type])await call('Input.dispatchMouseEvent',{type:'mouse'+cmd,x:px,y:py,button:'left',buttons:cmd==='Released'?0:1,clickCount:1})
}else await evaluate(a);w.close()})()


