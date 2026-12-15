const run=require('./runner.cjs');
(async()=>{
await run(async({evaljs:E,save,shot,sleep})=>{
let result=await E(()=>{
const out={},sim=(n=1)=>{while(n--)run(root,root.budget,1000/30)},msg=(x,w,cmd,arg,value)=>send(x,{wid:w.id,cmd,arg,value});
let book=openApp(root,'spreadsheet'),bp=proc(root,book.pid),b=bp.v;sim(3);const edit=(cmd,arg,value)=>{msg(root,book,cmd,arg,value);sim(2)};
edit('filename','','/Documents/自建.sheet');edit('pasteCells','','名字\t数量\t单价\t总计\n南\t3\t8\t=B2*C2\n北\t2\t5\t=B3*C3\n西\t6\t2\t=SUM(B4:C4)');edit('cell','D2');edit('bold');edit('save');out.values=copy(b.values);
let x=newChild(root),y=newChild(x),z=newChild(y),w=openApp(z,'charts'),p=proc(z,w.pid),v=p.v;sim(5);
let chart=(cmd,value)=>{msg(z,w,cmd,'',value);sim(4)};chart('series','B,D');chart('connect');sim(18);out.first=[v.ver,copy(v.data)];let source=links[v.link];
x.state='paused';edit('cell','B2');edit('formula','','7');edit('formula','','9');edit('key','z');edit('key','y');
out.buffer=[v.ver,source.queue.map(o=>[o.ver,o.data[1].D])];x.state='running';out.drain=[];for(let i=0;i<9;i++){sim();out.drain.push([v.ver,v.data[1].D])}
chart('chartType','折线图');sim(16);out.svg=[p.html.match(/<polyline/g)?.length,p.html.match(/<circle/g)?.length];
let w2=openApp(z,'charts');sim(3);msg(z,w2,'connect');let seq=[];for(let i=0;i<7;i++){sim();seq.push([v.ver,source.queue.length,p.q.length])}out.other=seq;
let worker=call(z,'spawn','worker','/Programs/持续.js');worker.cap=8;let play=z.ws[0],vp=proc(z,play.pid).v;msg(z,play,'play');sim(14);
msg(z,w,'target','outer');sim(4);submitViews();let proj=root.ws.find(w=>w.source);out.projection=[proj?.source,proj?.output?.html===p.html];
msg(root,proj,'chartType','','柱状图');sim(3);out.forward=v.chartType;
msg(z,w,'minimize');sim(3);msg(root,proj,'chartType','','折线图');sim(3);out.min=[w.min,v.chartType];
let manager=openApp(root,'systems');sim(4);x.state='paused';let prior=vp.frameTime;msg(root,manager,'snapshot',x.id);sim(8);
let path=Object.keys(root.fs).find(s=>s.endsWith('.snap'));if(!path){out.error=root.notes;return out}
let state=a=>{let u=all(a).at(-1),f=proc(u,play.pid).v,task=proc(u,worker.id);return [u.time,f.frameTime,f.fxTime,task.v.i,task.remaining,task.total,task.pc,proc(u,w.pid).v.ver]};
out.snap=[path,root.fs[path].length,state(x)];x.state='running';sim(20);out.a=state(x);edit('cell','B3');edit('formula','','25');let newer=b.ver;
restore(root,path,false);x=find(x.id);out.back=state(x);out.restoredChart=proc(all(x).at(-1),w.pid).v.connectionState;
x.state='running';sim(20);out.b=state(x);out.same=String(out.a)==String(out.b);out.ext=[newer,b.ver,root.ws.includes(proj)];x.state='paused';
restore(root,path,true);let fork=children(root).at(-1);out.fork=all(fork).map(t=>[t.id,t.parentId]);let fz=all(fork).at(-1);call(fz,'write','/Documents/separate.txt','fork');out.independent=[all(x).at(-1).fs['/Documents/separate.txt']??null,fz.fs['/Documents/separate.txt']];fork.state='running';sim(8);out.forks=[state(x),state(fork)];fork.state='paused';
x.state='running';z=all(x).at(-1);w=win(z,w.id);p=proc(z,w.pid);v=p.v;msg(root,proj,'connect');sim(18);out.reconn=[v.ver,v.data[2].D,b.ver,v.connectionState];
msg(root,book,'close');sim(2);out.unsaved=root.dialog?.text;send(root,{cmd:'no'});sim();out.cancel=root.ws.includes(book);
edit('save');msg(root,book,'close');sim(6);out.offline=v.connectionState;openApp(root,'spreadsheet','/Documents/自建.sheet');sim(2);
let again=proc(root,root.ws.at(-1).pid).v;out.reopen=[again.values?.D2,again.cells?.D2,again.bold?.D2];
out.errors=recalc({A1:'=B1',B1:'=A1',C1:'=1/0',D1:'=Z101',E1:'=2*(3+5)'});
for(let u of root.ws)u.min=u!==proj;msg(root,proj,'maximize');sim(20);paint();return out
});save('data',result);await shot('chart');await sleep(650);
},'data-test2');
await run(async({evaljs:E,save})=>{save('reboot',await E(()=>{let path=Object.keys(root.fs).find(x=>x.endsWith('.snap'));if(!path)return {path:null};openFile(root,path);let x=children(root).at(-1),z=all(x).at(-1),v=proc(z,z.ws.find(w=>w.appId=='player').pid).v,t=v.frameTime;x.state='running';for(let j=0;j<8;j++)run(root,root.budget,1000/30);return {path,tree:all(x).map(a=>a.id),before:t,after:v.frameTime}}))},'data-test2')
})()


