const path=require('path'),fs=require('fs'),crypto=require('crypto');
const {chromium}=require('playwright-core');
const out=(f,v)=>fs.writeFileSync(path.join(__dirname,f),v),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const b=await chromium.launch({executablePath:process.argv[2],headless:true,args:['--enable-gpu','--force-high-performance-gpu','--disable-background-networking','--mute-audio']});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}});
 const evidence={version:b.version(),errors:[],warnings:[],status:[],timeline:[],match:[],fps60:[]};
 p.on('pageerror',e=>evidence.errors.push(e.message));p.on('response',r=>evidence.status.push([new URL(r.url()).pathname,r.status()]));
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')evidence.warnings.push(m.text().slice(0,200))});
 await p.goto(process.argv[3]);await p.waitForFunction(()=>window.videoExport!==undefined);
 const start=fps=>p.evaluate(fps=>videoExport.begin(videoExport.runs[0],{fps}),fps);
 const get=async(i)=>Buffer.from(await p.evaluate(async i=>{if(i!==null)await videoExport.frame(i);return document.querySelector('canvas').toDataURL('image/jpeg',.92).split(',')[1]},i),'base64');
 evidence.browser=await p.evaluate(()=>{let c=document.querySelector('canvas'),g=c.getContext('webgl2');return {runs:videoExport.runs,size:[c.width,c.height],gpu:g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}});
 const a=await get(null);await p.waitForTimeout(450);evidence.auto=hash(a)!==hash(await get(null));
 evidence.preview=await start(3);console.log(evidence);fs.mkdirSync(path.join(__dirname,'frames'),{recursive:true});
 for(let i=0;i<evidence.preview.frames;i++){const f=await get(i);out('frames/'+i+'.jpg',f);evidence.timeline.push(hash(f));if(i%30===0)console.log(i,f.length)}
 evidence.formal=await start(60);evidence.reset=hash(await get(null))===evidence.timeline[0];
 for(const j of [0,1,17,18,36,54,57,75,99,120,129,135,147,156,162,166,175,176,184,195,202,209,210,219,239,85,0]){
   const k=hash(await get(j*20));evidence.match.push([j,k===evidence.timeline[j]])}
 for(let i of [3506,3507,3508,4199,4200,4201,4797,4798,4799,0,1,2]){
 const f=await get(i);evidence.fps60.push([i,hash(f)]);out('60-'+i+'.jpg',f)}
 await p.waitForTimeout(350);evidence.locked=hash(await get(null))===evidence.fps60.at(-1)[1];
 await p.setViewportSize({width:3840,height:2160});await p.waitForTimeout(300);await start(60);out('4k.jpg',await get(1720));
 evidence.uhd=await p.evaluate(()=>[document.querySelector('canvas').width,document.querySelector('canvas').height]);
 await p.setViewportSize({width:1920,height:1080});await start(60);await get(4798);await p.evaluate(()=>videoExport.end());await p.waitForTimeout(300);
 let r1=await get(null);out('loop.jpg',r1);await p.waitForTimeout(400);evidence.restart=hash(r1)!==hash(await get(null));
 out('tests.json',JSON.stringify(evidence,null,2));console.log({...evidence,timeline:new Set(evidence.timeline).size,fps60:undefined})
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
