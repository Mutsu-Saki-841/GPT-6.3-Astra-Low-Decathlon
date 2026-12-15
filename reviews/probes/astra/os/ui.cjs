require('./runner.cjs')(async({p,evaljs:E,save,shot,sleep})=>{
const btn=(id,sid)=>p.locator('[data-testid="'+id+'"][data-system-id="'+sid+'"]').first();
await shot('home');let a=[];
for(let id of ['outer','inner-1','inner-2']){
 await btn('system-new',id).click();await sleep(680);a.push(await E(()=>inspect().systems.map(s=>s.id)));if(id==='outer')await shot('child')
}
await shot('layers');save('ui',{a,bench:await E(()=>bench.inspect())});
await btn('window-project','inner-3').click();await p.locator('[data-testid="project-target"][data-target-system-id="outer"]').first().click();
const proj=p.locator('article[data-source-system-id="inner-3"]');await proj.locator('[data-testid=window-maximize]').click();await shot('start');
await proj.locator('[data-c=frame]').click();await sleep(400);console.log(await E(()=>bench.inspect().then(x=>x.players)));
for(let t of [5,10,11.4,15]){let c=proj.locator('input[data-c=seek]:not([type=range])').first();await c.fill(String(t));await c.press('Enter');await sleep(350);await shot('flight'+t);console.log(await E(()=>inspect().players.at(-1)))}
await proj.locator('canvas').click();await sleep(350);console.log('pick',await proj.locator('[data-testid=player-selection]').innerText());
},'ui-profile')
