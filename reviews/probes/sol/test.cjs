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
 let snap=async (k)=>{let b=Buffer.from(await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.93).split(',')[1]),'base64');fs.writeFileSync(k+'.jpg',b);console.log(k,crypto.createHash('sha256').update(b).digest('hex').slice(0,16))}
 await page.screenshot({path:'home.jpg',quality:92})
 await page.mouse.move(640,350);await page.mouse.down();await page.mouse.move(800,265,{steps:3});await page.mouse.up();await page.mouse.wheel(0,-501);await page.waitForTimeout(350);await page.screenshot({path:'orbit.jpg',quality:90})
 let begin=fps=>page.evaluate(async fps=>window.videoExport.begin('tour',{fps}),fps),frame=i=>page.evaluate(async i=>window.videoExport.frame(i),i)
 console.log(await begin(3));await snap('start')
 for(let t of [0,7,12,15,20,24,26,29,33,36,38,41,44,46,48,51,52,54,59]){await frame(3*t);await snap('t'+t)}
 console.log(await begin(60));await snap('start60')
 for(let t of [24,38,51]){await frame(60*t);await snap('hi'+t)}
 await page.setViewportSize({width:3840,height:2160});await frame(3599);console.log('4K',await page.evaluate(()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2');return [c.width,c.height,g.getError(),g.isContextLost(),c.toDataURL('image/jpeg',.5).length]}))
 await page.setViewportSize({width:1280,height:720});await page.evaluate(()=>videoExport.end());await page.mouse.wheel(0,-900);await page.waitForTimeout(300);await page.screenshot({path:'after.jpg',quality:89})
 }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>check().catch(console.error).finally(()=>server.close()))
