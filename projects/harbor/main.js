import * as T from 'three'
import {OrbitControls} from './lib/OrbitControls.js'
import {Reflector} from './lib/Reflector.js'
const scene=new T.Scene,cam=new T.PerspectiveCamera(34,1,.035,200),gl=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),ctrl=new OrbitControls(cam,gl.domElement)
document.body.append(gl.domElement)
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap
ctrl.zoomToCursor=true;ctrl.minDistance=.35;ctrl.maxDistance=74;ctrl.maxPolarAngle=1.76
let seed=151,R=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),rand=(a,b)=>a+(b-a)*R()
const pi=Math.PI,H=pi/2,{sin,cos}=Math,V=(...a)=>new T.Vector3(...a),up=V(0,1,0),each=(n,f)=>{for(let i=0;i<n;i++)f(i)},motion=[],move=f=>motion.push(f)
let sun=new T.DirectionalLight(0xffefd1,2.08)
sun.position.set(10,19,8);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:.2,far:60});sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.014;sun.shadow.bias=-.00015
scene.add(sun,new T.HemisphereLight(0xe2faff,0x92c8e0,1.94))
scene.fog=new T.FogExp2(0xd6f8ff,.006)
const W=0xfffdf1,K=0x233446,N=0x20516a,B=0x1887b5,A=0x64dada,Y=0xffbc29,O=0xf34b20,D=0xaa5837,L=0xd79b5c,G=0x81969b,C=0xc6ceca,F=0x28644d
function place(p,m,x,y,z){p.add(m);m.position.set(x,y,z);return m}
function group(p,x=0,y=0,z=0,a=0){let g=place(p,new T.Group,x,y,z);g.rotation.y=a;return g}
const world=group(scene),mats=new Map,box=new T.BoxGeometry,sph=new T.SphereGeometry(1,10,7),rock=new T.DodecahedronGeometry(1),geos={}
function mat(c){if(c.isMaterial)return c;if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));return mats.get(c)}
function glass(color,opacity){return new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})}
let pane=glass(0x85e1fb,.136),shine=glass(0xffffff,.68),ink=new T.LineBasicMaterial({color:0x153549,transparent:true,opacity:.36,depthWrite:false})
function mesh(p,g,c,x,y,z,w=1,h=1,d=1){let m=place(p,new T.Mesh(g,mat(c)),x,y,z);m.scale.set(w,h,d);m.castShadow=!m.material.transparent;m.receiveShadow=true;return m}
const b=(p,c,x,y,z,w,h,d)=>mesh(p,box,c,x,y,z,w,h,d),s=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,sph,c,x,y,z,w,h,d),stone=(p,c,x,y,z,w,h,d)=>mesh(p,rock,c,x,y,z,w,h,d)
function cy(p,c,x,y,z,r,h,r2=r,n=14){let key=n+'_'+(r2/r).toFixed(3);return mesh(p,geos[key]??=new T.CylinderGeometry(1,r2/r,1,n),c,x,y,z,r,h,r)}
function rod(p,c,a,e,r,r2=r,n=8){let v=V(...e).sub(V(...a)),m=cy(p,c,...V(...a).addScaledVector(v,.5).toArray(),r,v.length(),r2,n);m.quaternion.setFromUnitVectors(up,v.normalize());return m}
function ring(p,c,x,y,z,r,t,flat=false){let m=mesh(p,geos['t'+t/r]??=new T.TorusGeometry(1,t/r,7,24),c,x,y,z,r,r,r);if(flat)m.rotation.x=H;return m}
function line(p,c,pts,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),Math.max(10,pts.length*3),r,6,false),c,0,0,0)}
function texture(w,h,f){let a=document.createElement('canvas');a.width=w;a.height=h;f(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function label(p,str,x,y,z,w,h,bg='#175070',fg='#fff9da',ang=0){
let lines=str.split('|'),map=texture(768,Math.max(96,768*h/w),(a,u,v)=>{a.fillStyle=bg;a.fillRect(0,0,u,v);a.strokeStyle=a.fillStyle=fg;a.lineWidth=4;a.strokeRect(9,9,u-18,v-18);a.textAlign='center';a.textBaseline='middle';let l=(v-20)/lines.length;a.font='bold '+l*.76+'px sans-serif';lines.forEach((t,i)=>a.fillText(t,u/2,12+l*(i+.5),u-45))})
let m=mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);m.rotation.y=ang;return m}
function batch(p){
p.updateWorldMatrix(true,true);let inv=p.matrixWorld.clone().invert(),all=[],sets={},edges=[],ec=new Map
p.traverse(m=>{if(m.isMesh&&!m.isInstancedMesh)all.push(m)})
for(let m of all){
let g=m.geometry,c=m.material,k=g.id+' '+c.id,mt=inv.clone().multiply(m.matrixWorld)
;(sets[k]??={g,c,ms:[]}).ms.push(mt)
if(!c.transparent&&(g===box||g.type==='CylinderGeometry'&&m.scale.x>.08)&&Math.max(...m.scale.toArray())>.12){
if(!ec.has(g))ec.set(g,new T.EdgesGeometry(g,35).attributes.position)
let a=ec.get(g);for(let i=0;i<a.count;i++)edges.push(...V().fromBufferAttribute(a,i).applyMatrix4(mt).toArray())}
m.removeFromParent()}
for(let {g,c,ms} of Object.values(sets)){let m=new T.InstancedMesh(g,c,ms.length);ms.forEach((v,i)=>m.setMatrixAt(i,v));p.add(m);m.castShadow=!c.transparent;m.receiveShadow=true}
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(edges,3));p.add(new T.LineSegments(g,ink))
}
function worn(base,flag=false){
let map=texture(512,512,(a,w,h)=>{a.fillStyle=base;a.fillRect(0,0,w,h);if(flag){a.fillStyle='#202e39';for(let i=-512;i<600;i+=128){a.beginPath();a.moveTo(i,0);a.lineTo(i+64,0);a.lineTo(i+320,512);a.lineTo(i+256,512);a.fill()}}
each(16000,i=>{a.fillStyle=R()<.5?'#ffffff':'#354857';a.globalAlpha=i<140?.038:R()*.24;a.beginPath();a.ellipse(R()*512,R()*512,i<140?rand(6,68):R()*2,i<140?rand(4,39):R()*2,0,0,7);a.fill()})})
return new T.MeshPhongMaterial({map,shininess:22,specular:0x373937})}
let cement=worn('#c8ccc6'),wall=worn('#99aaa9'),stripe=worn('#ffbd21',true),rust=worn('#b05e3b')
b(world,N,0,-2.45,0,24,.3,24)
b(world,0x29878a,0,-2.26,0,24,.11,24)
function quay(x,z,w,d,n,m){
b(world,0x385c68,x,-.7,z,w-.04,3.15,d-.04)
each(n,i=>each(m,j=>b(world,cement,x-w/2+w/n*(i+.5),1.08,z-d/2+d/m*(j+.5),w/n-.016,.34,d/m-.016)))
for(let [u,v,l,a] of [[x,z+d/2,w,0],[x+w/2,z,d,H],[x,z-d/2,w,pi],[x-w/2,z,d,-H]]){
let p=group(world,u,0,v,a)
each(6,j=>each(l,i=>{let X=i+.5-l/2;b(p,[wall,wall,0x658688,0x43666b,0x396469,0x325b66][j],X,.655-j*.53,0,.991,.516,.09)
if(j==1){b(p,0x658688,X,rand(-.1,.09),.049,.99,.17,.01)
each(9,()=>stone(p,R()<.6?C:0x638276,X+rand(-.45,.45),rand(-.65,.02),.065,.05,.066,.04))}}))}}
quay(-8.5,0,7,24,3,10);quay(-.5,-9,9,6,4,3);quay(8,-7,8,2,4,1);quay(10,-5,4,2,2,1)
each(5,i=>{b(world,wall,9.6,.05,-3.45+i*1.1,2.7,2.9,1.09);b(world,cement,9.6,1.52,-3.45+i*1.1,2.86,.22,1.09)})
each(7,i=>{if(i!==4&&i!==5)b(world,stripe,-5.24,1.38,-4.9+i*2.42,.29,.26,1.78);b(world,stripe,-4+i*1.88,1.38,-6.22,1.45,.26,.3)})
each(5,i=>b(world,cement,-4.14, .58-i*.104,4+i*.38,1.7,1.28-i*.21,.39))
b(world,wall,-4.14,-.35,6.7,1.7,1.16,1.6)
function ladder(x,z,a){let p=group(world,x,0,z,a);for(let i of [-.26,.26])line(p,D,[[i,1.26,-.33],[i,1.52,-.24],[i,1.46,.16],[i,1.1,.2],[i,-1,.2]],.044)
each(8,i=>rod(p,D,[-.26,1.2-i*.29,.2],[.26,1.2-i*.29,.2],.029))}
ladder(-5,2.5,H);ladder(5,-6,0)
function boll(x,z,a){
let p=group(world,x,1.25,z,a)
b(p,K,0,.06,0,.61,.12,.57);cy(p,K,0,.29,0,.17,.45,.21);cy(p,K,0,.53,0,.26,.11)
each(3,i=>ring(p,i===2?L:O,0,.185+i*.071,0,.216,.037,true))
line(p,O,[[0,.32,.2],[.1,.15,.42],[.13,-.15,.56],[.2,-1.27,.72]],.04);rod(p,D,[.2,-1.26,.72],[.3,-1.9,.76],.042)
ring(p,K,0,-.56,.51,.16,.038)}
for(let z of [-4,-1.6,.8,3.25,7.8,10.6])boll(-5.47,z,H)
for(let x of [-3.3,0,3.4,6.6])boll(x,-6.46,0)

