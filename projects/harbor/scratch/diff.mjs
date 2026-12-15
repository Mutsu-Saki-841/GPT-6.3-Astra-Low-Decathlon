let pages=await(await fetch('http://127.0.0.1:9331/json')).json(),ws=new WebSocket(pages.find(p=>p.type=='page').webSocketDebuggerUrl),n=0,q={}
ws.onmessage=e=>{let {id,result,method,params}=JSON.parse(e.data);if(id)q[id](result);if(method=='Runtime.exceptionThrown')console.log(params.exceptionDetails.exception?.description||params.exceptionDetails.text);if(method=='Runtime.consoleAPICalled')console.log(params.args[0].value?.slice?.(0,700))}
await new Promise(r=>ws.onopen=r)
function call(method,params={}){return new Promise(r=>{q[++n]=r;ws.send(JSON.stringify({id:n,method,params}))})}
await call('Runtime.enable')
await call('Emulation.setDeviceMetricsOverride',{width:960,height:660,deviceScaleFactor:1,mobile:false})
async function test(expression){let x=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(typeof x.result.value==='string'){(await import('node:fs')).writeFileSync('scratch/diff.jpg',Buffer.from(x.result.value.split(',')[1],'base64'))}}
await test(`(async()=>{
const v=videoExport,c=document.querySelector('canvas')
let a=await v.begin('tour',{fps:3})
for(let i=0;i<=78;i++)await v.frame(i)
let x=c.toDataURL()
let b=await v.begin('tour',{fps:60})
await v.frame(1560)
let y=c.toDataURL()
await v.frame(3599)
await v.frame(1560)
let z=c.toDataURL()
await v.frame(1560)
let w=c.toDataURL()
let tmp=document.createElement('canvas');tmp.width=c.width;tmp.height=c.height
let ctx=tmp.getContext('2d')
async function read(str){let img=new Image;img.src=str;await img.decode();ctx.drawImage(img,0,0);return ctx.getImageData(0,0,tmp.width,tmp.height).data}
let X=await read(x),Y=await read(y),Z=await read(z),W=await read(w)
function diff(A,B){let hist=[0,0,0,0],max=0,loc=[]
for(let i=0;i<A.length;i++){let d=Math.abs(A[i]-B[i]);if(d>max){max=d;loc=[(i>>2)%tmp.width,Math.floor((i>>2)/tmp.width)]}if(d)hist[0]++;if(d>2)hist[1]++;if(d>15)hist[2]++;if(d>80)hist[3]++}return {hist,max,loc}}
let im=ctx.getImageData(0,0,tmp.width,tmp.height);for(let i=0;i<X.length;i++)im.data[i]=i%4===3?255:Math.abs(X[i]-Y[i])*10;ctx.putImageData(im,0,0);return tmp.toDataURL('image/jpeg')})()`)
await call('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
await test(`(async()=>{await new Promise(r=>setTimeout(r,300));await videoExport.frame(3599);let c=document.querySelector('canvas');return [c.width,c.height,c.getContext('webgl2').getError(),c.toDataURL('image/jpeg').length]})()`)
await test('videoExport.end();true')
ws.close()


