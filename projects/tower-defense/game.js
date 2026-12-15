import * as T from './three.module.js'
const $=s=>document.getElementById(s), ui=$('ui'),panel=$('detail'),modal=$('modal'),ctx=$('overlay').getContext('2d',{willReadFrequently:true})
const maps=[
['分段内网','企业内网','门户网站 邮件网关','核心数据库','2,0 2,5 10,5 10,0|2,1 10,1|6,5 6,8|2,5 0,5 0,8 12,8 12,5 10,5|2,3 10,3','2,4 10,4 6,6','4,3 5,3 6,3 7,3 8,3','2,0 10,0','6,8'],
['骨干流域','跨网专线','互联网 分支专线 云端互联','西区数据中心 东区数据中心','1,0 1,2 11,2 11,0|7,0 7,2|2,2 2,8|9,2 9,8|2,6 9,6|1,1 0,1 0,7 2,7','2,4 9,4 9,7','9,3 9,5','1,0 7,0 11,0','2,8 9,8'],
['气隙深层','工业控制网','运维跳板机 办公网下行 供应商远程维护','过程控制核心 安全联锁核心','6,0 6,2|0,2 12,2|3,2 3,8|9,2 9,8|3,7 9,7|1,2 1,6 3,6|11,2 11,6 9,6','3,4 9,4 3,7 9,7','1,3 1,4 1,5 11,3 11,4 11,5','6,0 0,2 12,2','3,8 9,8']]
const names='防火墙 蜜罐 网闸 拦截器 沙箱 修复进程 应急隔离器 协议降级 备份还原'.split(' '), roles='近战阻挡 诱敌阻挡 节点隔离 定向射击 检测群伤 持续治疗 节点 链路 受损设备'.split(' '),loc='链路或节点 链路 节点 平台 平台 平台 节点 链路 设备'.split(' '),cost=[60,45,25,85,100,70,0,0,35],intel=[0,0,2,0,0,0,3,3,0],hp=[360,210,450,180,180,200,180],ranges=[.54,2.2,0,3.55,2.45,2.8,0,2.15,.55],colors=['#61ddff','#ffb35b','#57ffcf','#54dcff','#be92ff','#65ffac','#5effd6','#ffbc64','#70f5ff'],routes=['#ff874c','#ed70ff','#ffdf55'],foes='蠕虫 洪泛团 木马 勒索者 伪热点 加壳器 万傀 蜃楼 蛰影'.split(' '),life=[50,186,85,115,64,130,1450,1750,2100],speed=[.93,.57,.92,.68,1.07,.64,.37,.38,.39]
const desc=['阻挡 3 格容量并还击。隔离节点时改为拦截相邻道路。二级容量 5，反击波及周围。','吸引攻击型地面程序，阻挡 2，免疫加密。诱捕定身被吸引者 4 秒。镜像扩大诱敌并增加容量，反制使攻击者受到反伤。','隔离交换节点，无武器。二级获得 160 护盾并持续自修复。','前方 120° 对空对地射击。贯穿击中射线上的多个目标，压制会减速目标并提高射速。','揭露伪装和潜伏，对地范围打击。二级扩大检测范围并使爆炸区敌人减速。','恢复范围内受损友塔。冗余切换解除加密并增加护盾。二级同步治疗全部友塔，护盾增强。','隔离直通节点 15 秒，耐久 180。不能产生情报。','半径 2.15 内链路转为旧协议 12 秒，地面速度减半，立即重新寻路。','为单塔恢复 55% 耐久并立即解除加密。']
const risks=['受阻时撕咬设备，首次经过直通节点时复制一次。','占用 2 容量，偏离路线逼近隔离节点，重击设备。','伪装为业务包，未显形时被消灭将引爆载荷。旧链路或阻挡可揭露。','移动中远程加密并损伤设备，优先攻击蜜罐。','沿无线层飞向最近中枢，需定向拦截。','周期性赋予附近其他恶意程序护盾。','洪峰重创隔离节点，冲毁隔离器。半血后释放蠕虫群。','伪路由制造临时黑洞。半血后路由风暴削弱附近设备护盾。','潜伏规避单体锁定，提权后获得护甲并投放木马，破坏阶段锁死运维环。']
const list=s=>s.split(' ').map(v=>v.split(',').map(Number)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), V=(x,y,z)=>new T.Vector3(x,y,z)
let m=0,g,tiles,roads,starts,ends,nodes,towers,enemies,queue,effects,paths,selected,hand=-1,aim,dir=0,preview,clock,world=0,home=true,demo=false,paused=false,rate,wave,active,cpu,int,hull,kills,loss,cd,seen,done,exp=false,fps,stepNo,warning,scriptStep,mouse,drag,msgUntil,changed,held
function layout(){
 g=maps[m];tiles=[];for(let z=0;z<=8;z++)for(let x=0;x<=12;x++)tiles.push({x,z,id:x+13*z,type:'空域',cool:0,slow:0,lock:0})
 for(let run of g[4].split('|')){let [p,...rest]=list(run);for(let q of rest){for(;;){tile(...p).type='链路';if(p+''===q+'')break;p=p.map((v,i)=>v+Math.sign(q[i]-v))}}}
 let group=i=>list(g[i]).map(p=>tile(...p))
 nodes=group(5);starts=group(7);ends=group(8)
 group(6).forEach(c=>c.old=true)
 ;[nodes,starts,ends].forEach((arr,i)=>arr.forEach((c,j)=>{c.type=['交换节点','入口','中枢'][i];c.label=i?['',m===1?'ACB':'ABC','XY'][i][j]:'';c.title=i?g[i+1].split(' ')[j]:[...([['西边界','东边界','核心前置'],['专线隧道','汇聚','东区前置'],['西运维环','东运维环','西联锁','东联锁']][m])][j]}))
 roads=tiles.filter(c=>c.type!='空域')
 for(let c of tiles){c.near=roads.filter(b=>dist(c,b)===1);if(c.type==='空域'&&c.near.length&&!(m===1&&c.z===4||m===2&&c.x>=5&&c.x<=7&&c.z>=3&&c.z<=6)&&((c.id*17%11)>2||c.near.length>1))c.type='设备平台'}
}
function tile(x,z){return tiles[z*13+x]}
function closed(c,p){return p?.open===c?false:c.lock>clock||p?.block?.includes(c)||nodes.includes(c)&&!!c.t}
function slow(c,p){return c.old||c.slow>clock||p?.down&&dist(c,p.down)<=2.15}
// 按半格通行时间计权，预览与实际路由共用同一张图。
function path(a,p,targets=ends){
 if(closed(a,p))return []
 let d=new Map([[a,0]]),prev=new Map(),q=[a]
 while(q.length){q.sort((a,b)=>d.get(b)-d.get(a));let c=q.pop()
 if(targets.includes(c)){let out=[c];while(prev.has(c))out.unshift(c=prev.get(c));return out}
 for(let n of c.near){if(closed(n,p))continue
 let v=d.get(c)+(slow(c,p)?1:.5)+(slow(n,p)?1:.5)
 if(!d.has(n)||v<d.get(n)){prev.set(n,c);d.set(n,v);q.push(n)}}}
 return []
}
function check(p){
 p.lines=starts.map(c=>path(c,p));let bad=p.lines.findIndex(a=>!a.length)
 if(bad>=0)p.bad=starts[bad]
 for(let a of queue)if(a.c&&p.block?.includes(a.c))p.bad=a.c;for(let e of enemies)if(!e.air&&!e.dead&&(!path(e.c,p).length||p.block?.some(c=>dist(e,c)<.55)))p.bad=e.c
 return p
}
function reroute(){
 let old=paths;paths=starts.map(c=>path(c));for(let e of enemies)if(!e.air){e.plan=null;e.remaining=null}
 let diff=starts.filter((s,i)=>old&&paths[i].map(c=>c.id).join()!=old[i].map(c=>c.id).join())
 if(diff.length){changed={until:clock+3,diff:[...new Set([...(changed?.until>clock?changed.diff:[]),...diff])]};tone(640);for(let c of diff)ring(c,'#6fffe0',1.4)}
 if(aim)inspect(aim);else if(preview?.open)preview=check({open:preview.open})
}
function init(i,menu=false,show=false){
 m=i;home=menu;demo=show;hover=null;acc=0;world=0;clock=stepNo=scriptStep=wave=kills=loss=held=0;rate=1;paused=active=done=false;paths=changed=warning=mouse=null;towers=[];enemies=[];effects=[];queue=[];cd=[0,0,0];cpu=390;int=8;hull=30;seen=new Set;layout();reroute();resetCam();makeWorld();clear();modal.innerHTML='';$('toast').innerHTML=''
 if(home){for(let k of [3,4,5,0]){let a=k===0?nodes[0].near[0]:tiles.filter(c=>c.type==='设备平台'&&!c.t).sort((a,b)=>dist(a,{x:[0,0,0,9,5,8][k],z:k===5?7:3})-dist(b,{x:[0,0,0,9,5,8][k],z:k===5?7:3}))[0];build(a,k,2)}}
 if(show)setupDemo()
 screen()
}
function build(c,k,d=0){let t={x:c.x,z:c.z,c,k,d,h:hp[k],max:hp[k],r:k===0&&nodes.includes(c)?1.12:ranges[k],lv:1,cd:0,skill:0,crypt:0,shield:0,until:clock+15};towers.push(t);c.t=t;model(t);if(nodes.includes(c))reroute();ring(t,colors[k],1);tone(520);return t}
function remove(t){if(t.dead)return;t.dead=true;t.c.t=null;retire(t);towers=towers.filter(a=>a!==t);if(nodes.includes(t.c)){t.c.cool=clock+8;reroute()}if(selected===t)clear()}
function spawn(k,i,c=starts[i],copy=false){
 let h=life[k]*(k>=6?1:1+wave*.028),e={k,i,x:c.x,z:c.z,c,air:k===4,h,max:h,hidden:k===2||k===8,copy,stage:1,cd:.6,shield:0,freeze:0,drag:0,enemy:true,angle:0}
 if(e.air)e.end=ends.slice().sort((a,b)=>dist(c,a)-dist(c,b))[0]
 enemies.push(e);model(e)
 if(k>=6){ring(c,'#ff184c',2.4);blast(e,e.col,2)}if(!seen.has(k)){seen.add(k);if(!demo)notify((k>=6?'最高警报':'发现威胁')+'  //  '+foes[k]+' · '+risks[k]);tone(k>=6?75:185,.32)}
 return e
}
function forecast(w){
 let arr=[],flood=m>0&&w===10,n=flood?12:4+Math.floor(w*.72),pool=[0,0,2,1,3,4,5,1,3,2].slice(0,Math.min(10,w+1))
 if(w===14+m)arr.push({k:6+m,i:0,time:0})
 for(let j=0;j<n;j++)for(let i=0;i<starts.length;i++)if(flood||i===(j+w-1)%starts.length||w>4&&(j+i+w)%3===1)arr.push({i,k:pool[(j*7+i*3+w)%pool.length],time:j*(flood?.84:1.34)+i*.15})
 return arr
}
function startWave(){if(active||done)return;active=true;wave++;queue=forecast(wave);for(let a of queue)a.time+=clock;tone(410);screen()}
function hit(a,v,b,color,style=0){
 if(!a||a.dead)return
 if(b){beam(b,a,color,style);blast(a,color,style===3?.85:.59)}
 if(a.k===8&&a.enemy&&a.stage>=2)v*=.69
 let x=Math.min(v,a.shield);a.shield-=x;a.h-=v-x;a.hurt=clock+.24
 if(b)b.fire=clock+.22
 if(a.h>0)return
 if(!a.enemy){notify('设备离线　/　'+names[a.k]+(nodes.includes(a.c)?' · 旁路直通':''));loss++;remove(a);return}
 if(a.k===2&&a.hidden)for(let t of [...towers])if(dist(a,t)<1.8)hit(t,68,a,'#ff6541')
 a.dead=true;kills++;cpu+=a.copy?3:7;if([3,5,6,7,8].includes(a.k))int++;retire(a);if(selected===a)clear()
}
function valid(t,e){return dist(t,e)<=t.r&&(t.k!==3||((e.x-t.x)*Math.sin(t.d*Math.PI/2)+(e.z-t.z)*Math.cos(t.d*Math.PI/2))>=dist(t,e)*.5-.001)}
function skill(t){if(t.crypt>clock||t.skill>clock)return notify('设备加密或技能冷却中')
 t.skill=clock+14;ring(t,colors[t.k],t.r);tone(810,.35)
 if(t.k===1){for(let e of enemies)if(e.lure===t)e.freeze=clock+4}
 else for(let a of towers)if(valid(t,a)){a.shield=Math.max(a.shield,t.lv===2?145:90);a.crypt=0;beam(t,a,colors[5],2)}
}
function towerTick(t,dt){
 let k=t.k;t.used=0;t.cd-=dt
 if(k===6&&clock>=t.until){remove(t);return}
 if(t.crypt>clock)return
 if(k===4)for(let e of enemies)if(valid(t,e)&&e.hidden){e.hidden=false;ring(e,colors[4],.63)}
 if(k===2&&t.lv===2)t.h=Math.min(t.max,t.h+dt*6)
 if(t.cd>0)return
 if(k===5){for(let a of towers)if(a!==t&&valid(t,a)&&a.h<a.max){a.h=Math.min(a.max,a.h+24);beam(t,a,colors[5],2);t.cd=.65;t.fire=clock+.25;if(t.lv===1)break}return}
 if(k!==3&&k!==4&&k!==0)return
 let e=enemies.find(e=>!e.dead&&valid(t,e)&&(k===3?!e.hidden:!e.air)&&(k!==0||e.block===t))
 if(!e)return
 t.cd=k===3?(t.branch===2?.36:.53):k===4?1.18:.78
 let color=colors[k];hit(e,[22,0,0,30,32][k]*t.lv**.45,t,color,k===4?1:0);t.target=e
 if(t.branch===2)e.drag=clock+1.4
 for(let a of enemies)if(a!==e&&!a.dead){
 if(k===3&&t.branch===1&&valid(t,a)&&Math.abs((e.x-t.x)*(a.z-t.z)-(a.x-t.x)*(e.z-t.z))<.34*dist(e,t))hit(a,34,t,color)
 if(!a.air&&(k===4||k===0&&t.lv===2)&&dist(a,e)<1){hit(a,25*t.lv**.5,t,color);if(k===4&&t.lv===2)a.drag=clock+1.3}}
 if(k===4){ring(e,color,1);if(t.lv===2)e.drag=clock+1.3}
}
function boss(e){
 let k=e.k
 if(e.stage===1&&e.h<e.max*(k===8?.72:.52)){e.stage=2;e.hidden=false;ring(e,'#ff268a',3);tone(92,.6);notify(['万傀 · 集群复制','蜃楼 · 路由风暴','蛰影 · 提权'][k-6])
 if(k!==7)for(let j=0;j<5;j++)queue.push({k:k===6?0:2,i:e.i,c:e.c,time:clock+j*.4})}
 if(k===7&&e.stage===2)for(let t of towers)if(dist(t,e)<3.4)t.shield=Math.max(0,t.shield-1)
 if(k===8&&e.stage===2&&e.h<e.max*.42){e.stage=3;ring(e,'#ff324e',3);e.next=0}
 if(!warning&&clock>=(e.next||0)&&(k!==8||e.stage===3)){
 e.next=clock+11
 let candidates=k===6?nodes.filter(c=>c.t):[...path(e.c).slice(2),...paths.flat().slice(2),...roads].filter(c=>!c.label&&!c.t&&!closed(c))
 if(k===8&&demo)candidates.unshift(tile(9,4));if(k===6){if(candidates.length)warning={k,cells:candidates,time:clock+2}}
 else for(let c of candidates){let cells=[c];if(k===8){let b=c.near.find(b=>!b.label&&!b.t&&!closed(b)&&b.x===c.x);if(b)cells.push(b)}
 if(cells.length===2&&check({block:cells}).bad)cells=[c];if(!check({block:cells}).bad&&starts.some((s,i)=>paths[i].some(v=>cells.includes(v)))){warning={k,cells,time:clock+2};break}}
 if(warning)notify('预警  //  '+['洪峰冲击','伪路由黑洞','运维环锁死'][k-6])}
}
function enemyTick(e,dt){
 if(e.dead)return
 let k=e.k;e.cd-=dt
 if(k>=6)boss(e)
 if(k===5&&e.cd<=0){e.cd=3.6;ring(e,'#b388ff',1.8);for(let a of enemies)if(a!==e&&dist(a,e)<1.8)a.shield=Math.max(a.shield,42)}
 if(e.air){e.plan=[e.end];e.left=dist(e,e.end)}
 else{
 let lure=[0,1,3].includes(k)&&towers.find(t=>t.k===1&&valid(t,e)&&(k===3||t.used+(k===1?2:1)<=(t.branch===1?5:2))),gate=k===1&&nodes.find(c=>c.t&&dist(e,c)<3.65)
 let goal=lure?.c||gate
 if(!e.plan||goal!==e.goal){e.plan=(goal?path(e.c,null,lure?[goal]:goal.near):[]);if(!e.plan.length)e.plan=path(e.c);if(e.plan[1]&&dist(e,e.plan[1])<1&&dist(e,e.c)>0)e.plan.shift();e.goal=goal}
 e.lure=lure;if(!e.remaining||e.remaining.c!==e.c){let l=path(e.c);e.remaining={c:e.c,next:l[1],len:l.length-1}}let rem=e.remaining;e.left=rem.len+(rem.next?dist(e,rem.next)-1:0)
 e.block=null
 for(let t of towers)if((t.k===0||t.k===1)&&dist(t,e)<=(t.k===1?.54:t.r)&&t.used+(k===1?2:1)<=(t.k===0?t.lv*2+1:t.branch===1?5:2)){t.used+=k===1?2:1;e.block=t;break}
 if(e.block||slow(e.c))e.hidden=false
 let a=e.block|| (k===1&&gate&&dist(gate,e)<=1.06?gate.t:null)
 if(k===3)a=lure||a||towers.find(t=>dist(t,e)<2.65)
 if(a&&e.cd<=0&&[0,1,3].includes(k)&&e.freeze<=clock){e.cd=k===3?2:1;hit(a,[18,85,0,32][k],e,'#ff3859',k===3?3:0);if(k===3&&a.k!==1)a.crypt=clock+2.45;if(a.k===1&&a.branch===2)hit(e,42,a,colors[1])}
 if(e.block||k===1&&a||e.freeze>clock||e.dead)return
 }
 let b=e.plan?.[0];if(!b)return
 let d=dist(e,b),v=dt*speed[k]*(e.drag>clock?.48:1)*(!e.air&&slow(dist(e,e.c)<.5?e.c:b)?.5:1)
 if(d>0){e.angle=Math.atan2(b.x-e.x,b.z-e.z);e.face??=e.angle;e.face+=Math.atan2(Math.sin(e.angle-e.face),Math.cos(e.angle-e.face))*.24;e.x=mix(e.x,b.x,Math.min(1,v/d));e.z=mix(e.z,b.z,Math.min(1,v/d))}
 if(d<=v){e.c=b;e.plan.shift()
 if(ends.includes(b)){e.dead=true;hull=Math.max(0,hull-(k>=6?16:k===1?3:1));retire(e);tone(105,.4);if(selected===e)clear();return}
 if(!k&&!e.copy&&nodes.includes(b)){e.copy=true;queue.push({k:0,i:e.i,c:b,copy:true,time:clock+.44})}
 if(!e.plan.length)e.plan=null}
}


