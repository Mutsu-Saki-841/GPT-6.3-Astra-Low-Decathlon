// Stagger-free particle/grid FLIP. World scale 6 cells per unit.
const code=`
struct Particle {p:vec4f,v:vec4f}
struct Acc {x:atomic<i32>,y:atomic<i32>,z:atomic<i32>,w:atomic<i32>}
struct Input {ctrl:vec4f, balls:array<Particle,64>}
@group(0) @binding(0) var<storage,read_write> particles:array<Particle>;
@group(0) @binding(1) var<storage,read_write> sums:array<Acc>;
@group(0) @binding(2) var<storage,read_write> grid:array<Particle>;
@group(0) @binding(3) var<storage,read_write> pressure:array<f32>;
@group(0) @binding(4) var<storage,read_write> other:array<f32>;
@group(0) @binding(5) var<uniform> u:Input;
const size=vec3i(64,36,22);
const count=50688u;
const h=0.00833333333;
fn idx(a:vec3i)->u32{return u32(a.x+64*(a.y+36*a.z));}
fn pos(i:u32)->vec3i{return vec3i(vec3u(i%64u,(i/64u)%36u,i/2304u));}
fn weight(q:vec3f)->f32{let w=1.-abs(q);return w.x*w.y*w.z;}
fn offset(j:i32)->vec3i{return vec3i(j&1,(j>>1)&1,j>>2);}
fn bed(x:f32)->f32{return 1.5+clamp((x-36.)*.26,0.,4.5);}
@compute @workgroup_size(128) fn scatter(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=arrayLength(&particles)){return;}
let a=particles[i];let base=vec3i(a.p.xyz);
for(var j=0;j<8;j++){
let pt=base+offset(j);let k=idx(pt);let w=weight(a.p.xyz-vec3f(pt))*4096.;
let m=vec3i(a.v.xyz*w);atomicAdd(&sums[k].x,m.x);atomicAdd(&sums[k].y,m.y);atomicAdd(&sums[k].z,m.z);atomicAdd(&sums[k].w,i32(w));}}
@compute @workgroup_size(128) fn normalizeGrid(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=count){return;}let p=vec3f(pos(i));
let m=f32(atomicLoad(&sums[i].w));
let v=vec3f(f32(atomicLoad(&sums[i].x)),f32(atomicLoad(&sums[i].y)),f32(atomicLoad(&sums[i].z)))/max(m,1.);
var w=v+vec3f(0,-9.81*h,0);var kind=m/4096.;
if(p.x<u.ctrl.x||p.x>61.5||p.z<1.5||p.z>19.5||p.y<bed(p.x)){
kind=-1.;w=vec3f(select(0.,u.ctrl.y,p.x<u.ctrl.x),0,0);}
else if(kind>.001){
for(var j=0;j<i32(u.ctrl.z);j++){
let a=u.balls[j];let d=p-a.p.xyz;let l=length(d);
if(l<2.95&&a.v.y< -1.5&&d.y> -1.35&&d.y<.65&&kind<8.1){
let r=length(d.xz);let impulse=max(0.,1.-abs(r-1.85))*(-a.v.y-1.5)*.5;
w+=vec3f(d.x*.36,1.,d.z*.36)*impulse;}
if(l<2.1){let n=d/max(.001,l);w+=n*max(0.,dot(a.v.xyz-w,n)+.9*(1.65-l))*smoothstep(0.,1.,2.1-l);}}}
grid[i]=Particle(vec4f(v,kind),vec4f(w,0));pressure[i]=0.;}
const dirs=array<i32,6>(1,-1,64,-64,2304,-2304);
@compute @workgroup_size(128) fn divergence(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=count||grid[i].p.w<=.22){return;}
var d=0.;let v=grid[i].v.xyz;
for(var j=0;j<6;j++){
let k=u32(i32(i)+dirs[j]);let axis=j/2;let m=grid[k].p.w;
d+=select(1.,-1.,j%2==1)*select(grid[k].v[axis],v[axis],m>=0.&&m<.01);}
grid[i].v.w=-.5*d+max(0.,grid[i].p.w-8.15)*.12;}
@compute @workgroup_size(128) fn jacobi(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=count){return;}var p=0.;
if(grid[i].p.w>.22){
var n=0.;p=grid[i].v.w;
for(var j=0;j<6;j++){let k=u32(i32(i)+dirs[j]);if(grid[k].p.w>=0.){n+=1.;p+=pressure[k];}}
p=max(0.,p/max(n,1.));}
other[i]=p;}
fn at(i:u32,c:f32)->f32{return select(pressure[i],c,grid[i].p.w<0.);}
@compute @workgroup_size(128) fn project(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=count||grid[i].p.w<=.001){return;}
let c=pressure[i];let grad=vec3f(at(i+1u,c)-at(i-1u,c),at(i+64u,c)-at(i-64u,c),at(i+2304u,c)-at(i-2304u,c));
grid[i].v=vec4f(grid[i].v.xyz-.5*grad,0);}
@compute @workgroup_size(128) fn gather(@builtin(global_invocation_id) id:vec3u){
let i=id.x;if(i>=arrayLength(&particles)){return;}
let a=particles[i];let base=vec3i(a.p.xyz);
var pic=vec3f(0);var delta=pic;var density=0.;
for(var j=0;j<8;j++){
let pt=base+offset(j);let b=grid[idx(pt)];let w=weight(a.p.xyz-vec3f(pt));
pic+=w*b.v.xyz;delta+=w*(b.v.xyz-b.p.xyz);density+=w*max(0.,b.p.w);}
var v=mix(a.v.xyz+delta,pic,select(.046,.12,u.ctrl.w<.999));if(density<1.3){v=mix(a.v.xyz+vec3f(0,-9.81*h,0),v,density/1.3);}
if(a.p.y>26.||(u.ctrl.w<.999&&a.p.y>17.&&density<4.)){v.y=min(v.y,a.v.y-9.81*h);v.x*=.998;v.z*=.998;}
v*=select(u.ctrl.w,1.,density<2.);
v*=min(1.,12./max(.01,length(v)));
var p=a.p.xyz+v*(h*6.);
for(var j=0;j<i32(u.ctrl.z);j++){let b=u.balls[j];let d=p-b.p.xyz;let l=length(d);
if(l<1.48){let n=d/max(l,.001);p+=n*(1.48-l);v+=n*max(0.,dot(b.v.xyz-v,n));}}
if(p.x<u.ctrl.x+.12){p.x=u.ctrl.x+.12;v.x=max(v.x,u.ctrl.y);}
if(p.x>61.4){p.x=61.4;v.x=min(0.,v.x);}
if(p.y<bed(p.x)){p.y=bed(p.x);v.y=max(0.,v.y);}
if(p.y>33.){p.y=33.;v.y=min(0.,v.y);}
if(p.z<1.55||p.z>19.45){p.z=clamp(p.z,1.55,19.45);v.z*=-.15;}
var foam=max(0.,a.p.w-h*.82);
if(density<5.8&&length(v)>2.05&&p.y>13.){foam=1.;}
particles[i]=Particle(vec4f(p,foam),vec4f(v,density));}
`
let device,pipes,layout
export async function fluid(){
if(!device){
device=await (await navigator.gpu.requestAdapter()).requestDevice()
let module=device.createShaderModule({code})
for(let msg of (await module.getCompilationInfo()).messages)console.warn(msg.lineNum,msg.message)
layout=device.createBindGroupLayout({entries:Array.from({length:6},(_,binding)=>({binding,visibility:4,buffer:{type:binding===5?'uniform':'storage'}}))})
let pl=device.createPipelineLayout({bindGroupLayouts:[layout]})
pipes=['scatter','normalizeGrid','divergence','jacobi','project','gather'].map(entryPoint=>device.createComputePipeline({layout:pl,compute:{module,entryPoint}}))}
let d=device,U=GPUBufferUsage,buf=(size,usage=U.STORAGE|U.COPY_DST)=>d.createBuffer({size,usage}),list=[]
for(let x=3.25;x<61.5;x+=.5)for(let y=1.75;y<14;y+=.5)if(y>1.5+Math.min(4.5,Math.max(0,(x-36)*.26)))for(let z=1.75;z<19.5;z+=.5)list.push(x,y,z,0,0,0,0,8)
let data=new Float32Array(list),len=data.byteLength,n=50688,inputs=new Float32Array(516)
let buffers=[buf(len,U.STORAGE|U.COPY_SRC|U.COPY_DST),buf(n*16),buf(n*32),buf(n*4),buf(n*4),buf(inputs.byteLength,U.UNIFORM|U.COPY_DST)]
let read=buf(len,U.MAP_READ|U.COPY_DST)
let groups=[0,1].map(s=>d.createBindGroup({layout,entries:buffers.map((buffer,binding)=>({binding,resource:{buffer:s&&(binding===3||binding===4)?buffers[7-binding]:buffer}}))}))
d.queue.writeBuffer(buffers[0],0,data)
return {data,dispose(){for(let b of [...buffers,read])b.destroy()},async step(x,v,balls,copy,damping){
inputs.set([x,v,balls.length,damping]);balls.forEach(({p,v},i)=>inputs.set([p.x*6+32,p.y*6+1.5,p.z*6+10.5,0,v.x,v.y,v.z,0],4+i*8))
d.queue.writeBuffer(buffers[5],0,inputs)
let e=d.createCommandEncoder();e.clearBuffer(buffers[1])
let pass=e.beginComputePass()
function call(i,s=0){pass.setPipeline(pipes[i]);pass.setBindGroup(0,groups[s]);pass.dispatchWorkgroups(Math.ceil((i===0||i===5?len/32:n)/128))}
call(0);call(1);call(2);for(let j=0;j<32;j++)call(3,j%2);call(4);call(5);pass.end()
if(copy)e.copyBufferToBuffer(buffers[0],0,read,0,len)
d.queue.submit([e.finish()])
if(copy){await read.mapAsync(1);data.set(new Float32Array(read.getMappedRange()));read.unmap()}}}}







