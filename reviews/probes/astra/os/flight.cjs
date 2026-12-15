require('./runner.cjs')(async({evaljs:E,save,shot,sleep})=>{
const result=await E(()=>{
 const sim=(n=1)=>{while(n--)run(root,root.budget,1000/30)};
 let results={};for(let mode of ['standard','landing','off','low','restore','busy','speed','wind','obstacle','fault']){
 begin(true);let a=newChild(root),s=newChild(a),w=s.ws[0],q=proc(s,w.pid),v=q.v;
 let action=(cmd,value)=>send(s,{wid:w.id,cmd,value});
 if(mode=='landing')call(s,'write',control,s.fs['/Programs/二号坪.js']);
 if(mode=='obstacle'){let r=JSON.parse(s.fs[scenePath]);r.parts.push({type:'box',p:[9,4,0],d:[2,8,30],c:'#809900',solid:true,group:'world'});call(s,'write',scenePath,json(r));action('reloadScene')}
 sim(4);action('rehearse');sim(80);
 if(mode=='off')proc(s,v.pilot).hold=true;
 if(mode=='low'||mode=='restore')carrier(a).cap=210;
 if(mode=='busy'){for(let i=0;i<3;i++)call(s,'spawn','busy','/Programs/持续.js');s.budget=1300}
 if(mode=='speed'){a.rate=8;s.rate=2}
 if(mode=='wind'){action('wind',6);action('heading',30)}
 if(mode=='fault')action('fault');
 sim(10);if(mode=='restore')carrier(a).cap=20000;
 sim(mode==='speed'?20:mode==='landing'?810:270);
 let r=v.pose;results[mode]={t:r.t,pos:[r.x,r.y,r.z],vx:r.vx,roll:r.roll,hit:r.hit||false,commands:v.controls?.length,lag:v.position-v.frameTime,err:s.ps.map(p=>p.error).filter(Boolean)};
 if(mode==='wind'){
 action('pausePlayer');sim(3);action('record');sim(8);let path=Object.keys(s.fs).find(k=>k.startsWith('/Documents/飞行'));let saved=JSON.parse(s.fs[path]),a2=openApp(s,'player',path),p2=proc(s,a2.pid),cmd=(cmd,value)=>send(s,{wid:a2.id,cmd,value});sim(4);cmd('seek',4);sim(3);
 results.replay={input:saved.inputs.length,commands:saved.controls.length,match:json(saved.record[120])===json(p2.v.pose)};
 cmd('rehearse');sim(4);cmd('wind',-4);sim(60);results.replay.branch=[p2.v.pose.x,saved.record[180].x,p2.v.pose.wind,JSON.parse(s.fs[path]).record.length];
 }}
 begin(true);let x=newChild(root),path='/Documents/check.scene';call(x,'write',path,json({camera:[4,3,7],light:[4,9,6],duration:3,parts:[{name:'立方体',type:'box',group:'world',p:[0,1,0],d:[2,2,2],c:'#7053c9'}]}));let w=openApp(x,'player',path);sim(3);paint();return results
});save('flights',result);await shot('cube')
},'flight-profile')
