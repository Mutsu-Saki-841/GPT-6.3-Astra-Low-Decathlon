import * as T from './three.module.js'
let renderer,instances=new Map(),ray=new T.Raycaster()
const vec=(...x)=>new T.Vector3(...x)
function build(r){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.08,360)
 scene.background=new T.Color(r.sky||'#a2d9ff');scene.fog=new T.Fog(scene.background,28,135)
 let sun=new T.DirectionalLight(0xffeed6,3.1)
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.025
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:.1,far:80})
 scene.add(new T.HemisphereLight(0xeaf8ff,0xffcfac,1.6),sun,sun.target)
 let body=new T.Group(),main=new T.Group(),tail=new T.Group()
 scene.add(body);body.add(main,tail)
 main.position.fromArray(r.pivots?.main||[0,0,0]);tail.position.fromArray(r.pivots?.tail||[0,0,0])
 let groups={body,main,tail,world:scene},geo={box:new T.BoxGeometry(),ball:new T.SphereGeometry(.5,32,20),tube:new T.CylinderGeometry(.5,.5,1,40),cone:new T.ConeGeometry(.5,1,9),ring:new T.RingGeometry(.473,.5,72).rotateX(-Math.PI/2)},mats={},debris=[]
 for(let a of r.parts){
 let mat=mats[a.c]??=new T.MeshStandardMaterial({color:a.c,roughness:a.group=='world'?.89:.31,metalness:a.group=='world'?0:.23})
 if(a.text){
 let c=document.createElement('canvas');c.width=512;c.height=384;let g=c.getContext('2d');g.fillStyle=a.c;g.fillRect(0,0,512,384);g.fillStyle='#ffda24';g.font='italic 900 326px Arial';g.textAlign='center';g.fillText(a.text,246,311)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;mat=new T.MeshStandardMaterial({map})}
 let obj=new T.Mesh(geo[a.type]||geo.box,mat)
 obj.position.fromArray(a.p);obj.scale.fromArray(a.d);obj.rotation.set(...(a.rot?.length?a.rot:[0,0,0]));obj.name=a.name
 obj.castShadow=obj.receiveShadow=true
 ;(groups[a.group]||scene).add(obj)
 if(['main','tail'].includes(a.group)||a.name?.includes('滑橇'))debris.push(obj)
 }
 let parts=debris.map(o=>{let m=o.clone();scene.add(m);return m})
 let grass
 if(r.grass){
 let geometry=new T.ConeGeometry(.065,.37,4),material=new T.MeshStandardMaterial({color:'#66934c'})
 grass=new T.InstancedMesh(geometry,material,Math.min(30000,r.grass));scene.add(grass)
 grass.receiveShadow=true
 }
 let puffs=Array.from({length:100},(_,i)=>{
 let o=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false}));scene.add(o);return o})
 return {scene,cam,body,main,tail,sun,debris,parts,puffs,grass,r}}