let drops=[],wind=[],caust=[],beams=[],boats=[],glow=new T.MeshBasicMaterial({color:0xfff7bc})
function drip(p,x,y,z,h){
each(6,i=>s(p,shine,x+i*.035,y,z,.015,.024,.015))
let m=s(p,shine,x,y,z,.021,.046,.021),k=rand(2,5);move(t=>{let f=(t+k)%k;m.visible=f<.52;m.position.y=y-h*(f/.52)**2})}
function rays(p,x,y,z,h,w){
let m=group(p,x,y,z)
each(5,i=>rod(m,glass(0xffe491,.048),[i*w*.18,0,0],[h*.48+i*w*.18,-h,h*.25],.14*w,.033*w))
beams.push(m)}
function bounce(p,x,y,z,w){each(9,i=>{let a=s(p,glass(0x8dffff,.23),x+rand(-.4,.4)*w,y,z+rand(-.4,.4)*w,.11*w,.01,.024*w);move(t=>{a.scale.x=w*(.09+.07*sin(t*2+i));a.position.z=z+w*.31*sin(i+t*.53)})})}
function flag(p,x,y,z,sock=false){
let g=group(p,x,y,z)
if(sock){each(6,i=>rod(g,i%2?W:O,[i*.28,-i*.065,0],[(i+1)*.28,-i*.065-.065,0],.235-i*.022,.257-i*.022,14));ring(g,W,0,0,0,.27,.023).rotation.y=H}
else{b(g,O,.31,0,0,.62,.35,.016);b(g,W,.2,0,0,.083,.36,.02)}
wind.push(g)}
function life(p,x,y,z,r){ring(p,O,x,y,z,r,r*.24);each(4,i=>{let a=i*H+.6;b(p,W,x+r*cos(a),y+r*sin(a),z,r*.5,r*.39,r*.47).rotation.z=a})}
function cup(p,x,y,z){cy(p,W,x,y+.07,z,.069,.14);ring(p,N,x,y+.144,z,.068,.009,true);ring(p,W,x+.076,y+.07,z,.042,.011)}
// wheelhouse chart and field instruments
const chart=texture(512,412,(a,w,h)=>{
a.fillStyle='#a8dddf';a.fillRect(0,0,w,h)
a.fillStyle='#ffeeb9';a.beginPath();a.moveTo(0,0)
for(let i=0;i<513;i+=6)a.lineTo(i,126+Math.sin(i*.024)*56+Math.cos(i*.052)*17)
a.lineTo(512,0);a.fill()
a.strokeStyle='#397694';a.lineWidth=1
each(11,i=>{a.strokeRect(0,0,i*48,412);a.strokeRect(0,0,512,i*48)})
a.strokeStyle='#c74c48';a.lineWidth=5;a.setLineDash([10,8]);a.beginPath();a.moveTo(14,381);a.lineTo(278,250);a.lineTo(442,127);a.stroke()
a.fillStyle='#26546a';a.font='bold 45px sans-serif';a.fillText('浜 浦 湾',72,77)
a.font='24px sans-serif';each(11,i=>a.fillText((i*7%17)+'.3',i*43,200+(i*79%151)))
})
let photo=texture(306,211,(a,w,h)=>{
a.fillStyle='#fffef9';a.fillRect(0,0,w,h);a.fillStyle='#82dcf7';a.fillRect(12,12,282,181);a.fillStyle='#287f9a';a.fillRect(12,88,282,105)
a.fillStyle='#ffd69e';a.beginPath();a.arc(224,61,28,0,7);a.fill()
a.fillStyle='#203955';a.beginPath();a.moveTo(200,105);a.lineTo(268,66);a.lineTo(251,110);a.lineTo(267,158);a.fill()
for(let j=0;j<2;j++){a.fillStyle=j?'#f0eee1':'#184a69';a.beginPath();a.ellipse(137,102+j*14,91-j*3,45-j*9,-.058,0,7);a.fill()}
a.fillStyle='#172b38';a.beginPath();a.arc(85,101,9,0,7);a.fill()
})
let radar=texture(460,300,(a,w,h)=>{
a.fillStyle='#063349';a.fillRect(0,0,w,h)
a.strokeStyle='#60ffca';a.lineWidth=3
each(4,i=>{a.beginPath();a.arc(143,150,31*(i+1),0,7);a.stroke()})
a.fillStyle='#39b98c';a.beginPath();a.moveTo(143,150);a.arc(143,150,124,-1,-.22);a.fill()
a.fillStyle='#9bffd1';a.fillRect(141,25,3,248);a.fillRect(18,149,250,3);a.font='bold 43px monospace';a.fillText('12.6 m',280,84);a.font='32px monospace';a.fillText('08:15',289,131)
each(16,i=>a.fillRect(280+i*10,252-i%4*16,7,15+i%4*16))
a.fillStyle='#ffd762';each(11,i=>a.fillRect(71+i*15,71+i*47%141,9,9))
})


