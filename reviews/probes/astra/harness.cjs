const fs=require('fs'),path=require('path'),http=require('http'),{chromium}=require('playwright-core');
process.chdir(__dirname);
module.exports=async fn=>{
 const server=http.createServer((req,res)=>{let f=req.url.slice(1);if(!['index.html','game.js','three.core.js','three.module.js','style.css'].includes(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',(f.endsWith('.js')?'text/javascript':f.endsWith('css')?'text/css':'text/html')+'; charset=utf-8');res.end(fs.readFileSync('verify/'+f))});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});console.log(browser.version());
 const p=await browser.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(20000);p.on('pageerror',e=>console.log('ERROR',e));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))});
 await p.goto('http://127.0.0.1:'+server.address().port+'/index.html');await p.waitForSelector('[data-act=start]');
 const shot=async name=>p.screenshot({path:name+'.jpg',quality:88,timeout:30000});
 await fn(p,shot,a=>p.locator('[data-act="'+a+'"]').click());
 }finally{await browser?.close();server.close()}
}
