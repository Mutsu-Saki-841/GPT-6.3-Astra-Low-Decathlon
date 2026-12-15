let fs=require('fs'),code=fs.readFileSync('film.js','utf8').replace('./three.module','../three.module').replace('document.body.append(R.domElement)','').replace('onresize=','let onresize=').replace('render()}','inspect(t)}').split('let start=performance')[0]
fs.writeFileSync('scratch/probe.js',code+`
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
`)
let check=fs.readFileSync('scratch/check.cjs','utf8').split('let times=')[0]
fs.writeFileSync('scratch/test.cjs',check+`
console.log(await ev('import("./scratch/probe.js").then(()=>window.hits)'))
console.log(await ev('(async()=>{let v=videoExport,s=()=>document.querySelector("canvas").toDataURL(),a=await v.begin("tour",{fps:3});await v.frame(183);let p=s();await v.frame(28);await v.frame(183);let same=p===s();await v.begin("tour",{fps:60});await v.frame(3660);return [a,same,p===s()]})()'))
await call('Emulation.setDeviceMetricsOverride',{width:3840,height:2160,deviceScaleFactor:1,mobile:false})
await new Promise(r=>setTimeout(r,400));console.log(await ev('(async()=>{await videoExport.frame(153);let c=document.querySelector("canvas");return [c.width,c.height,c.toDataURL("image/jpeg").length,c.getContext("webgl2").getError()]})()'))
ws.close()})()
`)


