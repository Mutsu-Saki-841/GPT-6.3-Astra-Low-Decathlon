const path=require('path'),fs=require('fs');
const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({executablePath:process.argv[2],headless:true,args:['--enable-gpu','--force-high-performance-gpu','--disable-background-networking','--mute-audio']});
try{
const p=await b.newPage({viewport:{width:1366,height:768}});
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())});
await p.addInitScript(()=>{
window.notes=[];
for(let type of [OscillatorNode,AudioBufferSourceNode]){
const o=type.prototype.start;type.prototype.start=function(...a){window.notes.push([this.frequency?.value??'noise',this.buffer?.duration,document.querySelector('#clock')?.textContent]);return o.apply(this,a)}}});
await p.goto(process.argv[3]);await p.waitForFunction(()=>window.observe);
const save=(n,v)=>fs.writeFileSync(n+'.json',JSON.stringify(v,null,1)),shot=async n=>p.screenshot({type:'jpeg',quality:90,path:n+'.jpg'}),read=()=>p.evaluate(()=>observe.read()),click=async s=>{await p.click('#'+s);await p.evaluate(()=>observe.ready())};
const setup=async (kind,pars)=>p.evaluate(async({kind,pars})=>{
const tap=id=>document.getElementById(id).click();tap('reset');await observe.ready();
if(kind<3)document.querySelectorAll('#modes button')[kind].click();await observe.ready();
for(let [id,value] of Object.entries(pars)){let el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('input'));await observe.ready()}
window.notes=[];tap('go');await observe.ready();if(!observe.read().paused)tap('play')
},{kind,pars});
const at=async t=>p.evaluate(async t=>{await observe.at(t);return observe.read()},t);
await click("w");
for(const [name,n] of [['bulk',4],['zero',0]]){
let samples=[];await click('reset');
for(let i=0;i<4;i++){
if(i<n)await p.evaluate(async()=>{document.querySelector('#go').click();await observe.ready();if(!observe.read().paused)document.querySelector('#play').click()})
samples.push(await at((i+1)*.8))}
for(let t of [4,5,6,7])samples.push(await at(t));
save(name,{samples});await shot(name);console.log(name,samples.map(s=>[s.balls.length,s.topAvg,s.meanY]))
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
