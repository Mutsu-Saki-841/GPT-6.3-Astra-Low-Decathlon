const {chromium}=require('playwright-core'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking']});
try{
const p=await browser.newPage({viewport:{width:1366,height:768},offline:true});
p.setDefaultTimeout(15000);
let errors=[];
p.on('pageerror',e=>{console.log('error',e);errors.push(e.message)});
p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))});
let click=a=>p.locator('[data-act="'+a+'"]').click();
for(let i=0;i<3;i++){
await p.goto(pathToFileURL(path.resolve('outputs/网络安全攻防战·汐域.html')).href);
await click('map'+i);
await click('start');
await click('wave');
await p.waitForFunction(t=>document.getElementById('wave')?.textContent===t,'1/'+(14+i));
await p.waitForTimeout(600);
console.log(await p.locator('.hud').innerText());
if(!i)await p.screenshot({path:'work/battle.jpg',quality:80});
}
if(errors.length)throw Error(errors.join(', '));
console.log('Passed all maps offline');
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
