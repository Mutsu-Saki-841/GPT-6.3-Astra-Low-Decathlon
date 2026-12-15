import * as T from './three.module.js'
// Dual surface nets over a compact kernel particle density volume
export function surface(group){
const X=130,Y=74,Z=46,L=X*Y,N=L*Z,field=new Float32Array(N),scratch=new Float32Array(N),ids=new Int32Array(N)
let steps=[1,X,L],corners=[0,1,X,X+1,L,L+1,L+X,L+X+1],edges=[]
for(let a=0;a<8;a++)for(let i=0;i<3;i++)if(!(a&1<<i))edges.push([a,a|1<<i,i])
let geo=new T.BufferGeometry(),pos=new Float32Array(450000),norm=new Float32Array(pos.length),index=new Uint32Array(900000)
geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));geo.setIndex(new T.BufferAttribute(index,1))
let m=new T.MeshPhysicalMaterial({color:0x77e4ff,roughness:.085,transmission:.78,thickness:1.05,ior:1.333,clearcoat:.72,transparent:true,opacity:.63,side:T.DoubleSide,attenuationColor:0x24b2df,attenuationDistance:3})
let obj=new T.Mesh(geo,m);obj.frustumCulled=false;obj.renderOrder=2;group.add(obj)
let drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({color:0xe3fbff,roughness:.17}),12000),matrix=new T.Matrix4
drops.frustumCulled=false;group.add(drops)
return data=>{
field.fill(0);let count=0
for(let i=0;i<data.length;i+=8){
let x=data[i]*2+1,y=data[i+1]*2+1,z=data[i+2]*2+1,k=(x|0)+(y|0)*X+(z|0)*L
if(count<12000&&((data[i+3]>.03&&data[i+7]<6.4&&i%16===0)||(data[i+7]<1.38&&y>29))){
let r=.014+.022*Math.max(data[i+3],.42)
matrix.makeScale(r,r,r);matrix.setPosition((x-65)/12,(y-4)/12,(z-22)/12);drops.setMatrixAt(count++,matrix)}
x%=1;y%=1;z%=1
for(let c=0;c<8;c++)field[k+corners[c]]+=(c&1?x:1-x)*(c&2?y:1-y)*(c&4?z:1-z)}
drops.count=count;drops.instanceMatrix.needsUpdate=true
for(let t=0;t<6;t++){
let a=t%2?scratch:field,b=t%2?field:scratch,s=steps[t%3]
for(let i=L;i<N-L;i++)b[i]=.25*(a[i-s]+a[i+s]+2*a[i])}
let n=0,j=0,values=new Float32Array(8)
for(let z=1;z<Z-2;z++)for(let y=1;y<Y-2;y++)for(let x=1,k=1+y*X+z*L;x<X-2;x++,k++){
let mask=0
for(let c=0;c<8;c++){values[c]=field[k+corners[c]]-.34;if(values[c]>0)mask|=1<<c}
if(mask===0||mask===255)continue
let u=0,v=0,w=0,h=0
for(let [a,b,i] of edges)if((values[a]>0)!=(values[b]>0)){
let f=values[a]/(values[a]-values[b]);u+=(a&1)+(i===0?f:0);v+=((a>>1)&1)+(i===1?f:0);w+=(a>>2)+(i===2?f:0);h++}
pos[3*n]=(x+u/h-65)/12;pos[3*n+1]=(y+v/h-4)/12;pos[3*n+2]=(z+w/h-22)/12
let a=0,b=0,c=0;for(let l=0;l<8;l++){let f=values[l];a+=l&1?-f:f;b+=l&2?-f:f;c+=l&4?-f:f}
let len=Math.hypot(a,b,c)||1;norm[3*n]=a/len;norm[3*n+1]=b/len;norm[3*n+2]=c/len
ids[k]=n
for(let i=0;i<3;i++)if((values[0]>0)!=(values[1<<i]>0)){
let s=steps[(i+1)%3],t=steps[(i+2)%3];if(values[0]<0)[s,t]=[t,s]
index[j++]=n;index[j++]=ids[k-s];index[j++]=ids[k-s-t];index[j++]=n;index[j++]=ids[k-s-t];index[j++]=ids[k-t]}
n++}
geo.setDrawRange(0,j);for(let a of [geo.attributes.position,geo.attributes.normal,geo.index])a.needsUpdate=true
}}