function boat(x,z,id){
let p=group(scene,x,0,z),color=[B,0x049787,0xe36b26,N][id],q=group(p);boats.push(p)
let shape=[[0,2.88],[.58,2.21],[.94,1.35],[1,.3],[.96,-2.32],[.8,-2.52],[-.8,-2.52],[-.96,-2.32],[-1,.3],[-.94,1.35],[-.58,2.21]]
function hull(c,h,l,u,v){let pts=[]
function pt(i,a,k){let [x,z]=shape[i%shape.length];pts.push(x*k,a+Math.max(0,z-1.1)**2*.097,z*k)}
each(shape.length,i=>{pt(i,h,u);pt(i,l,v);pt(i+1,l,v);pt(i,h,u);pt(i+1,l,v);pt(i+1,h,u);if(!v)return})
let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();mesh(q,g,new T.MeshLambertMaterial({color:c,side:T.DoubleSide}),0,0,0)}
hull(0x18465a,-.64,.07,.69,.94);hull(color,.07,.24,.94,.97);hull(W,.24,.79,.97,1);hull(N,.79,.86,1,1);hull(W,.86,.86,1,.91);hull(C,.86,.57,.91,.9);hull(0xa9c2bf,.57,.57,.91,0)
for(let i of [-1,1]){
each(3,j=>{let a=-1.93+j*1.39
line(q,L,[[i*.9,.87,a],[i*1.075,.72,a],[i*1.08,.47,a]],.019)
let m=ring(p,K,i*1.09,.45,a,.23,.079);m.rotation.y=H;move(t=>m.rotation.z=.13*sin(t*2+j+id))
each(4,()=>b(q,D,i*.998,rand(.58,.78),a+rand(-.12,.12),.012,R()*.15,.025))})
each(4,j=>{let a=shape[j];rod(q,G,[a[0]*i,.83+Math.max(0,a[1]-1.1)**2*.097,a[1]],[a[0]*i,1.34,a[1]],.02)})
line(q,W,shape.slice(0,4).map(([x,z])=>[x*i,1.34,z]),.026)
label(q,'あおい丸  '+(18+id),i*.978,.596,.7,.8,.21,'#fffef3','#174769',i*H)
drip(p,i*1.01,.83,-.2,.81)}
b(q,W,0,.77,1.71,.83,.18,.73);b(q,color,0,.88,1.71,.83,.05,.74)
b(q,W,0,.8,-1.82,1.32,.47,.58);b(q,color,0,1.05,-1.82,1.4,.07,.62)
if(id!==1){
b(q,W,0,1,.32,1.55,.77,1.56)
for(let a of [-.73,.73])for(let d of [-.42,1.05])b(q,W,a,1.79,d,.085,1.17,.085)
b(q,pane,0,1.84,1.05,1.42,.87,.023);b(q,W,0,1.83,1.06,.052,.92,.05)
for(let i of [-1,1]){
b(q,pane,.746*i,1.83,.3,.018,.87,1.41);b(q,color,i*.754,1.4,.3,.049,.08,1.57)
b(q,W,i*.53,1.48,-.426,.42,1.77,.06)
life(group(q,i*.815,1.06,.04,i*H),0,0,0,.295)}
b(q,W,0,2.34,.2,1.84,.14,2.08);b(q,color,0,2.42,.2,1.86,.05,2.1)
bounce(p,0,2.265,.23,1.3);rays(p,-.5,2.21,.39,.99,.57)
b(q,N,0,1.34,.8,1.3,.24,.34)
ring(q,K,.32,1.55,.565,.179,.023);cy(q,L,.32,1.55,.565,.05,.12).rotation.x=H
each(5,i=>rod(q,K,[.32,1.55,.565],[.32+.17*cos(i*1.257),1.55+.17*sin(i*1.257),.565],.012))
for(let i of [-1,1]){
b(q,K,-.27,1.65,.79,.48,.35,.072)
mesh(q,new T.PlaneGeometry(.397,.268),new T.MeshBasicMaterial({map:radar}),-.262,1.65,.79+.04*i).rotation.y=i>0?0:pi
label(q,'潮汐   06:40 |≈  ⚓    18:10|  3.2    5.1 ',.43,1.93,-.46*i*.01-.426,.34,.39,'#ffeaca','#286591',i>0?pi:0)}
b(q,K,-.552,1.61,.656,.175,.31,.088);label(q,"12|≋|▂▅",-.552,1.61,.706,.15,.28,"#123957","#98ffe9")
b(q,L,-.49,1.17,.027,.43,.08,.48);cy(q,G,-.58,1.395,.02,.078,.39);cy(q,K,-.58,1.6,.02,.08,.043);cup(q,-.397,1.21,0)
s(q,Y,-.5,1.88,-.345,.13,.15,.1);cy(q,Y,-.5,1.51,-.34,.124,.67,.189)
for(let i of [-1,1])rod(q,Y,[-.5+i*.11,1.81,-.34],[-.5+i*.21,1.39,-.32],.061)
ring(q,K,-.5,2,-.34,.06,.013)
label(q,'守',.621,2,1.08,.122,.2,'#d34432')
mesh(q,new T.PlaneGeometry(.247,.173),new T.MeshBasicMaterial({map:photo}),-.55,2.084,1.08).rotation.z=.096
mesh(q,new T.PlaneGeometry(.315,.25),new T.MeshBasicMaterial({map:chart}),.459,1.59,-.372)
b(q,K,.459,1.719,-.367,.112,.023,.015)
b(q,N,.459,1.225,-.366,.25,.083,.12)
line(q,K,[[.587,2.24,1.069],[.621,2.14,1.09],[.683,2.245,1.075]],.006)
for(let j of [-1,1]){
rod(q,G,[j*.781,2.431,-.62],[j*.781,2.574,-.62],.016)
rod(q,G,[j*.781,2.431,.94],[j*.781,2.574,.94],.016)
rod(q,W,[j*.781,2.574,-.62],[j*.781,2.574,.94],.02)
}
b(q,N,-.452,2.656,.4,.455,.042,.31)
label(q,'MARINE',-.44,2.624,.627,.31,.084,'#fffcf1','#215476')
cy(q,W,-.44,2.62,.4,.223,.29);s(q,W,-.44,2.76,.4,.22,.123,.22)
for(let i of [-1,1])rod(q,K,[i*.73,2.42,.11],[i*.8,3.7,.05],.012)
}
let h=id===1?2.08:2.38
for(let i of [-.82,.82])for(let a of [-2.2,-.83])rod(q,G,[i,.83,a],[i,h,a],.024)
b(q,id===1?B:W,0,h,-1.5,1.86,.067,1.6)
cy(q,W,0,h+.68,-.56,.036,1.4,.06);b(q,G,0,h+.91,-.56,1.24,.036,.05);cy(q,glow,0,h+1.4,-.56,.076,.128)
flag(p,0,h+1.2,-.56)
for(let i of [-1,1]){
rod(q,K,[0,h+1.14,-.56],[i*.814,h,-2.16],.009)
cy(q,i>0?0x20bb8f:O,i*.577,h+.99,-.56,.069,.144)
b(q,N,i*.811,h-.086,-1.524,.035,.125,1.398)
each(5,j=>{let z=-1.81+j*.425;b(q,G,i*.991,.757,z,.031,.024,.079)})
}
if(id===1){
b(q,N,0,.91,.25,1.43,.56,.26)
b(q,W,0,1.21,.25,1.47,.13,.34)
life(q,0,.997,.438,.224)
pile(q,-.497,.658,-.364,2)
cy(q,B,.449,.849,-.438,.207,.393)
ring(q,W,.449,1.04,-.438,.206,.019,true)
each(3,i=>ring(q,L,.1,.62+.058*i,1,.247,.032,true))
}
batch(q)
}
boat(-3.34,-1.96,0);boat(-.22,-2.49,1);boat(3.04,-2.16,2);boat(0,0,3);boats[3].scale.setScalar(.32)

