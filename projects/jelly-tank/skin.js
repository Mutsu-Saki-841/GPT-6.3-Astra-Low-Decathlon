import * as T from './three.module.js'
// Two subdivision levels on the exposed hexahedral faces, including new fracture faces.
export function skin(geo,outer,ns){
let faces=Array.from(outer.values(),f=>f.map(a=>a.i)),count=ns.length,passes=[]
for(let depth=0;depth<2;depth++){
let base=count,edges=new Map(),out=[],around=Array.from({length:base},()=>[]),centers=[]
for(let f of faces){
let c=count++;centers.push([c,...f])
let mid=f.map((a,i)=>{
let b=f[(i+1)%4],k=Math.min(a,b)*100000+Math.max(a,b)
if(!edges.has(k))edges.set(k,[count++,a,b])
let e=edges.get(k);e.push(c);around[a].push(b,c);return e[0]})
f.forEach((a,i)=>out.push([a,mid[i],c,mid[(i+3)%4]]))}
passes.push({centers,edges:[...edges.values()],around,base});faces=out}
geo.setIndex(faces.flatMap(([a,b,c,d])=>[a,b,c,a,c,d]))
let arr=new Float32Array(count*3),copy=new Float32Array(count*3)
geo.setAttribute('position',new T.BufferAttribute(arr,3))
return ()=>{
for(let b of ns)b.p.toArray(arr,b.i*3)
for(let {centers,edges,around,base} of passes){
for(let sets of [centers,edges])for(let row of sets)for(let i=0;i<3;i++){
let w=0;for(let j=1;j<row.length;j++)w+=arr[row[j]*3+i]
arr[row[0]*3+i]=w/(row.length-1)}
copy.set(arr.subarray(0,base*3))
for(let a=0;a<base;a++){
let row=around[a],n=row.length/2;if(!n)continue
for(let i=0;i<3;i++){
let w=0;for(let j=0;j<row.length;j+=2)w+=copy[row[j]*3+i]+arr[row[j+1]*3+i]
arr[a*3+i]=copy[a*3+i]*(1-2/n)+w/(n*n)}}}
geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()}}

