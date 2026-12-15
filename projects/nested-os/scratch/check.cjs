(async()=>{let tabs=await(await fetch('http://127.0.0.1:18737/json')).json(),ws=new WebSocket(tabs.find(t=>t.url.endsWith('index.html')).webSocketDebuggerUrl)
ws.onopen=()=>ws.send(JSON.stringify({id:1,method:process.argv[2]=='reload'?'Page.reload':'Runtime.evaluate',params:{ignoreCache:true,expression:process.argv[2]||'bench.inspect()',returnByValue:true,awaitPromise:true}}))
ws.onmessage=e=>{let r=JSON.parse(e.data);if(r.id==1){console.log(JSON.stringify(r.result.result));if(process.argv[3])ws.send(JSON.stringify({id:2,method:'Page.captureScreenshot',params:{format:'jpeg',quality:75}}));else ws.close()}else if(r.id==2){require('fs').writeFileSync('scratch/shot.jpg',Buffer.from(r.result.data,'base64'));ws.close()}}
})()