function roof(p,y,w,d,c,r=.32){
for(let i of [-1,1]){let g=group(p,0,y,0);g.rotation.x=i*r
b(g,c,0,0,i*d/4,w,.112,d/2+.07)
each(Math.floor(w/.162),j=>rod(g,c,[j*.162-w/2+.06,.061,0],[j*.162-w/2+.06,.061,i*d/2],.031))}
rod(p,N,[-w/2,y+.08,0],[w/2,y+.08,0],.108)}
function crate(p,x,y,z,c){
b(p,c,x,y+.057,z,.81,.113,.57)
for(let i of [-1,1]){b(p,c,x+i*.373,y+.172,z,.064,.31,.56);b(p,c,x,y+.172,z+i*.261,.8,.31,.047)
b(p,c,x,y+.308,z+i*.28,.84,.051,.053)
if(c===B)each(7,j=>b(p,N,x-.31+j*.1,y+.166,z+i*.286,.064,.128,.008))}}
function pile(p,x,y,z,n){each(n,j=>crate(p,x,y+j*.324,z,j%3?W:B))}
function building(X,Z,w,store){
let p=group(world,X,1.25,Z,H),g=group(scene,X,1.25,Z,H),h=store?3.75:2.9
b(p,wall,0,.09,0,w,.18,3.3)
b(p,0xffedcb,0,h/2,-1.57,w,h,.14)
for(let i of [-1,1]){
b(p,store?0x9cc7cd:W,i*(w/2-.082),1.26,0,.16,2.52,3.2)
b(p,pane,i*(w/2-.082),2.89,0,.15,.74,3.2)
each(5,j=>b(p,N,i*w/2,h/2,-1.54+j*.78,.1,h,.07))
b(p,N,i*w/2,.51,0,.12,.13,3.3)}
b(p,W,0,h,0,w,.11,3.25);roof(p,h+.49,w+.62,4.34,store?0x3179a1:0xb85034,.236)
b(p,W,0,h+.03,1.54,w,.25,.12)
b(p,store?N:0x367f80,0,h-.27,1.575,w,.58,.18)
label(p,store?'浜  浦  漁  業  協  同  組  合':'浜 浦 港   ＊   待 合 室',0,h-.25,1.68,w*.86,.45,store?'#225279':'#236568')
if(store){
each(6,i=>b(p,G,0,3.18-.124*i,1.58,w-.23,.115,.14))
b(p,K,0,2.46,1.58,w,.077,.16)
for(let i of [-1,1]){b(p,C,i*(w/2-.245),1.3,1.55,.496,2.56,.23);each(2,j=>pile(p,i*(w/2-.93),.18,-.72+j*.68,4-j))}
b(p,W,-.61,.676,-.89,1.69,1,1);b(p,G,-.61,1.2,-.89,1.74,.09,1.05);b(p,N,-.61,1,-.38,.44,.049,.055)
label(p,'本日  競り値  ¥ / kg|真 鯛    1,850|さば      480|イ カ     760',-.65,2.16,-1.465,2.02,1.31,'#24453c')
for(let i of [1,1.32]){cy(p,Y,i,1.99,-1.3,.127,.52,.096);s(p,Y,i,1.76,-1.23,.126,.128,.23)}
b(p,0x59ad99,.83,.39,.25,.69,.46,.64);b(p,G,.83,.67,.25,.79,.09,.76)
cy(p,W,.83,.526,.586,.196,.045).rotation.x=H;b(p,O,.8,.581,.62,.02,.14,.02).rotation.z=.4
each(22,()=>stone(p,pane,rand(-1.49,1.4),.238,rand(.47,1.52),.1,.078,.09))
s(p,glass(0x70bdd4,.48),0,.184,.74,1.31,.008,.51)
rays(g,-2.4,3.26,-.56,3.05,1.21);bounce(g,0,h-.06,0,3)
}else{
each(5,i=>b(p,0x34686a,-w/2+w*i/4,1.21,1.575,.076,2.42,.09))
b(p,pane,0,1.2,1.58,w,2.24,.025)
each(4,i=>b(p,L,-.4,.7,-.7+i*.147,2.84,.104,.13))
each(3,i=>b(p,L,-.4,.88+i*.188,-.77,2.84,.164,.092))
for(let x of [-1.5,.7])b(p,K,x,.46,-.49,.086,.5,.59)
label(p,'時 刻 表   ｜  青 島 行|07 : 25     09 : 10|11 : 30     13 : 15|15 : 40     17 : 55',-.64,1.96,-1.47,1.45,1.15,'#ffedc7','#296074')
let clock=group(p,.84,2,-1.395);clock.rotation.z=.137
cy(clock,W,0,0,0,.36,.1).rotation.x=H;ring(clock,N,0,0,.05,.35,.025);b(clock,K,0,.12,.062,.025,.24,.016);b(clock,K,.09,0,.062,.18,.027,.02)
b(p,D,-1.33,.956,-.415,.62,.4,.26);ring(p,K,-1.43,.955,-.274,.144,.032);b(p,C,-1.18,1.04,-.27,.2,.06,.02);rod(p,K,[-1.39,1.15,-.45],[-1.74,1.63,-.45],.012)
b(p,L,1.53,.61,-.65,.78,.85,.64);cy(p,W,1.49,1.3,-.64,.17,.5);ring(p,N,1.68,1.32,-.64,.12,.033);cy(p,N,1.49,1.56,-.64,.18,.078)
cy(p,D,1.69,.43,.69,.29,.51,.2);each(17,i=>stone(p,i%2?F:0x87b538,1.69+.22*sin(i),rand(.68,1.18),.69+.18*cos(i),.12,.2,.12).rotation.z=i)
}}
building(-10,-.39,6.08,true);building(-10,5.55,4.69,false)
pile(world,-7.53,1.25,2.39,3);pile(world,-6.69,1.25,2.3,2);pile(world,-7.54,1.25,-2.82,2)
let vend=group(world,-9.22,1.25,8.75,H)
b(vend,0xd83b26,0,1.1,0,1.38,2.2,.88);b(vend,glow,0,1.52,.46,1.24,1.08,.046)
each(3,j=>{each(8,i=>cy(vend,[B,O,Y,F,W][(i+j)%5],-.52+i*.149,1.14+j*.337,.513,.06,.216));b(vend,W,0,1.008+j*.337,.56,1.22,.035,.126)})
b(vend,K,0,.26,.452,.91,.19,.04);label(vend,'ラムネ',-.26,.705,.46,.64,.28,'#c32819')
b(vend,rust,0,2.34,.18,1.8,.09,1.6).rotation.x=.14
for(let i of [0,1]){rod(vend,L,[-1+i*.36,0,1],[-1.2+i*.36,1.94,.21],.029);ring(vend,N,-1.2+i*.36,2.18,.11,.29,.029);s(vend,pane,-1.2+i*.36,2.1,.1,.27,.39,.14)}
cy(vend,B,-.68,.215,1.2,.267,.43,.21);ring(vend,W,-.68,.44,1.2,.27,.022,true)
let crowns=[]
function tree(x,y,z,h){
cy(world,0x654437,x,y+.31*h,z,.066*h,h*.68,.109*h,7)
let p=group(scene,x,y+.45*h,z)
each(10,i=>{let u=rand(.08,.28)*h
stone(p,[0x267760,0x458c4f,0x76a944,0x98bf49,0x539e5c][i%5],u*sin(i*2.4),h*(.025+i*.034),u*cos(i*2.4),h*.237,h*.268,h*.218).rotation.y=i})
batch(p);crowns.push(p)}
for(let j=0;j<3;j++){
let x=-8.55+j*.86,z=-8.4-j*.83
b(world,0x638579,x,1.46+j*.43,z,6.84+j*1.72,.91+j*.86,7.14-j*1.66);b(world,[0x648975,0x7aaa59,0x93b752][j],x,1.56+j*.917,z,6.89+j*1.72,.98,7.19-j*1.66)}
for(let [x,y,z,a] of [[-9.74,3.89,-10,.37],[-6.36,3.89,-10,-.21],[-2.8,3.89,-10,.21],[-7.05,2.97,-6.93,.3]]){
let p=group(world,x,y,z,a)
b(p,0xffedcc,0,.85,0,2.61,1.7,2.03);roof(p,2.16,3,2.84,N,.39)
for(let i of [-1,1]){b(p,0x416270,i*.64,.86,1.03,.92,.97,.04);b(p,L,i*.64,.86,1.061,.055,1,.04);b(p,N,1.31,.84,i*.5,.05,.88,.66)}
b(p,D,0,1.5,1.15,2.62,.08,.45);cy(p,K,.87,2.39,0,.023,1.39);b(p,K,.87,3,0,.81,.025,.025)}
each(36,i=>{let x=rand(-10.95,-3.61);if(i<11)tree(rand(-11.44,-5.67),1.8,rand(-5.78,-5.04),rand(1.04,2.24));else tree(x,i<24?2.81:3.61,i<24?-8.04:-11.24,rand(1.6,3.62))})
each(60,()=>{let x=rand(-11.6,-4.41);stone(world,R()<.5?F:0x77aa38,x,2.15,-6.77,.47,.65,.43)})

let lt=group(world,9.61,1.64,.11)
cy(lt,wall,0,.22,0,1.31,.44,1.37)
each(4,i=>cy(lt,i%2?W:0xe33525,0,.91+i*.94,0,.944-i*.087,.94,1.031-i*.087,24))
cy(lt,O,0,4.29,0,1.08,.2);cy(lt,pane,0,4.92,0,.641,1.06);cy(lt,glow,0,4.89,0,.326,.71)
cy(lt,0xce3022,0,5.69,0,.105,.55,.83,24);cy(lt,K,0,6.18,0,.031,.56)
each(12,i=>{let a=i*pi/6;cy(lt,K,sin(a),4.65,cos(a),.022,.57);cy(lt,N,.64*sin(a),4.89,.64*cos(a),.025,1.08)})
ring(lt,K,0,4.92,0,1,.031,true);b(lt,N,0,.99,1,.63,1.24,.136);b(lt,W,0,1.67,1,.88,.096,.47)
for(let y of [2.5,3.45]){
let z=1.074-y*.092
b(lt,W,0,y,z,.284,.443,.093)
b(lt,N,0,y,z+.051,.213,.36,.021)
b(lt,C,0,y,z+.07,.205,.025,.02)}
s(lt,Y,.199,.948,1.078,.048)
let flash=s(scene,glass(0xffdf74,0),9.61,6.55,.11,1.7)
let foam=[]
each(32,i=>{
let x=i<19?11.36:rand(8.45,11.4),z=i<19?rand(-3.41,2.18):rand(1.81,2.98)
let p=group(world,x,rand(-.21,.61),z,i);p.rotation.x=i
for(let a of [0,2.094,4.189])rod(p,C,[0,0,0],[.598*cos(a),-.238,.598*sin(a)],.18,.278)
cy(p,C,0,.31,0,.18,.62,.278)
foam.push(s(scene,shine,x,.06,z,.86,.087,.64))})
each(16,i=>b(world,0x91abb6,4.22+i*.49,-.665,-9.77,.48,2.18,.7))
each(680,i=>{let x=rand(-4.92,11.78),z=rand(-5.91,11.77),r=rand(.053,.33);stone(world,[0x609798,0x498485,0x84b5a3,N][i%4],x,-2.13,z,r,r*.77,r*.88)})
for(let x of [2,6,-2])ring(world,K,x,-1.97,10.86,.53,.17,true).rotation.z=.18
each(29,i=>ring(world,N,4+i*.205,-2,11+.34*sin(i*.4),.146,.038,i%2))
let weeds=[]
each(56,i=>{let x=rand(-4.65,11.58),z=i<27?rand(10.9,11.8):rand(-4,11);let p=group(scene,x,-2.17,z);each(6,j=>s(p,j%2?F:0x78a743,.064*j,.65,0,.079,rand(.48,1.28),.048).rotation.z=rand(-.54,.54));weeds.push(p)})
let fish=[]
each(28,i=>{let p=group(scene);s(p,i%4?N:Y,0,0,0,.19,.078,.061);rod(p,A,[-.145,0,0],[-.282,0,0],.112,.018,3);fish.push(p)})
let cut=glass(0x09b8bb,.28)
b(world,cut,3.5,-1.1,12,17,2.2,.009);b(world,cut,12,-1.1,4, .009,2.2,16)
b(world,cut,12,-1.1,-10,.009,2.2,4);b(world,cut,8,-1.1,-12,8,2.2,.009);let water=new Reflector(new T.PlaneGeometry(24,24,128,128),{textureWidth:1280,textureHeight:920,multisample:0})
water.rotation.x=-H;scene.add(water)
let wm=water.material
wm.transparent=true;wm.depthWrite=false;water.renderOrder=2
wm.uniforms.time={value:0};wm.uniforms.lightness={value:1}
wm.vertexShader='uniform float time;varying vec2 P;\n'+wm.vertexShader.replace('vUv =','P=position.xy; vUv =').replace('modelViewMatrix * vec4( position,','modelViewMatrix * vec4( position+vec3(0.,0.,.018*sin(P.x*2.1+time)*cos(P.y*3.3-time*1.6)),')
wm.fragmentShader=`varying vec2 P;
uniform float time,lightness;
float hash(vec2 p){return fract(sin(dot(p,vec2(45.2,73.4)))*3451.4);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`+wm.fragmentShader.replace(/vec4 base =[^]*?1\.0 \);/, `
vec2 p=P*vec2(.84,3.1);
p.y+=.37*sin(P.x*2.8+time*.61);float gust=1.-smoothstep(.0,2.1,abs(mod(time,60.)-19.+P.x*.136-P.y*.08)); p.y+=gust*.66*sin(P.y*8.+time*3.);float a=noise(p+vec2(.35,.53)*time),n=a*.75+.25*noise(p*2.7-time*.65);
vec2 uv=vUv.xy/vUv.w+vec2(.018*(a-.5),.053*(n-.5));
vec4 ref=texture2D(tDiffuse,uv);
float val=dot(ref.rgb,vec3(.27,.56,.17));
vec3 sea=mix(vec3(.012,.36,.41),vec3(.062,.79,.73),floor(5.*noise(P*.29+vec2(n*.36,time*.08)))/5.);
sea+=vec3(.05,.11,.11)*floor((n-.45)*5.);
vec3 m=mix(vec3(.008,.135,.21),vec3(.11,.59,.61),step(.24,val));
m=mix(m,vec3(.64,.96,.91),step(.68,val));
sea=mix(sea,m,.84*ref.a);
if(n>.797-.061*gust)sea=mix(sea,vec3(.84,1.,1.),.84);
if(n>.884)sea=vec3(1.,1.,.83);
gl_FragColor=vec4(sea*lightness*(.93+.07*smoothstep(-5.,3.,P.x)),.81+ref.a*.16);
`)

