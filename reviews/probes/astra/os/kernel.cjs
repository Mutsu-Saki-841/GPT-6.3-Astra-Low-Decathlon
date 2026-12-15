require('./runner.cjs')(async({evaljs:E,save,shot,sleep})=>{
save('kernel',await E(()=>{
const out={},dt=1000/30,steps=(n=1)=>{while(n--)run(root,root.budget,dt)},spawn=(s,id,src)=>call(s,'spawn',id,src),write=(s,a,b)=>call(s,'write',a,b);
let x=newChild(root),k=sys+x.id+'.kernel',orig=root.fs[k],busy='/Programs/持续.js';
function compare(){let a=spawn(x,'A',busy),b=spawn(x,'B',busy);x.budget=1200;steps(11);return [a.v.i,b.v.i,x.overhead,x.used,carrier(x).used]}
out.normal=compare();
let policy=orig.replace('p.child?p.cap:quantum',"p.name=='A'?30:p.child?p.cap:quantum").replace('let value=copy(b)',"let value=typeof b=='string'?'NEW-'+b:copy(b)").replace('s.fs[a]=b;', "s.fs[a]=a.endsWith('.txt')?'saved-'+b:b;").replace('default:throw Error',"case 'triple':return a*3;default:throw Error");
let ed=openApp(root,'editor',k);for(let [cmd,value] of [['text',policy],['save']]){send(root,{wid:ed.id,cmd,value});steps(2)}
restart(root,x);out.new=compare();out.editor=root.fs[k]===policy;
restart(root,x);let rec=spawn(x,'receiver','/Programs/接收.js');steps(3);out.wait=rec.recv;
let client=spawn(x,'client','#!step\napi("send",'+rec.id+',"MSG")\napi("write","/Documents/T.txt",String(api("triple",19)))\napi("print",api("read","/Documents/T.txt"))');
steps(3);out.service=[client.out,rec.out,client.error,x.fs['/Documents/T.txt']];
write(x,sys+'wm.js',x.fs[sys+'wm.js'].replace('s.ws.push(item)','s.ws.unshift(item)'));
write(x,sys+'files.js',"(s,w,v,m,p)=>{if(m.cmd=='add')v.n=(v.n||0)+3;return btn('check '+(v.n||0),'add')+s.fs['/Documents/T.txt']}");
restart(root,x);let w=openApp(x,'files');steps(3);send(x,{wid:w.id,cmd:'add'});steps(3);out.app=[x.ws.map(w=>w.appId),proc(x,w.pid).html];
let co=openApp(x,'editor',compiler);steps(2);let trans=x.fs[compiler].replace('let rows','source=source.replaceAll("MAGIC","875");let rows');for(let [cmd,value] of [['text',trans],['save']]){send(x,{wid:co.id,cmd,value});steps(3)}
let magic=spawn(x,'magic','#!step\napi("print",MAGIC)');steps(3);out.compiler=[magic.out,magic.error,x.compiler===trans];
let b=newChild(root),r=spawn(b,'receive','#!step\np.v.m=api("receive")\np.v.n=api("receive")\napi("print",p.v.m.a+" "+p.v.n)');steps(2);r.hold=true;let val={a:1};call(b,'send',r.id,val);val.a=9;call(b,'send',r.id,2);steps(2);out.buffer=copy(r.q);r.hold=false;steps(2);out.received=[r.out,call(b,'send',r.id,'late')];
let y=newChild(x),z=newChild(y);x.budget=20000;let workp=spawn(z,'worker',busy);workp.cap=30;steps(4);x.rate=2;y.rate=.25;z.rate=4;
let clocks=()=>[root.time,x.time,y.time,z.time,b.time,workp.v.i],t=clocks();steps(3);out.deltas=clocks().map((n,i)=>n-t[i]);y.state='paused';x.state='paused';t=clocks();steps(6);out.pause=clocks().map((n,i)=>n-t[i]);x.step=true;steps();out.single=clocks().map((n,i)=>n-t[i]);x.state='running';steps(2);out.resume=clocks().map((n,i)=>n-t[i]);
write(z,'/Documents/file.txt','persistent');write(root,k,'bad kernel!');restart(root,x);let old=b.time;steps(3);out.fault=[x.state,x.error,b.time-old];write(root,k,orig);restart(root,x);steps(2);out.recovery=[x.state,all(x).map(a=>a.id),z.fs['/Documents/file.txt'],workp===proc(z,workp.id)];
kill(root,carrier(x));out.stop=all(x).map(a=>a.state);
let u=spawn(b,'runtime','#!step\nthrow Error("test error")'),v=spawn(b,'compute',busy);v.cap=12;steps(5);out.isolation=[u.error,v.v.i];
b.disk=1;try{write(b,'/Documents/test','a'.repeat(600000))}catch(e){out.disk=e.message}
b.ram=12;let memtest=spawn(b,'memory','#!step\np.v.data="b".repeat(7000000)');steps(3);out.memory=[memtest.error,memory(b),v.v.i];
root.state='paused';return out
}));
save('budget',await E(()=>{
begin(true);const a=newChild(root),b=newChild(root),c=newChild(a),runN=(n=1)=>{while(n--)run(root,root.budget,1000/30)};
runN(4);const workers=[a,b,c].map(s=>call(s,'spawn','calc','/Programs/持续.js'));root.budget=120;
let stats=[];for(let j=0;j<4;j++){runN(12);stats.push([root.used,a.used,b.used,c.used,...workers.map(q=>q.v.i||0)])}
let prior=workers.map(p=>p.v.i);c.rate=8;runN(48);let speed=workers.map((p,i)=>p.v.i-prior[i]);let t=c.time;carrier(c).cap=1;runN(24);let frozen=c.time===t;
begin(true);let s=newChild(root);runN(4);let bills=[];
for(let n of [8,90000]){let q=call(s,'spawn','save','#!step\napi("write","/Documents/sample","a".repeat('+n+'))');runN(2);bills.push([s.fs['/Documents/sample'].length,q.total])}
let r=call(s,'spawn','worker','/Programs/持续.js');r.cap=7;runN();let accounting={carrier:carrier(s).used,child:s.used,user:r.used,overhead:s.overhead,internal:carrier(s).internal};
let cost=call(s,'spawn','defer','#!step\napi("write","/Documents/delay","done")');cost.cap=1;let partial=[];for(let i=0;i<4;i++){runN();partial.push([cost.remaining,s.fs['/Documents/delay']])}
return {stats,speed,frozen,bills,accounting,partial}
}));
},'kernel-profile')
