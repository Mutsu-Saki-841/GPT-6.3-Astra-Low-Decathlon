require('./runner.cjs')(async({p,evaljs:E,save,shot,sleep})=>{
const r={};
r.setup=await E(()=>{
 let a=newChild(root),b=newChild(a),w1=openApp(root,'files','/Documents'),w2=openApp(b,'files','/Documents');
 call(root,'write','/Documents/Alpha.txt','A');call(b,'write','/Documents/Beta.txt','B');
 for(let [s,w,mode] of [[root,w1,'left'],[root,root.ws.find(w=>w.target),'right'],[a,a.ws.find(w=>w.target),'max'],[b,w2,'max']])send(s,{wid:w.id,cmd:'move',arg:{mode}});
 for(let i=0;i<10;i++)run(root,root.budget,1000/30);paint();return [a.id,b.id]});
let el=(sid,name)=>p.locator('[data-testid=files-item][data-system-id="'+sid+'"][data-a="/Documents/'+name+'.txt"]');
async function drag(id,name,target){
let a=await el(id,name).boundingBox(),b=await p.locator('[data-testid=files-list][data-system-id="'+target+'"]').boundingBox();
await p.mouse.move(a.x+12,a.y+12);await p.mouse.down();await p.mouse.move(b.x+50,b.y+b.height-50,{steps:6});await p.mouse.up();await sleep(550)}
await drag('outer','Alpha','inner-2');await drag('inner-2','Beta','outer');await shot('files');
r.transfers=await E(()=>{let a=find('inner-2');call(root,'write','/Documents/Alpha.txt','new');return [root.fs['/Documents/Beta.txt'],a.fs['/Documents/Alpha.txt']]});
await drag('outer','Alpha','inner-2');r.dialog=await E(()=>find('inner-2').dialog?.text);await p.keyboard.press('Escape');await sleep(300);
r.modules=await E(()=>{
 let sim=(n=2)=>{while(n--)run(root,root.budget,1000/30)},w=root.ws.find(w=>w.appId=='files'),m=(w,cmd,arg,value)=>{send(root,{wid:w.id,cmd,arg,value});sim()};
 m(w,'item','/Documents/Beta.txt');m(w,'trash');let trash=root.fs['/Trash/Beta.txt'];m(w,'nav','/Trash');m(w,'item','/Trash/Beta.txt');m(w,'recover');let recovered=root.fs['/Documents/Beta.txt'];
 let u=openApp(root,'widgets');sim();m(u,'note','','评分测试');m(u,'seconds','',.1);m(u,'timer');let s=openApp(root,'settings');m(s,'name','','评测桌面');m(s,'accent','','#8055d2');return {trash,recovered,note:root.note,name:root.name}});
await sleep(1100);r.alert=await E(()=>root.notes.slice(0,4));await p.reload();await p.waitForFunction(()=>window.bench?.version);r.persist=await E(()=>[root.note,root.name,root.accent]);
save('desktop',r);
let web={};await p.locator('[data-testid=pin-browser]').click();await p.waitForSelector('webview');await sleep(1300);
let address=p.locator('input[data-c=url]');await address.fill('https://example.com');await address.press('Enter');await sleep(3500);
web.from=await E(()=>inspect().browsers[0]);web.target=await E(()=>document.querySelector('webview').executeJavaScript('document.querySelector("a")?.href'));
await E(()=>document.querySelector('webview').executeJavaScript('document.querySelector("a")?.click()').catch(()=>{}));await sleep(5500);web.to=await E(()=>inspect().browsers[0]);await p.locator('[data-c=back]').click();await sleep(1900);web.back=await E(()=>inspect().browsers[0]);
await p.locator('[data-testid=pin-files]').click();await sleep(500);web.hit=await E(()=>document.elementFromPoint(innerWidth/2,innerHeight/2).closest('article').dataset.appId);await shot('overlay');save('webcheck',web)
},'desk-profile')
