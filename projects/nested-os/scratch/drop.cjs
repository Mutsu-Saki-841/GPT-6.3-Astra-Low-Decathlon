(async()=>{let tabs=await(await fetch('http://127.0.0.1:18737/json')).json(),ws=new WebSocket(tabs.find(t=>t.url.endsWith('index.html')).webSocketDebuggerUrl)
let id=0,send=(method,params)=>new Promise(resolve=>{ws.onmessage=e=>{let r=JSON.parse(e.data);if(r.id==id)resolve(r.result?.result?.value)};ws.send(JSON.stringify({id:++id,method,params}))})
let sleep=t=>new Promise(r=>setTimeout(r,t))
ws.onopen=async()=>{for(let [type,x,y] of [["mousePressed",300,152],["mouseMoved",520,200],["mouseMoved",1120,420],["mouseReleased",1120,420]]){await send("Input.dispatchMouseEvent",{type,x,y,button:"left",buttons:type=="mouseReleased"?0:1,clickCount:1});await sleep(90)}ws.close()}})()
