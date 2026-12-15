function integrate(z,u,wind,heading,fault,r){
 let dt=1/30,t=z.t+dt,{x,y,vx,vy,roll,spin,yaw,angle,rpm,hit}=z,Z=z.z
 if(hit)return {...z,t,angle:angle+rpm*dt,rpm:rpm*.89,roll:roll+(.98-roll)*.13}
 fault=fault||z.fault
 rpm+=((fault?3:36)-rpm)*.075;angle+=rpm*dt
 spin+=(4*roll+.52+wind*.16+Math.sin(t*4)*.4+(fault?2.3:u.rudder))*dt
 roll+=spin*dt
 yaw+=((heading*Math.PI/180-yaw)*1.5+(fault?3.8:0))*dt
 let lift=(fault?4:Math.min(25,Math.max(0,u.lift)))*Math.min(1,rpm/28)
 vy+=(lift*Math.cos(roll)-9.81-vy*.12)*dt;y+=vy*dt
 vx+=((u.thrust||0)*Math.cos(yaw)+wind*.45-vx*.56)*dt
 x+=vx*dt;Z+=((u.thrust||0)*-Math.sin(yaw)+roll*.9)*dt
 let floor=Math.max(0,...r.parts.filter(a=>a.solid).map(a=>{
 let u=(a.p[0]-x)*2/a.d[0],v=(a.p[2]-Z)*2/a.d[2],l=Math.hypot(u,v)
 if(a.type=='ball')return l<1?a.p[1]+a.d[1]*Math.sqrt(1-l*l)/2:0
 if(a.type=='cone')return l<1?a.p[1]+a.d[1]*(.5-l):0
 if(a.type=='tube'&&l>1)return 0
 return Math.abs(u)<=1&&Math.abs(v)<=1?a.p[1]+a.d[1]/2:0}))
 if(y<=floor){if(vy< -3||Math.abs(roll)>.72||floor>z.y+.4)hit=t;y=floor;vy=0}
 return {t,x,y,z:Z,vx,vy,roll,spin,yaw,angle,rpm,hit,fault,u,wind,heading}}
