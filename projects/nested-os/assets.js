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
const {guide,sceneData,bookData}=stateFile.resources()
