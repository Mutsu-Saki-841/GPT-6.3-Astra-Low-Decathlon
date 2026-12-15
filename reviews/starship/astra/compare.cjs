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

const data=await p.evaluate(async()=>{
const e=window.videoExport,c=document.querySelector('canvas'),gl=c.getContext('webgl2'),w=c.width,h=c.height;
const snap=()=>{let a=new Uint8Array(4*w*h);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a);return a};
const pair=(x,y)=>{let n=0,over=0,mx=0,sum=0;for(let i=0;i<x.length;i+=4){
let r=Math.abs(x[i]-y[i]),g=Math.abs(x[i+1]-y[i+1]),b=Math.abs(x[i+2]-y[i+2]),v=Math.max(r,g,b);mx=Math.max(mx,v);n+=v>0;over+=v>8;sum+=r+g+b}
return {changed:n,over8:over,max:mx,mae:sum/(w*h*3)}};
let run=e.runs[0],list=[0,1,4,9,18,35,52,62,88,101,134,156,166,178,191,195,202,209,210,219,231,239],s=[],d={w,h};
await e.begin(run,{fps:3});
for(let j=0;j<240;j++){await e.frame(j);if(list.includes(j))s.push(snap())}
await e.begin(run,{fps:60});d.reset=pair(s[0],snap());d.cross=[];
for(let [k,j] of list.entries()){await e.frame(j*20);let a=snap();d.cross.push({frame3:j,frame60:j*20,...pair(s[k],a)})}
d.repeat=[];for(let j of [0,202,209,219,239]){await e.frame(j*20);let a=snap();await e.frame(3741);await e.frame(j*20);d.repeat.push({frame3:j,...pair(a,snap())})}
let prev;d.seam=[];for(let j of [4797,4798,4799,0,1,2]){await e.frame(j);let a=snap();if(prev)d.seam.push({to:j,...pair(prev,a)});prev=a}
e.end();return d});out('pixels.json',JSON.stringify(data,null,2));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