const asset=(()=>{
 let r={weather:{time:'16:30',warn:8.8},grass:3600,sky:'#acd8ec',light:[12,23,10],camera:[5,3,10],duration:15,parts:[],record:[]}
 let seed=781,rand=()=>((seed=seed*16807%2147483647)/2147483647)
 let group='body',purple='#6932bd',gold='#ffbf1a',ink='#202039',glass='#144467',white='#fff7dc'
 function add(name,type,c,p,d,rot=[0,0,0],extra={}){r.parts.push({solid:['草地','松林','停机坪','树干','丘陵','屋顶'].includes(name),name,type,c,p,d,rot,group,...extra})}
 const box=(n,c,p,d,rot,ext)=>add(n,'box',c,p,d,rot,ext),ball=(n,c,p,d)=>add(n,'ball',c,p,d),tube=(n,c,p,d,rot)=>add(n,'tube',c,p,d,rot)
 ball('主机舱',purple,[0,1.23,0],[3.85,1.87,1.85])
 ball('驾驶舱',glass,[.9,1.39,0],[2.34,1.48,1.74])
 ball('机腹',gold,[.32,.85,0],[3.48,1.05,1.81])
 ball('发动机',purple,[-.61,2,0],[2.25,.77,1.23])
 for(let i of [-1,1]){
 box('滑橇',ink,[.07,.095,i*.87],[3.31,.14,.14])
 box('滑橇前端',gold,[1.86,.16,i*.87],[.46,.14,.14],[0,0,.37])
 for(let x of [-.88,.86])box('起落架支撑',ink,[x,.43,i*.69],[.107,.8,.12],[i*-.48,0,0])
 box('舱门',purple,[-.31,1.23,.9*i],[1.32,1.13,.135])
 box('编号 24',purple,[-.31,1.23,.974*i],[1.19,.9,.025],[0,i<0?Math.PI:0,0],{text:'24'})
 box('座舱立柱',gold,[.43,1.54,.85*i],[.09,1,.085],[0,0,-.23])
 box('挡风框',gold,[1.59,1.62,.56*i],[.09,.99,.084],[0,0,.76])
 tube('排气管',ink,[-1.52,2.06,i*.43],[.37,.75,.37],[0,0,1.57])
 for(let j=0;j<6;j++)box('散热格栅',ink,[-.92+j*.12,2.03,i*.602],[.055,.23,.04],[0,0,-.27])
 ball('航行灯',i==1?'#ff4337':'#00ff98',[-1.15,1.5,.76*i],[.16,.16,.16])
 }
 box('尾梁',purple,[-3,1.5,0],[4.15,.42,.42],[0,0,-.139])
 for(let j=0;j<3;j++)box('警戒带',gold,[-3.64-j*.37,1.59+j*.05,0],[.19,.447,.45],[0,0,-.14])
 box('垂尾',gold,[-4.79,2.11,0],[.55,1.95,.175],[0,0,.32])
 box('水平尾翼',purple,[-4.21,1.66,0],[.61,.11,2.41])
 tube('旋翼轴',ink,[0,2.46,0],[.21,.74,.21])
 tube('旋翼毂',gold,[0,2.85,0],[.55,.21,.55])
 group='main'
 for(let i=0;i<4;i++){let a=i*Math.PI/2+.25
 for(let [l,d,c] of [[2.25,4.45,ink],[4.61,.33,gold]])box('主旋翼 '+(i+1),c,[l*Math.cos(a),0,-l*Math.sin(a)],[d,.067,.245],[0,a,0])}
 group='tail'
 for(let a of [0,1.57])box('尾旋翼',ink,[0,0,0],[1.67,.132,.085],[0,0,a])
 ball('尾桨毂',gold,[0,0,.09],[.27,.27,.23])
 group='world'
 box('草地','#80a76c',[12,-.22,0],[400,.44,400])
 for(let x of [0,34]){
 tube('停机坪','#475666',[x,.045,0],[11,.09,11])
 add('着陆圈','ring',white,[x,.11,0],[8,.1,8])
 for(let j of [-1,1])box('标志',white,[x+j, .12,0],[.5,.01,4])
 box('标志',white,[x,.124,0],[2,.01,.55])
 }
 for(let i=0;i<19;i++){
 let x=rand()*125-40,z=-13-rand()*31,h=2+rand()*8
 box('机库',i%2?'#e1c1a0':'#829aa9',[x,h/2,z],[8,h,6],[],{solid:true})
 box('屋顶','#496274',[x,h,z],[8.35,.32,6.31])
 for(let j=-2;j<=2;j++)box('窗','#325364',[x+j*1.33,h*.65,z+3.02],[1,.87,.08])
 }
 for(let i=0;i<65;i++){
 let a=rand()*6.28,l=68+rand()*43
 add('远山','cone',i%2?'#70949c':'#588486',[15+l*Math.cos(a),0,l*Math.sin(a)],[30+rand()*42,19+rand()*47,40])
 }
 for(let i=0;i<130;i++){
 let x=rand()*125-40,z=(rand()>.6?1:-1)*(10+rand()*45),h=2+rand()*5
 tube('树干','#80533d',[x,h*.22,z],[.35,h*.48,.35])
 add('松林','cone',['#236858','#438266','#3f7956'][i%3],[x,h*.78,z],[h*.57,h,h*.57])
 }
 for(let i=0;i<32;i++){let x=rand()*150-52,z=(rand()>.5?-1:1)*(17+rand()*36)
 ball('丘陵',i%2?'#77a262':'#6e9854',[x,-.8,z],[16+rand()*22,4+rand()*10,12+rand()*10])}
 r.pivots={main:[0,2.85,0],tail:[-4.83,2.19,.245]}
 let z={x:0,y:.09,z:0,t:0,roll:0,yaw:0,spin:0,angle:0,rpm:0,vx:0,vy:0}
 r.record.push(z)
 for(let i=0;i<450;i++){
 let t=i/30,u={lift:t<1.75?9.8:9.81+1.7*(8-z.y)-1.7*z.vy,rudder:-15*z.roll-5*z.spin,thrust:t<3?0:4}
 z=integrate(z,u,0,t<5?0:27,t>9.45,r);r.record.push(z)}
 return r})()

