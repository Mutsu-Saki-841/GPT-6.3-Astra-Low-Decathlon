require('./harness.cjs')(async(p,shot,click)=>{
 const fs=require('fs');await p.route('**/game.js',async route=>{await route.fulfill({contentType:'text/javascript',body:fs.readFileSync('verify/game.js','utf8')+'\n;window.lab=('+lab.toString()+');'})});await p.reload();await p.waitForFunction(()=>window.lab);await click('book');await click('book1');await p.waitForTimeout(480);await shot('manual');
 for(let i=0;i<3;i++){console.log(await p.evaluate(i=>lab(i),i));await shot('lab'+i)}
 function lab(i){
 init(i);const run=n=>{for(let j=0;j<n;j++)tick(1/60)};let a=[];let opt=(k,c)=>{pick(k);inspect(c);confirm()};
 if(i===0){
 opt(2,nodes[0]);opt(6,nodes[1+1]);let b=spawn(6,0);active=true;run(126);a.push(nodes.map(c=>c.t?.h));hit(b,800);run(135);a.push([b.stage,enemies.filter(e=>e.k===0).length]);}
 if(i===1){let b=spawn(7,0);active=true;run(135);a.push([roads.filter(c=>c.lock>clock).map(c=>c.id),paths.map(l=>l.at(-1).label)]);hit(b,910);run(1);a.push([b.stage]);}
 if(i===2){
 init(2);opt(1,tile(3,3));let lure=tile(3,3).t;select(lure);action('up1');let e=spawn(0,1,tile(3,2));active=true;run(6);skill(lure);a.push([lure.lv,lure.r,e.lure===lure,e.freeze-clock]);run(100);a.push([e.x,e.z]);clear();
 init(2);opt(0,tile(3,3));let wall=tile(3,3).t;for(let j=0;j<4;j++)spawn(0,1,tile(3,3));active=true;run(65);a.push([wall.h,enemies.map(e=>!!e.block)]);select(wall);action('up0');run(2);a.push(wall.used);
 init(2);opt(6,nodes[1]);run(970);a.push([nodes[1].t.until-clock,!!nodes[1].t]);}
 render();return a}
})
