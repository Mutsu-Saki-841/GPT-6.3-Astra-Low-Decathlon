const {chromium}=require('playwright-core'),fs=require('fs');process.chdir(__dirname)
;(async()=>{let b=await chromium.connectOverCDP('http://127.0.0.1:18921');let page=b.contexts()[0].pages().find(p=>p.url().includes('/physics/'));let log=[];let say=(...a)=>{log.push(a);console.log(...a)};page.on('pageerror',e=>say('error',e.message));
for(let id of await page.evaluate(()=>videoExport.runs)){
let info=await page.evaluate(id=>videoExport.begin(id,{fps:3}),id);say(id,info)
for(let i=0;i<info.frames;i++){await page.evaluate(i=>videoExport.frame(i),i);await page.screenshot({path:'evidence/'+id+'-'+String(i).padStart(3,'0')+'.jpg',quality:88});if(i%12===0)say(id,i)}
await page.evaluate(()=>videoExport.end())}
fs.writeFileSync('evidence/export.json',JSON.stringify(log,null,2));await b.close()})().catch(console.error)
