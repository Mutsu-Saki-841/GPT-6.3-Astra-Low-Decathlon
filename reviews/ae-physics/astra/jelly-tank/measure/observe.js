window.observe={ready:()=>serial,at:advance,read:()=>{
let a={tick,paused,slow,mode,wave,tank,params:{...params},aud,audio:ac?.state,balls:balls.map(b=>({id:b.id,p:b.p.toArray(),v:b.v.toArray(),r:b.r,flow:b.flow?.toArray(),sub:b.sub})),g:gels.filter(g=>g.color===0xff2853).map(g=>{
let vol=0,t=g.tri;for(let i=0;i<t.length;i+=3)vol+=t[i].p.dot(vec().crossVectors(t[i+1].p,t[i+2].p));
let yy=g.ns.map(a=>a.p.y),xx=g.ns.map(a=>a.p.x);
return {vol:vol/g.vol,top:Math.max(...yy),width:Math.max(...xx)-Math.min(...xx),mid:g.ns.reduce((a,b)=>a.r.distanceTo(vec(0,1.19,0))<b.r.distanceTo(vec(0,1.19,0))?a:b).p.y,center:g.center.toArray(),cells:g.cells.length}
})};if(tank){
let d=water.data,k=0,h=0;for(let i=0;i<d.length;i+=8){if(d[i+3]>.1)k++;h+=d[i+1]}
let c=Array.from(column).filter(x=>x>0).map(x=>(x-1.5)/6).sort((a,b)=>a-b)
Object.assign(a,{stroke,amplitude,foam:k,bubbles:air.length,total:d.length/8,meanY:(h*8/d.length-1.5)/6,topAvg:c.reduce((x,y)=>x+y,0)/c.length,p95:c[Math.floor(c.length*.95)],maxSurface:c.at(-1)})
}return a}}
