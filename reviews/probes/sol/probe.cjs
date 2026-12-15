const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),crypto=require('crypto')
process.chdir(__dirname)
const server=http.createServer((req,res)=>{
 const file=req.url.slice(1)
 if(!/^(index\.html|main\.js|lib\/[\w.]+\.js)$/.test(file)){res.writeHead(204);res.end();return}
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':'text/html;charset=utf-8')
 res.end(fs.readFileSync('test/'+file))
})
async function check(){
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 try{
 let page=await browser.newPage({viewport:{width:1280,height:720}})
 page.on('console',m=>console.log(m.type(),m.text().slice(0,350))); page.on('pageerror',e=>console.log('error',e.message))
 await page.goto('http://127.0.0.1:'+server.address().port+'/index.html')
 await page.waitForFunction(()=>window.videoExport!=null,null,{timeout:25000})
 console.log(await page.evaluate(()=>{let c=document.querySelector('canvas').getContext('webgl2');return [navigator.userAgent,c.getParameter(c.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),window.videoExport.runs]}))
 await page.route('**/main.js',async route=>{let r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.debug={cam,draw,ctrl,head,fish,cat,boats,gulls,V,read:()=>[live,zoomTime,head.rotation.y]}'})})
 await page.reload()
 await page.waitForFunction(()=>window.debug!=null)
 let read=()=>page.evaluate(()=>debug.read())
 console.log('before',await read())
 await page.mouse.move(60,45);await page.mouse.wheel(0,-90);await page.waitForFunction(()=>debug.read()[2]<-.62);console.log('far zoom',await read())
 await page.evaluate(()=>videoExport.begin('tour',{fps:60}))
 for(let [k,x,y,z,a,b,c,t] of [['side',-5.03,1.89,-1.78,-3.65,1.62,-1.79,1],['port',-3.35,1.86,-.18,-3.61,1.64,-1.83,1],['rainbow',15,12,26,1,1.6,2,14],['collision',14,2.4,8,10.8,.2,5.7,49.53],['hide',-4.9,1.9,12,-6.42,1.45,9.43,2],['dark',15,12,26,1,1.6,2,35.4]]){
 await page.evaluate(([x,y,z,a,b,c,t])=>{let {cam,draw}=debug;cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.updateMatrixWorld();draw(t)},[x,y,z,a,b,c,t])
 await page.screenshot({path:k+'.jpg',quality:91})
 }
 
}finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>check().catch(console.error).finally(()=>server.close()))

