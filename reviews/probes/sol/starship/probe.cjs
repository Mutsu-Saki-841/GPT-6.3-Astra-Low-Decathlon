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
say(await begin(60));
await page.evaluate(()=>{window.check={};window.pixel=()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);return a};window.diff=(a,b)=>{let n=0,l=0,m=0;for(let i=0;i<a.length;i+=4){let k=0;for(let j=0;j<3;j++)k=Math.max(k,Math.abs(a[i+j]-b[i+j]));if(k)n++;if(k>8)l++;m=Math.max(m,k)}return {changed:n,over8:l,max:m}}})
for(let t of [0,44,56,62,66,70,75,79]){
say('determinism',t,await page.evaluate(async t=>{await videoExport.begin('tour',{fps:3});await videoExport.frame(t*3);let a=pixel();await videoExport.begin('tour',{fps:60});await videoExport.frame(t*60);let b=pixel();await videoExport.frame(t*60);let c=pixel();return {cross:diff(a,b),repeat:diff(b,c)}},t))}
for(let t of [27.8,28.1,28.4,32.8,32.983,33,64.983,65,69.983,70,79.983,0]){await frame(Math.round(t*60));await pic('check'+t)}await page.setViewportSize({width:3840,height:2160});await frame(3600);await pic('4k');say('4k',await page.evaluate(()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2');return [c.width,c.height,g.getError(),g.isContextLost()]}))
await page.setViewportSize({width:1920,height:1080});await page.evaluate(()=>videoExport.end());await pic('end');await page.waitForTimeout(500);await pic('end2');say({errors})
}finally{await b.close();fs.writeFileSync('evidence/probe.json',JSON.stringify(logs,null,2))}}
server.listen(0,'127.0.0.1',()=>run().catch(console.error).finally(()=>server.close()))

