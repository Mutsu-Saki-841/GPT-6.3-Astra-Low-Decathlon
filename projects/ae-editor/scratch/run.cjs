const fs=require('fs')
let src=fs.readFileSync('studio.js','utf8').replace('./three.module.js','../three.module.js')
fs.writeFileSync('scratch/index.html',fs.readFileSync('index.html','utf8'))
fs.writeFileSync('scratch/studio.js',src+`
window.tests=async()=>{
let log=[],check=(ok,msg)=>log.push([!!ok,msg])
action('new');let a=create('矩形');a.name='控制器';let b=create('椭圆')
key(a,'rotation',[0,0,'线性'],[2,100,'线性']);b.ex.rotation='thisComp.layer("控制器").transform.rotation.valueAtTime(time-1)';check(Math.abs(val(b,'rotation',2)-50)<.01,'valueAtTime')
b.ex.pos='thisComp.layer("控制器").transform.position';check(val(b,'pos')[0]==640,'cross vector')
delete b.ex.pos;delete b.ex.rotation
a.v.scale=[120,120,100];a.v.pos=[120,130,0];t=1;let w=world(b);parent(b,a.id);check(w.elements.every((v,i)=>Math.abs(v-world(b).elements[i])<.01),'parent')
create('路径').v.path=[[0,0],[120,0],[0,100]];action('convert');action('contour');refresh();check(outline(active(),t,C).length==2,'contour')
select(b.id);addOp('ops','差集',a.id);addOp('fx','高斯模糊');addOp('masks','自由路径');b.blur=C.blur=true;refresh()
action('pre');refresh();check(P.comps.length==2,'precompose')
action('new');let plane=create('矩形');plane.three=true;plane.v.rx=90;plane.v.pos=[640,430,0];let particle=create('粒子');particle.v.speed=120;particle.v.secondary=1;particle.collider=plane.id
t=1.5;refresh();check(simulate(particle,t,C).some(p=>p.hit),'collision')
let a1=stage.toDataURL();let snap=snapshot();let id;[P,id,S,t]=JSON.parse(snap);C=comp(id);cache.clear();refresh();check(a1==stage.toDataURL(),'reload')
action('new');let obj=create('文字');obj.three=true;obj.v.text='金';obj.v.depth=48;let camera=create('摄像机');camera.v.aperture=5;create('灯光');refresh();check(hits.length,'camera')
return JSON.stringify(log)
}
`)
fs.writeFileSync('scratch/check.mjs',fs.readFileSync('scratch/test.mjs','utf8').replace('18732/index','18732/scratch/index'))
