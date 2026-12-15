const path=require('path'),fs=require('fs'),crypto=require('crypto'),{pathToFileURL}=require('url');
const {chromium}=require('playwright-core');
const [exe,url,key,action]=process.argv.slice(2),d=path.join(__dirname,key),ae=key==='ae-editor',file=f=>path.join(d,f),out=(f,v)=>fs.writeFileSync(file(f),typeof v==='object'?JSON.stringify(v,null,2):v),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-gpu','--force-high-performance-gpu','--disable-background-networking','--mute-audio']});
try{
const p=await b.newPage({viewport:{width:1920,height:1080},acceptDownloads:true});p.setDefaultTimeout(12000);
const log={version:b.version(),errors:[],warnings:[],status:[],runs:[]};const save=()=>out(action+'.json',log)
p.on('pageerror',e=>{log.errors.push(e.message);save()});p.on('response',r=>log.status.push([new URL(r.url()).pathname,r.status()]));
p.on('console',m=>{if(['error','warning'].includes(m.type())&&log.warnings.length<12)log.warnings.push(m.text().slice(0,220))});
const shot=async(f,clip)=>hash(await p.screenshot({type:'jpeg',quality:92,path:file(f+'.jpg'),clip,timeout:30000}));
const start=(run,fps)=>p.evaluate(([r,fps])=>videoExport.begin(r,{fps}),[run,fps]),frame=i=>p.evaluate(i=>videoExport.frame(i),i),end=()=>p.evaluate(()=>videoExport.end()),wait=ms=>p.waitForTimeout(ms)
const helper={b,p,log,save,file,out,shot,start,frame,end,wait,hash,url,path,fs,pathToFileURL};
if(action==='sheets'||action==='verify')return await require('./'+action+'.cjs')(helper)
await p.goto(url);await p.waitForFunction(()=>!!window.videoExport,null,{timeout:40000});
log.ids=await p.evaluate(()=>videoExport.runs);save();
if(action!=='preview')return await require('./'+action+'.cjs')(helper)
fs.mkdirSync(file('frames'),{recursive:true});await shot('initial');
log.gpu=await p.evaluate(()=>{let g=document.querySelector('canvas').getContext('webgl2');return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
const fps=ae?3:5;
for(const id of log.ids){
let {frames}=await start(id,fps);let o={id,frames,fps,samples:[]};log.runs.push(o);save();
for(let i=0;i<frames;i++){
await frame(i);if(i===1) o.clock=await p.evaluate(()=>document.querySelector('#clock,#time')?.textContent);let pic='frames/'+id+'-'+i;o.samples.push([pic,await shot(pic)]);if(i%10===0)save();
}save();await end();
}
await shot('restored');
for(const o of log.runs){
const n=ae?60:10;o.other=await start(o.id,n);o.other.fps=n;o.tests=[];
const checks=ae?[0,12,24,25,30,44]:[0,Math.floor(o.frames/2),o.frames-1];
for(let i=0;i<o.other.frames;i++){
 if(ae&&!checks.includes(i*fps/n))continue;
 await frame(i);if(checks.includes(i*fps/n)){const j=i*fps/n,h=await shot('extra-'+o.id+'-'+i);o.tests.push([j,i,h===o.samples[j][1]])}
}
await end();save()
}
await p.setViewportSize({width:3840,height:2160});await start(log.ids[0],60);await frame(0);await shot('4k');log.uhd=await p.evaluate(()=>[...document.querySelectorAll('canvas')].map(c=>[c.width,c.height]));await end();save()
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})