// 固定步长驱动战斗，演示脚本仅在模拟时间上调度。
function tick(dt){
 clock+=dt
 if(demo)direct();else if(aim&&Math.floor(clock*4)!==Math.floor((clock-dt)*4)){let legal=can(aim,hand);if(preview?.block){let test=check({block:[aim]});if(test.bad!==preview.bad)inspect(aim)}else if(legal!==!!$('confirm'))inspect(aim)}
 let update=false
 for(let c of roads)for(let key of ['slow','lock'])if(c[key]&&c[key]<=clock){c[key]=0;update=true}
 if(warning&&clock>=warning.time){let {k,cells}=warning;warning=null
 if(k===6){for(let c of cells)if(c.t){blast(c.t,'#ff3545',1.6);hit(c.t,c.t.k===6?999:240)}}
 else if(!check({block:cells}).bad){for(let c of cells){c.lock=clock+6;c.lockKind=k;ring(c,'#ff304d',1.6)}update=true}
 else {let b=enemies.find(e=>e.k===k);if(b)b.next=0}}
 if(update)reroute()
 if(active){
 cpu+=dt*1.8;held+=dt*nodes.filter(c=>c.t&&c.t.k!==6).length;if(held>=17){held-=17;int++}
 queue=queue.filter(q=>{if(q.time>clock)return true;spawn(q.k,q.i,q.c,q.copy);return false})
 enemies.sort((a,b)=>a.left-b.left)
 for(let t of [...towers])towerTick(t,dt)
 for(let e of [...enemies])enemyTick(e,dt)
 enemies=enemies.filter(a=>!a.dead)
 if(!demo){if(!hull)report(false);else if(!queue.length&&!enemies.length){active=false;cpu+=48;int+=2;if(wave===14+m)report(true);else{screen();notify('流量恢复正常   /   算力 +48   情报 +2')}}}
 }
}
const renderer=new T.WebGLRenderer({canvas:$('field'),antialias:true,alpha:false,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,6,-6,.1,120)
let W,H,S,yaw,pitch,zoom,focus,base,staticRoot,actors,grouping,streams,labels,markers,hover
const sun=new T.DirectionalLight(0xfff6df,2.25)
sun.position.set(1,15,10);sun.target.position.set(6,0,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.2,far:38});sun.shadow.normalBias=.018;sun.shadow.bias=-.0003
scene.add(sun,sun.target,new T.HemisphereLight(0xd5edff,0x637acc,1.65))
const rim=new T.DirectionalLight(0x55cfff,2);rim.position.set(4,4,-8);scene.add(rim)
let geometries={},materials={}
const box=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,14,10),gem=new T.OctahedronGeometry(.5),cyl=n=>geometries['c'+n]??=new T.CylinderGeometry(.5,.5,1,n),cone=new T.ConeGeometry(.5,1,6),tor=n=>geometries['t'+n]??=new T.TorusGeometry(.5,n,6,36)
function group(p,x=0,y=0,z=0){let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
function mesh(p,geo,col,x,y,z,w,h,d,lit=false,rx=0,ry=0,rz=0){
 let id=col+':'+lit,mat=materials[id]??=(lit?new T.MeshBasicMaterial({color:col}):new T.MeshPhongMaterial({color:col,shininess:24,specular:0x253048,flatShading:true}))
 let o=new T.Mesh(geo,mat);p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.castShadow=!lit;o.receiveShadow=!lit;return o
}
const B=(p,c,x,y,z,w,h,d,l=false,r=0)=>mesh(p,box,c,x,y,z,w,h,d,l,0,r),C=(p,c,x,y,z,w,h,n=8,l=false)=>mesh(p,cyl(n),c,x,y,z,w,h,w,l),R=(p,c,x,y,z,w,n=.025,rx=Math.PI/2)=>mesh(p,tor(n),c,x,y,z,w,w,w,true,rx)
const navy=0x102038,metal=0x325478,ice=0xb9e8f7,white=0xe9ffff,cyan=0x38faff,gold=0xffc34c
// 静态场景按几何体和材质合并实例。
function batch(p){
 let bins=new Map()
 p.updateMatrixWorld(true);p.traverse(o=>{if(o.isMesh){let k=o.geometry.uuid+o.material.uuid;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o)}})
 p.clear()
 for(let a of bins.values()){let o=new T.InstancedMesh(a[0].geometry,a[0].material,a.length);a.forEach((b,i)=>o.setMatrixAt(i,b.matrixWorld));o.receiveShadow=o.castShadow=a[0].castShadow;p.add(o)}
}
function resetCam(){yaw=home?-.57:-.23;pitch=home?.75:.97;zoom=1;focus=V(6,0,4)}
function camera(){
 let width=Math.max(home?25.8:18.8,(home?13.5:14.35)*W/H)/zoom
 cam.left=-width/2;cam.right=width/2;cam.top=width*H/W/2;cam.bottom=-cam.top
 cam.position.copy(focus).add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(35))
 cam.lookAt(focus);cam.setViewOffset(W,H,home?-W*.157:0,H*(home?-.025:.038),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld()
}
function project(a,y=0){let v=V(a.x,y,a.z).project(cam);return [(v.x+1)*W*.5,(1-v.y)*H*.5]}
function makeWorld(){
 for(let p of [staticRoot,actors])if(p){p.traverse(a=>{if(a.isInstancedMesh)a.dispose()});scene.remove(p)}
 staticRoot=group(scene);actors=group(scene);streams=[];markers=[];labels=[]
 let p=staticRoot,seed=245+m,rnd=()=>((seed=seed*16807%2147483647)/2147483647),accent=[0x27bfff,0x8780ff,0xff8536][m],dark=[0x041226,0x0c0b26,0x101a23][m]
 scene.background=new T.Color(dark);scene.fog=new T.FogExp2(dark,.013)
 B(p,dark,6,-6.1,4,110,.2,110,true)
 for(let i=-30;i<=40;i++){for(let j=0;j<2;j++)B(p,m===1?0x201d48:0x0c2940,j?i:6,-5.98,j?4:i,j?.014:85,.01,j?85:.014,true)}
 for(let i=0;i<360;i++){
 let x=rnd()*44-16,z=rnd()*38-15;if(x>-2&&x<14&&z>-1.6&&z<10.6)continue
 let h=rnd()*5+.3,w=.35+rnd()*.85,y=-6+h
 B(p,0x0a2039,x,y-h/2,z,w,h,w);B(p,0x193855,x,y,z,w,.04,w)
 for(let j=0;j<h;j+=.48)B(p,rnd()<.18?accent:0x144569,x,y-j-.13,z+w*.505,w*.68,.036,.02,true)
 if(i%4===0)B(p,accent,x,y+.04,z,.08,.08,.08,true)
 }
 for(let j=0;j<50;j++){let x=rnd()*37-11,z=rnd()*29-10,y=-2-rnd()*3.6
 B(p,0x134368,x,y,z,17,.014,.016,true);streams.push({o:B(actors,j%3?accent:cyan,x,y,z,.45,.024,.024,true),x,v:rnd()*2+1})}
 for(let i=0;i<700;i++)B(p,i%4?0x226f9f:accent,rnd()*36-12,rnd()*8-6,rnd()*30-11,.026,.026,.026,true)
 for(let c of tiles){
 let {x,z}=c,u=group(p,x,0,z),road=roads.includes(c),plat=c.type==='设备平台'
 if(!road&&!plat){
 if(m===1&&z===4){for(let i=0;i<6;i++)B(u,i%2?accent:cyan,0,-.54+i*.035,i*.15-.4,1,.03,.035,true);continue}
 if(m===2&&x>=5&&x<=7&&z>=3&&z<=6)continue
 if((x+z*5)%4===0||c.near.length===0&&rnd()<.55)facility(u,rnd,accent)
 continue}
 let y=plat?.21:0
 B(u,navy,0,y-.39,0,.975,.66,.975)
 B(u,metal,0,y-.63,0,.88,.14,.88)
 B(u,plat?0x278da9:0x25639b,0,y-.24,0,.99,.048,.99,true)
 B(u,plat?0x204669:0x3c6389,0,y-.078,0,.98,.15,.98)
 if(plat){
 B(u,0x102a48,0,y,0,.84,.05,.84)
 B(u,0x356382,0,y+.027,0,.69,.02,.69)
 for(let i=0;i<4;i++){let q=group(u);q.rotation.y=i*Math.PI/2;B(q,cyan,.33,y+.044,.36,.14,.024,.032,true);B(q,cyan,.38,y+.044,.3,.032,.024,.13,true)}
 for(let i=0;i<2;i++)B(u,0x73dcf2,0,y+.05,0,i?.055:.26,.02,i?.26:.055,true)
 }else{
 B(u,c.old?0x75513b:0x6588a4,0,-.025,0,.94,.06,.94)
 B(u,c.old?0x9d734c:0x7697af,0,.008,0,.69,.013,.69)
 for(let i=0;i<4;i++){let q=group(u);q.rotation.y=i*Math.PI/2;let neighbor=c.near.some(b=>b.x===x+Math.round(Math.sin(q.rotation.y))&&b.z===z+Math.round(Math.cos(q.rotation.y)))
 if(neighbor){B(q,c.old?0xffb749:0xacd9ed,.359,.019,.26,.023,.012,.51,true);B(q,0x466686,-.36,.018,.26,.033,.012,.51)}
 else {B(q,navy,0,.044,.46,.97,.1,.08);B(q,c.old?gold:0x69bdf0,0,.098,.46,.42,.012,.038,true)}
 }
 if(c.old)for(let j=-1;j<=1;j++)B(u,0xffbf62,0,.025,j*.19,.38,.02,.048,true,-.32)
 if(nodes.includes(c)){lightSprite(actors,x,.25,z,gold,1.7,.42);C(u,navy,0,.065,0,1,.11);C(u,0x97632b,0,.125,0,.76,.04);R(u,gold,0,.16,0,.82,.046);B(u,gold,0,.156,0,.36,.03,.36,true,.785);markers.push({o:R(actors,gold,x,.2,z,1,.016),c})}
 if(c.label){let out=ends.includes(c),col=out?0x4fffd4:routes[starts.indexOf(c)]
 lightSprite(actors,x,.77,z,col,2.6,.87);lightSprite(actors,x,.3,z,col,1.4,.8);C(u,navy,0,.1,0,1.19,.23);R(u,col,0,.23,0,1.1,.04)
 for(let j=0;j<4;j++){let q=group(u);q.rotation.y=j*1.571+.785;B(q,metal,0,.46,.52,.21,.76,.19);B(q,col,0,.68,.63,.11,.32,.02,true)}
 if(out){for(let j=0;j<3;j++)R(u,col,0,.48+j*.29,0,.75,.025);markers.push({o:mesh(actors,gem,col,x,.83,z,.56,1,.56,true),c,out:true})}
 else{R(u,col,0,.72,0,.79,.068,0);mesh(u,tor(.12),navy,0,.72,-.09,.92,.92,.92,true)}
 }
 }
 }
 if(m===2){for(let i=0;i<5;i++){R(p,accent,6,-.3-i*.41,4.5,2.72-i*.34,.012);C(p,metal,6,-.57-i*.41,4.5,2.91-i*.34,.14,16)}
 for(let j=0;j<16;j++){let r=group(p,6,-.3,4.5);r.rotation.y=j*Math.PI/8;B(r,navy,0,0,1.4,.43,.32,.36);B(r,gold,0,.17,1.4,.19,.024,.19,true,.48)}
 lightSprite(actors,6,-.38,4.5,accent,3.5);for(let j of [0,12])for(let k of [-1,1])B(p,0xc17237,j+k*.18,-.29,4,.17,.18,9)}
 if(m===1)for(let i=0;i<12;i++){lightSprite(actors,i,-.32,4,accent,1.85);streams.push({x:-3,v:1.7+.55*i,o:B(actors,cyan,0,-.23,3.6+(i%5)*.14,1.3,.04,.05,true)})}
 for(let j=0;j<9;j++){let o=group(actors);lightSprite(o,0,0,0,accent,1.35);B(o,cyan,0,0,0,.66,.028,.032,true);o.position.set(0,-1.8,j*2-4);streams.push({o,x:5,v:1+j*.11})}
 for(let i=0;i<10;i++){let q=group(p,i%2?13.45:-1.45,-1.28,Math.floor(i/2)*2);facility(q,rnd,accent);B(q,metal,i%2?-.76:.76,-.23,0,1.5,.14,.14)}
 batch(staticRoot)
}
function facility(u,rnd,a){
 B(u,navy,0,-.67,0,.94,.7,.94)
 if(m===2){for(let j of [-1,1]){C(u,metal,j*.22,.22,0,.38,1.16,12);for(let y of [-.17,.53,.81])C(u,a,j*.22,y,0,.4,.064,12,true);C(u,navy,j*.22,.87,0,.29,.05);C(u,metal,j*.22,.94,0,.14,.12);B(u,gold,j*.22,.23,.197,.064,.42,.025,true);B(u,metal,0,.95,0,.44,.09,.09)}return}
 if(m===1){C(u,metal,0,.1,0,.65,1);C(u,navy,0,.88,0,.12,.9);C(u,a,0,1.38,0,.09,.17,6,true);for(let j=0;j<4;j++){let q=group(u);q.rotation.y=j*1.57;B(q,navy,0,.18,.32,.24,.72,.13);B(q,a,0,.37,.396,.12,.21,.026,true)}for(let j=0;j<3;j++)R(u,a,0,.65+j*.19,0,.62-j*.14);return}
 for(let j of [-1,1]){let h=rnd()*.95+.62;B(u,navy,j*.214,h/2-.36,0,.39,h,.77);B(u,metal,j*.214,h-.34,0,.37,.05,.72)
 for(let y=-.2;y<h-.4;y+=.15){B(u,metal,j*.214,y,.392,.32,.08,.02);B(u,rnd()>.28?a:cyan,j*.214-.08,y,.41,.11,.035,.02,true);B(u,0x244560,j*.414,y,0,.024,.052,.65)}}
}

