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
let r=await p.evaluate(()=>window.checks());
for(let [k,v] of Object.entries(r.projects)){out(k+'.json',v)}
delete r.projects;
for(let [k,v] of Object.entries(r.images))out(k+'.png',Buffer.from(v.split(',')[1],'base64'));
delete r.images;out('facts.json',JSON.stringify(r,null,2));console.log(r);
await p.goto(process.argv[4]);await p.waitForFunction(()=>window.videoExport!==undefined);evidence.real={};
for(const k of ['pre','particles','hole','focus','shadow','plain']){
  await p.locator('#file').setInputFiles(path.join(__dirname,k+'.json'));
  await p.waitForTimeout(230);
  let raw=async()=>Buffer.from((await p.evaluate(()=>document.querySelector('#stage').toDataURL('image/png'))).split(',')[1],'base64');
  let x=await raw();out('ui-'+k+'.png',x);evidence.real[k]=hash(x);
  if(k==='pre'){await p.keyboard.press('Control+Shift+c');await p.waitForTimeout(230);let y=await raw();out('ui-preafter.png',y);evidence.real.preafter=hash(y)}
}
out('chrome.json',JSON.stringify(evidence,null,2));console.log(evidence.real,evidence.errors)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
