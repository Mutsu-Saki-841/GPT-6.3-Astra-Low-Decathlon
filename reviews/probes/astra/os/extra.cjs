require('./runner.cjs')(async({p,evaljs:E,save,shot,sleep})=>{
let r=await E(()=>{
const out={},sim=(n=1)=>{while(n--)run(root,root.budget,1000/30)};
let x=newChild(root);sim(5);let w=x.ws[0],v=proc(x,w.pid).v;send(x,{wid:w.id,cmd:'play'});sim(25);
send(x,{cmd:'target',arg:'outer',wid:w.id});sim(3);submitViews();let pr=root.ws.find(u=>u.source);
out.sameframe=[pr.output.frame.frameTime,v.frameTime,pr.output.frame.pose!==v.pose,pr.output.resource!==v.resource];
x.state='paused';let t=v.position;send(root,{cmd:'seek',value:10,wid:pr.id});send(root,{cmd:'move',arg:{x:22},wid:pr.id});sim(4);
out.paused=[t,v.position,pr.x];x.state='running';send(root,{cmd:'close',wid:pr.id});sim(7);out.closeView=[v.position,root.ws.includes(pr)];
send(x,{cmd:'target',arg:'outer',wid:w.id});sim(3);send(x,{cmd:'close',wid:w.id});sim(4);tick();out.closeSource=[inspect().projections.length,x.ps.filter(live).map(q=>q.name)];
begin(true);let y=newChild(root);sim(5);let q=proc(y,y.ws[0].pid),p0=q.v;carrier(y).cap=200;send(y,{cmd:'seek',value:7,wid:y.ws[0].id});out.seek=[];for(let j=0;j<7;j++){sim();out.seek.push([p0.position,p0.frameTime,p0.fxTime])}
begin(true);let z=newChild(root);sim(4);let c=carrier(z),pts=[];for(let cap of [1,2,5,10,20,100]){c.cap=cap;let p=call(z,'spawn','work','/Programs/持续.js');sim(25);pts.push([cap,p.v.i||0,p.total]);kill(z,p)}out.quota=pts;
let o=openApp(root,'spreadsheet');sim(3);send(root,{wid:o.id,cmd:'pasteCells',value:'项目\t收入\n甲\t-10\n乙\t5'});sim(4);c.cap=20000;let ch=openApp(z,'charts');sim(4);for(let [cmd,value] of [['series','B'],['range','A1:B3'],['connect']]){send(z,{wid:ch.id,cmd,value});sim(5)}sim(16);let cp=proc(z,ch.pid);out.bars=cp.html.match(/<rect [^>]+>/g);out.plot=cp.html.match(/viewBox="[^"]+"/g);
begin(true);let a=newChild(root);for(let i=0;i<16;i++)openApp(a,'player');sim(5);paint();out.views=[document.querySelectorAll('canvas').length,...[...document.querySelectorAll('canvas')].map(c=>c.width>0&&!!c.res&&!!c.getContext('2d').getImageData(c.width>>1,c.height>>1,1,1).data[3])];return out
});save('extra',r)
},'extra-profile')