function model(a){
 if(a.o)actors.remove(a.o)
 let k=a.k,e=a.enemy,col=e?['#ff3753','#ff5533','#ff478f','#fb3688','#ff5332','#b951ff','#ff3a42','#d653ff','#ff205b'][k]:colors[k],p=a.o=group(actors),q=a.head=group(p),lv=a.lv===2,dark=0x281633,red=0xb61242
 a.parts=[];a.col=col;a.y=e?(a.air?1.37:.21):a.c.type==='设备平台'?.27:.16
 a.height=e?(k>=6?1.55:k===1?.86:.65):1.15
 if(!e){
 C(p,navy,0,.08,0,.93,.16);C(p,col,0,.17,0,.83,.06,8,true);C(p,metal,0,.26,0,.75,.14)
 if(lv){R(p,gold,0,.34,0,.94,.037);for(let i of [-1,1])B(p,white,i*.39,.4,0,.13,.36,.36)}
 if(k===0||k===2||k===6){
 for(let i=-1;i<=1;i++){let h=i? .6:.84;B(q,k===0?ice:metal,i*.29,.35+h/2,0,.26,h,.41);B(q,col,i*.29,.36+h/2,.216,.17,h*.73,.026,true);B(q,navy,i*.29,h+.36,0,.28,.085,.43)}
 if(k===0)for(let i of [-1,1])B(q,white,i*.35,.65,.3,.28,.19,.45)
 else R(q,col,0,.84,0,.61,.058,0)
 }else if(k===3){
 C(q,navy,0,.57,0,.47,.54);B(q,ice,0,.81,0,.64,.39,.57);B(q,navy,0,.83,-.15,.42,.43,.43);B(q,col,0,1.06,-.12,.3,.042,.22,true)
 for(let i of [-1,1]){B(q,metal,i*.29,.84,.16,.175,.26,.47);B(q,col,i*.386,.84,.18,.022,.09,.31,true)}
 for(let i of a.branch===2?[-1,1]:[0]){let l=a.branch===1?1.08:.73;let barrel=group(q,i*.156,.83,.27);a.parts.push(barrel);B(barrel,navy,0,0,l*.5,.19,.19,l);B(barrel,lv?gold:ice,0,0,l*.86,.24,.24,.23);B(barrel,col,0,0,l,.16,.16,.08,true)}
 }else if(k===5){C(q,white,0,.53,0,.44,.42);for(let i=0;i<2;i++)B(q,col,0,1,0,i?.17:.58,i?.58:.17,.16,true)
 for(let i of [-1,1]){let wing=group(q,i*.39,.83,0);a.parts.push(wing);B(wing,ice,0,0,0,.18,.54,.34);B(wing,col,0,.3,0,.18,.08,.34,true)}
 }else{
 for(let i=0;i<4;i++){let arm=group(q);arm.rotation.y=i*1.571+.785;B(arm,ice,0,.6,.36,.12,.7,.15);B(arm,col,0,.96,.36,.14,.1,.16,true)}
 a.parts.push(mesh(q,k===4?box:gem,col,0,.91,0,.41,.46,.41,true,.58,.65))
 R(q,col,0,.58,0,.82);if(k===1)R(q,gold,0,1.2,0,a.branch===1?1.25:.66)
 }
 }else{
 if(k===0){for(let i=0;i<4;i++){let r=group(q,0,.14,.26-i*.19);a.parts.push(r);mesh(r,ball,i%2?red:col,0,0,0,.43-i*.04,.42-i*.03,.36);for(let j of [-1,1])B(r,dark,j*.22,-.07,0,.09,.13,.13)}
 B(q,white,0,.17,.44,.26,.08,.04,true)
 }else if(k===2){a.shell=group(p);B(a.shell,ice,0,.17,0,.49,.39,.49);B(a.shell,cyan,0,.2,0,.51,.095,.51,true);mesh(q,gem,col,0,.24,0,.72,.8,.72);for(let j of [-1,1])mesh(q,cone,red,j*.19,.51,0,.18,.34,.19)
 }else if(k===4){mesh(q,cone,col,0,.14,.05,.34,.87,.32,false,Math.PI/2);for(let j of [-1,1]){let r=group(q,j*.15,.14,0);a.parts.push(r);mesh(r,box,red,j*.24,0,-.09,.56,.095,.28,false,0,j*.55);B(r,col,j*.45,0,-.22,.09,.14,.42,true)}}
 else if(k===5){mesh(q,gem,col,0,.32,0,.59,.85,.59,true);for(let i of [-1,1])R(q,col,0,.34,0,.82,.035,i*.79)}
 else{
 let boss=k>=6,n=boss?[8,3,6][k-6]:k===1?6:4
 if(boss)q.scale.setScalar([1.78,2.05,1.92][k-6])
 mesh(q,k===7?gem:ball,dark,0,.38,0,.76,k===1?.52:.87,.72)
 R(q,col,0,.4,.28,.47,.065,0);mesh(q,ball,col,0,.4,.36,.22,.22,.22,true)
 for(let i=0;i<n;i++){let r=group(q,0,.39,0);r.rotation.y=2*Math.PI*i/n+.4;let leg=group(r,0,0,.3);a.parts.push(leg)
 mesh(leg,box,k===7?0x8142aa:red,0,.02,.17,.17,.19,.46,false,-.37);mesh(leg,cone,col,0,k===3||k===7?.26:-.13,.39,.21,k===8?.85:.52,.21,false,k===3||k===7?.5:2.85)
 if(k===6)mesh(leg,ball,col,0,.22,.37,.23,.23,.23,true)}
 if(boss){for(let i=0;i<3;i++)R(q,col,0,.78+i*.1,0,.75-i*.14,.027,k===7?.44:1.57);a.crown=mesh(q,gem,gold,0,.94,0,.34,.57,.34,true)}
 }}
 details(a);a.sh=R(p,e?0xcb82ff:cyan,0,.36,0,e?.88:1.06,.027,.98);a.sh.visible=false
}
function retire(a){blast(a,a.col,1.4);effects.push({death:a,o:a.o,start:clock,len:.42});ring(a,a.col,.82);tone(a.enemy?135:78,.1)}
function ring(a,col,size){if(!actors)return;let o=R(actors,col,a.x,.32,a.z,.2,.024);effects.push({o,start:clock,len:.52,size})}
function beam(a,b,col,style){let o=group(actors);B(o,col,0,0,0,style===3?.069:.041,.042,1,true);B(o,white,0,0,.28,.075,.064,.19,true);effects.push({o,a,b,start:clock,len:style===2?.38:.21,style});tone([360,215,720,125][style]||285,.075)}
function animate(){
 for(let {o,x,v} of streams)o.position.x=x+(world*v%17)-8
 for(let {o,c,out} of markers){o.visible=!c.t;o.position.y=(out?.87:.24)+Math.sin(world*3+c.x)*.065;o.rotation.y=world}
 for(let a of [...towers,...enemies]){
 let {o,head:q,k,enemy:e}=a,t=(home?world:clock)*5+a.x,f=clamp((a.fire-clock)/.22||0),hurt=clamp((a.hurt-clock)/.24||0)
 o.position.set(a.x,a.y+(e?.047*Math.sin(t):0),a.z);q.rotation.z=hurt*.32;q.rotation.x=f*.21;q.position.y=e&&a.crown?.11*Math.sin(t*.77):0
 if(e){q.rotation.y=a.face??a.angle;if(a.shell){a.shell.visible=a.hidden;q.visible=!a.hidden}
 if(a.crown){a.crown.material=materials[(a.stage===3?0xffffff:a.stage===2?0xff672e:gold)+':true']??=new T.MeshBasicMaterial({color:a.stage===3?0xffffff:a.stage===2?0xff672e:gold});a.crown.rotation.y=t;a.crown.scale.y=.4*a.stage;q.rotation.y+=k===7?t*.28:0}
 }else q.rotation.y=k===3?(a.target&&f?Math.atan2(a.target.x-a.x,a.target.z-a.z):a.d*Math.PI/2):k===4?t*.18:0
 a.sh.visible=a.shield>0;a.sh.rotation.y=t*.48
 a.parts.forEach((r,i)=>{if(e){if(k===0)r.position.x=.07*Math.sin(t*2+i);else if(k===4)r.rotation.z=Math.sin(t*1.3)*(i?1:-1)*.48;else r.rotation.x=Math.sin(t*1.6+i*2)*.33-f*.6-(a.stage-1)*.45}
 else if(k===3)r.position.z=.27-f*.22;else if(k===5)r.position.y=.85+.1*Math.sin(t+i);else{r.rotation.y=t*.44;r.position.y=.93+.12*Math.sin(t)}})
 }
 effects=effects.filter(f=>{let {o,a,b}=f,t=(clock-f.start)/f.len
 if(t>=1){actors.remove(o);return false}
 if(f.sparks){o.children.forEach((b,i)=>{if(i){b.position.set(Math.cos(i*5)*t,.19+Math.sin(i)*t,Math.sin(i*5)*t).multiplyScalar(f.sparks);b.scale.set(.056*(1-t),.056*(1-t),.19*(1-t))}else b.scale.setScalar((1-t)*1.5*f.sparks)})}else if(f.death){o.scale.setScalar(1-t*t);o.rotation.x=t*2;o.position.y=f.death.y+t*.37}
 else if(a){let u=V(a.x,a.y+.58,a.z),v=V(b.x,b.y+.36,b.z);o.position.lerpVectors(u,v,.5);o.lookAt(v);o.scale.set(1-t*.85,1-t*.85,u.distanceTo(v));o.children[1].position.z=t-.5}
 else o.scale.set(f.size*t*2,f.size*t*2,1-t)
 return true})
}

