import * as T from './three.module.js'
import {skin} from './skin.js'
import {fluid} from './fluid.js'
const $=id=>document.getElementById(id),V=T.Vector3,vec=(...a)=>new V(...a),clamp=T.MathUtils.clamp,pi=Math.PI
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
document.body.prepend(renderer.domElement)
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.83;renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene,camera=new T.PerspectiveCamera(33,1,.05,120)
scene.background=new T.Color(0xd9e6f5)
scene.fog=new T.FogExp2(0xd9e6f5,.023)
const env=new T.Scene;env.background=new T.Color(0x91abcc)
for(let [x,y,z,a,b] of [[-5,4,2,5,7],[3,5,-4,8,2],[5,1,2,.7,6],[-2,5,1,6,2],[0,-4,0,10,10],[0,0,6,5,1]]){
let m=new T.Mesh(new T.PlaneGeometry(a,b),new T.MeshBasicMaterial({color:new T.Color().setScalar(y>0?5:.09)}));m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m)}
scene.environment=new T.PMREMGenerator(renderer).fromScene(env).texture
scene.environmentIntensity=.58
let sun=new T.DirectionalLight(0xfff6ed,2.05);sun.position.set(-5,10,5);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:30});sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=4;sun.shadow.normalBias=.012;sun.shadow.bias=-.00015
scene.add(sun,new T.HemisphereLight(0xe3f6ff,0xffebdc,.7))
const group=new T.Group;scene.add(group)
function mat(color,extra={}){return new T.MeshPhysicalMaterial({color,roughness:.32,...extra})}
function mesh(g,m,x=0,y=0,z=0,shadow=true){let o=new T.Mesh(g,m);group.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=shadow;return o}
function box(a,b,c,m,...args){return mesh(new T.BoxGeometry(a,b,c),m,...args)}
function cyl(r,h,m,x,y,z){return mesh(new T.CylinderGeometry(r,r,h,144),m,x,y,z)}
function sphere(r,m,...args){return mesh(new T.SphereGeometry(r,48,32),m,...args)}
const metal=()=>mat(0x526381,{metalness:.94,roughness:.155,clearcoat:1}),white=()=>mat(0xb7c7db),dark=()=>mat(0x203553,{metalness:.57}),blue=()=>mat(0x2356ee)
let seed=1,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let specimen=0
let gels=[],balls=[],tank=false,params={},tick=0,run=-1,paused=true,slow=false,exporting=false,mode=0,wave=false,water,ac,aud=false
function sound(f,d=.16,g=.065,end=f*.45,noise=false){
if(!aud||exporting)return
let a=ac.createGain(),t=ac.currentTime,o
if(noise){o=ac.createBufferSource();let b=ac.createBuffer(1,Math.floor(ac.sampleRate*d),ac.sampleRate);let data=b.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;o.buffer=b}
else{o=ac.createOscillator();o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,t+d)}
a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a).connect(ac.destination);o.start();o.stop(t+d)}
$('sound').onclick=()=>{ac??=new AudioContext();ac.resume();aud=!aud;$('sound').textContent='声音　'+(aud?'开':'关')}
let aoCanvas=document.createElement('canvas');aoCanvas.width=aoCanvas.height=128
let ctx=aoCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
gradient.addColorStop(0,'#07142aff');gradient.addColorStop(.57,'#142039ac');gradient.addColorStop(1,'#1d314800');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
let ao=new T.CanvasTexture(aoCanvas)
function shade(size){
let o=mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false}),0,.009,0,false);o.rotation.x=-pi/2;return o}
function sizeFor(g){return 1.85*Math.cbrt(g.cells.length)*g.s}
function stage(){
box(150,.1,150,mat(0xb8cde7),0,-.56,0)
if(tank)return
for(let [r,h,y,m] of [[5.25,.33,-.335,dark()],[5.26,.034,-.181,blue()],[5.29,.16,-.08,white()]])cyl(r,h,m,0,y,0)
for(let i=0;i<120;i++){let a=i*pi/60;box(.017,.004,i%5?.095:.21,mat(i%5?0x95abc7:0x2f5595),5*Math.sin(a),.003,5*Math.cos(a),false).rotation.y=a}
for(let [x,z,r] of [[0,0,1.86],[-3.05,-.57,1.36],[3.04,-.5,1.41]]){
mesh(new T.RingGeometry(r-.012,r,128),mat(0x7b95b1),x,.004,z,false).rotation.x=-pi/2
for(let i=0;i<4;i++){
let a=i*pi/2
box(.026,.004,.13,mat(0x3661af),x+r*Math.sin(a),.005,z+r*Math.cos(a),false).rotation.y=a}}
for(let r of [4.8,5.12])mesh(new T.RingGeometry(r,r+.011,160),mat(0x7f97b8),0,.005,0,false).rotation.x=-pi/2
}
const dt=1/120
function node(p,r){return {p,r,v:vec(),old:p.clone(),grad:vec()}}
const faces=[[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]]
function gel(x,z,size,n,color,k){
let map=new Map,cells=[],s=size/n
for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let l=0;l<n;l++){
let c=[]
for(let a=0;a<8;a++){
let u=i+(a&1),v=j+(a>>1&1),w=l+(a>>2),id=u+v*20+w*400
if(!map.has(id)){
let p=vec(u,v,w).multiplyScalar(s).addScalar(-size/2),q=p.clone().clampScalar(-size*.33,size*.33)
p.sub(q).setLength(Math.min(p.length(),size*.17)).add(q)
p.x*=1-.09*p.y;p.z*=1-.09*p.y
map.set(id,node(p.clone().add(vec(x,size/2,z)),p))}
c.push(map.get(id))}
cells.push(c)}
build(cells,color,k,s,0)}
function build(cells,color,k,s,level){
let ns=[...new Set(cells.flat())],links=[],outer=new Map,tri=[],geo=new T.BufferGeometry()
ns.forEach((a,i)=>{a.i=i;a.adj=new Set})
for(let c of cells){
for(let a of c)for(let b of c)if(a.i<b.i&&!a.adj.has(b)){
a.adj.add(b);links.push({a,b,d:a.r.distanceTo(b.r),lam:0})}
for(let f of faces){let q=f.map(i=>c[i]),key=q.map(a=>a.i).sort().join();if(outer.has(key))outer.delete(key);else outer.set(key,q)}}
let idx=[]
for(let [a,b,c,d] of outer.values()){tri.push(a,b,c,a,c,d);idx.push(a.i,b.i,c.i,a.i,c.i,d.i)}
geo.setIndex(idx);geo.setAttribute('position',new T.BufferAttribute(new Float32Array(ns.length*3),3))
let obj=mesh(geo,mat(color,{roughness:.115,clearcoat:1,clearcoatRoughness:.105,transmission:.71,thickness:1.5,ior:1.31,attenuationColor:new T.Color(color),attenuationDistance:3.9,sheen:.25,sheenColor:new T.Color(color)}))
obj.frustumCulled=false
let g={ns,links,cells,tri,obj,color,k,s,level,center:vec(),mass:ns.length*s**3*.63}
g.update=skin(geo,outer,ns)
g.shade=shade(sizeFor(g)*.89)
g.shade.material.color.set(color).lerp(new T.Color(0xffffff),.32)
// Small trapped bubbles travel with their material cells.
let chosen=cells.filter((c,i)=>((i*233+31)%479)<75)
let airMesh=new T.InstancedMesh(new T.SphereGeometry(1,9,7),mat(0xfffbf3,{metalness:.68,roughness:.115,clearcoat:1}),chosen.length)
group.add(airMesh);airMesh.frustumCulled=false;g.airMesh=airMesh
let transform=new T.Matrix4
g.beads=()=>{chosen.forEach((c,i)=>{
let center=vec();for(let a of c)center.add(a.p)
center.multiplyScalar(.125).lerp(c[i%8].p,.36)
let r=.009+.027*((i*67%37)/37)**3
transform.makeScale(r,r,r);transform.setPosition(center);airMesh.setMatrixAt(i,transform)})
airMesh.instanceMatrix.needsUpdate=true}
g.vol=volume(g,'r');gels.push(g);return g}
let tmp=vec(),ab=vec(),bc=vec()
function volume(g,key){
let t=g.tri,v=0;for(let a of g.ns)a.grad.setScalar(0)
for(let i=0;i<t.length;i+=3){
let a=t[i],b=t[i+1],c=t[i+2],p=a[key],q=b[key],r=c[key]
tmp.crossVectors(q,r);v+=p.dot(tmp);a.grad.add(tmp);b.grad.add(tmp.crossVectors(r,p));c.grad.add(tmp.crossVectors(p,q))}
return v}
function split(g,hit,strength){
let parts=new Map(),axis=random()*pi,origin=hit.r.clone().multiply(vec(.5,1,.5))
for(let c of g.cells){
let p=vec();for(let a of c)p.add(a.r);p.multiplyScalar(.125).sub(origin)
let angle=Math.atan2(p.z+.11*p.y,p.x-.09*p.y)+axis+.18*random()
let id=Math.floor((angle+4*pi)%(2*pi)/(2*pi)*(strength>1.16?4:2))
if(!parts.has(id))parts.set(id,[]);parts.get(id).push(c)}
if(parts.size<2)return
sound(115,.38,.22,22,true);group.remove(g.obj,g.shade,g.airMesh);g.airMesh.dispose();g.airMesh.geometry.dispose();g.airMesh.material.dispose();g.shade.geometry.dispose();g.shade.material.dispose();g.obj.geometry.dispose();g.obj.material.dispose();gels.splice(gels.indexOf(g),1)
for(let cs of parts.values()){
let map=new Map(),dir=vec()
for(let a of new Set(cs.flat())){let b=node(a.p.clone(),a.r);b.v.copy(a.v);map.set(a,b);dir.add(a.r).sub(origin)}
dir.y=0;dir.setLength(Math.min(3.2,strength*1.29));dir.y=.75
for(let a of map.values())a.v.add(dir)
build(cs.map(c=>c.map(a=>map.get(a))),g.color,g.k,g.s,1)}}
function impact(off=0,m=params.mass,h=params.height,z=0,vx=0){
let g=gels[specimen]??gels[0],x=0,y=0,depth=0
for(let a of g.ns){x+=a.p.x;depth+=a.p.z;y=Math.max(y,a.p.y)}
if(run>=0){x=depth=0;y=2.38}
let r=.405+.031*m,b=sphere(r,metal(),x/g.ns.length+off,y+h+r,z+depth/g.ns.length)
balls.push({shade:shade(r*3.7),p:b.position,v:vec(vx,0,0),r,m,b,age:0,cool:0})}
function collide(){
for(let a of balls)for(let b of balls)if(a!==b){
let d=tmp.subVectors(a.p,b.p).length(),r=a.r+b.r
if(d<r&&d>0){tmp.divideScalar(d);let f=b.m/(a.m+b.m),v=ab.subVectors(b.v,a.v).dot(tmp)
a.p.addScaledVector(tmp,(r-d)*f);b.p.addScaledVector(tmp,(d-r)*(1-f))
if(v>0){if(v>1.2)sound(880,.115,.035);a.v.addScaledVector(tmp,1.62*v*f);b.v.addScaledVector(tmp,-1.62*v*(1-f))}}}}
function soft(){
for(let b of balls){b.cool-=dt;b.age+=dt;b.v.y-=15*dt;b.p.addScaledVector(b.v,dt)
if(b.p.y<b.r){b.p.y=b.r;if(b.v.y<-.7)sound(230);b.v.y=Math.abs(b.v.y)*.32;b.v.x*=.967;b.v.z*=.967}
let d=Math.hypot(b.p.x,b.p.z);if(d>5-b.r){tmp.set(b.p.x,0,b.p.z).normalize();b.p.addScaledVector(tmp,5-b.r-d);b.v.addScaledVector(tmp,-1.46*Math.max(0,tmp.dot(b.v)))}
b.b.rotation.z-=b.v.x*dt/b.r}
collide()
for(let g of gels){
g.center.setScalar(0);for(let a of g.ns){g.center.add(a.p);a.old.copy(a.p);a.v.y-=15*dt;a.p.addScaledVector(a.v,dt)}
g.center.divideScalar(g.ns.length);for(let l of g.links)l.lam=0}
for(let i=0;i<gels.length;i++)for(let j=0;j<i;j++){
let g=gels[i],h=gels[j];if(g.center.distanceTo(h.center)>3.5)continue
for(let a of g.ns)for(let b of h.ns){let d=tmp.subVectors(a.p,b.p).lengthSq();if(d<.045&&d>0){tmp.setLength((.213-Math.sqrt(d))*.28);a.p.add(tmp);b.p.sub(tmp)}}}
let cracks=[]
for(let g of gels){
let stiff=params.stiff*g.k,alpha=12/stiff,inv=g.ns.length/g.mass
for(let it=0;it<6;it++){
for(let f=0;f<g.links.length;f++){
let l=g.links[(it+tick)%2?g.links.length-1-f:f]
let d=tmp.subVectors(l.a.p,l.b.p).length()||.001,dl=(l.d-d-alpha*l.lam)/(2+alpha);l.lam+=dl
tmp.multiplyScalar(dl/d);l.a.p.add(tmp);l.b.p.sub(tmp)}
let diff=g.vol-volume(g,'p'),den=0;for(let a of g.ns)den+=a.grad.lengthSq()
for(let a of g.ns){a.p.addScaledVector(a.grad,diff/(den+.001));a.p.y=Math.max(0,a.p.y)}
for(let b of balls){
let rad=b.r+.065;bc.setScalar(0)
for(let j=0;j<g.ns.length;j++){
let a=g.ns[it%2?g.ns.length-1-j:j];let d=tmp.subVectors(a.p,b.p).lengthSq();if(d>=rad*rad)continue
d=Math.sqrt(d)||.01;tmp.divideScalar(d)
let speed=ab.subVectors(b.v,a.v).dot(tmp)
if(speed>1.1&&b.cool<=0){
b.cool=.24;
if(tmp.y<-.68&&speed>3)b.contact={g,speed,bottom:b.p.y};sound(150,.29,.14,39);sound(74,.42,.09,345)
let strength=b.m*speed*speed/(params.tough*280*Math.sqrt(stiff))
if(!g.level&&strength>1&&!g.damage)g.damage={a,strength,start:tick}}
let push=(rad-d)/(inv+1/b.m)
a.p.addScaledVector(tmp,push*inv);bc.addScaledVector(tmp,-push/b.m)
}
b.p.add(bc);b.v.addScaledVector(bc,1/dt)}}
if(g.damage&&tick-g.damage.start>=9)cracks.push([g,g.damage.a,g.damage.strength])
let mean=vec();for(let a of g.ns){a.v.subVectors(a.p,a.old).divideScalar(dt).clampLength(0,16);mean.add(a.v)}
mean.divideScalar(g.ns.length)
for(let a of g.ns){a.v.lerp(mean,.014).multiplyScalar(.995);if(a.p.y<.002){a.v.x*=.84;a.v.z*=.84}
let r=Math.hypot(a.p.x,a.p.z)
if(r>5.12){a.p.x*=5.12/r;a.p.z*=5.12/r;a.v.x*=.5;a.v.z*=.5}}
}
for(let b of balls)if(b.contact?.g){
let c=b.contact
c.bottom=Math.min(c.bottom,b.p.y)
if(c.g.damage||!gels.includes(c.g))b.contact=null
else if(b.v.y>1&&b.p.y>c.bottom+.23){
// Restore part of the contact energy lost in the inelastic position projections.
let recoil=Math.max(0,c.speed*.62-b.v.y)*.85
b.v.y+=recoil
for(let a of c.g.ns)a.v.y-=recoil*b.m/c.g.mass
sound(135,.29,.055,510);b.contact=null}}
for(let c of cracks)if(gels.includes(c[0]))split(...c)
}
import {surface} from './surface.js'
let drawWater,piston,stroke,phase,amplitude,bubbles,air=[],caustic,tex,lightMap
let colors=[0xff521b,0xffcf08,0x5824de],bed=x=>clamp((x-4/6)*.26,0,.75)
async function aquarium(){
density.fill(0);water=await fluid();drawWater=surface(group)
stroke=phase=amplitude=0;air=[]
let glass=mat(0xc6faff,{transparent:true,opacity:.055,depthWrite:false,roughness:.07,side:T.DoubleSide}),edge=mat(0x71bccd,{metalness:.32,roughness:.12}),rail=dark()
box(10.55,.34,3.58,rail,0,-.32,0);box(10.5,.06,3.54,blue(),0,-.15,0)
box(10.15,.16,3.25,white(),0,-.065,0)
for(let s of [-1,1]){
box(.075,4.1,3.24,glass,s*5,2.05,0,false).renderOrder=4
box(10,.028,.046,edge,0,4.1,s*1.605)
box(10,4.1,.038,glass,0,2.05,s*1.61,false).renderOrder=4
box(.06,.045,3.22,edge,s*5,4.1,0)
for(let z of [-1.61,1.61])box(.055,4.12,.055,edge,s*5,2.05,z)
for(let i=1;i<20;i++)box(i%5?.09:.21,.013,.014,rail,4.82,i*.2,s*1.64,false)}
let ramp=box(3,.11,3.15,white(),2.11,.318,0);ramp.rotation.z=Math.atan(.26);box(1.41,.75,3.15,white(),4.26,.375,0)
for(let i=0;i<11;i++)box(.022,.015,3.14,mat(0x456891),i-5,.021+bed(i-5),0,false)
piston=new T.Group;group.add(piston)
function attach(o){piston.add(o)}
attach(box(.17,3.65,3.08,blue(),-.1,1.84,0))
attach(box(.25,.15,3.2,rail,-.09,3.7,0))
for(let z of [-1.42,1.42]){
attach(box(.068,3.55,.05,metal(),.003,1.81,z))
for(let y of [.19,1.78,3.49])attach(sphere(.055,metal(),.038,y,z))}
for(let y of [.24,.38,.52])attach(box(.021,.034,2.66,white(),-.006,y,0))
for(let z of [-1,1]){let rod=cyl(.089,2.25,metal(),-1.18,3.37,z);rod.rotation.z=pi/2;attach(rod);box(1.55,.47,.5,rail,-5.73,3.37,z);for(let x of [-5.07,-6.32])box(.076,.49,.52,metal(),x,3.37,z)}
piston.position.x=-29/6
bubbles=new T.InstancedMesh(new T.SphereGeometry(1,6,5),mat(0xe7ffff,{transparent:true,opacity:.69}),2500);bubbles.count=0;bubbles.frustumCulled=false;group.add(bubbles)
lightMap=new Uint8Array(60*19*4);tex=new T.DataTexture(lightMap,60,19);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter
caustic=mesh(new T.PlaneGeometry(10,3.12,60,19),new T.MeshBasicMaterial({map:tex,transparent:true,blending:T.AdditiveBlending,opacity:.76,depthWrite:false}),0,0,0,false)
caustic.geometry.rotateX(-pi/2);let p=caustic.geometry.attributes.position
for(let i=0;i<p.count;i++)p.setY(i,bed(p.getX(i))+.047)
}
function release(){
for(let l=0;l<2;l++)for(let i=0;i<8&&balls.length<64;i++){
let id=(i+2*l)%3,b=sphere(.25,mat(colors[id],{roughness:.17,clearcoat:1}),-3.57+i*1.01,3.05+random()*1.52,l?-.66:.66)
let band=new T.Mesh(new T.TorusGeometry(.247,.009,6,40),white());b.add(band);band.rotation.y=.8
balls.push({b,p:b.position,v:vec(),m:params['d'+id],id,r:.25,sub:0,flow:vec(),entered:false})}}
let photons=new Float32Array(1140),column=new Float32Array(1140)
let density=new Float32Array(50688*4)
function sample(){
density.fill(0);let d=water.data
for(let i=0;i<d.length;i+=8){
let k=4*(Math.round(d[i])+64*Math.round(d[i+1])+2304*Math.round(d[i+2]))
density[k]++;density[k+1]+=d[i+4];density[k+2]+=d[i+5];density[k+3]+=d[i+6]}
for(let a of balls){
let x=a.p.x*6+32,y=a.p.y*6+1.5,z=a.p.z*6+10.5
let u=0,v=0,w=0,m=0,tot=0
for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let l=-3;l<=3;l++){
let X=Math.round(x)+i,Y=Math.round(y)+j,Z=Math.round(z)+l,dist=(X-x)**2+(Y-y)**2+(Z-z)**2
if(dist<2.4||dist>8||Y<1||Y>34||X<2||X>62||Z<1||Z>20)continue
let k=4*(X+64*Y+2304*Z)
tot++;m+=density[k];u+=density[k+1];v+=density[k+2];w+=density[k+3]}
a.sub=clamp(m/Math.max(1,tot*7.35),0,1)
a.flow.set(u,v,w).divideScalar(Math.max(1,m))
if(!a.entered&&a.sub>.09&&a.v.y<-1){a.entered=true;sound(180,.32,.04);sound(80,.44,.045,25,true)
for(let i=0;i<36;i++)air.push({p:a.p.clone().add(vec(random()-.5,-random()*.33,random()-.5)),life:.5+random()*.94,r:.021+.031*random(),v:a.v.y*.46})}}
}
async function wet(){
let t=tick*dt
let target=wave?params.amp:0
if(run===3){target=t<2.8||t>13.8?0:clamp(.23+(t-2.8)*.21,0,1.68)}
amplitude+=clamp(target-amplitude,-dt*1.5,dt*1.5)
phase+=dt*2*pi*params.freq
let last=stroke;stroke=amplitude*(1-Math.cos(phase))*.5
let vx=(stroke-last)/dt;piston.position.x=(3-32)/6+stroke
if(amplitude>.1&&tick%60===0)sound(45,.86,.024*amplitude,30,true)
for(let a of balls){
let {v,p,flow,sub,id,r}=a,m=a.m=params['d'+id]
v.y+=dt*9.81*(sub/m-1)
let drag=sub*(2.5+1.05*flow.distanceTo(v))/m
v.lerp(flow,Math.min(.28,drag*dt))
if(m<.8&&flow.y>.55&&sub>.18)v.y+=dt*flow.y*2.95
if(m===1&&sub>.72&&flow.length()<.38)v.y+=9.81*(1-sub)*dt
if(sub>.85&&m===1&&Math.abs(flow.y)<.3)v.y*=.95
if(p.y<bed(p.x)+.29&&flow.length()>.52)v.y+=dt*flow.lengthSq()*6.3
p.addScaledVector(v,dt)
let floor=bed(p.x)+r
if(p.y<floor){p.y=floor;if(v.y<-.52)sound(360,.12,.028);v.y=Math.abs(v.y)*.28;v.x*=.993;v.z*=.993;if(floor>.25&&floor<1)v.x-=.014}
if(p.x<piston.position.x+r){p.x=piston.position.x+r;v.x=vx+Math.abs(v.x-vx)*.51}
if(p.x>4.63){p.x=4.63;v.x=-Math.abs(v.x)*.66}
if(Math.abs(p.z)>1.24){p.z=Math.sign(p.z)*1.24;v.z*=-.72}
a.b.rotation.z-=v.x*dt/r;a.b.rotation.x+=v.z*dt/r}
collide()
for(let a of air){a.v+=(.67-a.v)*dt*5;a.p.y+=dt*a.v;a.life-=dt}
air=air.filter(a=>a.life>0)
await water.step(3+stroke*6,vx,balls,tick%2===1,amplitude>.01?1:.985)
if(tick%2===1)sample()
}
function renderTank(){
drawWater(water.data)
let m=new T.Matrix4;bubbles.count=0
for(let a of air){let r=a.r*Math.min(1,a.life*4);m.makeScale(r,r,r);m.setPosition(a.p);bubbles.setMatrixAt(bubbles.count++,m)}
bubbles.instanceMatrix.needsUpdate=true
photons.fill(0)
for(let i=0;i<1140;i++){
let x=i%60+2,z=19-Math.floor(i/60),top=0
for(let y=1;y<30;y++){
let d=density[(x+y*64+z*2304)*4];if(d>=3)top=y+Math.min(1,d/8)}
column[i]=top}
for(let i=60;i<1080;i++){
let x=i%60-.76*(column[i+1]-column[i-1]),y=Math.floor(i/60)-.76*(column[i+60]-column[i-60])
let k=Math.floor(x)+Math.floor(y)*60
if(k<0||k>=1079)continue
x-=Math.floor(x);y-=Math.floor(y)
photons[k]+=(1-x)*(1-y);photons[k+1]+=x*(1-y);photons[k+60]+=y*(1-x);photons[k+61]+=x*y}
for(let i=0;i<1140;i++){let f=clamp((photons[i]-.62)*112,0,255)
lightMap.set([f*.6,f,f,255],4*i)}tex.needsUpdate=true}