function draw(c,v,pick){
 let key=v.resource
 if(!instances.has(key))instances.set(key,build(key))
 let {scene,cam,body,main,tail,sun,debris,parts,puffs,grass,r}=instances.get(key)
 let z=v.pose||{},t=v.frameTime,x=z.x||0,y=z.y||0,Z=z.z||0,hit=z.hit,age=hit?t-hit:0
 body.position.set(x,y+.08+Math.max(0,1-Math.cos(z.roll||0))*1.2,Z);body.rotation.set(z.roll||0,z.yaw||0,-.035*(z.vx||0),'YXZ')
 main.rotation.y=z.angle||0;tail.rotation.z=(z.angle||0)*2.1
 sun.target.position.set(x,y,Z);sun.position.fromArray(r.light||[10,15,10]).add(sun.target.position)
 parts.forEach((m,i)=>{
 debris[i].visible=!hit;m.visible=!!hit
 if(!hit)return
 let a=i*2.399+(z.yaw||0),u=Math.min(age,1.1+i%5*.23),h=1+i%4
 m.position.set(x+Math.cos(a)*u*3,.17+Math.max(0,2+h*u-4*u*u),Z+Math.sin(a)*u*3)
 m.rotation.set(Math.max(0,1.1-u)*i,a,Math.max(0,1.1-u)*7)})
 let ft=v.fxTime
 if(grass){
 let dummy=new T.Object3D()
 for(let i=0;i<grass.count;i++){
 let gx=-10+((i*17.83721)%60),gz=-11+((i*9.3452)%22)
 let bend=Math.max(0,1-Math.hypot(gx-x,gz-Z,y)/6)*Math.min(1,(z.rpm||0)/24)
 dummy.position.set(gx,.11,gz);dummy.rotation.set(bend*(gz-Z),i,bend*(x-gx))
 dummy.scale.setScalar(Math.min(Math.hypot(gx,gz),Math.hypot(gx-34,gz))<5.55?0:.35+(i%9)*.07)
 dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix)}
 grass.instanceMatrix.needsUpdate=true
 }
 puffs.forEach((o,i)=>{
 let q=(i*.618+ft*.69)%1,a=i*1.734,smoke=z.fault||ft>r.weather?.warn&&!v.live
 let fire=i<30&&hit,fall=hit?Math.max(0,1-age/4.1):1
 o.visible=false
 if(i<63&&smoke&&fall){
 let radius=(hit?2.1:.55)*(.3+q)*(i%7+1)/7
 o.position.set(x-.9+Math.cos(a)*radius-q*2,y+1.27+q*(fire?2:hit?6:2),Z+Math.sin(a)*radius)
 o.scale.setScalar((.35+q)*(fire?.85:hit?1.21:.52)*fall)
 o.material.color.set(fire?(i%2?'#ff6516':'#ffcb37'):i%2?'#494553':'#696673')
 o.material.opacity=(1-q)*fall*.89;o.visible=true}
 else if(i>=63&&y<4&&z.rpm>5){
 let l=q*5+1.6;o.position.set(x+l*Math.cos(a),.25+q*.76,Z+l*Math.sin(a));o.scale.set(1.5,.54,1.5)
 o.material.color.set('#e3c29b');o.material.opacity=.19*(1-q)*(1-y/4);o.visible=true}
 })
 let W=Math.max(1,c.clientWidth),H=Math.max(1,c.clientHeight)
 cam.aspect=W/H;cam.updateProjectionMatrix()
 let center=vec(x-.69,y+1.42,Z),a=v.camera=='自由'?v.angle:v.camera=='跟随'?.6+(z.yaw||0):.58-.085*Math.min(t,9)+Math.max(0,t-9)*.18
 let dist=Math.max(1,1.72/cam.aspect)*(v.camera=='自由'?v.zoom:1)
 let offset=vec(...r.camera).applyAxisAngle(vec(1,0,0),v.camera=='自由'?-v.elev:0).applyAxisAngle(vec(0,1,0),a-.45)
 if(hit)offset.multiplyScalar(1+Math.min(age,1)*.24)
 cam.position.copy(center).addScaledVector(offset,dist);cam.lookAt(center)
 if(pick){
 ray.setFromCamera(pick,cam)
 let o=ray.intersectObjects(scene.children,true).find(i=>i.object.visible&&i.object.name)
 if(o){let name=o.object.name;return {name:name+' · '+(hit?'受损':'完好'),ground:['草地','停机坪','标志'].includes(name),heading:Math.round(Math.atan2(Z-o.point.z,o.point.x-x)*180/Math.PI)}}return}
 if(!renderer){
 renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.domElement.addEventListener('webglcontextrestored',()=>{for(let c of document.querySelectorAll('canvas'))c.signature=null})}
 if(c.width!=W||c.height!=H){c.width=W;c.height=H}
 renderer.setSize(W,H,false);renderer.render(scene,cam);c.getContext('2d').drawImage(renderer.domElement,0,0)
}
window.renderViews=()=>{
 let used=new Set()
 for(let c of document.querySelectorAll('canvas')){
 let {s,w}=context({target:c})
 let packet=w.source?w.output:proc(s,w?.pid)?.screen;let v={...packet?.frame,resource:packet?.resource};if(!v?.resource)continue
 used.add(v.resource)
 if(!c.clientWidth)continue
 let signature=[v.frameTime,v.fxTime,v.camera,v.angle,v.elev,v.zoom,c.clientWidth,c.clientHeight].join('/')
 if(c.signature!=signature||c.res!=v.resource){c.signature=signature;c.res=v.resource;draw(c,v)}
 let start
 c.onpointerdown=e=>{start=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(e.buttons&&start){emit(e,'orbit',{x:e.movementX*.01,y:e.movementY*.01,z:1})}}
 c.onwheel=e=>emit(e,'orbit',{x:0,y:0,z:e.deltaY>0?1.1:.91})
 c.onpointerup=e=>{let b=c.getBoundingClientRect();if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<4){let hit=draw(c,v,new T.Vector2((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height));if(hit)emit(e,'pick',hit)}start=null}
 }
 for(let [key,x] of instances)if(!used.has(key)){x.scene.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()});x.sun.shadow.dispose();instances.delete(key)}
}
begin();setInterval(tick,1000/30)