const icons=[
'M2 6h20v13H2zM2 12h20M8 6v6m8 0v7',
'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5m-9 5v10M7 5l9 5',
'M4 4v16m16 0V4M4 8h16M4 16h16M8 9l-4 5m10-5-5 7m11-7-5 7',
'M4 20 9 7l12-4-4 12-13 5Zm0 0L17 7m-9 7 2 2',
'M2 8l10-5 10 5-10 5zM2 13l10 5 10-5M2 17l10 5 10-5',
'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
'M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM8 12h8',
'M4 5l8 6 8-6M4 12l8 6 8-6',
'M4 11a8 8 0 1 1 2 7M4 4v7h7M12 8v5l3 2',
'M12 2 2 7v6q2 6 10 10 8-4 10-10V7ZM7 11l5-3 5 3-5 3zM7 15l5 3 5-3',
'M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 6v15',
'M4 3v18l16-9z','M7 4v16M17 4v16','M4 9h4l5-5v16l-5-5H4ZM17 10l5 5m0-5-5 5',
'M4 9h4l5-5v16l-5-5H4ZM17 8q4 4 0 8m3-11q6 7 0 14',
'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6 0V2m0 17v3m-6 0v-3M2 9h3m0 6H2m17 0h3m0-6h-3',
'M12 2 3 11l9 11 9-11zM3 11h18m-9 11-4-11 4-9 4 9-4 11',
'M4 6h16M4 12h16M4 18h16','M4 10l8-7 8 7v11h-6v-7h-4v7H4z','M5 5l14 14M5 19 19 5','M3 13h4l3-8 4 14 3-7h4','M2 2l7 19 3-8 8-3z']
function icon(i){return '<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'}
const btn=(text,act,cls='',id='')=>'<button class="'+cls+'" id="'+id+'" data-act="'+act+'">'+text+'</button>'
function diagram(i){return '<svg viewBox="0 0 96 50"><path d="'+['M5 7H90M17 7V30H77V7M48 30V45','M5 6V21H90V6M48 5V21M21 21V45M77 21V45','M48 5V15M4 15H92M23 15V41H73V15'][i]+'"/>'+[[[17,7],[77,7],[48,30],[48,45]],[[5,6],[48,5],[90,6],[21,45],[77,45]],[[48,5],[23,15],[73,15],[23,41],[73,41]]][i].map(([x,y])=>'<rect x="'+(x-3)+'" y="'+(y-3)+'" width="6" height="6" fill="#0f283e"/>').join('')+'</svg>'}
let muted=true,volume=.26,audio,nextBeat=0,note=0
function tone(freq,len=.15,type='sine',gain=.065){
 if(muted||exp||!audio)return
 let osc=audio.createOscillator(),amp=audio.createGain(),t=audio.currentTime
 osc.type=type;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*(type==='triangle'?1:.52),t+len)
 amp.gain.setValueAtTime(gain*volume,t);amp.gain.exponentialRampToValueAtTime(.00001,t+len);osc.connect(amp).connect(audio.destination);osc.start();osc.stop(t+len)
}
function music(){if(!muted&&!exp&&!paused&&audio&&audio.currentTime>=nextBeat){
 nextBeat=audio.currentTime+[.38,.32,.45][m];let root=[110,98,82.41][m]
 tone(root*2**([[0,7,12,14,15,7,10,7],[0,12,7,15,19,12,3,7],[0,3,7,0,10,3,7,12]][m][note%8]/12),.78,'triangle',.08)
 if(note++%4===0){tone(root/2,2.8,'triangle',.16);tone(root*.503,2,'triangle',.09)}if(active)tone(80,.16,'sine',.13);if(note%8===1)tone(root*1.5,3.6,'triangle',.043)
 }}