let lamps=[[-6.1,9.86],[-6.03,-3.66],[3.48,-7.32]]
lamps.forEach(([x,z],i)=>{
let p=group(world,x,1.25,z)
cy(p,N,0,2.6,0,.062,5.2,.109);cy(p,K,0,.39,0,.158,.78,.208)
b(p,N,0,4.9,0,1.3,.086,.095)
for(let a of [-.5,.5])cy(p,C,a,5,0,.063,.21)
line(p,N,[[0,4.51,0],[.16,4.86,0],[.81,4.81,0],[.94,4.47,0]],.06)
cy(p,N,.94,4.44,0,.125,.265,.495);ring(p,W,.94,4.31,0,.482,.037,true);s(p,glow,.94,4.28,0,.24,.16,.24)
drip(scene,x+1.4,5.56,z,4.3)
if(i){let [a,d]=lamps[i-1];for(let u of [-.5,.5])line(world,K,[[a+u,6.34,d],[(a+x)*.5+u,5.27+u*.45,(d+z)*.5],[x+u,6.34,z]],.017)}
})
cy(world,W,7.3,3.65,-6.78,.042,4.88);flag(scene,7.3,5.93,-6.78,true)
let net=group(scene,-1.15,4.21,-7.34)
for(let x of [-3.25,.95])cy(world,G,x,2.72,-7.34,.057,3.01)
b(world,N,-1.15,4.22,-7.34,4.48,.083,.084)
each(25,i=>{let x=i*.166-2;line(net,N,[[x,0,0],[x,-1,.19],[x,-1.95-.36*cos(x*3),0]],.012)
s(net,i%3?O:W,x,-.15-.37*cos(x*.71),.16,.087,.128,.09)})
each(14,i=>line(net,0x256876,Array.from({length:13},(_,j)=>[j/3-2,-i*.143-i*.024*cos((j/3-2)*3),.19*sin(i*.234)]),.013))
let crane=group(world,5.85,1.25,-7.12,-.41)
cy(crane,N,0,.22,0,.41,.44,.55);cy(crane,rust,0,1.34,0,.171,2.39,.237)
rod(crane,Y,[0,1,0],[0,3.51,2.1],.11,.176);rod(crane,K,[0,2.48,0],[0,3.56,2.09],.021)
rod(crane,K,[0,3.53,2.09],[0,1.79,2.09],.02);ring(crane,K,0,1.68,2.09,.138,.035)
cy(crane,G,0,1.42,.22,.253,.88).rotation.z=H
each(9,i=>ring(crane,D,-.32+i*.076,1.42,.22,.275,.04).rotation.y=H)
b(crane,K,.5,1.24,.22,.055,.44,.053);rod(crane,D,[.47,1.02,.22],[.78,1.02,.22],.055)
for(let x of [-1,1])cy(world,L,1.88+x,2.22,-7,.063,2.08)
label(world,'浜 浦 漁 港  |⚠  注意落水',1.88,2.8,-6.969,2.51,1,'#fff1be','#ab3823')
pile(world,2,1.25,-7.46,2);pile(world,2.92,1.25,-7.53,3)
for(let i of [0,1]){
let p=group(world,-6.8+i*.54,1.25,5.33,.18)
b(p,0xaebcc5,0,.197,0,.455,.343,1.68);b(p,N,0,.27,0,.468,.034,1.697)
for(let a of [-.58,.58]){b(p,G,0,.21,a,.477,.355,.046);b(p,Y,.244,.26,a,.038,.074,.099)}
line(p,K,[[.217,.19,-.19],[.314,.19,-.14],[.314,.19,.14],[.217,.19,.19]],.024);label(p,'♪',0,.2,.848,.22,.2)}
let umb=group(scene,-4.91,1.73,4.38)
umb.rotation.z=-.86;umb.rotation.x=.32
cy(umb,G,0,.07,0,.024,1.86);line(umb,L,[[0,-.86,0],[0,-.97,0],[.173,-.975,0],[.174,-.864,0]],.033)
mesh(umb,new T.SphereGeometry(.96,10,9,0,2*pi,0,1.31),glass(0xa1eaff,.39),0,.343,0,1,.65,1)
each(10,i=>{let a=i*pi/5,p=group(umb,0,0,0,a)
line(p,W,[[0,.969,0],[.48,.881,0],[.81,.677,0],[.914,.504,0]],.013)
rod(p,G,[0,.22,0],[.68,.76,0],.009);each(11,j=>{let t=rand(.16,1.31);s(p,shine,.961*sin(t),.35+.625*cos(t),0,.021)})
if(i%3===0){let v=p.localToWorld(V(.919,.51,0));drip(scene,v.x,v.y,v.z,v.y-1.22)}})
let slip=group(world,-5.93,.684,9.49)
slip.rotation.z=-.239;b(slip,wall,0,-.264,0,6,.53,2.39)
each(16,i=>b(slip,C,i*.36-2.66,.02,0,.102,.04,2.26))
let skiff=group(slip,.14,.93,0)
each(15,i=>{let x=i*.31-2.17,w=.96-.137*x*x
b(skiff,i%2?0xb76233:0xd58246,x,.154,0,.32,.31,w*1.64)
for(let j of [-1,1])b(skiff,N,x,-.156,j*w*.802,.327,.386,.088)})
b(skiff,L,0,.354,0,4.63,.108,.103)
for(let i of [-1,1])b(skiff,D,i*1.61,-.54,0,.22,.79,1.37)
let puddles=[]
for(let [x,z,w,d] of [[-6.55,7.34,1.03,.63],[-6.79,-.79,1.14,1.57],[-6.28,3.47,.74,.45],[4.18,-7.11,.79,.47]]){
let p=mesh(scene,new T.CircleGeometry(1,31),glass(0xabdfed,.52),x,1.262,z,w,d,1);p.rotation.x=-H;puddles.push(p)
let pos=p.geometry.attributes.position
each(pos.count-2,i=>{let a=1+sin(i*1.21)*.114;pos.setXY(i+1,pos.getX(i+1)*a,pos.getY(i+1)*a)})
}
let floats=[]
for(let [x,z] of [[-1.57,6],[5.51,10.31],[10.96,5.7],[.35,3.17]]){
let p=group(scene,x,0,z);s(p,O,0,0,0,.32,.42,.32);cy(p,W,0,.04,0,.329,.136);ring(p,K,0,.453,0,.092,.026);label(p,'0'+(floats.length+1),0,.045,.332,.21,.137,'#fff4cd','#a4452d');floats.push(p)}
let cat=group(scene),head=group(cat,0,.448,.289),legs=[]
s(cat,0xe49542,0,.281,0,.18,.21,.39);s(head,W,0,0,0,.209,.18,.182)
for(let j of [-1,1]){
cy(head,0xe69747,j*.132,.164,0,.004,.176,.077,4)
s(head,K,j*.081,.035,.162,.025,.038,.023);s(head,W,j*.078,.045,.183,.009)
for(let k of [-1,1])legs.push(cy(cat,W,j*.096,.14,k*.21,.062,.26))}
s(head,0xe58165,0,-.023,.192,.024,.017,.017)
line(cat,0xe69043,[[0,.31,-.29],[.09,.4,-.56],[.14,.68,-.62],[.09,.72,-.52]],.046)
let gulls=[]
each(6,i=>{
let p=group(scene)
s(p,W,0,0,0,.111,.122,.279);s(p,W,0,.137,.187,.11);rod(p,Y,[0,.13,.268],[0,.114,.414],.008,.044)
let wings=[]
for(let j of [-1,1]){
s(p,K,j*.084,.156,.232,.019)
let g=group(p,j*.048,.033,0);wings.push(g)
s(g,W,j*.205,.062,0,.294,.052,.145).rotation.z=j*.24
s(g,W,j*.561,.08,-.066,.256,.04,.109).rotation.z=-j*.28
s(g,N,j*.772,.018,-.119,.128,.028,.067).rotation.z=-j*.3
rod(p,Y,[j*.056,0,0],[j*.056,-.168,0],.014)}
gulls.push({p,wings})})
// contact washes, small hardware and painted trim
const wash=new T.MeshBasicMaterial({map:texture(128,128,a=>{let g=a.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'#103542b5');g.addColorStop(.65,'#133a494c');g.addColorStop(1,'#12374600');a.fillStyle=g;a.fillRect(0,0,128,128)}),transparent:true,depthWrite:false})
function contact(p,x,y,z,w,d){mesh(p,box,wash,x,y,z,w,.001,d)}
for(let z of [-4,-1.6,.8,3.25,7.8,10.6])contact(world,-5.54,1.254,z,1.19,1.08)
for(let x of [-3.3,0,3.4,6.6])contact(world,x,1.254,-6.52,1.22,1.1)
for(let [x,z,w,d] of [[-6.61,5.43,1.97,2.72],[-7.18,2.36,2.64,1.3],[-7.52,-2.89,1.57,1.28],[-9,8.67,2.48,2.24],[-8.59,.02,2,7.3],[-8.58,5.6,1.86,5.74],[5.79,-7.1,1.88,1.7],[2.21,-7.21,3.2,1.42]])contact(world,x,1.254,z,w,d)
for(let i of [-1,1]){
let p=group(world,-10,1.25,-.39,H)
rod(p,G,[i*2.67,.18,1.77],[i*2.67,3.2,1.77],.057)
b(p,Y,i*2.67,.63,1.76,.16,.89,.14)
each(3,j=>b(p,K,i*2.67,.29+j*.29,1.78,.165,.11,.15))
label(p,i===1?'禁|煙':'氷|販|売',i*2.92,1.83,1.686,.208,.76,'#faf3cb','#c7352c')
each(5,j=>{b(p,0x73644e,-.65,1.45+j*.29,-1.481,2.2,.036,.036)})
b(p,L,i*1.05-.65,2.15,-1.477,.064,1.42,.08)
b(p,N,1.17,2.32,-1.425,.82,.073,.092)
for(let k of [1,1.32])ring(p,N,k,2.25,-1.3,.123,.02,true)
b(p,K,-1.24,.63,-.375,.26,.52,.033)
each(6,j=>b(p,G,-1.24,.446+j*.07,-.354,.232,.017,.018))
b(p,K,.83,.526,.56,.434,.429,.042)
each(12,j=>b(p,K,.83+.149*sin(j*pi/6),.526+.149*cos(j*pi/6),.611,.012,.035,.01).rotation.z=-j*pi/6)
label(p,'氷',-.626,.759,-.377,.29,.29,'#2985a3')
break}
let waiting=group(world,-10,1.25,5.55,H)
each(12,j=>b(waiting,N,.84+.292*sin(j*pi/6-.137),2+.292*cos(j*pi/6-.137),-1.327,.014,.052,.012).rotation.z=-j*pi/6+.137)
each(8,j=>b(waiting,K,-1.546+j*.031,.956,-.279,.008,.215,.012))
for(let x of [-1.205,-1.105])cy(waiting,W,x,.899,-.27,.036,.066).rotation.x=H
line(waiting,K,[[-1.557,1.12,-.4],[-1.49,1.246,-.4],[-1.194,1.246,-.4],[-1.13,1.12,-.4]],.021)
label(waiting,'乗 船 券|こちらへ',-1.73,1.93,-1.471,.57,.79,'#288693')
label(waiting,'✿',1.49,1.264,-.47,.14,.15,'#fffcde','#d45047')
cup(waiting,1.265,1.04,-.471)
each(3,i=>b(waiting,0xc99562,1.53,.384+i*.256,-.318,.71,.222,.054))
for(let x of [-1.07,.919])b(waiting,N,x,1.02,1.65,.036,.45,.055)
b(waiting,N,0,.257,1.59,4.69,.119,.107)
for(let z of [-3.62,2.69,3.06,7.94]){
cy(world,G,-8.21,2.64,z,.059,2.76);ring(world,N,-8.21,1.79,z,.074,.017,true)
}
for(let x of [-10.62,-11.48]){
each(3,i=>pile(world,x,1.25,8.47+i*.78,i+1))}
each(4,i=>{let a=i*1.51;ring(world,0xc9783d,-7.42,1.29+i*.067,-1.76,.329,.038,true);ring(world,L,-7.42,1.29+i*.067,-1.76,.412,.038,true)})
for(let [x,z] of [[-7.85,7.68],[-6.74,-2.97],[6.78,-6.91]]){
cy(world,0x32779b,x,1.475,z,.236,.45,.193)
ring(world,W,x,1.705,z,.232,.022,true)
cy(world,N,x,1.703,z,.202,.011)
line(world,G,[[x-.24,1.64,z],[x-.16,1.93,z],[x+.16,1.93,z],[x+.24,1.64,z]],.013)}
// worn edge chips, drains and seam covers
each(8,i=>{let z=-3.01+i*1.68
b(world,N,-5.93,1.254,z,.26,.008,.443)
each(7,j=>b(world,G,-5.93,1.263,z-.18+j*.06,.25,.012,.029))})
for(let i of [0,1,2,3,6])each(16,()=>b(world,C,-5.081,rand(1.29,1.48),-4.9+i*2.42+rand(-.84,.84),.036,.023,rand(.018,.086)))
each(42,i=>{let z=rand(-4.41,11.67)
stone(world,0x639977,-4.915,rand(-1.78,-.26),z,.091,.311,.096).rotation.x=rand(-.66,.66)})
each(6,i=>{let x=9.61+.824*cos(i*pi/3),z=.11+.824*sin(i*pi/3)
cy(world,K,x,2.127,z,.059,.08)})
label(lt,'浜 浦 灯 台',0,1.52,1.083,.51,.115)
life(lt,.69,1.02,.815,.26)
for(let i of [-1,1]){cy(lt,W,i*.47,.72,1.12,.031,.68);ring(lt,N,i*.47,1.04,1.12,.045,.014,true)}
// tabby coat
each(4,i=>{s(cat,0xb66432,0,.451-.019*Math.abs(i-2),-.2+i*.119,.134,.053,.031)})
for(let i of [-1,1]){
s(head,0xf0a052,.089*i,.097,.061,.094,.091,.084)
s(head,0xf4b8a1,.132*i,.154,.041,.044,.066,.023)
s(head,0xf1ab89,.115*i,-.009,.147,.045,.021,.018)
s(head,W,.036*i,-.045,.169,.054,.042,.027)
each(3,j=>rod(head,N,[i*.076,-.036,.173],[i*.257,-.071+j*.028,.183],.003))
}


