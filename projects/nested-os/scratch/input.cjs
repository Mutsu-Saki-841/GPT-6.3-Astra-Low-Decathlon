(async()=>{let tabs=await(await fetch('http://127.0.0.1:18737/json')).json(),ws=new WebSocket(tabs.find(t=>t.url.endsWith('index.html')).webSocketDebuggerUrl)
let id=0,send=(method,params)=>new Promise(resolve=>{ws.onmessage=e=>{let r=JSON.parse(e.data);if(r.id==id)resolve(r.result?.result?.value)};ws.send(JSON.stringify({id:++id,method,params}))})
let sleep=t=>new Promise(r=>setTimeout(r,t))
ws.onopen=async()=>{for(let a of process.argv.slice(2)){
if(a.startsWith('=')){await send('Input.insertText',{text:a});continue}
if(a.startsWith('!')){let key=a.slice(1);for(let type of ['keyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:13});continue}
let dbl=a.startsWith('*');if(dbl)a=a.slice(1)
let xy=await send('Runtime.evaluate',{returnByValue:true,expression:'(()=>{let o=document.querySelector('+JSON.stringify(a)+');if(!o)return null;let r=o.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,actual:document.elementFromPoint(x,y)?.closest("[data-testid]")?.dataset}})()'})
console.log(xy);if(!xy)break
for(let i=1;i<=(dbl?2:1);i++)for(let type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,x:xy.x,y:xy.y,button:'left',clickCount:i})
await sleep(280)
}ws.close()}})()