function sound(){return btn(icon(muted?13:14),'sound','','sound')}
function screen(){
 if(home){
 ui.innerHTML='<div class="cover"></div><header><div class="brand">'+icon(9)+' 汐域 <small> TIDE OS &nbsp; / &nbsp; 01.04</small></div><div class="row">'+btn(icon(10)+' 图鉴','book')+btn(icon(11)+' 实战演示','demos')+sound()+'</div></header><section class="intro"><div class="kicker">NETWORK DEFENSE &nbsp; // &nbsp; 0'+(m+1)+'</div><h1>网络安全<span>攻防战</span></h1><p>蛰影已入侵汐域。部署设备，重定向威胁，守住中枢。</p><div class="row spread"><b>选择战区</b><span class="mono">SELECT SECTOR</span></div>'+maps.map((a,i)=>btn('<em>0'+(i+1)+'</em><div><b>'+a[0]+'</b><br><small>'+a[1]+'　/　'+(14+i)+' 波　/　'+(i?3:2)+' 入口</small></div>'+diagram(i),'map'+i,'mission '+(m===i?'sel':''))).join('')+btn('进入战区　<span>⟶</span>','start','primary start')+'</section><div class="caption"><span class="dot"></span> '+g[0]+'　<em>0'+(m+1)+'</em><small>'+g[2].split(' ').join(' · ')+'　→　'+g[3]+'</small></div>';return}
 let stat=(i,n,id,c)=>'<div class="stat" style="--c:'+c+'">'+icon(i)+n+' <b id="'+id+'"></b></div>'
 ui.innerHTML='<header class="hud"><div class="brand">'+icon(9)+g[0]+'</div>'+stat(15,'算力','cpu','#ffd076')+stat(16,'情报','int','#b793ff')+stat(6,'中枢完整度','hull','#60ffc5')+stat(20,'波次','wave','#58cfff')+'<div class="controls">'+(demo?btn('退出演示','home'):btn(icon(paused?11:12),'pause','','pause')+btn(rate+' ×','speed','','speed')+sound()+btn(icon(17)+' 菜单','menu'))+'</div></header>'+
 (demo?'<div class="live"><span class="dot"></span> 实战演示　/　'+demoNames[m]+'　 1×</div><div class="subtitle" id="sub"></div><div class="cursor" id="cursor"></div><div id="progress" class="bar"></div>':
 '<section class="pane forecast"><b>'+icon(20)+' 流量预报</b>　<em>'+(active?'进行中':wave+1===10&&m?'洪峰':'下一波')+'</em>'+starts.map((s,i)=>{let l=forecast(wave+(active?0:1)).filter(q=>q.i===i).map(q=>q.k);return '<div><em style="color:'+routes[i]+'">'+s.label+'</em>'+s.title+' → <b id="to'+i+'"></b><br><small>'+([...new Set(l)].map(k=>foes[k]+'×'+l.filter(x=>x===k).length).join(' · ')||'正常业务')+'</small></div>'}).join('')+'</section><div class="legend"> <span style="color:#ffcb55">◉</span>　交换节点　 <strong>＋</strong>　设备平台<br><span style="color:#ffaa54">≋</span>　旧链路　　 <strong>◇</strong>　中枢</div><div class="tools">'+btn(icon(10)+' 图鉴','book')+btn(icon(18)+' 复位','reset')+'<small>中键环绕 · Shift 平移 · 滚轮缩放</small></div>')+
 '<footer>'+names.map((n,i)=>btn(icon(i)+'<i id="cool'+i+'">'+(i+1)+'</i><b>'+n+'</b><small>'+(i===0?'阻挡 · 路 / 节点':roles[i]+' · '+(i<6?loc[i].slice(-2):'道具'))+'</small>'+price(i),'hand'+i,'card '+(i>=6?'item ':'')+(hand===i?'sel':''),'card'+i)).join('')+btn((active?'交战中':'启动波次')+'<small>'+(active?'监测威胁':'SPACE　▷')+'</small>','wave','wave '+(active?'':'primary'))+'</footer>'
 names.forEach((n,i)=>$('card'+i).style.setProperty('--c',colors[i]));hud()
}
function price(i,c){let n=intel[i]+(i===0&&nodes.includes(c)?2:0);return (cost[i]?'<em>▣ '+cost[i]+'</em> ':'')+(n?'<em style="color:#d0a4ff">◇ '+n+'</em>':'')}
function put(id,v){let o=$(id);if(o&&o.textContent!==String(v))o.textContent=v}
function hud(){if(home)return;put('cpu',Math.floor(cpu));put('int',int);put('hull',hull+'/30');put('wave',wave+'/'+(14+m));paths.forEach((l,i)=>put('to'+i,l.at(-1)?.label+(preview?.lines[i]?' ⇢ '+(preview.lines[i].at(-1)?.label||'×'):'')));cd.forEach((v,i)=>put('cool'+(i+6),clock<v?Math.ceil(v-clock)+'s':'就绪'))
 if(selected?.o){let t=selected;put('health',Math.ceil(t.h)+' / '+t.max+(t.shield?'　盾 '+Math.ceil(t.shield):'')+(t.crypt>clock?'　加密':'')+(t.hidden?'　伪装':''));put('skill',t.skill>clock?'冷却 '+Math.ceil(t.skill-clock)+'s':t.k===1?'诱捕':'冗余切换')}
 if(msgUntil<performance.now()&&!exp)$('toast').innerHTML=''
}
function dialog(title,html,cls=''){modal.innerHTML='<section class="dialog '+cls+'"><div class="row spread"><h2>'+title+'</h2>'+btn(icon(19),'close')+'</div>'+html+'</section>'}
const demoNames=['分段取舍','旁路直通','蛰影现身']
function book(j=0){
 let data=[names.slice(0,6),foes,names.slice(6),['链路与旧协议','设备平台与障碍','交换节点','检测与阻挡','护盾与加密','资源与回收','守护进程','操作','动态路由']][j]
 let more=['实线为当前路线，虚线为预览。金色旧链路使地面速度减半并揭露木马。','带十字的高台部署远程与支援设备。机柜、公网流与气隙无法通行或建造。','金环为直通，隔离会改道。解除后旁路开放，8 秒后可再次隔离。防火墙隔离另需 2 情报。','沙箱揭露潜伏和伪装。阻挡会揭露目标并令其停下，超出容量的敌人通过。','护盾优先吸收伤害。加密暂停攻击、技能和治疗，仍可阻挡与隔离。修复技能或备份还原可解密。','交战和击杀增加算力。守住隔离设备、击杀重点目标和完成波次获得情报。撤下返还 55% 基础算力。','抵御蛰影，维持各入口业务连通。泄漏损失完整度，洪泛团扣 3，首领扣 16，其余扣 1。','拖放或按 1–9 选择卡片，左键选点，面板确认。R 旋转，Esc 取消，空格启动或暂停。','按通行时间选择最近的中枢。隔离时所有地面单位同步改道。红叉代表连通性冲突。']
 dialog('汐域 / 系统图鉴','<div class="row">'+['设备手册','威胁档案','应急道具','系统与地形'].map((n,i)=>btn(n,'book'+i,i===j?'sel':'')).join('')+'</div><div class="grid">'+data.map((n,i)=>'<div class="entry"><small>'+(j===0?loc[i]+' · '+hp[i]:j===1?'HP '+life[i]:j===2?[24,22,14][i]+' 秒':'')+'</small><b style="color:'+(j===1?'#ff9381':colors[j===2?i+6:i])+'">'+icon(j===1?20:j===2?i+6:i)+n+'</b><p>'+[desc,risks,desc.slice(6),more][j][i]+'</p></div>').join('')+'</div>','book')
}
function report(win){done=true;dialog('事件报告　/　'+(win?'防御成功':'中枢离线'),'<p>'+g[0]+'　守护进程已结束</p><h2>拦截 '+kills+'　损失设备 '+loss+'</h2><p>波次 '+wave+' / '+(14+m)+'　完整度 '+hull+'　用时 '+Math.floor(clock)+' 秒</p>'+btn('重开本图','start','primary')+btn('返回战区选择','home'))}
function notify(s){if(demo||home)return;$('toast').textContent=s;msgUntil=performance.now()+3100}
function clear(){selected=aim=preview=drag=null;hand=-1;panel.innerHTML='';document.querySelectorAll('.card').forEach(a=>a.classList.remove('sel'))}
function pick(i){clear();hand=i;dir=2;$('card'+i).classList.add('sel');inspect()}
function title(n){return '<div class="row spread"><b>'+n+'</b>'+btn('×','cancel')+'</div>'}
function inspect(c){
 aim=c;preview=null
 let k=hand,legal=c&&can(c,k)
 if(legal&&(nodes.includes(c)&&k!==8||k===7))preview=check(k===7?{down:c}:{block:[c]})
 let why=c&&!legal?(c.cool>clock?'旁路保护 '+Math.ceil(c.cool-clock)+' 秒':'位置不可用，请选择'+loc[k]):preview?.bad?'拒绝封路 · '+(preview.bad.title||'在途程序')+' 无法通行':''
 panel.innerHTML=title(names[k]+'　'+price(k,c))+'<p>'+desc[k]+(k>=6?' 冷却 '+[24,22,14][k-6]+' 秒。':'')+'</p><strong>'+(why||(!c?'拖放或点选'+loc[k]:(c.title||c.type)+'　'+(preview?'虚线预览':'')+(preview?'<br>'+preview.lines.map((p,i)=>starts[i].label+' → '+(p.at(-1)?.label||'×')).join('　'):'')))+'</strong><br>'+(k===3?btn('↻ 朝向 '+['南','东','北','西'][dir],'turn'):'')+(c&&!why?btn('确认'+(k<6?'部署':'使用'),'confirm','primary','confirm'):'')+btn('取消','cancel')
}
function can(c,k){if(k===8)return !!c.t&&c.t.k<6;if(k===7)return roads.includes(c)&&!closed(c)
 return !c.t&&!closed(c)&&c.cool<=clock&&(k===0?nodes.includes(c)||c.type==='链路':k===1?c.type==='链路':k===2||k===6?nodes.includes(c):c.type==='设备平台')}
