require('./harness.cjs')(async(p,shot,click)=>{
 const fs=require('fs');
 await p.route('**/game.js',async route=>{let js=fs.readFileSync('verify/game.js','utf8');await route.fulfill({contentType:'text/javascript',body:js+'\n;window.audit=('+audit.toString()+');'})});await p.reload();await p.waitForFunction(()=>window.audit);
 const r=await p.evaluate(()=>audit());console.log(JSON.stringify(r));fs.writeFileSync('probe.json',JSON.stringify(r,null,2));await shot('lose');
 function audit(){
 let data={maps:[],demos:[],bugs:[]};
 const step=n=>{for(let j=0;j<n;j++)tick(1/60)},doit=(c,k)=>{pick(k);inspect(c);confirm()},repr=arr=>arr.map(l=>l.map(a=>a.id).join('/'));
 for(let i=0;i<3;i++){
 init(i);let original=repr(paths),a={map:g[0],base:paths.map(l=>l.at(-1).label),nodes:[],combos:[],waves:[]};
 for(let j=0;j<nodes.length;j++){
 init(i);let c=nodes[j];pick(2);inspect(c);let prev=repr(preview.lines);confirm();
 a.nodes.push([c.title,starts.filter((s,k)=>original[k]!==repr(paths)[k]).map(s=>s.label).join(''),paths.map(l=>l.at(-1).label).join(''),String(prev)===String(repr(paths))]);
 }
 init(i);for(let j=1;j<1<<nodes.length;j++){let block=nodes.filter((c,k)=>(1<<k)&j),test=check({block});if(test.bad)a.combos.push([block.map(c=>c.title),test.bad.title])}
 for(let w=1;w<=14+i;w++){let q=forecast(w);a.waves.push(starts.map((s,k)=>q.filter(b=>b.i===k).length).join(',')+':'+[...new Set(q.map(b=>b.k))].join(''))}
 for(let c of nodes){pick(2);inspect(c);if(preview.bad){let old=[cpu,int];confirm();a.block=[c.title,old,[cpu,int],!!c.t];break}else confirm()}
 clear();data.maps.push(a);
 init(i,false,true);let log=[],last='',seen=new Set,turn=false,front;
 for(let t=0;t<1080;t++){
 step(1);let st=[paths.map(l=>l.at(-1).label).join(''),nodes.map(c=>Number(!!c.t)).join(''),roads.filter(c=>c.lock>clock).length,roads.filter(c=>c.slow>clock).length,towers.filter(c=>c.shield>0).length,scriptStep];
 if(i===0&&clock>5.8&&clock<6.8){for(let e of enemies)if(e.x===2&&e.z>1&&e.z<4&&e.angle===Math.PI)turn=true}
 if(String(st)!==last){log.push([+clock.toFixed(2),...st,kills,loss,hull]);last=String(st)}
 if(t===433||t===435)log.push([clock,towers.map(c=>[c.k,c.crypt>clock,c.shield])])
 if(t%60===0)animate();
 }
 data.demos.push({log,kills,loss,hull,turn,damage:towers.map(t=>[t.k,t.max-t.h])});
 }
 init(0);doit(nodes[0],6);step(16*60);data.bugs.push(['inactive after 16s',!!nodes[0].t,nodes[0].t?.until-clock]);startWave();step(1);data.bugs.push(['active after 16s',!!nodes[0].t]);
 init(0);let q=spawn(8,0,tile(4,3));enemyTick(q,1/60);data.bugs.push(['cloaked on legacy link',q.hidden,q.stage]);
 init(0);doit(nodes[0],2);let t=nodes[0].t;hit(t,300);t.crypt=10;doit(t.c,8);data.restore=[t.h,t.crypt,cpu,int];
 init(0);while(!done&&wave<14){startWave();for(let j=0;j<60*90&&active&&!done;j++){step(1);if(j%60===0)animate()}if(active&&!done)break}render();data.lose=modal.innerText;
 return data;
 }
})
