require('./harness.cjs')(async(p,shot,click)=>{
await shot('menu');
let logs=[];
for(let id of await p.evaluate(()=>window.videoExport.runs)){
 let fps=2;
 let {frames}=await p.evaluate(({id,fps})=>videoExport.begin(id,{fps}),{id,fps});
 for(let i=0;i<frames;i++){
 let snap=await p.evaluate(async i=>{await videoExport.frame(i);return ['sub','wave','cpu','hull','int','to0','to1','to2','progress','detail'].map(id=>id==='progress'?document.getElementById(id)?.style.width:document.getElementById(id)?.innerText)},i);
 logs.push({id,i,snap});
 if([0,5,8,10,12,15,18,23,29,35].includes(i))await shot(id+'-'+i);
 }
 console.log(id,frames,logs.at(-1));fsave();
 await p.evaluate(()=>videoExport.end());await p.waitForSelector('[data-act=start]');
}
await p.setViewportSize({width:3840,height:2160});await p.evaluate(async()=>{await videoExport.begin('demo-3',{fps:30});await videoExport.frame(0)});console.log(await p.evaluate(()=>[field.width,field.height,document.getElementById('sub').innerText]));await p.evaluate(()=>videoExport.end());await click('start');await p.waitForSelector('[data-act=wave]');console.log('restored');
function fsave(){require('fs').writeFileSync('frames.json',JSON.stringify(logs))}
})