function confirm(){
 let c=aim,k=hand;if(!c||k<0)return;inspect(c)
 if(!can(c,k)||preview?.bad)return notify('操作被拒：请检查投放位置和连通性')
 let n=intel[k]+(k===0&&nodes.includes(c)?2:0)
 if(cpu<cost[k]||int<n)return notify('资源不足')
 if(cd[k-6]>clock)return notify('道具冷却中')
 cpu-=cost[k];int-=n;if(k>=6)cd[k-6]=clock+[24,22,14][k-6]
 clear();if(k<7)build(c,k,dir)
 if(k===7){for(let a of roads)if(dist(a,c)<=2.15)a.slow=clock+12;reroute();ring(c,gold,2.15)}
 if(k===8){c.t.h=Math.min(c.t.max,c.t.h+.55*c.t.max);c.t.crypt=0;ring(c,cyan,1)}
 tone(680)
}
function select(a){
 clear();selected=a;if(!a)return
 if(!a.o){panel.innerHTML=title(a.title||a.type)+'<p>'+a.type+'　['+a.x+', '+a.z+'] '+(a.cool>clock?'旁路保护 '+Math.ceil(a.cool-clock)+' 秒 ':'')+(slow(a)?'旧协议 · 半速':'')+(nodes.includes(a)?'旁路直通':'')+(a.lock>clock?'已锁死':'')+'</p>';return}
 let k=a.k,b=k===1||k===3,branch=k===1?['镜像','反制']:['贯穿','压制']
 panel.innerHTML=title(a.enemy?foes[k]:names[k]+(k<6?'　Lv.'+a.lv:'')+(a.branch?' '+branch[a.branch-1]:''))+'<strong id="health"></strong><p>'+(a.enemy?risks:desc)[k]+(!a.enemy&&a.r?'　范围 '+a.r.toFixed(2):'')+'</p>'+(a.enemy||k===6?'':(a.lv===1?(b?branch.map((s,i)=>btn(s+' ▣55 ◇2','up'+(i+1))).join(''):btn('升级 ▣55','up0')):'')+([1,5].includes(k)?btn('技能','skill','primary','skill'):'')+(k===3?btn('旋转','turn'):'')+btn('撤下 +'+Math.floor(cost[k]*.55),'sell'))
 hud()
}
function action(s){
 let i=+s.at(-1),a=selected
 if(s.startsWith('map'))init(i,true)
 else if(s.startsWith('play'))init(i,false,true)
 else if(s.startsWith('book'))book(i||0)
 else if(s.startsWith('hand'))pick(i)
 else if(s.startsWith('up')&&a&&a.lv===1){
 if(cpu<55||i&&int<2)return notify('升级资源不足')
 cpu-=55;if(i)int-=2;a.lv=2;a.branch=i;a.max+=100;a.h+=100;if(a.k===2)a.shield+=160;if(i===1&&a.k===1||a.k===4)a.r+=.75;model(a);select(a);ring(a,gold,1.1)
 }else switch(s){
 case 'sound':muted=!muted;if(!muted){audio??=new AudioContext();audio.resume();tone(550)}else audio?.suspend();$('sound').innerHTML=icon(muted?13:14);break
 case 'demos':dialog('实战演示',demoNames.map((n,i)=>btn(icon(11)+'　0'+(i+1)+'　'+n+'　 /　'+maps[i][0]+'　 <em>18 s</em>','play'+i)).join(''));break
 case 'start':init(m);break
 case 'home':init(m,true);break
 case 'close':if(!done)modal.innerHTML='';else init(m,true);break
 case 'menu':dialog('守护进程　/　已挂起',btn('继续防守','close','primary')+btn('重开本图','start')+btn('实战演示','demos')+btn('返回战区选择','home')+'<p>音量　<input type="range" max="100" value="'+volume*100+'"></p>');break
 case 'wave':startWave();break
 case 'pause':paused=!paused;$('pause').innerHTML=icon(paused?11:12);notify(paused?'进程暂停 · 可调整部署':'进程恢复');break
 case 'speed':rate=rate===1?2:rate===2?3:1;put('speed',rate+' ×');break
 case 'reset':resetCam();break
 case 'cancel':clear();break
 case 'confirm':confirm();break
 case 'turn':if(hand===3){dir=(dir+1)%4;inspect(aim)}else if(a?.k===3&&!a.enemy){a.d=(a.d+1)%4;a.target=null}break
 case 'skill':skill(a);break
 case 'sell':if(nodes.includes(a.c)&&!preview){preview=check({open:a.c});panel.innerHTML+=btn('确认旁路直通','sell','primary');break}cpu+=Math.floor(cost[a.k]*.55);remove(a);break
 }}

