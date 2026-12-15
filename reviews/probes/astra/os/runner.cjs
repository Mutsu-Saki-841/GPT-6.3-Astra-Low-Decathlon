const {chromium}=require('playwright-core'),fs=require('fs'),cp=require('child_process'),path=require('path'),net=require('net');
const sleep=t=>new Promise(r=>setTimeout(r,t));
module.exports=async function run(task,profile='profile'){
 let sock=net.createServer();await new Promise(r=>sock.listen(0,'127.0.0.1',r));const port=sock.address().port;await new Promise(r=>sock.close(r));
 const data=path.resolve(profile),url='http://127.0.0.1:'+port;
 let proc=cp.spawn('cmd.exe',['/d','/c','npm.cmd','start','--','--data-dir',data,'--width','1440','--height','900','--remote-debugging-port='+port],{windowsHide:true,cwd:path.resolve('app'),stdio:['ignore','pipe','pipe']});
 let file=fs.createWriteStream(profile+'.log',{flags:'a'});proc.stderr.pipe(file,{end:false});proc.stdout.pipe(file,{end:false});
 let b,p;
 try{
 for(let t=0;t<180;t++){if(proc.exitCode!=null)throw Error('Exited '+proc.exitCode);let ls=await fetch(url+'/json/list').then(r=>r.json()).catch(()=>[]);if(ls.some(x=>x.title==='Nested OS'))break;await sleep(200)}
 b=await chromium.connectOverCDP(url);p=b.contexts()[0].pages().find(x=>x.url().endsWith('/index.html'));p.setDefaultTimeout(12000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message.slice(0,200)));
 await p.waitForFunction(()=>window.bench?.version===1);await p.evaluate(()=>bench.ready());
 const evaljs=(fn,arg)=>p.evaluate(fn,arg),shot=async name=>{await sleep(300);await p.screenshot({path:name+'.jpg',quality:85,timeout:20000})};
 const save=(name,o)=>{fs.writeFileSync(name+'.json',JSON.stringify(o,null,2));console.log(name,JSON.stringify(o).slice(0,3500))};
 await task({p,evaljs,save,shot,sleep,url});
 }finally{if(p)await p.close().catch(()=>{});if(b)await b.close().catch(()=>{});for(let i=0;i<28&&proc.exitCode===null;i++)await sleep(100);if(proc.exitCode===null){proc.unref();proc.stderr.destroy();proc.stdout.destroy()}file.end()}
}