const runs=['jelly-center','jelly-multi','jelly-offset','tank-full'],dur=[5.8,6.6,5,19]
let elapsed=0,fps=30,serial=Promise.resolve(),queued=false
function lock(fn){return serial=serial.then(fn).catch(e=>{console.error(e);throw e})}
function controls(){
$('j').className=tank?'':'on';$('w').className=tank?'on':''
$('tag').textContent=tank?'02   /   FLUID DYNAMICS':'01   /   SOFT BODY'
$('title').textContent=tank?'造浪水槽':'果冻冲击'
let fields=tank?[['d0','朱橙',.2,2,.05,.43],['d1','明黄',.2,2,.05,1],['d2','靛紫',.2,2,.05,1.72],['amp','造浪幅度',.1,1.85,.05,1.4,' m'],['freq','造浪频率',.25,.95,.05,.5,' Hz']]:[['stiff','果冻硬度',.15,2,.05,.65],['tough','抗裂强度',.2,3,.05,1.85],['mass','重球质量',.4,6,.1,2.7,' kg'],['height','下落高度',.4,4,.1,2.4,' m']]
$('panel').innerHTML='<h3>'+(tank?'相对密度':'材料与冲击<select id="sample" aria-label="冲击对象"><option>珊瑚红</option><option>薄荷绿</option><option>葡萄紫</option></select>')+'</h3>'+fields.map(([id,name,min,max,step,val,unit=''],i)=>{
params[id]=val;return '<label>'+(tank&&i<3?'<span style="color:#'+colors[i].toString(16)+'">●　</span>':'')+name+'<output id="o'+id+'">'+val.toFixed(2)+unit+'</output><input id="'+id+'" type=range min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label>'}).join('')+(tank?'<nav><button id="wave">开始造浪</button></nav>':'<nav id="modes"><button>正中</button><button>偏心</button><button>连续</button></nav>')+'<button class="on" id="go">'+(tank?'释放球组':'释放重球')+'</button>'
for(let [id,,,,,,unit=''] of fields)$(id).oninput=()=>{params[id]=+$(id).value;$('o'+id).value=params[id].toFixed(2)+unit;if(!tank&&tick===0&&run<0)reset(false)}
if(!tank){$('sample').value=$('sample').options[specimen].value;$('sample').onchange=()=>{specimen=$('sample').selectedIndex;reset(false)}}
if(tank)$('wave').onclick=()=>{run=-1;wave=!wave;paused=false;$('wave').textContent=wave?'停止造浪':'开始造浪'}
else [...$('modes').children].forEach((b,i)=>{b.className=i===mode?'on':'';b.onclick=()=>{mode=i;for(let c of $('modes').children)c.className=c===b?'on':'';if(!tick&&run<0)reset(false)}})
$('go').onclick=()=>lock(async()=>{if(run>=0||(!tank&&tick===0))await init(tank,-1,true);run=-1;paused=false;if(tank)release();else fire(mode)})
}
let events=[]
function fire(m){
if(m===0)impact()
if(m===1)impact(specimen===2?-.46:.46,params.mass,params.height,.08,specimen===2?-.69:.69)
if(m===2){impact(-.38,params.mass*.52,params.height,.32,-.36);events.push([tick+65,()=>impact(.34,params.mass*.8,params.height,-.27,.43)],[tick+131,()=>impact(0,params.mass*1.55,params.height)])}}
async function init(isWater,id=-1,empty=false){
water?.dispose();water=null
group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()});group.clear();tex?.dispose()
if(id>=0){specimen=0;$('demo').selectedIndex=id}
if(id>=0)mode=id===1?2:id===2?1:0
if(tank!==isWater||!$('go')||id>=0){tank=isWater;controls()}
seed=43;gels=[];balls=[];events=[];tick=elapsed=0;run=id;wave=false;stage()
if(tank){await aquarium();if(id===3)release();$('wave').textContent='开始造浪'}
else{
gel(0,0,2.38,8,0xff2853,1);gel(-3.05,-.57,1.71,6,0x04d4b3,2.3);gel(3.04,-.5,1.78,6,0x8554ff,.58)
if(id===1){params.tough=1;$('tough').value=1;$('otough').value="1.00";fire(2)}
else if(id===2)fire(1)
else if(!empty)fire(id===0?0:mode)}
paused=id<0
}
function render(){
let W=innerWidth,H=innerHeight,ratio=W/H
if(renderer.domElement.width!==W||renderer.domElement.height!==H)renderer.setSize(W,H)
camera.aspect=ratio
let t=tick*dt,focus=tank?1.87:1.35+1.31*Math.max(0,1-t/1.12)
if(!tank&&tick<135)focus+=Math.max(0,params.height-2.4)*.6*Math.max(0,1-t/1.12)
let aim=run===2?Math.min(1,t*.72):0
let span=tank?7.15:Math.max(5.35,focus*2.65)
if(!exporting)span=tank?8.3:Math.max(6.85,focus*2.95)
span=Math.max(span,(tank?12.6:9.1)/(ratio*(exporting?1:.75)))
if(!tank&&run>0)span+=Math.min(run===1?3.15:1.1,Math.max(0,(t-(run===1?1.53:.79))*2.6))
if(!tank&&exporting&&run===0){
let y=balls[0].p.y
span+=clamp((t-2.86)*2,0,2.65)
focus+=Math.max(0,y-2.95)*Math.min(1,t)*.58
}
let pan=tank&&exporting?Math.sin(pi*Math.min(1,t/19))**2:0
if(tank&&exporting)focus+=.32*pan
let target=vec(aim-(tank?.19:0),focus,0),dir=tank?vec(2.15-3.7*pan,3.5-1.74*pan,15):vec(3.2-aim*4,6.35,14)
camera.position.copy(dir.setLength(span/(2*Math.tan(camera.fov*pi/360)))).add(target);camera.lookAt(target)
camera.setViewOffset(W,H,exporting?0:W*.087,0,W,H);camera.updateProjectionMatrix()
if(!tank)for(let b of balls){b.shade.position.set(b.p.x,.012,b.p.z);b.shade.material.opacity=.7/(1+4*(b.p.y-b.r))}
if(tank)renderTank();else for(let g of gels){
g.update();g.beads()
g.center.setScalar(0);let low=100;for(let a of g.ns){g.center.add(a.p);low=Math.min(low,a.p.y)}g.center.divideScalar(g.ns.length)
g.shade.position.set(g.center.x,.009,g.center.z);g.shade.material.opacity=.39/(1+low*3)}
renderer.render(scene,camera)
$('clock').textContent=(run>=0?elapsed:t).toFixed(2)+' s';$('play').textContent=paused?'▶　播放':'Ⅱ　暂停'
}
function timeMap(s){let a=run===1?.47:.49,b=run===1?3.52:1.88
return run===3?s:s-Math.max(0,Math.min(s,b)-a)*(run===1?.49:.73)}
async function advance(s){
elapsed=s;let end=Math.round((run<0?s:timeMap(s))*120)
while(tick<end){for(let [t,f] of events)if(t===tick)f()
if(tank)await wet();else soft();tick++}
render()}
function start(id){return lock(async()=>{await init(id===3,id);$('demo').selectedIndex=id;paused=false;render()})}
function reset(w=tank){return lock(async()=>{await init(w);$('demo').selectedIndex=tank?3:mode===1?2:mode===2?1:0;render()})}
$('j').onclick=()=>reset(false);$('w').onclick=()=>reset(true);$('reset').onclick=()=>reset()
$('slow').onclick=()=>{$('slow').className=(slow=!slow)?'on':''}
$('play').onclick=()=>{if(run>=0&&elapsed>=dur[run])start(run);else paused=!paused}
$('start').onclick=()=>start($('demo').selectedIndex)
let prev=0
function loop(now){
requestAnimationFrame(loop)
let delta=Math.min(.05,(now-prev)/1000);prev=now
if(exporting||queued||paused)return
queued=true
lock(async()=>{if(exporting||paused)return
let t=elapsed+delta*(slow?.25:1)
if(run>=0&&t>=dur[run]){t=dur[run];paused=true}
await advance(t)}).finally(()=>queued=false)}
window.onresize=()=>{if(!exporting)lock(render)}
window.videoExport={runs,begin(id,opt){exporting=true;document.body.classList.add('clean');fps=opt.fps
return lock(async()=>{await init(id===runs[3],runs.indexOf(id));render();return {frames:Math.ceil(dur[run]*fps-1e-8)}})},
frame(i){return lock(()=>advance(i/fps))},end(){paused=true;exporting=false;document.body.classList.remove('clean');render()}}
await reset(false);requestAnimationFrame(loop)