function stroke(pts,color,width=2,dash=[]){
 ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width*S;ctx.setLineDash(dash.map(v=>v*S));ctx.stroke();ctx.setLineDash([])
}
function tag(p,s,col,size=13,bg=true){
 ctx.font='bold '+size*S+'px Microsoft YaHei, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 if(bg){let w=ctx.measureText(s).width+14*S;ctx.fillStyle='#041323ee';ctx.beginPath();ctx.roundRect(p[0]-w/2,p[1]-size*S*.84,w,size*S*1.68,4*S);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=S;ctx.stroke()}
 ctx.fillStyle=col;ctx.fillText(s,...p)
}
function area(c,r,col,d=null){
 let pts=[],span=d===null?Math.PI:Math.PI/3
 if(d!==null)pts.push(project(c,.36))
 for(let i=0;i<=56;i++){let a=d*Math.PI/2-span+span*i/28;pts.push(project({x:c.x+r*Math.sin(a),z:c.z+r*Math.cos(a)},.36))}
 pts.push(pts[0]);stroke(pts,col,1.7);ctx.fillStyle=col+'26';ctx.fill()
}
function draw(){
 camera();animate();renderer.render(scene,cam);ctx.clearRect(0,0,W,H);ctx.lineCap=ctx.lineJoin='round'
 function line(l,i,pre){
 let col=routes[i],pts=l.map(c=>{let [x,y]=project(c,.21);return [x+(i-1)*5*S,y+(i-1)*4*S]})
 if(!pts.length)return
 ctx.globalAlpha=preview&&!pre?.35:.95;ctx.shadowBlur=7*S;ctx.shadowColor=col
 stroke(pts,'#0b142a',pre?5:6,pre?[9,6]:[]);stroke(pts,col,pre?3.5:3,pre?[9,6]:[]);ctx.shadowBlur=0
 if(!pre)for(let j=0;j<pts.length-1;j++){
 let [x,y]=pts[j],[u,v]=pts[j+1],t=world%1,dx=(u-x)*.09,dy=(v-y)*.09,X=mix(x,u,t),Y=mix(y,v,t)
 stroke([[X-dx-dy,Y-dy+dx],[X,Y],[X-dx+dy,Y-dy-dx]],'#fffbe6',2)
 }
 ctx.globalAlpha=1
 }
 paths.forEach((l,i)=>line(l,i,false));packets();preview?.lines.forEach((l,i)=>line(l,i,true))
 for(let c of roads){
 let p=project(c,.27)
 if(c.slow>clock)area(c,.43,'#ffbb54')
 if(nodes.includes(c)&&!c.t&&c.lock<=clock)tag(p,c.cool>clock?''+Math.ceil(c.cool-clock):'◇','#ffda67',13)
 if(c.lock>clock||warning?.cells.includes(c)){if(c.lock>clock){let [x,y]=project(c,.3);ctx.fillStyle=c.lockKind===7?'#150321':'#f9124555';ctx.beginPath();ctx.ellipse(x,y,22*S,17*S,0,0,7);ctx.fill();tag([x,y],'×','#ff4a50',22,false)}area(c,.65+.1*Math.sin(clock*9),'#ff3852');tag(project(c,.9),c.lock>clock?(c.lockKind===7?'黑洞':'锁死'):'⚠ '+Math.ceil(warning.time-clock),'#ff5564',16)}
 }
 for(let c of [...starts,...ends]){let i=starts.indexOf(c),col=i<0?'#67ffda':routes[i]
 tag(project(c,1.79),c.label+(home?'':(i>=0?' → '+paths[i].at(-1).label:' '+c.title)),col,home?15:13)}
 if(!home){
 let c=aim||hover
 if(hand>=0&&!aim&&!demo){for(let spot of tiles)if(can(spot,hand)){let [x,y]=project(spot,.33);ctx.fillStyle=colors[hand];ctx.beginPath();ctx.arc(x,y,3*S,0,Math.PI*2);ctx.fill()}}if(hand>=0&&c){let col=can(c,hand)&&!preview?.bad?colors[hand]:'#ff4455';area(c,Math.max(.51,hand===0&&nodes.includes(c)?1.12:ranges[hand]),col,hand===3?dir:null);area(c,.48,col);if(drag&&aim)tag(project(c,1.5),names[hand],col,14)}
 if(selected){area(selected,selected.r||.54,'#81ffdd',selected.k===3&&!selected.enemy?selected.d:null)}
 if(preview?.bad)tag(project(preview.bad,.8),'× 封路','#ff554c',17)
 if(changed?.until>clock)tag([W/2,7.2*S*14],'路由更新　'+changed.diff.map(c=>c.label+' → '+paths[starts.indexOf(c)].at(-1).label).join('  /  '),'#63ffde',15)
 for(let e of enemies)if(e.block)stroke([project(e,e.y+.3),project(e.block,.78)],'#ff994a',3,[3,3])
 for(let a of [...towers,...enemies]){
 let [x,y]=project(a,a.height+a.y+.12),w=(a.enemy?a.k>=6?85:28:42)*S
 ctx.fillStyle='#081422';ctx.fillRect(x-w/2-1,y-1,w+2,6*S);ctx.fillStyle=a.enemy?'#ff485f':'#51ffc1';ctx.fillRect(x-w/2,y,w*a.h/a.max,4*S)
 if(a.shield){ctx.fillStyle='#69ccff';ctx.fillRect(x-w/2,y-3*S,w*Math.min(1,a.shield/100),2*S)}
 let status=a.enemy?(a.k>=6?foes[a.k]+' · '+['Ⅰ','Ⅱ','Ⅲ'][a.stage-1]:a.freeze>clock?'诱捕':a.hidden?'伪装':a.drag>clock?'↓':a.block?'阻挡':''):a.crypt>clock?'加密':nodes.includes(a.c)?'隔离'+(a.k===6?' '+Math.ceil(a.until-clock):''):a.lv===2?'Ⅱ':''
 if(status)tag([x,y-11*S],status,a.enemy||a.crypt>clock?'#ff946e':'#66ffdf',11)
 }
 hud()
 if(demo)demoOverlay()
 }
}
const ray=new T.Raycaster()
function point(x,y){
 ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam)
 let p=ray.ray.intersectPlane(new T.Plane(V(0,1,0),-.17),V())
 if(p&&p.x>=-.5&&p.x<12.5&&p.z>=-.5&&p.z<8.5)return tile(Math.round(p.x),Math.round(p.z))
}
let mid
onpointerdown=e=>{
 if(exp||demo||home||modal.innerHTML)return
 if(e.button===1){mid=true;e.preventDefault();return}
 if(e.button!==0)return
 let el=e.target.closest('button')
 if(el){if(el.classList.contains('card')){pick(+el.dataset.act.at(-1));drag=true}return}
 if(e.target.closest('aside,.pane'))return
 let c=point(e.clientX,e.clientY)
 if(hand>=0){if(hand===8){let a=towers.find(t=>{let [x,y]=project(t,t.y+.65);return Math.hypot(x-e.clientX,y-e.clientY)<22*S});if(a)c=a.c}if(c)inspect(c);return}
 let a=[...enemies,...towers].find(a=>{let [x,y]=project(a,a.y+a.height*.55);return Math.hypot(x-e.clientX,y-e.clientY)<22*S})
 select(a||c?.t||c)
}
onpointermove=e=>{
 if(home||demo||exp)return
 if(mid){if(e.shiftKey){let v=(cam.right-cam.left)/W;focus.addScaledVector(V(1,0,0).applyQuaternion(cam.quaternion),-e.movementX*v).addScaledVector(V(0,1,0).applyQuaternion(cam.quaternion),e.movementY*v)}
 else {yaw-=e.movementX*.007;pitch=clamp(pitch+e.movementY*.007,.22,1.54)}return}
 hover=point(e.clientX,e.clientY)
 if(drag&&hover!==aim)inspect(hover)
}
onpointerup=e=>{mid=false;if(drag){drag=false;let c=point(e.clientX,e.clientY);if(c)inspect(c)}}
onwheel=e=>{if(!home&&!demo&&!modal.innerHTML)zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.55,3.5)}
oncontextmenu=e=>{e.preventDefault();if(!demo&&!exp)clear()}
onclick=e=>{let b=e.target.closest('button');if(!b||exp||b.classList.contains('card')||demo&&b.dataset.act!=='home')return;tone(490,.07);action(b.dataset.act)}
oninput=e=>volume=e.target.value/100
onkeydown=e=>{if(exp)return;if(e.key==='Escape'){action(demo?'home':modal.innerHTML?'close':hand>=0||selected?'cancel':home?'demos':'menu');return}
 if(home||demo||modal.innerHTML)return
 if(e.key===' '){e.preventDefault();action(active?'pause':'wave')}
 if(e.key==='r')action('turn');if(+e.key>0)pick(+e.key-1);if(e.key==='Enter')confirm()}
