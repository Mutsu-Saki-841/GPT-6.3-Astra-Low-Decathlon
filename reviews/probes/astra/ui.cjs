require('./harness.cjs')(async(p,shot,click)=>{
const info=async()=>console.log((await p.locator('body').innerText()).split('流量预报')[0].replace(/\n/g,' '),await p.locator('#detail').innerText());
await click('book');await click('book1');await shot('book');await click('close');
await click('demos');await click('play1');await p.waitForSelector('#sub');await p.waitForTimeout(1100);await click('home');
for(let i of [2,1,0]){
 await click('map'+i);await click('start');await p.waitForTimeout(400);await shot('map'+i);
 if(i){await click('menu');await click('home')}
}
let b=await p.locator('#card2').boundingBox();await p.mouse.move(b.x+12,b.y+20);await p.mouse.down();await p.mouse.move(444,367,{steps:10});await p.mouse.up();await info();await shot('drag');
if(await p.locator('#confirm').count()){
 await click('confirm');await p.waitForTimeout(320);await info();
 await p.mouse.click(444,364);await info();await click('up0');await info();await click('sell');await p.locator('[data-act=sell]').last().click();await p.keyboard.press('3');await p.mouse.click(444,367);await info();await p.keyboard.press('Escape');
}
})
