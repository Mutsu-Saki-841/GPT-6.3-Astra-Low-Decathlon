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
let ctrl=[];await click('sound');await click('go');await p.waitForTimeout(600);await click('play');ctrl.push(await read());await p.waitForTimeout(200);ctrl.push(await read());await click('slow');await click('play');await p.waitForTimeout(420);await click('play');ctrl.push(await read());await shot('paused');await click('slow');await click('reset');ctrl.push(await read());save('controls',ctrl);
const setup=async (kind,pars)=>p.evaluate(async({kind,pars})=>{
const tap=id=>document.getElementById(id).click();tap('reset');await observe.ready();
if(kind<3)document.querySelectorAll('#modes button')[kind].click();await observe.ready();
for(let [id,value] of Object.entries(pars)){let el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('input'));await observe.ready()}
window.notes=[];tap('go');await observe.ready();if(!observe.read().paused)tap('play')
},{kind,pars});
const at=async t=>p.evaluate(async t=>{await observe.at(t);return observe.read()},t);
for(const [name,kind,pars] of [['normal',0,{}],['soft',0,{stiff:.2,tough:3}],['hard',0,{stiff:1.8,tough:3}],['light',0,{stiff:.65,mass:1}],['heavy',0,{mass:5}],['crack',0,{tough:.4}],['multi',2,{mass:2.7,tough:1}],['offset',1,{tough:1.85}]]){
await setup(kind,pars);let samples=[];for(let i=0;i<=20;i++){
samples.push(await at(i<15?.45+.05*i:[1.25,1.4,1.65,1.8,2,2.5][i-15]));
if(i===5||i===19&&['multi','offset'].includes(name))await shot(name+i)}
save(name,{samples,notes:await p.evaluate(()=>notes)});console.log(name,samples.at(-1).g.length)}
await click('w');
for(let [name,pars] of [['tank',{}],['inverted',{d0:1.8,d2:.35,amp:.2}],['high',{d0:.45,d2:1.75,amp:1.8,freq:.85}]]){
await setup(3,pars);let samples=[];
for(let t of [0,.55,.8,1.2,2,3]){samples.push(await at(t));if(t===3||t===.55)await shot(name+t)}
save(name,{samples,notes:await p.evaluate(()=>notes)});console.log(name,'entered');
const toggle=()=>p.evaluate(()=>{document.querySelector('#wave').click();document.querySelector('#play').click()});await toggle();
for(let i=1;i<=16;i++){samples.push(await at(3+i*.25));if(i===11||i===16)await shot(name+'wave'+i)}await toggle();for(let t of [7.5,8,9])samples.push(await at(t));
save(name,{samples,notes:await p.evaluate(()=>notes)});console.log(name,'wave complete');
if(name==='tank'){await click('sound');await click('go');await click('play');await at(10);save('second',{sample:await read(),notes:await p.evaluate(()=>notes)});await click('sound')}
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