function setupDemo(){
 wave=[7,10,16][m];active=true;cpu=240
 let sets=[
 [[1,3,3,1],[9,4,4],[7,4,3,1],[6,5,0],[5,6,5]],
 [[9,4,2],[3,5,3,3],[1,5,4],[2,6,0],[8,5,3,1],[10,6,5]],
 [[2,5,3,1],[3,5,0],[4,6,5],[3,3,1],[8,5,4],[10,4,3,3],[9,6,0]]][m]
 for(let [x,z,k,d] of sets){let c=tile(x,z);if(k>=3&&c.type!=='设备平台')c=tiles.filter(t=>!t.t&&t.type==='设备平台').sort((a,b)=>dist(a,c)-dist(b,c))[0];build(c,k,d)}
 if(m===0){queue.push({k:2,i:0,time:2.88});spawn(1,0,tile(2,5));spawn(0,0,tile(3,5));spawn(3,1,tile(10,3));spawn(0,1,tile(10,4))}
 if(m===1){nodes[1].t.h=350;spawn(1,1,tile(9,3));spawn(1,2,tile(10,2));spawn(3,0,tile(2,3));spawn(0,0,tile(2,5))}
 if(m===2){let b=spawn(8,0,tile(6,1));b.h=1270;spawn(3,1,tile(3,3));spawn(1,2,tile(9,6));spawn(0,1,tile(3,4));spawn(3,2,tile(9,5))}
 for(let j=0;j<11;j++)starts.forEach((c,i)=>queue.push({k:[0,2,0,3,1,5,4][(j+2*i)%7],i,time:j*1.25+i*.22+(!m&&!i?2.6:0)}))
}
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
function direct(){
 let t=clock
 if(m===0&&t>=2.25&&scriptStep===0){pick(2);scriptStep++}
 if(m===0&&t>=3.52&&scriptStep===1){inspect(nodes[0]);scriptStep++}
 if(m===0&&t>=5.85&&scriptStep===2){confirm();scriptStep++}
 if(m===1&&t>=3.15&&scriptStep===0){pick(7);scriptStep++}
 if(m===1&&t>=4.48&&scriptStep===1){inspect(tile(2,3));scriptStep++}
 if(m===1&&t>=5.9&&scriptStep===2){confirm();scriptStep++}
 if(m===2){let b=enemies.find(a=>a.k===8)
 if(t>=2&&scriptStep===0){if(b)b.h=820;scriptStep++}
 if(t>=5.4&&scriptStep===1){select(towers.find(a=>a.k===5));scriptStep++}
 if(t>=7.25&&scriptStep===2){if(selected)skill(selected);scriptStep++}
 if(t>=9&&selected)clear()}
}
function demoCam(){
 let t=clock,f=smooth((t-.5)/3)*(1-smooth((t-14)/3.7)),pan=smooth((t-6)/8)
 zoom=1+f*.39;focus.set(mix(6,mix([3.9,6.4,4.6][m],[7,4,7][m],pan),f),0,mix(4,3.5+pan*1.2,f));yaw=-.23+f*pan*.38
}
function demoOverlay(){
 let t=clock,text=[
 ['西边界告急，办公网段正遭入侵','拖入网闸 · 预览 A 经 DMZ 与 B 汇流','西边界已隔离，办公网段威胁掉头','汇流区集中拦截 · 洪泛团正在反击'],
 ['三路洪峰 · 洪泛团正冲击汇聚网闸','向 A 的专线投放协议降级','网闸失守，C、B 恢复至东区数据中心','旧协议拖慢 A 路，支援东区防御'],
 ['蛰影提权 · 运维环即将锁死','锁死生效，检查修复进程','冗余切换 · 清除加密并展开护盾','双侧通道接战，维持核心连通']][m][t<[2.2,3.1,4][m]?0:t<[5.85,5.9,7.25][m]?1:t<11?2:3]
 put('sub',text);$('progress').style.width=t/18*100+'%'
 let center=id=>{let r=$(id)?.getBoundingClientRect();return r?[r.x+r.width*.5,r.y+r.height*.5]:[W*.83,H*.3]},a=[W*.64,H*.52],b=m===2?project(towers.find(a=>a.k===5)||tile(4,4),1):center('card'+(m===0?2:7)),c=m===2?b:project(m===0?nodes[0]:tile(2,3),.25),d=center(m===2?'skill':'confirm')
 let times=[[2.25,3.52,5.85],[3.15,4.48,5.9],[5.4,5.4,7.25]][m],p=a
 function move(q,u){p=p.map((v,i)=>mix(v,q[i],smooth(u)))}
 move(b,(t-times[0]+1.18)/1.05);if(m!==2)move(c,(t-times[0])/1.26)
 move(d,(t-times[2]+1.12)/.93)
 let o=$('cursor');o.style.left=p[0]+'px';o.style.top=p[1]+'px';o.style.display=t>times[2]+.04?'none':'block';o.innerHTML=icon(21)+(hand>=0&&t<times[1]?'<b>'+names[hand]+'</b>':'')
}
function resize(){W=innerWidth;H=innerHeight;S=Math.min(W/1536,H/864);document.documentElement.style.fontSize=14*S+'px';renderer.setSize(W,H);$('overlay').width=W;$('overlay').height=H}
function render(){if(innerWidth!==W||innerHeight!==H)resize();if(demo)demoCam();draw()}
let last=performance.now(),acc=0
function loop(now){
 requestAnimationFrame(loop);let dt=clamp((now-last)/1000,0,.15);last=now;if(exp)return
 if(!paused&&!modal.innerHTML&&!done){world+=dt*rate;if(!home){acc+=dt*rate;while(acc>=1/60&&!done){tick(1/60);acc-=1/60}if(demo&&clock>=18)init(m,true)}}
 music();render()
}
onresize=()=>{resize();render()};resize();init(0,true);requestAnimationFrame(loop)
window.videoExport={runs:['demo-1','demo-2','demo-3'],async begin(id,opt){exp=true;document.body.className='export';fps=opt.fps;world=0;init(this.runs.indexOf(id),false,true);render();return {frames:Math.round(18*fps)}},async frame(i){let n=Math.floor(i*60/fps+1e-7);while(stepNo<n){tick(1/60);stepNo++}world=i/fps;render()},end(){exp=false;document.body.className='';init(m,true)}}





function lightSprite(p,x,y,z,color,size,opacity=.56){
 if(!lightSprite.tex){
 let ca=document.createElement('canvas');ca.width=ca.height=128;let context=ca.getContext('2d'),r=context.createRadialGradient(64,64,0,64,64,64)
 ;[[0,1],[.13,.82],[.34,.35],[.68,.08],[1,0]].forEach(([t,a])=>r.addColorStop(t,'rgba(255,255,255,'+a+')'));context.fillStyle=r;context.fillRect(0,0,128,128);lightSprite.tex=new T.CanvasTexture(ca)}
 let mat=materials['light'+color+opacity]??=new T.SpriteMaterial({map:lightSprite.tex,transparent:true,color,opacity,depthWrite:false,blending:T.AdditiveBlending,fog:false})
 let sprite=new T.Sprite(mat);p.add(sprite);sprite.scale.setScalar(size);sprite.position.set(x,y,z);return sprite
}
function blast(a,col,scale=1){
 let o=group(actors,a.x,a.y+.32,a.z)
 lightSprite(o,0,0,0,col,1.4*scale)
 for(let i=0;i<7;i++){let b=B(o,i%3?col:white,0,0,0,.055,.055,.2,true);b.rotation.set(i*.9,i*.65,0)}
 effects.push({o,start:clock,len:.34,sparks:scale})
}
function details(a){
 let {head:q,k,enemy:e,col}=a,red=0xb61242,dark=0x281633
 if(!e){
 for(let i=0;i<8;i++){let r=group(a.o);r.rotation.y=(i+.5)*Math.PI/4;B(r,ice,0,.092,.44,.19,.076,.054);B(r,col,0,.093,.47,.074,.033,.015,true)}
 if(k===3){for(let j of [-1,1]){B(q,navy,j*.212,1.025,.02,.05,.07,.37)
 for(let i=0;i<3;i++)B(q,col,j*.22,1.067,.13-i*.08,.063,.016,.04,true)}
 lightSprite(q,0,.84,.93,col,.7)
 }else lightSprite(q,0,.84,.13,col,1.4)
 if(k===1){for(let i=0;i<3;i++)R(q,col,0,.76+i*.12,0,.55+i*.09,.022)}
 if(k===0||k===2){for(let i=-1;i<=1;i++)for(let j of [-1,1])B(q,navy,i*.29,.63+j*.1,.24,.21,.035,.03)}
 if(k===4){for(let i of [-1,1])R(q,white,0,.91,0,.71,.013,i*.86)}
 if(k===5)R(q,navy,0,1,-.06,.65,.055,0)
 if(a.branch===2&&k===1)for(let i of [-1,1])mesh(q,cone,gold,i*.38,1,0,.17,.59,.17)
 }else{
 lightSprite(q,0,.32,.33,col,k>=6?1.2:.76)
 if(k===1){C(q,red,0,.58,0,.68,.2,6);C(q,0xf84d28,0,.71,0,.54,.09,6);for(let i of [-1,1])B(q,dark,i*.13,.76,0,.072,.05,.39)}
 if(k===3){mesh(q,gem,col,0,.83,0,.4,.55,.4,true);R(q,0xff56a8,0,.74,0,.72,.04)}
 if(k===7)for(let i=0;i<3;i++){let r=group(q);r.rotation.y=i*2.094;mesh(r,gem,0xbf6dff,0,.87,.53,.34,1.1,.33,false,.48)}
 if(k===8){for(let i of [-1,1]){mesh(q,cone,red,i*.36,.85,0,.28,1.05,.31,false,0,0,-i*.43);B(q,gold,i*.15,.56,.34,.15,.05,.08,true)}}
 }
}
function packets(){
 for(let i=0;i<paths.length;i++){
 let l=paths[i],s=(world*.72+i*2.4)%(l.length-1),j=Math.floor(s)
 if(l.length<2||!l[j]||!l[j+1])continue
 let pos={x:mix(l[j].x,l[j+1].x,s-j),z:mix(l[j].z,l[j+1].z,s-j)}
 let [x,y]=project(pos,.44)
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.shadowBlur=10*S;ctx.shadowColor='#6bffff';ctx.fillStyle='#dfffff';ctx.fillRect(-3*S,-3*S,6*S,6*S);ctx.restore()
 }
}
