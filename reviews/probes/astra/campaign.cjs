require('./harness.cjs')(async(p,shot,click)=>{
 const fs=require('fs');await p.route('**/game.js',async route=>{await route.fulfill({contentType:'text/javascript',body:fs.readFileSync('verify/game.js','utf8')+'\n;window.campaign=('+campaign.toString()+');'})});await p.reload();await p.waitForFunction(()=>window.campaign);let runs=[];
 for(let i=0;i<3;i++){
 const log=await p.evaluate(i=>campaign(i),i);console.log(JSON.stringify(log));runs.push(log);await p.waitForTimeout(400);await shot('campaign'+i);fs.writeFileSync('campaign.json',JSON.stringify(runs,null,2))
 }
 function campaign(i){
 init(i);let log=[],placements=[],count=0;
 for(let w=1;w<=14+i&&!done;w++){
 while(cpu>=100){
 let k=count%4===1?4:3;
 let candidates=[];
 for(let c of tiles.filter(c=>can(c,k)))for(let d=0;d<(k===3?4:1);d++){
 let t={x:c.x,z:c.z,k,d,r:ranges[k]};
 let strength=paths.map(l=>l.reduce((s,a)=>s+(valid(t,a)?1/(1+towers.filter(u=>valid(u,a)).length):0),0)).reduce((a,b)=>a+b,0);
 candidates.push({c,d,strength})}
 let best=candidates.sort((a,b)=>b.strength-a.strength)[0];if(!best||!best.strength)break;
 let {c,d}=best;pick(k);dir=d;inspect(c);confirm();if(!c.t)throw new Error('placement failed');placements.push([w,c.x,c.z,k,d]);count++;
 }
 if(cpu>=55&&int>=2){let a=towers.find(t=>t.k===3&&t.lv===1);if(a){select(a);action('up2');clear()}}
 startWave();let j=0;for(;j<60*150&&active&&!done;j++){tick(1/60);if(j%60===0)animate()}
 log.push([wave,hull,Math.floor(cpu),int,kills,loss,towers.length]);
 if(active&&!done)break;
 }
 render();return {map:g[0],log,placements,result:modal.innerText}
 }
})
