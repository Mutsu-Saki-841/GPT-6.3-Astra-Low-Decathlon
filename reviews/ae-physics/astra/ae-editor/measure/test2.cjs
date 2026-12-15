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
const verify=await p.evaluate(()=>window.verify());out('verify.json',JSON.stringify(verify,null,2));console.log(verify)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