batch(world)

// Share one planar reflection across the wet patches
let mirror=new Reflector(puddles[0].geometry,{textureWidth:768,textureHeight:512,multisample:0})
mirror.rotation.x=-H;mirror.position.y=1.26;mirror.updateMatrixWorld()
let mm=mirror.material;mm.transparent=true;mm.depthWrite=false
mm.fragmentShader=mm.fragmentShader.replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4(mix(vec3(.58,.84,.95),base.rgb,base.a*.72),.67)')
mm.vertexShader=mm.vertexShader.replace('textureMatrix * vec4','textureMatrix * modelMatrix * vec4')
let readMirror=water.onBeforeRender
water.onBeforeRender=function(...args){puddles.forEach(m=>m.visible=false);readMirror.apply(this,args);puddles.forEach(m=>m.visible=true)}
let rainMat=new T.LineBasicMaterial({color:0xfff1b1,transparent:true,opacity:.56,depthWrite:false}),rainGeo=new T.BufferGeometry,raindata=[]
each(2200,()=>raindata.push([rand(-12,12),rand(0,11),rand(-12,12),rand(.102,.327)]))
let rp=new T.BufferAttribute(new Float32Array(raindata.length*6),3)
rainGeo.setAttribute('position',rp)
let rain=new T.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;rain.renderOrder=5;scene.add(rain)
let ripples=[]
each(113,i=>{let p=i<12?puddles[i%4]:null,x=p?p.position.x+rand(-.42,.42):rand(-4.7,11.66),z=p?p.position.z+rand(-.29,.29):rand(-3.78,11.61),g=group(scene,x,p?1.279:.034,z)
let m=glass(W,.56)
for(let r of [1,.62])ring(g,m,0,0,0,r,.029,true).renderOrder=4
ripples.push([g,m,R()])})
puddles.forEach(m=>m.material=mm)
let rainbow=group(scene,2.9,-.11,5.97,.49)
;[0xff7f55,0xffbf68,0xfffe9e,0x7bffc1,0x83ddff,0xad87ef].forEach((c,i)=>mesh(rainbow,new T.RingGeometry(6.1-i*.105,6.21-i*.105,72,1,.02,pi-.04),glass(c,0),0,0,0).renderOrder=5)
let fog=[]
each(9,i=>fog.push(s(scene,glass(0xe5ffff,.042),5+i*.75,.74,-10.32,2,.7,.84)))
let wake=[]
each(38,i=>{let p=group(scene)
for(let j of [-1,1]){let m=s(p,shine,j*(.47+i*.043),.049,0,.24,.051,.131);m.renderOrder=3}
wake.push(p)})
let route=new T.CatmullRomCurve3([[3.04,-2.16],[3.04,2.47],[3.2,5.81],[4.37,7.72],[7.1,8.62],[9.44,7.31],[9.51,5.91],[7.58,5.21],[5.21,4.53],[3.04,3.04],[3.04,-2.16]].map(([x,z])=>V(x,0,z)))
function ship(u){return route.getPointAt(clamp(u))}
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),pulse=(t,a,d)=>ease((t-a)/d)*ease((a+2*d-t)/d)
let ties=boats.slice(0,3).map((p,i)=>{let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(39),3));let m=new T.Line(g,new T.LineBasicMaterial({color:D}));scene.add(m);m.frustumCulled=false;return m})
let zoomTime=-10,live=0,exporting=false,fps=3
gl.domElement.addEventListener('wheel',e=>{if(e.deltaY<0&&live-zoomTime>3)zoomTime=live})
function draw(t){
let Tm=t%60,u=(Tm-39)/17,elapsed=exporting?Math.min(...[9,15,29,36].map(k=>Tm>=k?Tm-k:100)):t-zoomTime
let scare=elapsed<4?ease(elapsed*3)*ease(4-elapsed):0
let gust=pulse(Tm,18,2.7),cloud=pulse(Tm,31,4.4),dry=pulse(Tm,7,7.1)
wm.uniforms.time.value=t;wm.uniforms.lightness.value=1-.24*cloud
sun.intensity=2.37-1.49*cloud;flash.material.opacity=.52*pulse(t%120,34.4,1)
cement.specular.setScalar(.052*(1-cloud*.88))
beams.forEach(g=>g.children.forEach(m=>m.material.opacity=.058*(1-cloud)))
rainbow.children.forEach(m=>m.material.opacity=.124*dry)
fog.forEach((m,i)=>m.position.x=5+i*.75+.63*sin(t*.24+i))
let outer=boats[2];outer.position.copy(ship(u));motion.forEach(f=>f(t))
let num=Math.floor(1150+290*sin(t*.32)-580*dry)
rainGeo.setDrawRange(0,num*2)
each(num,i=>{let [x,y,z,l]=raindata[i],h=(y+110000-t*6.55%11)%11,d=.38+.39*gust
x=(x+36+(11-h)*d)%24-12;if((x<-8.2&&z<7.89&&h<5.2)||(z< -6&&h<1.27)||(x< -5&&h<1.25)||(z<1&&z> -4.55&&h<2.44&&boats.some(p=>Math.abs(x-p.position.x)<.94&&Math.abs(z-p.position.z)<1.6)))l=0;rp.setXYZ(i*2,x,h,z);rp.setXYZ(i*2+1,x-l*d,h+l,z-.04)})
rp.needsUpdate=true
ripples.forEach(([g,m,a],i)=>{let f=(t*(.68+a*.71)+a*77)%1;g.scale.setScalar(.025+.27*f);m.opacity=(.69-.35*dry)*(1-f)})
wind.forEach((p,i)=>{let f=pulse(Tm,18.5+i*.31,2.1);p.rotation.y=.22*sin(t*3+i)+f*.81;p.rotation.z=.13*sin(t*5+i)+f*.39})
net.rotation.x=.051*sin(t*1.9)+.39*pulse(Tm,20,2.07)
crowns.forEach((p,i)=>p.rotation.z=.039*sin(t*2+i)+.24*pulse(Tm,20.9-p.position.x*.12,1.87))
weeds.forEach((p,i)=>p.rotation.z=.26*sin(t*1.61+i))
fish.forEach((p,i)=>{let a=t*.59+i*.27,r=1.21+i%6*.29+scare*1.58;p.position.set(3.7+sin(a)*r+i%3,-1.1+.34*sin(t+i)+.26*scare*cos(i),10.19+cos(a)*r*.347);p.rotation.y=Math.atan2(.347*sin(a),cos(a))})

outer.rotation.y=u>0&&u<1?Math.atan2(route.getTangentAt(u).x,route.getTangentAt(u).z)-(u>.68?pi*ease((u-.68)/.111):0):0
boats[3].position.set(8+2.84*sin(t*.17),.02,-11.105);boats[3].rotation.y=H* Math.tanh(cos(t*.17)*8)
boats.forEach((p,i)=>{
p.position.y=.044+.052*sin(t*1.48+i*3.2);p.rotation.x=.023*sin(t*1.31+i)
p.rotation.z=(.034+.087*pulse(Tm,40+(2-i),1.76)+.048*pulse(Tm,54+(2-i)*.7,1.04))*sin(t*1.92+i)
if(i>2)return
let l=ties[i],a=l.geometry.attributes.position;l.visible=i!==2||Tm<39||Tm>=56
each(13,j=>{let k=j/12*(i!==2?1:1-ease((Tm-38.1)/.9)+ease((Tm-56)/.93));a.setXYZ(j,[-3.3,0,3.4][i]*(1-k)+k*p.position.x,1.61-k*(.81-p.position.y)-sin(k*pi)*(.27+.147*cos(t*1.5+i)),-6.31*(1-k)+(p.position.z-2.47)*k)});a.needsUpdate=true})
wake.forEach((p,i)=>{let v=u-.071-i*.0056;p.visible=v>0&&u<1&&v<.71;if(!p.visible)return
p.position.copy(ship(v));let a=route.getTangentAt(v);p.rotation.y=Math.atan2(a.x,a.z);p.scale.setScalar((1-i/41)*(.94+.17*sin(i*5+t*4))*ease((1-u)*11))})
floats.forEach((p,i)=>{p.position.y=.074+(.067+.231*pulse(Tm,[50,44,47,41][i],1.77))*sin(t*2.27+i);p.rotation.x=.184*sin(t*1.7+i)})
foam.forEach((m,i)=>{m.scale.x=.84+.179*sin(t*2+i);m.position.y=.039+.049*sin(t*2.28+i)+.174*pulse(Tm,47+i*.047,1.41);m.renderOrder=3})
let trip=ease((Tm-9)/5)-ease((Tm-16.34)/2.56),dir=Tm<16.34?1:-1
cat.position.set(-6.44-.43*sin(trip*3+Math.floor(t/60))*trip,1.25+.006*(1-trip),9.42-trip*2.65)
cat.rotation.y=trip===0?0:dir>0?pi-1.22*ease((Tm-13)/1.32):1.92*(1-ease((Tm-16.34)*3));cat.scale.y=.61+.39*ease(trip*7);head.rotation.x=-.22*scare;head.rotation.y=-.69*scare
legs.forEach((m,i)=>m.rotation.x=trip>0&&trip<1?.51*sin(t*14+(i===0||i===3?pi:0)):0)
gulls.forEach(({p,wings},i)=>{
let a=t*.27+i*2.46,f=i<3?1:Math.max(scare,pulse((t+7*i)%33,9,10)),h=1.87
let base=[[-5.47,1.965,3.25],[.61,2.29,-3.81],[5.2,.19,2.3]][i-3]
p.position.set(1+(6+i*.52)*sin(a),5.36+i*.478+sin(t*.68+i)*1.43-(i===1?4.51*pulse(t%25,0,4):0),1+7*cos(a))
if(base)p.position.lerp(V(...base),1-f)
p.rotation.y=f*(H+a)+(1-f)*.82
wings.forEach((g,j)=>{g.rotation.z=(j?1:-1)*(.107+sin(t*7+i)*(.29+.44*(1-f)))*f;g.rotation.y=(j?1:-1)*(1-f)*1.36;g.scale.x=.29+.71*f})})
water.visible=false;puddles.forEach(m=>m.visible=false)
shimmer(t,cloud);clouds(t);cam.updateMatrixWorld();mirror.onBeforeRender(gl,scene,cam);mm.uniforms.textureMatrix.value.multiply(mirror.matrixWorld.clone().invert())
water.visible=true;puddles.forEach(m=>m.visible=true)
gl.render(scene,cam)
}

