import * as T from '../three.module.js'
const R=new T.WebGLRenderer({preserveDrawingBuffer:true}),C=new T.PerspectiveCamera(50,1,.45,24000),S=new T.Scene(),V=(...a)=>new T.Vector3(...a),{sin,cos,PI,round,abs,max,min,pow}=Math,tau=PI*2

let seed=443,rand=()=> (seed=seed*16807%2147483647)/2147483647,cl=x=>max(0,min(1,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(a,b,k)=>a+(b-a)*k
function put(o,x=0,y=0,z=0){o.position.set(x,y,z);return o}
function add(p,o,x,y,z){p.add(o);return put(o,x,y,z)}
function group(p,x,y,z){return add(p,new T.Group(),x,y,z)}
const space=group(S),rooms=[],jobs=[],job=f=>jobs.push(f)
let lights=Array.from({length:12},()=>new T.Vector4()),tints=lights.map(()=>V()),li=0
function light(p,r,c){if(li>=12)return;lights[li].set(...p,r);tints[li++].copy(c)}
let time={value:0},inside={value:0},shield={value:0}
const mat=new T.ShaderMaterial({uniforms:{L:{value:lights},K:{value:tints},inside,time,shield},vertexShader:`
varying vec3 N,P,Q,H,A;
void main(){
 vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
 P=p.xyz;N=normalize(mat3(modelMatrix)*normal);A=instanceColor;
 H=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
 Q=position*H;
 gl_Position=projectionMatrix*viewMatrix*p;
}`,fragmentShader:`
uniform vec4 L[12];uniform vec3 K[12];uniform float inside,time,shield;
varying vec3 N,P,Q,H,A;
void main(){
vec3 v=normalize(cameraPosition-P),s=normalize(vec3(.68,.85,-.46));
vec3 d=H*.5-abs(Q)+abs(N)*1000.;
float e=min(d.x,min(d.y,d.z)),w=max(.01,length(fwidth(Q))*.42);
float rim=1.-smoothstep(.0,.23+w,e+w*.38);
vec3 g=abs(fract(Q+H*.5+.5)-.5)+abs(N);
float grid=1.-smoothstep(.01,.04+w,min(g.x,min(g.y,g.z)));
float sun=max(0.,dot(N,s)),fr=pow(1.-abs(dot(N,v)),4.);
vec3 c=A*(vec3(.18,.265,.415)*(.8+.36*N.y)+sun*vec3(1.,.88,.71)*(1.-inside*.85));
float h=max(0.,dot(normalize(v+s),N));
c+=A*(pow(h,12.)*.28+pow(h,90.)*.6+rim*.22+fr*.24);
c*=1.-grid*.16*(1.-smoothstep(.15,.8,w));
c+=shield*vec3(.02,.16,.25)*(.25+fr);
for(int i=0;i<12;i++){
vec3 l=L[i].xyz-P; float a=max(0.,1.-length(l)/max(.001,L[i].w));
c+=K[i]*a*a*(.22+max(0.,dot(N,normalize(l))))*(.26+A);
}
if(max(A.x,max(A.y,A.z))>1.)c=A;
float fog=1.-exp(-length(cameraPosition-P)*(inside>.5?.002:.00022));
gl_FragColor=vec4(mix(c,vec3(.045,.084,.16),fog),1.);
}`})
const W=0xdce6ef,B=0x202c45,D=0x0a1021,M=0x637898,F=0xf55a27,X=0x00ffff,Y=0xffaa00,U=0xffffff,blue=V(.03,.8,1.8),gold=V(2,.48,.08)
const box=new T.BoxGeometry(),batches=new Map()
function b(p,x,y,z,a,h,l,c=W){
 if(!batches.has(p))batches.set(p,[])
 batches.get(p).push([x,y,z,a,h,l,c])
}
function bake(){
for(let [p,list] of batches){
let m=new T.InstancedMesh(box,mat,list.length),q=new T.Matrix4()
list.forEach(([x,y,z,a,h,l,c],i)=>{
m.setMatrixAt(i,q.makeScale(a,h,l).setPosition(round(x-a/2)+a/2,round(y-h/2)+h/2,round(z-l/2)+l/2))
m.setColorAt(i,c===X?new T.Color(.12,1.65,2.5):c===Y?new T.Color(2.6,.65,.08):c===U?new T.Color(2,2,2):new T.Color(c).convertLinearToSRGB())
});p.add(m)
}batches.clear()}
const sky=new T.Mesh(new T.SphereGeometry(17000,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:`
varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
varying vec3 dir;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,r=0.;for(int i=0;i<7;i++){r+=a*noise(p);p=p*2.1+3.;a*=.52;}return r;}
void main(){vec3 d=normalize(dir);float n=fb(d*4.),m=fb(d*8.+n*4.);
float band=exp(-4.*abs(d.y+d.x*.32+n*.65-.29));
vec3 c=vec3(.009,.016,.044)+band*pow(m,3.)*mix(vec3(.06,.49,.86),vec3(.77,.26,.32),smoothstep(.42,.7,n))*2.;
vec3 a=normalize(vec3(-.72,-.55,-1.));float r=length(d-a);
c+=vec3(.13,.48,.85)*exp(-abs(r-.415)*65.);
if(r<.415)c=mix(vec3(.012,.023,.063),vec3(.23,.51,.78),pow(r/.415,8.)*(.3+.7*fb(d*26.)));
float sun=length(d-normalize(vec3(.68,.85,-.46)));c+=vec3(1.,.74,.48)*(.015/(sun+.008)+2.*exp(-sun*40.));
gl_FragColor=vec4(c,1.);}`}))
S.add(sky)
function stars(p,num,size,rad){
let geom=new T.BufferGeometry(),a=[],col=[]
for(let i=0;i<num;i++){
let v=V(rand()-.5,rand()-.5,rand()-.5);if(rad)v.normalize()
a.push(...v.multiplyScalar(rad||3200));let h=rand()**5+.08;col.push(h*.8,h*.9,h*1.2)}
for(let [k,v] of [['position',a],['color',col]])geom.setAttribute(k,new T.Float32BufferAttribute(v,3))
return add(p,new T.Points(geom,new T.PointsMaterial({vertexColors:true,size,sizeAttenuation:!rad,blending:T.AdditiveBlending,depthWrite:false})))}
stars(sky,26000,1.05,14000);stars(sky,1700,2,14000)
let dust=stars(space,11500,2.2)
const rt=(samples=0)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples}),base=rt(4),levels=[rt(),rt(),rt(),rt()],screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
function post(code){return new T.ShaderMaterial({uniforms:{src:{value:null},...Object.fromEntries(levels.map((r,i)=>['t'+i,{value:r.texture}]))},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D depthMap,src,t0,t1,t2,t3;void main(){'+code+'}'})}
base.depthTexture=new T.DepthTexture(innerWidth,innerHeight,T.UnsignedIntType)
let blur=post(`vec3 c=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture2D(src,u+vec2(x,y)*1.23/vec2(textureSize(src,0))).rgb;gl_FragColor=vec4(c/9.,1.);`),finish=post(`vec3 c=texture2D(src,u).rgb;
float z=.45/(1.00001875-texture2D(depthMap,u).r);
float occ=0.;
vec2 vec=vec2(.0013,.0007);
for(int j=0;j<9;j++){
vec2 q=vec*vec2(.5625,1.)*(float(j)+1.);
float d=.45/(1.00001875-texture2D(depthMap,u+q).r);
float e=.45/(1.00001875-texture2D(depthMap,u-q).r);
float a=(z-d)/z,b=(z-e)/z;
occ+=smoothstep(.002,.02,a+b)*(1.-smoothstep(.024,.10,max(a,b)));
vec=mat2(-.737,.676,-.676,-.737)*vec;
}
c*=1.-occ*.067;
vec3 a=texture2D(t0,u).rgb*.15+texture2D(t1,u).rgb*.22+texture2D(t2,u).rgb*.32+texture2D(t3,u).rgb*.42;c+=max(vec3(0.),a-.24)*.6+a*.105;c*=1.1-.58*dot(u-.5,u-.5);gl_FragColor=vec4(1.-exp(-c*1.48),1.);`),quad=add(screen,new T.Mesh(new T.PlaneGeometry(2,2),blur))
finish.uniforms.depthMap={value:base.depthTexture};function render(){
sky.position.copy(C.position);R.setRenderTarget(base);R.render(S,C)
let src=base;quad.material=blur
for(let l of levels){blur.uniforms.src.value=src.texture;R.setRenderTarget(l);R.render(screen,ortho);src=l}
quad.material=finish;finish.uniforms.src.value=base.texture;R.setRenderTarget(null);R.render(screen,ortho)}
let onresize=()=>{let w=innerWidth,h=innerHeight;R.setSize(w,h);C.aspect=w/h;C.updateProjectionMatrix();base.setSize(w,h);for(let l of levels)l.setSize(w=max(1,w>>1),h=max(1,h>>1))}
onresize()
const sides=[-1,1],axis=V(0,0,1),orb=new T.SphereGeometry(1,24,14)
let pixels=new Uint8Array(128*128*4)
for(let i=0;i<16384;i++){let r=Math.hypot(i%128-63.5,(i>>7)-63.5)/64;pixels.set([255,255,255,255*max(0,1-r)**3],4*i)}
let tex=new T.DataTexture(pixels,128,128);tex.needsUpdate=true;tex.magFilter=T.LinearFilter
function halo(p,x,y,z,r,c=0x22ccff){
let m=add(p,new T.Sprite(new T.SpriteMaterial({map:tex,color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);m.scale.setScalar(r);return m}
function ray(p,color){
return add(p,new T.Mesh(orb,new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false})))}
function link(o,a,b,r,opacity=1){
let d=b.clone().sub(a);o.position.lerpVectors(a,b,.5);o.scale.set(r,r,d.length()*.51);o.quaternion.setFromUnitVectors(axis,d.normalize());o.material.opacity=opacity}
let jets=[]
function jet(p,x,y,z,r){
for(let i=0;i<4;i++){
let w=2*r+6-i*2
b(p,x,y,z+i*2,w,w,3,[B,M,D,X][i])
for(let s of sides){b(p,x+s*(r+3),y,z+i*2,2,w,4,M);b(p,x,y+s*(r+3),z+i*2,w,2,4,i===3?W:B)}
}
let h=halo(p,x,y,z+9,r*8),q=group(p,x,y,z+6)
for(let i=0;i<4;i++){
let m=ray(q,[0xffffff,0x42edff,0x008aff,0x0066ff][i]);m.material.opacity=[.92,.52,.25,.11][i];m.scale.set(r*(.64+i*.22),r*(.64+i*.22),r*(2+i*.86));m.position.z=r*(1.25+i*.62)}
for(let i=0;i<7;i++){let m=ray(q,0x44ddff);put(m,cos(i*2.4)*r,sin(i*2.4)*r,rand()*r*5);m.scale.set(.21,.21,r*(1+rand()*3));m.material.opacity=.48}
jets.push([q,h,r,z+x])}
function boat(p,x,y,z){
let g=group(p,x,y,z)
b(g,0,0,0,6,4,26,B);b(g,0,1,12,4,3,5,F);b(g,0,2,-4,4,2,9,X);b(g,0,3,2,4,2,6,W);b(g,0,0,13,6,4,2,D)
for(let s of sides){
for(let i=0;i<5;i++)b(g,s*(3+i),0,i*3,2,5-i,29-i*5,i===3?F:W)
b(g,s*4,0,13,3,3,2,X);let trail=ray(g,0x47ddff);put(trail,s*4,0,17);trail.scale.set(1.2,1.2,5);halo(g,s*4,0,15,19);b(g,s*7,2,8,2,5,8,F);b(g,s*7,5,10,2,2,5,W);b(g,s*4,0,11,5,5,2,M)}
return g}
// longitudinal shell courses
function pod(p,x,y,z,w,h,l,paint=W){
let steps=min(56,round(l/3)),step=Math.ceil(l/steps)
for(let i=0;i<steps;i++){
let f=i/steps,k=min(1,.22+f*3.3,1.65-f*.89),a=max(2,round(w*k)),hh=max(2,round(h*min(1,.38+f*2,1.6-f))),zz=z-l/2+i*step+step/2
b(p,x,y,zz,a,hh,step,B)
for(let s of sides){
b(p,x,y+s*hh*.37,zz,a+2,round(hh*.28),step,i%13===0?M:paint)
b(p,x,y+s*hh*.53,zz,round(a*.74),round(hh*.14)+1,step,i%14===0?B:f>.62&&f<.69?F:paint)
b(p,x+s*a*.5,y,zz,2,2,step,i%5?X:D)
if(i%4===0)b(p,x+s*a*.51,y,zz,3,round(hh*.48),2,M)
}
}}
const flag=group(space)
pod(flag,0,0,52,210,124,886,M)
pod(flag,0,-53,90,132,65,659)
pod(flag,0,58,92,115,64,584)
for(let i=0;i<6;i++){
b(flag,0,96+i*10,130+i*14,108-i*12,12,203-i*28,i%2?W:B)
b(flag,0,103+i*10,130+i*14,94-i*12,2,209-i*28,X)}
for(let s of sides){
for(let i=0;i<4;i++)b(flag,s*(33-i*6),140,218-i*12,4,101-i*16,5,i?M:F)
pod(flag,s*66,0,-304,74,83,497)
pod(flag,s*106,-4,-138,47,55,486,M)
pod(flag,s*89,29,-119,45,44,363)
pod(flag,s*142,0,230,85,91,506)
pod(flag,s*207,-12,322,62,61,367,W)
for(let j=0;j<4;j++){
let z=48+j*107
b(flag,s*125,-10,z,153,62,66,B)
for(let i=0;i<6;i++)b(flag,s*(95+i*16),29-i*3,z+i*6,17,13, 60,i==4?F:W)
}
for(let j=0;j<19;j++){
let z=-220+j*34,x=j<7?119:178
for(let i=0;i<5;i++)b(flag,s*(x-i*6),-23-i*8,z,11,11,15,i===2?F:M)
for(let i=0;i<9;i++){
let xx=rand()*32
b(flag,s*(x+xx*.2),rand()*16-8,z+rand()*24,round(xx)+3,1+round(rand()*4),3+round(rand()*6),[D,M,W,Y,B][i%5])}
}
for(let i=0;i<13;i++){
b(flag,s*49,74,-135+i*37,14,11,23,B)
b(flag,s*49,80,-135+i*37,11,2,13,i%4?M:X)}
for(let i=0;i<3;i++)jet(flag,s*[46,143,207][i],i==2?-12:0,[495,484,508][i],[33,28,19][i])
jet(flag,s*47,-55,424,16)
}

jet(flag,0,63,385,24)
b(flag,0,0,-392,52,54,196,D)
for(let s of sides)for(let j of sides){
b(flag,s*21,j*20,-420,12,14,192,M)
b(flag,s*16,j*15,-425,5,5,178,X)}
b(flag,0,0,-491,29,29,4,X)
for(let s of sides){
for(let j=0;j<8;j++){
let z=-474+j*21
b(flag,s*25,23,z,12,8,15,W);b(flag,s*24,28,z,6,3,11,B)
b(flag,s*34,0,z,11,26,8,F)}
for(let j=0;j<6;j++){
b(flag,s*(63+j*3),0,-547-j*4,6,35-j*4,22,M)
b(flag,s*(63+j*3),0,-559-j*4,4,17-j*2,3,j===4?Y:B)}
}
let charge=[]
for(let i=0;i<16;i++){
let g=group(flag,0,0,-302-i*15);charge.push(g)
for(let s of sides){b(g,s*36,39,0,6,6,12,X);b(g,s*24,0,0,3,33,9,U)}}
// inset service decks and staggered heat sinks
for(let s of sides){
 for(let j=0;j<9;j++){
 let z=-421+j*39
 for(let k=0;k<4;k++)b(flag,s*(59+k*4),49,z+k*2,3,3,23,k===0?F:M)
 }
 for(let j=0;j<7;j++){
 let z=70+j*59
 b(flag,s*141,55,z,35,8,48,j===2?F:W)
 b(flag,s*141,60,z,21,3,31,B)
 for(let k=0;k<6;k++)b(flag,s*141,62,z-12+k*5,17,2,2,k===1?X:M)
 }
 for(let k=0;k<7;k++){
 b(flag,s*67,k*6+48,195-k*7,13,8,101-k*9,M)
 b(flag,s*74,k*6+48,195-k*7,2,2,78-k*9,k%2?Y:B)
 }
}
// recessed starboard dock
for(let s of sides){
b(flag,193,s*29,157,74,8,148,W)
b(flag,229,s*24,157,4,2,142,Y)
b(flag,194,0,157+s*69,72,54,8,M)
for(let j=0;j<8;j++)b(flag,207,s*22,99+j*16,40,6,4,B)
}
for(let j=0;j<6;j++){b(flag,219-j*5,0,87-j*3,7,57-j*4,6,j===1?F:W);b(flag,219-j*5,0,228+j*3,7,57-j*4,6,j===1?F:W)}b(flag,186,0,157,6,46,132,D)
for(let j=0;j<5;j++){b(flag,190,6,107+j*25,2,24,14,X);let a=boat(flag,204,-12,107+j*25);a.rotation.y=-PI/2}
let flies=[]
for(let j=0;j<6;j++)flies.push(boat(space,0,0,0))
function turret(p,x,y,z,k){
b(p,x,y,z,k*6,k*2,k*7,B);b(p,x,y+k,z,k*5,k*2,k*5,M)
let g=group(p,x,y+k*2,z)
for(let s of sides){
b(g,s*k,0,0,k*2,k*2,k*5,W);b(g,s*k,0,-k*4,k,k,k*6,D)
b(g,s*k,0,-k*7,k,k,2,Y);b(g,s*k,0,-k*6,k+2,k+2,k,B);b(g,s*k,k,0,k,2,3*k,F);b(g,s*k,1,-k*4,1,k,k*4,F)}
return g}
let pulses=[]
for(let s of sides)for(let j=0;j<5;j++)pulses.push(turret(flag,s*68,50,-334+j*88,5))
let fleet=[],guns=[],ports=[]
function escort(x,y,z,v,i){
let p=group(space,x,y,z);fleet.push({p,x,y,z,v,i})
pod(p,0,0,0,v?24:47,v?18:32,v?205:170)
pod(p,0,v?10:19,12,16,14,87,M)
for(let s of sides){
pod(p,s*(v?47:29),0,v?10:26,v?16:23,v?15:26,v?127:114,v?M:W)
for(let j=0;j<6;j++)b(p,s*(13+j*(v?6:3)),0,-12+j*6,v?7:5,10,47,j==4?F:W)
if(v){
for(let j=0;j<5;j++){
let a=s*(31+j*5)
b(p,a,9,-14,5,9,54,B);b(p,a,14,-10,4,2,43,W);b(p,a,10,-42,4,5,3,D);b(p,a,10,-46,2,2,7,Y)
if(i===1)ports.push(group(p,a,10,-49))}
}else for(let j=0;j<2;j++){let g=turret(p,s*26,16,-15+j*36,2);if(i===0)guns.push(g)}
jet(p,s*(v?47:29),0,v?74:84,v?5:7)}
jet(p,0,0,v?104:86,v?7:10)
}
escort(323,88,-289,false,0);escort(-373,86,-586,true,1)
for(let i=2;i<36;i++){
let s=i%2?1:-1,j=i>>1
escort(s*(320+j%4*135+rand()*85),round((j%5-2)*97+rand()*56),j<9?j*113-245:405-(j-8)*166,j>=9,i)}
function shell(p,w,h,l){
let u={value:0},m=add(p,new T.Mesh(new T.SphereGeometry(1,80,48),new T.ShaderMaterial({uniforms:{time,u,fade:{value:1}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`
varying vec3 n,d,q;void main(){q=position;n=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.xyz;gl_Position=projectionMatrix*v;}`,fragmentShader:`
varying vec3 n,d,q;uniform float time,u,fade;
void main(){float a=pow(1.-abs(dot(normalize(n),normalize(d))),2.4);
float f=q.z+.07*sin(q.y*13.+time*2.);float r=exp(-abs(f+1.3-u*2.65)*14.);
float t=pow(.5+.5*cos(f*68.-time*4.),15.);
gl_FragColor=vec4(.14,.78,1.,fade*min(u*4.,1.)*(.012+a*.67+r*.48+t*(.019+a*.25)));}`})))
return k=>{u.value=k;m.material.uniforms.fade.value=cycleFade;m.visible=k>0;m.scale.set(w*(.77+.23*k),h*(.72+.28*k),l*(.86+.14*k))}}
let cycleFade=1;let shields=[shell(flag,347,236,665),...fleet.map(({p,v})=>shell(p,v?83:59,v?39:53,v?128:119))]
function room(){let g=group(S);rooms.push(g);return g}
const bay=room(),bridge=room(),core=room(),hall=room()
function vault(p,w,h,l,n){
b(p,0,-3,0,w*2,6,l,B);b(p,0,h+3,0,w*2,6,l,D)
for(let s of sides){
b(p,s*(w+3),h/2,0,6,h,l,D)
for(let i=0;i<n;i++){
let z=-l/2+(i+.5)*l/n,d=round(l/n)
b(p,s*w,h*.52,z,5,h-8,d-4,B)
b(p,s*(w-5),h*.53,z,9,h,5,M)
for(let j=0;j<6;j++){
b(p,s*(w-7-j*3),h-4-j*2,z,5,12,7,j==2?F:W)
b(p,s*(w-5),5+j*8,z,6,3,d-9,j%3?M:X)}
b(p,s*w/2,h-3,z,w,7,6,M)
b(p,s*w/2,h-7,z,w-9,1,2,X)
for(let j=0;j<4;j++){
b(p,s*(w/4+j*6),0,z,5,1,d-2,M)
b(p,s*(w/4-4),1,z,1,1,d-5,Y)}
}
}}
vault(bay,71,66,360,9)
for(let s of sides)for(let i=0;i<9;i++){
let z=-160+i*40
b(bay,s*48,4,z,39,7,36,M);b(bay,s*47,8,z,35,1,32,D)
let parked=boat(bay,s*42,14,z);parked.rotation.y=s*.42
for(let j of sides){b(bay,s*32,9,z+j*12,5,2,3,X);b(bay,s*56,24,z+j*13,7,24,4,F);b(bay,s*47,34,z+j*13,24,6,5,W);b(bay,s*38,29,z+j*13,4,10,5,B)}
b(bay,s*36,48,z,32,6,24,B);b(bay,s*21,47,z,2,2,20,Y)
if(i%3===0){b(bay,0,46,z,124,8,12,M);b(bay,0,41,z,110,2,4,X)}
}
for(let s of sides){b(bay,s*50,33,-180,46,66,9,M);b(bay,s*27,28,-175,2,55,4,X)}
let outbound=boat(bay,0,0,0),incoming=boat(bay,0,0,0);incoming.rotation.y=PI
vault(bridge,66,60,132,6)
let holo=group(bridge,0,25,-7)
for(let i=0;i<5;i++){
let a=36-i*4
b(bridge,0,i*3,-7,a,3,a,i%2?M:B);b(bridge,0,i*3+2,-7,a-1,1,a-1,i===4?X:D)}
for(let i=0;i<40;i++){
let a=i*tau/40,x=round(cos(a)*19),z=round(sin(a)*19)
b(holo,x,-7,z,2,1,2,i%5?X:Y)
if(i%3===0){b(holo,x*.68,i%7-3,z*.68,2,1,4,X);b(holo,x*.68,i%7-3,z*.68+4,1,1,3,M)}}
for(let s of sides){
b(holo,s*2,0,0,3,2,16,X);b(holo,s*4,0,3,2,1,7,U)
b(bridge,s*48,15,0,32,4,132,M)
for(let i=0;i<5;i++)for(let j=0;j<2;j++){
let x=s*(25+j*20),y=j*16,z=47-i*22
b(bridge,x,y+4,z,13,8,7,B);b(bridge,x,y+8,z,15,2,8,W)
b(bridge,x,y+10,z,13,1,6,D)
b(bridge,x,y+17,z-4,15,10,1,D)
for(let k=0;k<6;k++){
b(bridge,x-5+k*2,y+11,z,1,1,round(rand()*3)+1,k%3?X:Y)
b(bridge,x-5+k*2,y+15+rand()*2,z-3,1,round(rand()*4)+1,1,k===4?Y:X)}
halo(bridge,x,y+16,z-2,21)}
for(let i=0;i<7;i++)b(bridge,s*(60-i*3),42+i*2,-62,6,31-i*3,8,W)
for(let j=0;j<7;j++){let a=group(bridge,s*(52+j*44),31+(j%3-1)*22,-220-j*44);pod(a,0,0,0,28,18,158);for(let k of sides){pod(a,k*22,0,24,14,13,102,M);b(a,k*22,0,78,9,8,3,X);halo(a,k*22,0,81,46)}job(t=>a.position.z=-186-j*44-(t-19)*8)}}
let rotor=[]
for(let j=0;j<8;j++){
let y=j*34-119
for(let i=0;i<32;i++){
let a=i*tau/32,p=group(core,0,y,0);p.rotation.y=a
b(p,0,0,124,26,36,6,B);b(p,0,0,117,7,36,9,M)
b(p,0,0,105,23,5,35,M);b(p,0,4,89,18,3,3,W);b(p,0,-2,87,18,1,2,X)
for(let k=0;k<4;k++)b(p,6,7+k*5,119,6,1,3,k%2?Y:X)
if(i%8===0&&j%3===0){b(p,0,0,66,14,12,79,W);b(p,0,7,66,5,2,79,X)}
}
let p=group(core,0,y,0);rotor.push(p)
for(let i=0;i<24;i++){let a=i*tau/24,g=group(p);g.rotation.y=a
let r=j===3||j===4?37:28
b(g,0,0,r,9,8,8,M);b(g,0,0,r+5,7,5,3,i%3?W:F);b(g,0,-5,r,7,2,5,X)
if(i%4===0){b(g,0,9,r,7,21,6,B);b(g,0,10,r+4,3,11,2,Y)}}
}
for(let s of sides){b(core,0,s*134,0,264,8,264,D);for(let j=0;j<8;j++)b(core,0,s*(129-j),0,172-j*16,2,172-j*16,j===5?X:B)}b(core,0,0,0,20,266,20,U)
for(let i=0;i<16;i++){
let a=i*tau/16,g=group(core);g.rotation.y=a
b(g,0,0,16,6,264,6,i%2?X:M);b(g,0,0,21,3,264,4,B)
for(let j=0;j<6;j++){let m=group(g,0,0,22);b(m,0,0,0,3,12,3,X);job(t=>m.position.y=(t*36+i*6+j*44)%264-132)}
}
for(let j=-3;j<=3;j++)halo(core,0,j*34,23,125)
vault(hall,51,72,360,12)
for(let s of sides){
for(let i=0;i<12;i++){
let z=165-i*30,g=group(hall,s*30,36,z)
for(let k of sides){
b(g,0,k*22,0,22,25,21,M);b(g,-s*9,k*20,0,7,19,23,W)
b(g,-s*13,k*13,0,3,6,21,F);b(g,0,k*10,0,20,4,18,D)
b(g,0,k*8,0,18,1,16,Y)}
b(g,0,0,0,12,14,9,Y);for(let k of sides)b(g,-s*7,0,k*6,4,16,3,B);halo(g,-s*8,0,0,29,0xff7020)
job(t=>g.position.x=s*(30+5*sin(i*.8+t*2)))
}
for(let k of [6,66]){
b(hall,s*10,k,0,5,5,360,B)
for(let i=0;i<11;i++){let g=group(hall,s*10,k+(k===6?3:-3),0);b(g,0,0,0,3,2,17,X);job(t=>g.position.z=180-(i*32+t*54)%360)}
}}
for(let i=0;i<7;i++)for(let s of sides){
let z=-181-i*5,c=i===5?Y:i%2?M:D
b(hall,s*(48-i*5),36,z,8,72,6,c)
b(hall,0,36+s*(34-i*4),z,100,7,6,c)}
b(hall,0,36,-219,64,46,7,Y)
halo(hall,0,36,-178,108,0xff7022)
const targets=[]
function rock(x,y,z,r,hit=200){
let p=group(space,x,y,z),parts=[],step=Math.ceil(r/12),n=12,cracks=group(p)
for(let j=0;j<8;j++){
let center=V(...[1,2,4].map(k=>(j&k?1:-1)*round(r*.38))),g=group(p,...center)
parts.push({g,center,v:center.clone().multiplyScalar(.65+rand()),spin:rand()-.5})}
for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
let h=1-(i/12)**2-(j/10)**2+.17*sin(i*.66+j*.35)+rand()*.18
if(h<0||((i-6)**2+(j+2)**2<4))continue
let a=round(i*step),d=round(j*step),l=round(Math.sqrt(h)*r*.85),cut=round(sin(j*.7+i*.2)*step),seam=round(sin(j*.6)*2)
for(let s of sides){
let k=(i>=seam?1:0)+(j>=0?2:0)+(s>0?4:0),{g,center:c}=parts[k],len=max(1,l+round(rand()*step*2)-s*cut)
let color=[0x69545a,0x887169,0x544350,0x706067,0x494255][round(rand()*4)]
b(g,a-c.x,d-c.y,cut+s*len/2-c.z,step,step,len,color)
if(hit<100&&(i==seam||j===0||j==i+3&&i<0))b(cracks,a,d,cut+s*len,step,step,3,Y)
}}
let flare=halo(p,0,0,r*.96,r*5,0xff7722),chips=[]
if(hit<100)for(let j=0;j<95;j++){
let m=group(p),a=1+round(rand()*r*.09)
b(m,0,0,0,a,a,a+2,j%5?M:Y)
chips.push([m,V(rand()-.5,rand()-.5,rand()-.31).multiplyScalar(r*(1+rand()*3))])}
let info={p,r,hit};targets.push(info)
job(t=>{
let u=t-hit,k=max(0,u),travel=t<39?14*(t-39)-33:t<65?(t-50)*3:45+26*(t-65)**2
p.position.z=z+travel+(r===124?sm((t-49)/10)*618:0);p.position.y=y+(y>0?1:-1)*sm((t-65)/8)*(420+abs(x)*.25);p.visible=t>8&&p.position.z<3300
p.rotation.set(.08*sin(t*.5),.15*cos(t*.42),.08*t+x)
for(let {g,center,v,spin} of parts){g.position.copy(center).addScaledVector(v,Math.log(1+k)*1.24);g.rotation.set(k*spin,k*.19,k*spin*.6)}
cracks.visible=u>-.63&&u<.25;cracks.scale.setScalar(1+max(0,u)*.44)
flare.material.opacity=sm((u+.8)*2)*cl(1-u);flare.visible=u>-.8&&u<1
if(flare.visible)light(p.position,r*3,gold.clone().multiplyScalar(2*flare.material.opacity))
for(let [m,v] of chips){m.visible=k>0;m.position.copy(v).multiplyScalar(k**.72);m.rotation.set(k,k*2,k*3)}
})
return info}
let main=rock(0,0,-1120,124,46.6),ps=[rock(214,155,-924,58,51.65),rock(345,222,-1045,66,53.35)],small=rock(492,126,-779,38,57.4),big=rock(-531,142,-1249,107,63.4)
for(let i=0;i<38;i++)rock((rand()-.5)*2200,(rand()-.5)*820,-1440-rand()*870,10+rand()*62)
function ring(p,c){
return add(p,new T.Mesh(new T.RingGeometry(.966,1,96),new T.MeshBasicMaterial({color:c,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})))}
let muzzle=halo(space,0,0,-537,300),beam=[0xffffff,0x77ffff,0x00beff,0x0088ff].map(c=>ray(space,c)),waves=Array.from({length:10},()=>ring(space,0x48eeff))
job(t=>{
let a=sm((t-40)/3),f=sm((t-43.1)*4)*sm((47.8-t)*2),h=a*sm(48-t)
charge.forEach((g,i)=>g.visible=h>i/17)
muzzle.material.opacity=h*2;muzzle.scale.setScalar(220*h+100*f+20*sin(t*16))
if(h>0)light(V(0,25,-520),260,blue.clone().multiplyScalar(h*2))
let end=mix(-497,main.p.position.z,sm((t-43.1)*1.65))
beam.forEach((m,i)=>{m.visible=f>0;if(m.visible)link(m,V(0,0,-493-460*sm((t-47.35)*2)),V(0,0,end),[11,17,29,48][i]*f*(1+.08*sin(t*30)),[1,.8,.34,.13][i])})
waves.forEach((m,i)=>{let k=((t-40)*1.3+i*.1)%1;m.visible=h>0;m.position.z=-536-k*(f?482:28);m.scale.setScalar(f?21+k*56:83*(1-k));m.material.opacity=h*(1-k)*.8})
if(t>43.6&&t<48)light(V(0,0,main.p.position.z+136),310,blue.clone().multiplyScalar(2))
})
function shot(source,target,start,duration,type,i){
let missile=type===2,rapid=type===1,color=missile?0xff7621:rapid?0xffbb44:0x38daff,r=rapid?.68:missile?2:3.5
let o=group(space),m=ray(o,0xffffff),flash=halo(o,0,0,0,r*24,color),burst=halo(o,0,0,0,r*41,0xff9922),head=halo(o,0,0,0,r*16,color),tail=Array.from({length:missile?26:1},()=>ray(o,color)),body=group(o)
if(missile){b(body,0,0,0,3,3,14,W);b(body,0,0,-7,2,2,4,F);b(body,0,0,8,3,3,2,Y)}
job(t=>{
let u=(t-start)/duration;o.visible=u>-.13&&u<(missile?1.41:1.24)
if(!o.visible)return
let a=source.localToWorld(V(missile?0:(i%2?1:-1)*(rapid?2:5),0,missile?0:rapid?-14:-35)),d=target.p.position.clone().add(V(sin(i*4)*target.r*.38,cos(i*3)*target.r*.26,target.r*.78))
function path(q){
let v=a.clone().lerp(d,missile?q*(.35+.65*q):q)
if(missile){v.y+=sin(PI*q)*(45+i*12);v.x+=sin(PI*q)*(i-4)*24}
return v}
flash.position.copy(a);flash.material.opacity=cl(1-abs(u)*7)
burst.position.copy(d);burst.material.opacity=cl(1-abs(u-1)*6)*2
if(abs(u)<.09)light(a,rapid?35:86,rapid||missile?gold:blue)
if(abs(u-1)<.08)light(d,target.r*2,gold)
m.visible=head.visible=body.visible=u>=0&&u<1
let cur=path(u);head.position.copy(cur);body.position.copy(cur);body.lookAt(path(u-.01));link(m,cur,path(u-.035),r)
tail.forEach((g,j)=>{let q=u-j*.016;g.visible=q>0&&q<1;if(g.visible)link(g,path(q),path(q-(missile?.021:.084)),r*(missile?1.45:1.7),missile?.9*(1-j/26):.64)})
})}
for(let i=0;i<24;i++)shot(pulses[5+i%3],ps[i<12?0:1],48.55+i*.158,.92,0,i)
for(let i=0;i<58;i++)shot(guns[i%4],small,54+i*.052,.51,1,i)
ports.forEach((p,i)=>shot(p,big,58.45+i*.245,2.9-i*.033,2,i))
bake()
function draw(t){
time.value=t;li=0;lights.forEach(l=>l.w=0)
let scene=t<12||t>=40?-1:t<19?0:t<25?1:t<33?2:3
rooms.forEach((r,i)=>r.visible=i===scene);space.visible=scene<0;inside.value=+!space.visible
let cycle=t<12?t+80:t,spread=sm((t-40)/10)*sm((72-t)/7),boost=sm((cycle-70)/5)*sm((84-cycle)/6)
dust.position.z=(cycle-80)*25+boost*265
fleet.forEach(({p,x,y,z,i})=>{
let k=t*tau/10+i
put(p,x*(1+.24*spread),y+sin(k)*7,z+cos(k)*18+boost*65*sin(i))
p.rotation.y=.026*sin(k);p.rotation.z=.028*cos(k*.5+i)})
for(let g of guns){g.rotation.y=-.24*sm((t-52)/2)*sm(60-t)}
for(let g of pulses){g.rotation.x=.16*spread;g.rotation.y=-.22*spread}
cycleFade=sm((83-cycle)/5);shields.forEach((f,i)=>f(sm((cycle-65-(i?1+i%9*.37:0))/1.75)))
shield.value=sm((cycle-65)/2)*sm((83-cycle)/5)
jets.forEach(([q,h,r,i])=>{q.scale.z=1+boost*2+.1*sin(t*PI+i);h.scale.setScalar(r*(8+boost*6))})
if(space.visible)light(V(60,15,555),254,blue.clone().multiplyScalar(1+boost))
flies.forEach((m,i)=>{
let k=((t*.1+i/6)%1),a=k*tau
put(m,258+54*sin(a)+i*7,48+52*cos(a),490-k*990)
m.rotation.z=.29*cos(a);m.visible=k>.02&&k<.99
if(i<2){let u=sm((t-7-i*2)/4)*sm((30-t)/8);put(m,203+u*119,0,157+i*25-u*u*219);m.rotation.y=-PI/2*(1-u);if(i===1){m.position.x=340-u*134;m.rotation.y=PI/2}}})
put(outbound,-5,19+sin(t*2),127-(t-12)*46);put(incoming,15,23,-218+(t-12)*43)
holo.rotation.y=t*.32;rotor.forEach((p,i)=>p.rotation.y=(i%2?1:-1)*t*.31)
if(scene===0)light(outbound.position,28,V(.68,.54,.39));if(scene===0||scene===3)for(let i=0;i<5;i++)for(let s of sides)light(V(s*26,scene===0?24:36,i*74-148),66,scene===0?blue:gold.clone().multiplyScalar(.55))
if(scene===1){light(V(0,21,-7),56,blue);for(let s of sides)for(let i=-2;i<=2;i++)light(V(s*30,18,i*22),24,blue)}
if(scene===2)for(let i=-4;i<=4;i++)light(V(0,i*30,0),115,blue.clone().multiplyScalar(.86+.34*sin(t*3+i)))
jobs.forEach(f=>f(t))
function cam(k,a,b,c,d,f=50,roll=0){
C.position.fromArray(a).lerp(V(...b),k);C.lookAt(V(...c).lerp(V(...d),k));C.rotateZ(roll);C.fov=f;C.updateProjectionMatrix()}
let u
if(t<6||t>=70){
u=(cycle-70)/16
let a=1.95-u*2.88,r=1170-421*u+204*sin(PI*u)
cam(0,[r*cos(a),380-144*u,r*sin(a)],[],[0,0,40-u*153],[],51,-.092*sin(u*PI))
}else if(t<12){
u=(t-6)/6;cam(u,[219,125,-462],[316,16,303],[53,43,-232],[198,0,138],61,-.086)
}else if(t<19){
u=(t-12)/7;cam(u,[8,15,169],[-14,26,-108],[-6,19,117],[1,19,-198],68,.04-u*.08)
}else if(t<25){
u=(t-19)/6;cam(u,[-33,31,57],[17,36,33],[5,23,-14],[-8,22,-24],68,-.045)
}else if(t<33){
u=(t-25)/8;let a=1.38-u*1.12
cam(0,[79*cos(a),-84+170*u,79*sin(a)],[],[0,16-33*u,0],[],75,.17-u*.34)
}else if(t<40){
u=(t-33)/7;cam(u,[12,21,165],[-11,44,-125],[-6,39,46],[2,32,-191],69,.085-u*.17)
}else if(t<49){
u=(t-40)/9;let k=sm((t-41.4)/7.85)
cam(k,[88,93,-313],[340,-169,-808],[0,6,-510],[0,0,-1110],58,-.13)
}else if(t<54){
u=(t-49)/5;cam(u,[139,118,-212],[476,305,-707],[73,78,-420],[273,180,-968],58,.085)
}else if(t<58.45){
u=(t-54)/4.45;cam(u,[337,151,-225],[631,183,-590],[418,91,-392],[489,125,-783],54,-.12)
}else if(t<65){
u=(t-58.45)/6.55;cam(u,[-346,179,-479],[-228,231,-1123],[-467,92,-652],[-530,140,-1242],58,.11)
}else if(t<70){
u=(t-65)/5;cam(u,[-927,295,-922],[-433,380,1088],[-50,0,-169],[0,0,40],59-u*8,.08*(1-u))
}
inspect(t)}

let collisions=[],last=-1,v=V(),m=new T.Matrix4(),a=V(),q=new T.Quaternion(),h=V()
function inspect(t){
S.updateMatrixWorld()
S.traverseVisible(o=>{
if(!o.isInstancedMesh)return
v.copy(C.position);o.worldToLocal(v)
if(!o.boundingBox)o.computeBoundingBox()
if(!o.boundingBox.containsPoint(v))return
for(let j=0;j<o.count;j++){o.getMatrixAt(j,m);m.decompose(a,q,h);a.sub(v)
if(abs(a.x)<h.x/2+.35&&abs(a.y)<h.y/2+.35&&abs(a.z)<h.z/2+.35&&t-last>.2){last=t;collisions.push([t,...C.position.toArray().map(round),o.parent.position.toArray(),o.parent.parent.position.toArray()])}}
})}
for(let i=0;i<4800;i++)draw(i/60)
window.hits=collisions
