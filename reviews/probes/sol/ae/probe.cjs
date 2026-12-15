const {chromium}=require('playwright-core'),fs=require('fs');process.chdir(__dirname)
;(async()=>{let b=await chromium.connectOverCDP('http://127.0.0.1:18921'),page=b.contexts()[0].pages().find(p=>p.url().includes('/ae/'));let notes=[],say=(...a)=>{console.log(...a);notes.push(a)}
page.on('pageerror',e=>say('error',e.message));let shot=k=>page.screenshot({path:'evidence/'+k+'.jpg',quality:90})
await page.route('**/studio.js',async route=>{let r=await route.fetch();await route.fulfill({response:r,body:await r.text()+`\nwindow.audit={read:()=>({P,C,S,t,err}),snapshot,seek,select,action,create,key,val,base,put,outline,geometry,world,render,precompose,simulate,mesh,field,refresh,save,restore,reset:()=>{action('new')},setComp:c=>{C=c;P={name:'test',comps:[C]};S=[]},composition,layer};`})})
await page.reload();await page.waitForFunction(()=>!!window.audit)
await page.evaluate(()=>{const native=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){window.lastSaved=this.href;return native.call(this)}})
await page.locator('[data-a="save"]').first().click();fs.writeFileSync('evidence/original.json',await page.evaluate(()=>fetch(window.lastSaved).then(r=>r.text())));say('save-valid',JSON.parse(fs.readFileSync('evidence/original.json'))[0].comps.length)
// Change the ordinary text object through its real inspector.
let input=page.locator('[data-v="text"]');await input.fill('水');await input.dispatchEvent('change');await page.locator('[data-a="next"]').first().click();await shot('changed-text');
say('text',await page.evaluate(()=>{let {C}=audit.read();return C.layers.find(l=>l.type==='文字').v.text}));await page.locator('#propbar').click();await page.keyboard.press('Control+z');say('undo',await page.evaluate(()=>audit.read().C.layers.find(l=>l.type==='文字').v.text));await page.keyboard.press('Control+y');say('redo',await page.evaluate(()=>audit.read().C.layers.find(l=>l.type==='文字').v.text))
await page.locator('[data-a="file"]').click();await page.locator('[data-a="new"]').click();await shot('empty')
await page.locator('[data-a="create"]').first().click();await page.locator('[data-a="make:矩形"]').click();say('new-rectangle',await page.evaluate(()=>audit.read().C.layers.map(l=>l.type)))
await page.locator('[data-a="anim:pos"]').click();await page.evaluate(()=>audit.seek(2));await page.locator('[data-v="pos"][data-i="0"]').fill('800');await page.locator('[data-v="pos"][data-i="0"]').dispatchEvent('change');say('current-key',await page.evaluate(()=>audit.read().C.layers[0].keys.pos));await shot('keyframes')
await page.locator('[data-a="prop:pos"]').click();await shot('curve')
say('probes',await page.evaluate(()=>{
let A=audit,{C}=A.read(),l=C.layers[0],out={};A.put(l,'opacity',50);l.ex.opacity='linear(time,0,2,0,100)';out.expression=[A.val(l,'opacity',0),A.val(l,'opacity',1),A.val(l,'opacity',2)];l.ex.opacity='thisComp.layer("'+l.name+'").transform.opacity';out.cycle=A.val(l,'opacity',1);out.error=A.read().err;delete l.ex.opacity;
let pos=JSON.parse(JSON.stringify(l.keys.pos));A.put(l,'pos',[700,300,0],1);out.keys=l.keys.pos;out.baseUnchanged=JSON.stringify(pos[0])===JSON.stringify(l.keys.pos[0]);l.ex.pos='wiggle(2,20)';out.wiggle=[A.val(l,'pos',1.2),A.val(l,'pos',1.2)];delete l.ex.pos;
let shape=A.create('椭圆'),a=A.outline(shape,0,C);shape.v.size=[100,60];let z=A.outline(shape,0,C);out.geometry=[a.flat().length,z.flat().length,Math.max(...z[0].map(p=>p[0]))];
return out}))
await page.screenshot({path:'evidence/probe-ui.jpg',quality:90});fs.writeFileSync('evidence/test.json',JSON.stringify(notes,null,2));await b.close()})().catch(e=>{console.error(e);process.exit(1)})