// Terraced gardens and the narrow stair between the houses
let garden=group(scene)
each(3,j=>{
 let x=-5.1+j*1.72,z=-4.81-j*1.66
 each(9,i=>{
 let a=z-i*.796-.372
 if(a< -11.74)return
 b(garden,i%2?0x87988a:0x778e84,x+.025,1.61+j*.91,a,.158,.692,.775)
 b(garden,C,x+.069,1.98+j*.91,a,.26,.092,.784)
 })
 each(10,i=>{
 let X=x-i*.69-.28
 if(X< -11.67)return
 b(garden,i%2?0x84998c:0x8e9e90,X,1.61+j*.91,z+.034,.675,.69,.143)
 b(garden,C,X,1.98+j*.91,z+.063,.691,.083,.24)})
})
each(13,i=>{let a=i*.206
 b(garden,wall,-1.09,1.345+a*.5,-7.89-.278*i,1.02,.19+a,.292)
 b(garden,cement,-1.09,1.451+a,-7.89-.278*i,1.074,.058,.315)
 if(i%3===0)cy(garden,N,-.603,1.822+a,-7.89-.278*i,.024,.766)})
rod(garden,W,[-.603,2.21,-7.89],[-.603,4.688,-11.226],.04)
each(95,i=>{let x=rand(-11.33,-2.135),z=rand(-8.47,-8.17),r=rand(.124,.32)
stone(garden,[0x64a843,0x91be4f,0x518848][i%3],x,3.953,z,r*1.23,r,r)
if(i%3===0)s(garden,i%2?W:0xf99887,x,3.955+r,z,.072,.043,.071)})
each(32,i=>{let z=rand(-11.6,-7.27),x=-.334
stone(garden,i%2?0x86b948:F,x,1.345,z,.209,rand(.19,.47),.226)})
b(garden,cement,-1.08,3.903,-11.676,1.22,.086,.623);batch(garden)
const starMap=texture(128,128,(a,w,h)=>{
let g=a.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fffff6');g.addColorStop(.19,'#fff6b5c4');g.addColorStop(1,'#ffc23c00');a.fillStyle=g;a.fillRect(0,0,w,h)
a.fillStyle='#ffffed';a.beginPath();a.moveTo(64,0);a.lineTo(69,57);a.lineTo(120,64);a.lineTo(69,69);a.lineTo(64,128);a.lineTo(59,69);a.lineTo(8,64);a.lineTo(59,57);a.fill()})
let sparks=[]
each(63,i=>{
let m=new T.Sprite(new T.SpriteMaterial({map:starMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(m);m.renderOrder=6
m.position.set(rand(-2.71,10.84),.094,rand(1.34,11.41))
if(i<15)m.position.y=rand(1.14,6.72)
if(i===0)m.position.set(9.61,6.53,.77)
sparks.push(m)})
let surges=[]
for(let j=0;j<2;j++)each(32,i=>{
let p=s(scene,glass(W,.64),j?-4.88:-4.16+i*.36,.041,j?-.93+.36*i:-5.9,.258,.018,.108)
p.renderOrder=4;surges.push(p)})
function shimmer(t,c){
sparks.forEach((m,i)=>{let f=i?Math.max(0,sin(i*41.346+t*(1.33+i%5*.332)))**16*(1-c):pulse(t%120,34.4,1)
m.visible=f>.02
m.material.opacity=f;m.scale.setScalar(i?(.13+.47*f):2.9*f)})
surges.forEach((p,i)=>{
let j=i%32,y=i<32?pulse(t%60,39+Math.abs(19-j)*.208,1.36):pulse(t%60,43+j*.21,1.66)
p.scale.set(.15+(.26*y+.063)*sin(i+t)**2,.021+y*.042,.073+y*.16)
p.material.opacity=.24+.62*y
p.position.y=.033+.023*sin(i*.64+t*2)})
}


// Two soft bands of shade sweep from the mouth of the harbour.
const skyTime={value:0}
let touched=new Set
scene.traverse(m=>{
let a=m.material
if(!a||touched.has(a)||!(a.isMeshLambertMaterial||a.isMeshPhongMaterial))return
touched.add(a)
a.onBeforeCompile=shader=>{
shader.uniforms.sunTime=skyTime
shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
#include <project_vertex>
vec4 obj=vec4(transformed,1.);
#ifdef USE_INSTANCING
obj=instanceMatrix*obj;
#endif
worldP=(modelMatrix*obj).xyz;
`)
shader.fragmentShader='uniform float sunTime; varying vec3 worldP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
float slide=worldP.x*.108+worldP.z*.104+sin(worldP.x*.52)*.37;
float shadow=1.-smoothstep(1.4,3.37,abs(sunTime-35.4+slide));
float nd=dot(normal,normalize(mat3(viewMatrix)*vec3(10.,19.,8.)));
float bands=smoothstep(.24,.28,nd)*.048+smoothstep(.63,.67,nd)*.069;
outgoingLight*=vec3(.985,.993,1.)+bands;
outgoingLight*=mix(vec3(1.),vec3(.62,.77,.94),shadow);
if(worldP.y<.14){
float glint=sin(worldP.z*8.+worldP.x*3.+sunTime*1.42)+sin(worldP.x*6.+worldP.y*8.-sunTime*1.74);
outgoingLight=mix(outgoingLight,vec3(.008,.256,.29),.21);
outgoingLight+=vec3(.021,.11,.118)*smoothstep(1.31,1.49,glint);
}
#include <opaque_fragment>
`)
}
})
let hazeMap=texture(512,256,(a,w,h)=>{
a.fillStyle='#fff'
each(130,()=>{let x=rand(50,462),y=132+rand(-13,13)
a.globalAlpha=rand(.02,.076);a.beginPath();a.ellipse(x,y,rand(9,58),rand(3,28)*(1-Math.abs(x-256)/302),0,0,7);a.fill()})})
let sky=[]
each(8,i=>{let m=new T.Sprite(new T.SpriteMaterial({map:hazeMap,depthTest:true,depthWrite:false,transparent:true,opacity:.72,fog:false}))
m.renderOrder=-10;m.scale.set(59,24,1);scene.add(m);sky.push(m)})
function clouds(t){
skyTime.value=t%60
sky.forEach((m,i)=>{m.position.copy(V(((i*29+t*.38)%122)-61,12+i*3.51,-101).applyQuaternion(cam.quaternion).add(cam.position))})
}


function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();gl.setSize(innerWidth,innerHeight);if(innerWidth>2300){water.getRenderTarget().setSize(2048,1280)}else{water.getRenderTarget().setSize(1280,920)}}
resize();window.onresize=resize
function home(){cam.position.set(25.8,25.3,35.9).sub(V(0,1,0)).multiplyScalar(Math.max(1,1.48/cam.aspect)).add(V(0,1,0));ctrl.target.set(0,-.18,0);ctrl.update()}
home()
let shots=[
[0,[25,26,40],[15,17,28],[0,1,0]],
[6,[7,5,9],[-1,3.4,8],[-1,1.37,-1.55]],
[11,[.28,3.96,6.68],[-1.86,3.05,5.81],[-5.86,1.78,4.85]],
[14,[-3.9,2.32,6.26],[-4.46,1.81,7.38],[-6.48,1.62,6.77]],
[18,[4.3,6.21,3.12],[5.3,5.62,2.01],[.4,3.35,-7.3]],
[23,[-2.77,2.46,1.98],[-3.09,1.96,.43],[-3.35,1.74,-1.52]],
[27,[-2.74,3.14,.62],[-4.54,2.82,-.67],[-9.97,2.66,-.33]],
[31,[-3.32,2.75,4.49],[-4.6,2.65,6.67],[-9.83,2.47,5.53]],
[35,[2.6,2.68,17.44],[5.6,-.69,16.48],[4,-.82,10.89]],
[39,[16,8,14],[15.1,6.17,12.76],[9.48,3.89,.08]],
[43,[12,12,19],[19,16,14],[5.1,.94,6]],
[50,[12,13,18],[19,19,29],[1,1,2]],
[55,[20,22,34],[25.8,25.3,35.9],[0,-.18,0]],[60]]
function tour(t){
let i=shots.findIndex(a=>a[0]>t)-1,[k,a,b,c]=shots[i],f=(t-k)/(shots[i+1][0]-k)
cam.position.copy(V(...a).lerp(V(...b),f));if(i===0||i===12)cam.position.multiplyScalar(Math.max(1,1.53/cam.aspect))
if(i===10){let v=ship((t-39)/17);v.y=1.13;cam.lookAt(v)}else cam.lookAt(...c);cam.updateMatrixWorld()
}
let last=0
function loop(now){if(!exporting){live+=Math.min(.18,(now-last)*.001);ctrl.update();draw(live)}last=now;requestAnimationFrame(loop)}
window.videoExport={runs:['tour'],async begin(id,opts){exporting=true;ctrl.enabled=false;fps=opts.fps;await this.frame(0);return {frames:60*fps}},async frame(i){tour(i/fps);draw(i/fps)},end(){exporting=false;ctrl.enabled=true;home();draw(live)}}
requestAnimationFrame(loop)




