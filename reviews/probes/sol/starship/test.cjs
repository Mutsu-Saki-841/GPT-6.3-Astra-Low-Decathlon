const {chromium}=require('playwright-core'),fs=require('fs'),http=require('http'),crypto=require('crypto')
process.chdir(__dirname)
const logs=[], say=(...s)=>{console.log(...s);logs.push(s)}
const server=http.createServer((req,res)=>{const f=req.url.slice(1);if(!/^(index\.html|film\.js|three\.(core|module)\.js)$/.test(f)){res.writeHead(204);res.end();return}res.setHeader('Content-Type',f.endsWith('.js')?'text/javascript':'text/html;charset=utf-8');res.end(fs.readFileSync('submission/'+f))})
async function run(){let b=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});try{
let page=await b.newPage({viewport:{width:1920,height:1080}}),errors=[]
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());say('console',m.text())}});page.on('pageerror',e=>{errors.push(e.message);say('error',e.message)})
await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');await page.waitForFunction(()=>!!window.videoExport)
say(await page.evaluate(()=>{const g=document.querySelector('canvas').getContext('webgl2');return [navigator.userAgent,g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),videoExport.runs]}))
let pic=async k=>page.screenshot({path:'evidence/'+k+'.jpg',quality:90})
await pic('live');await page.waitForTimeout(700);await pic('live2')
const begin=fps=>page.evaluate(fps=>videoExport.begin('tour',{fps}),fps),frame=i=>page.evaluate(i=>videoExport.frame(i),i)
say(await begin(3));let hashes={}
for(let i=0;i<240;i++){await frame(i);let data=await pic('f'+String(i).padStart(3,'0'));if(i%3===0)hashes[i/3]=crypto.createHash('sha256').update(data).digest('hex');if(i%30===0)say('preview',i)}
say(await begin(60));for(let t of [0,6,12,19,25,33,40,44,48,52,56,62,66,70,75,79]){await frame(t*60);let data=await pic('hi'+t);say('fpscompare',t,hashes[t]===crypto.createHash('sha256').update(data).digest('hex'))}
for(let t of [5.983,11.983,18.983,24.983,32.983,39.983,48.983,53.983,58.433,64.983,69.983,79.983]){await frame(Math.round(t*60));await pic('edge'+t)}
await page.setViewportSize({width:3840,height:2160});await frame(3600);await pic('4k');say('4k',await page.evaluate(()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2');return [c.width,c.height,g.getError(),g.isContextLost()]}))
await page.setViewportSize({width:1920,height:1080});await page.evaluate(()=>videoExport.end());await pic('end');await page.waitForTimeout(500);await pic('end2');say({errors})
}finally{await b.close();fs.writeFileSync('evidence/test.json',JSON.stringify(logs,null,2))}}
server.listen(0,'127.0.0.1',()=>run().catch(console.error).finally(()=>server.close()))
