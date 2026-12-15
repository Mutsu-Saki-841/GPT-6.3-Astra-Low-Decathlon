require('./runner.cjs')(async({p,evaljs:E,save,sleep,shot})=>{
let result={};let tabs=()=>E(()=>inspect().browsers.map(({url,title,loadState})=>[url,title,loadState]));let first=async()=>E(()=>document.querySelector('webview')?.getTitle());
await p.locator('[data-testid=pin-browser]').click();await p.waitForSelector('webview');await sleep(3500);result.bili=await tabs();
let jump=async url=>{let a=p.locator('input[data-c=url]');await a.fill(url);await a.press('Enter');await sleep(3000);return await tabs()};
result.external=await jump('https://example.com/');result.real=await first();await shot('web');
if(result.real==='Example Domain'){let rect=await E(()=>document.querySelector('webview').executeJavaScript('(()=>{let r=document.querySelector("a").getBoundingClientRect();return [r.left+3,r.top+4]})()'));let b=await p.locator('webview').boundingBox();await p.mouse.click(b.x+rect[0],b.y+rect[1]);await sleep(3300);result.link=await tabs();await p.locator('[data-c=back]').click();await sleep(1600);result.back=await tabs()}
await p.locator('[data-c=newTab]').click();await sleep(800);result.views=await p.locator('webview').count();
result.failure=await jump('http://127.0.0.1:1/');await p.locator('[data-c=closeTab]').last().click();await sleep(600);result.after=await p.locator('webview').count();
await p.locator('article[data-app-id=browser] [data-c=close]').click();await sleep(500);result.closed=await p.locator('webview').count();save('browser',result)
},'browser-profile')
