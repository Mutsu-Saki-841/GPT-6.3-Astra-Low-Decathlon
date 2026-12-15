import * as T from '../three.module.js'
const $=id=>document.getElementById(id),copy=structuredClone,PI=Math.PI,D=PI/180,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>Array.isArray(a)?a.map((x,i)=>mix(x,b[i]??x,u)):typeof a=='string'?(a.startsWith('#')?'#'+new T.Color(a).lerp(new T.Color(b),u).getHexString():a):a+(b-a)*u,smooth=x=>x*x*(3-2*x),rnd=n=>(Math.sin(n*71.21+32)*48325.32%1+1)%1,uid=()=>crypto.randomUUID().slice(0,8),fmt=n=>typeof n=='number'?+n.toFixed(3):n,can=(w=C.w,h=C.h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d',{willReadFrequently:true}),vec=(...p)=>new T.Vector3(...p)
let P,C,S=[],t=0,mode=0,tool='选择',zoom=1,tz=1,grid=false,guides=false,playing=false,exporting=false,sel=[],prop='pos',past=[],future=[],err='',cache=new Map(),muted=false,snap=true,opened=new Set(),active=()=>C.layers.find(l=>l.id==S[0]),find=(id,c=C)=>c.layers.find(l=>l.id==id),comp=id=>P.comps.find(c=>c.id==id)
const kinds=['文字','矩形','椭圆','路径','三维几何','空对象','调整','预合成','摄像机','灯光','粒子','音色','空间场'],colors=['#b68aff','#62c9dc','#62c9dc','#62c9dc','#f6ac68','#8392aa','#da86de','#897cff','#69adff','#ffce66','#ff8167','#65d7ac','#98ce73']
function composition(name='合成 01'){return {name,id:uid(),w:1280,h:720,fps:30,dur:15,start:0,end:15,blur:false,angle:180,phase:-90,bg:'#101116',layers:[]}}
function layer(type,name=type,v={}){
let l={name,id:uid(),type,color:colors[kinds.indexOf(type)],show:true,lock:false,parent:'',in:0,out:C.dur,blend:'正常',matte:'',maskMode:'Alpha',three:['三维几何','灯光','摄像机','粒子'].includes(type),cast:true,receive:true,blur:false,align:'居中',unit:'字',light:'点光',wave:'sine',field:'旋涡',source:'',surface:'表面',collider:'',fields:[],fx:[],ops:[],masks:[],pins:[],nodes:[],keys:{},ex:{},closed:true,ref:'',v:{pos:[C.w/2,C.h/2,0],anchor:[0,0,0],scale:[100,100,100],rotation:0,rx:0,ry:0,opacity:100,size:[300,200],radius:0,fill:'#a489ff',stroke:'#ffffff',line:0,path:[],text:'锻字',font:240,spacing:0,leading:270,begin:0,finish:0,offset:0,soft:0,shift:[0,0],spin:0,grow:100,fade:0,depth:type=='三维几何'?80:0,bevel:3,metal:.55,rough:.32,emissive:0,bend:0,twist:0,intensity:1,target:[C.w/2,C.h/2,0],fov:40,focus:990,aperture:0,rate:100,speed:320,inherit:.3,life:2,drag:.3,seed:17,gravity:200,force:[0,0,0],attract:0,bounce:.6,friction:.1,trail:.12,width:3,endSize:0,endColor:'#ff5522',hit:'#ffee80',secondary:0,range:300,power:60,frequency:220,gain:.1,remap:0,write:100,morph:0,...v}}
if(type=='摄像机'&&!v.pos)l.v.pos[2]=C.h/2/Math.tan(20*D)
if(type=='灯光'&&!v.pos)l.v.pos=[300,100,500]
if(['灯光','粒子'].includes(type)&&!v.fill)l.v.fill='#fff1c2'
C.layers.unshift(l);return l}
function key(l,k,...pairs){l.keys[k]=pairs.map(([t,v,m='贝塞尔'])=>({t,v,a:m,b:m}))}
function demo(){
C=composition('锻字 · 火');P={name:'锻字',comps:[C]}
let b=layer('矩形','炉膛 · 环境',{fill:'#130f14',size:[1280,720],intensity:.34});b.decor=true;key(b,'intensity',[0,.4],[3,.62],[6,1],[8,.8],[8.1,2],[9,.8],[10,1.55],[13,.08])
let tone=layer('音色','低频 · 脉冲',{frequency:55,gain:.06});tone.wave='triangle';tone.ex.frequency='value + 0.6 * Math.sin(time * 3)';key(tone,'gain',[0,0],[2,.06],[7.9,.13],[8.1,.04],[10,.1],[14,0])
let f=layer('空间场','热流 · 扰动',{power:0,range:360});f.field='噪声';key(f,'power',[7.95,0],[8,16],[8.6,1],[9.95,0],[10,12],[10.5,0])
let l=layer('文字','火 · 锻造字形',{text:'火',font:460,fill:'#ff6220',metal:.9,rough:.28,bevel:6,depth:2,emissive:.34});l.three=true;l.fields=[f.id];b.source=l.id;l.brush=true;l.texture=true;let sourceId=uid();l.nodes=[{id:sourceId,type:'几何输入',x:24,y:32,k:'glyph'},{id:uid(),type:'显示输出',input:sourceId,x:280,y:32,k:'output'}]
key(l,'write',[0,17],[.56,26],[1.1,45],[2,72],[2.92,100])
key(l,'depth',[2.7,2],[5.6,95],[8,95],[8.13,72],[9.94,80],[10.12,56])
key(l,'fill',[0,'#ff4710'],[2.8,'#ff8a32'],[5,'#ff3910'],[7.94,'#ff4c0a'],[8,'#ff9224'],[8.7,'#ff430a'],[10,'#ff9624'],[10.7,'#fd4811'],[13.8,'#c8d8f6'])
key(l,'emissive',[0,.56],[3,.85],[6,.48],[7.96,.65],[8,1.25],[8.6,.45],[10,1.6],[10.6,.4],[13,0])
key(l,'rotation',[0,-3],[3,0],[6,-7],[8,0],[10,3],[13.7,0])
key(l,'scale',[0,[93,93,100]],[4,[100,100,100]],[7.95,[100,100,100]],[8.07,[111,80,100]],[8.55,[101,97,100]],[9.96,[101,97,100]],[10.06,[114,78,100]],[10.68,[105,95,100]])
l.fx=[{type:'发光',k:'halo'}];key(l,'halo',[0,14],[4,26],[7.94,22],[8,58],[8.6,22],[10,53],[11,21],[13.5,0]);l.v.halo=14
let hammer=layer('三维几何','锻锤 · 玄铁',{size:[360,170],depth:220,fill:'#727781',bevel:13,metal:.95,rough:.23});hammer.texture=true;hammer.in=6;hammer.out=11
key(hammer,'pos',...[ [6,-420],[7.22,-32],[7.6,-150],[7.85,-70,'线性'],[8,112,'线性'],[8.11,135],[8.6,-60],[9.28,-14],[9.65,-143],[9.9,-45,'线性'],[10,122,'线性'],[10.1,144],[10.95,-410]].map(([t,y,m])=>[t,[640,y,0],m]))
for(let dx of [-130,130]){let band=layer('三维几何','锤箍 · 赤铜',{pos:[dx,0,0],size:[22,184],depth:239,bevel:6,metal:.93,rough:.24,fill:'#ac6936'});band.parent=hammer.id;band.in=6;band.out=11}
let handle=layer('三维几何','锤柄',{pos:[0,-280,0],size:[95,400],depth:95,fill:'#44302a'});handle.parent=hammer.id;handle.in=6;handle.out=11
for(let at of [8,10]){
let p=layer('粒子','迸溅 · '+at+'s',{fill:'#fff3a2',rate:3200,life:1.45,gravity:590,speed:880,width:4,trail:.086,seed:at,endColor:'#ff3600',pos:[640,192,0]});p.in=at;p.out=at+2;p.source=l.id;p.fields=[f.id];p.surface='局部';key(p,'rate',[at,3200],[at+.16,0])
let s=layer('音色','锤击 · '+at+'s',{frequency:140,gain:.22});s.in=at;s.out=at+1;s.wave='sawtooth';key(s,'frequency',[at,180],[at+.18,42]);key(s,'gain',[at,.25],[at+.88,0])
}
let sun=layer('灯光','主光 · 琥珀',{fill:'#ffd2a0',pos:[270,80,510],intensity:2.5});sun.light='平行光';key(sun,'pos',[10,[270,80,510]],[12,[1110,140,255]],[14,[830,42,680]]);key(sun,'fill',[10,'#ffb480'],[13,'#fff6e7'])
let cam=layer('摄像机','镜头 · 推移',{focus:1050});key(cam,'pos',[0,[620,360,1010]],[3,[640,360,1070]],[5.5,[1170,126,867]],[7.84,[403,512,984]],[8,[420,541,895]],[8.5,[443,481,1020]],[9.93,[899,410,944]],[10,[895,440,880]],[11,[880,310,1060]],[14,[813,253,1010]])
let song=layer('音色','泛音 · 余韵',{frequency:220,gain:.028});song.wave='sine';song.ex.frequency='value * [1,1.5,1.25,2,1,1.25,1.5,2][Math.floor(time*2)%8]';song.ex.gain='value * Math.exp(-4*(time*2%1))';key(song,'gain',[0,.015],[5,.06],[7.9,.08],[8,0],[10,0],[11,.04],[14,0])
C.layers.splice(C.layers.indexOf(l),1);C.layers.unshift(l);S=[l.id];prop='depth';opened=new Set([l.id]);t=0}
function segment(a,b,u){if(a.b=='定格'||b.a=='定格')return 0
let bez=(x,y,z)=>3*z*(1-z)*((1-z)*x+z*y)+z**3,h=a.right||[.33,a.b=='线性'?.33:0],j=b.left||[.33,b.a=='线性'?.33:0],lo=0,hi=1
for(let i=0;i<18;i++){let m=(lo+hi)/2;if(bez(h[0],1-j[0],m)<u)lo=m;else hi=m}return bez(h[1],1-j[1],lo)}
function base(l,k,s){let A=l.keys[k];if(!A?.length)return l.v[k];let i=A.findIndex(a=>a.t>s);if(i<1)return A[i<0?A.length-1:0].v;if(A[i-1].t==s)return A[i-1].v;let a=A[i-1],b=A[i],u=segment(a,b,(s-a.t)/(b.t-a.t))
if(k=='pos'&&(a.out||b.in)){let curve=new T.CubicBezierCurve3(vec(...a.v),vec(...a.v).add(vec(...(a.out||[]))),vec(...b.v).add(vec(...(b.in||[]))),vec(...b.v));return curve.getPointAt(clamp(u)).toArray()}
return mix(a.v,b.v,u)}
let stack=new Set()
function val(l,k,s=t,c=C){s=l.frozen??s;if(k=='fill'){let n=l.nodes?.find(n=>n.type=='显示输出'),col=l.nodes?.find(o=>o.id==n?.tint);if(col?.type=='颜色')return val(l,col.k,s,c)}let value=base(l,k,s),expr=l.ex[k];if(!expr)return value
let id=l.id+k;if(stack.has(id))throw Error('循环引用 '+l.name+' '+k);stack.add(id)
try{
let linear=(x,a,b,y,z)=>mix(y,z,clamp((x-a)/(b-a))),ease=(x,a,b,y,z)=>mix(y,z,smooth(clamp((x-a)/(b-a)))),wiggle=(f,m)=>{let q=s*f,i=Math.floor(q),one=(x,j)=>x+m*(mix(rnd(i+j),rnd(i+j+1),smooth(q-i))*2-1);return Array.isArray(value)?value.map(one):one(value,0)},loopOut=mode=>{let A=l.keys[k],a=A[0].t,d=A.at(-1).t-a,x=(s-a)/d;return x<=1?value:base(l,k,a+d*(mode=='pingpong'&&Math.floor(x)%2?1-x%1:x%1))},ref=(o,co)=>new Proxy({},{get(_,p){if(p=='transform')return ref(o,co);let name=p=='position'?'pos':p;if(p.startsWith('$'))return x=>val(o,p.slice(1)=='position'?'pos':p.slice(1),x,co);return val(o,name,s,co)}}),project=co=>({layer:n=>ref(co.layers.find(o=>o.name==n),co)})
let args={time:s,value,linear,ease,wiggle,loopOut,thisLayer:ref(l,c),transform:ref(l,c),thisComp:project(c),comp:n=>project(P.comps.find(o=>o.name==n)),valueAtTime:x=>base(l,k,x)}
let result=Function(...Object.keys(args),'return ('+expr.replace(/\.(\w+)\.valueAtTime\(/g,'.$$$1(')+')')(...Object.values(args))
if(result==null||typeof value=='number'&&!Number.isFinite(result)||Array.isArray(value)&&!Array.isArray(result))throw Error('值类型不匹配');return result
}catch(e){err=l.name+' · '+e.message;if(stack.size>1)throw e;return value}finally{stack.delete(id)}}
function put(l,k,v,s=t){let a=l.keys[k];if(a){let q=a.find(x=>Math.abs(x.t-s)<.0001);if(q)q.v=v;else a.push({t:s,v,a:'线性',b:'线性'});a.sort((x,y)=>x.t-y.t)}else l.v[k]=v}
function world(l,s=t,c=C,skip=false){let g=k=>val(l,k,s,c),m=new T.Matrix4().compose(vec(...g('pos')),new T.Quaternion().setFromEuler(new T.Euler(g('rx')*D,g('ry')*D,g('rotation')*D)),vec(...g('scale')).multiplyScalar(.01));if(!skip)m.multiply(new T.Matrix4().makeTranslation(...g('anchor').map(x=>-x)));let p=find(l.parent,c);return p?world(p,s,c).multiply(m):m}

const fire=[
[[-.33,-.25],[-.23,-.18],[-.19,-.04],[-.22,.04],[-.31,.1],[-.36,.06],[-.33,-.05]],
[[.28,-.34],[.45,-.23],[.4,-.17],[.13,.015],[.105,-.01],[.24,-.23]],
[[-.09,-.46],[.107,-.416],[.083,-.15],[.048,.04],[-.024,.19],[-.15,.32],[-.34,.417],[-.49,.45],[-.49,.425],[-.32,.32],[-.19,.18],[-.116,.012],[-.083,-.24]],
[[.043,-.176],[.14,.044],[.25,.163],[.39,.247],[.5,.282],[.34,.446],[.24,.396],[.14,.29],[.06,.14],[-.018,-.064]]]
function drawpath(x,a,closed=true){if(!a.length)return;x.moveTo(...a[0].slice(0,2));for(let i=1;i<a.length+closed;i++){let p=a[i-1],q=a[i%a.length];if(!p[4]&&!p[5]&&!q[2]&&!q[3])x.lineTo(q[0],q[1]);else x.bezierCurveTo(p[0]+(p[4]||0),p[1]+(p[5]||0),q[0]+(q[2]||0),q[1]+(q[3]||0),q[0],q[1])}if(closed)x.closePath()}
function trace(x,ox,oy){
let {width:w,height:h}=x.canvas,d=x.getImageData(0,0,w,h).data,A=new Map(),on=i=>d[4*i+3]>127
for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++)if(on(i)){if(!on(i-w))A.set(i,i+1);if(!on(i+1))A.set(i+1,i+w+1);if(!on(i+w))A.set(i+w+1,i+w);if(!on(i-1))A.set(i+w,i)}
let loops=[]
function simplify(a){let p=a[0],q=a.at(-1),dx=q[0]-p[0],dy=q[1]-p[1],max=1.16,j=0;for(let i=1;i<a.length-1;i++){let u=a[i][0]-p[0],v=a[i][1]-p[1],r=clamp((dx*u+dy*v)/(dx*dx+dy*dy||1)),dist=Math.hypot(u-r*dx,v-r*dy);if(dist>max){max=dist;j=i}}return j?simplify(a.slice(0,j+1)).slice(0,-1).concat(simplify(a.slice(j))):[p,q]}
while(A.size){let i=A.keys().next().value,a=[];while(A.has(i)){a.push([i%w-ox,Math.floor(i/w)-oy]);let j=A.get(i);A.delete(i);i=j}if(a.length>5){let r=simplify([...a,a[0]]).slice(0,-1);if(r.length>2)loops.push(r)}}return loops}
function resample(p,n){if(!p?.length)return Array.from({length:n},()=>[0,0]);let lengths=[0];for(let i=0;i<p.length;i++){let b=p[(i+1)%p.length];lengths.push(lengths.at(-1)+Math.hypot(b[0]-p[i][0],b[1]-p[i][1]))}let j=0;return Array.from({length:n},(_,i)=>{let d=i*lengths.at(-1)/n;while(lengths[j+1]<d)j++;return mix(p[j],p[(j+1)%p.length],(d-lengths[j])/(lengths[j+1]-lengths[j]||1))})}
function area(p){return p.reduce((a,q,i)=>{let b=p[(i+1)%p.length];return a+q[0]*b[1]-b[0]*q[1]},0)}
function morph(a,b,u){let sort=(p,q)=>Math.sign(area(q))-Math.sign(area(p))||Math.abs(area(q))-Math.abs(area(p)),r=[];for(let sign of [1,-1]){let A=a.filter(q=>Math.sign(area(q))==sign).sort(sort),B=b.filter(q=>Math.sign(area(q))==sign).sort(sort);for(let i=0;i<Math.max(A.length,B.length);i++){let p=resample(A[i],96),q=resample(B[i],96);if(!A[i])p=q.map(()=>q[0]);if(!B[i])q=p.map(()=>p[0]);let best=Infinity,index=0;for(let k=0;k<96;k++){let score=0;for(let j=0;j<96;j+=4){let b=q[(j+k)%96];score+=(p[j][0]-b[0])**2+(p[j][1]-b[1])**2}if(score<best){best=score;index=k}}r.push(p.map((v,j)=>mix(v,q[(index+j)%96],u)))}}return r}
function outline(l,s,c,seen=[]){
if(!l||seen.includes(l))return [];seen=[...seen,l];let g=k=>val(l,k,s,c),type=l.type,[w,h]=g('size'),a=[]
if(l.source&&type!='粒子')a=outline(find(l.source,c),s,c,seen)
else if(type=='文字'){
let f=g('font'),lines=g('text').split('\n'),n=0,count=g('text').replaceAll('\n','').length,words=g('text').split(/\s+/).length,word=0
lines.forEach((line,i)=>{let step=f+g('spacing'),width=step*(line.length-1)
;[...line].forEach((ch,j)=>{let index=l.unit=='行'?i:l.unit=='词'?word:n,total=l.unit=='行'?lines.length:l.unit=='词'?words:count,r=(index+.5)*100/total-g('offset'),u=clamp(Math.min(r-g('begin'),g('finish')-r)/(g('soft')||.0001)),z=mix(1,g('grow')/100,u),angle=g('spin')*D*u,dx=j*step-(l.align=='左对齐'?0:l.align=='右对齐'?width:width/2)+g('shift')[0]*u,dy=(i-(lines.length-1)/2)*g('leading')+g('shift')[1]*u
if(ch==' ')word++;n++;let loops
if(l.brush&&ch=='火')loops=fire.map(p=>p.map(([x,y])=>[x*f,y*f]))
else{let id='字'+ch;if(!cache.has(id)){let x=can(512,512);x.font='900 450px "Microsoft YaHei",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,256,270);cache.set(id,trace(x,256,256))}loops=cache.get(id).map(p=>p.map(([x,y])=>[x*f/450,y*f/450]))}
for(let p of loops){let q=p.map(([x,y])=>[dx+z*(x*Math.cos(angle)-y*Math.sin(angle)),dy+z*(x*Math.sin(angle)+y*Math.cos(angle))]);q.alpha=mix(1,g('fade')/100,u);a.push(q)}
});word++})
let wri=g('write')/100*a.length;a=a.slice(0,Math.ceil(wri));if(a.length&&wri%1){let p=a.at(-1),y0=Math.min(...p.map(q=>q[1])),y1=Math.max(...p.map(q=>q[1])),cut=mix(y0,y1,wri%1),r=[];p.forEach((q,i)=>{let b=p[(i+1)%p.length];if(q[1]<=cut)r.push(q);if((b[1]<=cut)!=(q[1]<=cut))r.push(mix(q,b,(cut-q[1])/(b[1]-q[1]))) });a[a.length-1]=r}
}else if(type=='路径'){for(let k of ['path',...(l.contours||[])]){let p=g(k),path=new T.Path();if(p.length){drawpath(path,p,l.closed);a.push(path.getPoints(10).map(v=>v.toArray()))}}}
else if(type=='椭圆')a=[Array.from({length:96},(_,i)=>[Math.cos(i*PI/48)*w/2,Math.sin(i*PI/48)*h/2])]
else {let r=clamp(g('radius'),0,Math.min(w,h)/2);a=[[[1,1],[-1,1],[-1,-1],[1,-1]].flatMap(([x,y],i)=>Array.from({length:r?9:1},(_,j)=>[x*(w/2-r)+r*Math.cos((i+j/8)*PI/2),y*(h/2-r)+r*Math.sin((i+j/8)*PI/2)]))]}
if(l.morphTo&&g('morph')>0)a=morph(a,outline(find(l.morphTo,c),s,c,seen),g('morph')/100);for(let op of l.ops){let v=g(op.k)
if(op.type=='重复器')a=Array.from({length:clamp(Math.floor(v),0,150)},(_,i)=>a.map(p=>p.map(([x,y])=>[x+i*g(op.k+'d')[0],y+i*g(op.k+'d')[1]]))).flat()
else if(op.type=='修剪路径'){a=a.map(p=>{let q=l.closed?[...p,p[0]]:p,r=q.slice(0,1),ds=q.slice(1).map(([x,y],i)=>Math.hypot(x-q[i][0],y-q[i][1])),len=ds.reduce((a,b)=>a+b,0)*v/100;for(let i=0;i<ds.length&&len>0;i++){r.push(mix(q[i],q[i+1],Math.min(1,len/(ds[i]||1))));len-=ds[i]}return r})}
else if(v>0){let other=find(op.id,c);if(other){let ctx=can(c.w*2,c.h*2);ctx.translate(c.w,c.h);paint(ctx,a);ctx.globalCompositeOperation=({'并集':'source-over','差集':'destination-out','交集':'destination-in'})[op.type];let m=world(l,s,c).invert().multiply(world(other,s,c));paint(ctx,outline(other,s,c,seen).map(p=>p.map(q=>vec(...q).applyMatrix4(m).toArray())));a=trace(ctx,c.w,c.h)}}
}
function node(n,visited=[]){if(!n||visited.includes(n))return [];let b=n.input?node(l.nodes.find(o=>o.id==n.input),[...visited,n]):a,port=(k,f)=>{let source=l.nodes.find(o=>o.id==n[k]);return source?g(source.k):f},v=port('amount',g(n.k)),offset=port('offset',g(n.k+'d')),src=find(n.src,c)
if(n.type=='场变形'){let fieldNode=l.nodes.find(o=>o.id==n.effect),f=find(fieldNode?.src,c),m=world(l,s,c),inv=m.clone().invert();if(f)return b.map(p=>p.map(q=>{let v=vec(...q).applyMatrix4(m);return v.add(field(f,v,s,c)).applyMatrix4(inv).toArray().slice(0,2)}))}
if(n.type=='几何输入'&&src)return outline(src,s,c,seen)
if(n.type=='圆环分布')return Array.from({length:clamp(Math.floor(v),1,120)},(_,i)=>b.map(p=>p.map(([x,y])=>[x+g(n.k+'r')*Math.cos(i*2*PI/v),y+g(n.k+'r')*Math.sin(i*2*PI/v)]))).flat()
if(n.type=='变换')return b.map(p=>p.map(([x,y])=>[x*v/100+offset[0],y*v/100+offset[1]]))
if(n.type=='波形')return b.map(p=>p.map(([x,y])=>[x,y+v*Math.sin(x/40+s)]))
return b}
let out=l.nodes.find(n=>n.type=='显示输出')||l.nodes.filter(n=>nodeType(n)=='几何').at(-1);if(out)a=node(out)
if(l.pins.length||l.fields.some(id=>find(id,c)&&val(find(id,c),'power',s,c))||g('bend')||g('twist')){let m=world(l,s,c),inv=m.clone().invert()
a=a.map(p=>p.flatMap((q,i)=>{let b=p[(i+1)%p.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-q[0],b[1]-q[1])/14));return Array.from({length:n},(_,j)=>{let [x,y]=mix(q,b,j/n),r=vec(x,y,0);for(let id of l.fields){let f=find(id,c);if(f)r.applyMatrix4(m).add(field(f,r,s,c)).applyMatrix4(inv)}
for(let pin of l.pins){let [cx,cy]=pin.p,[px,py]=g(pin.k),u=Math.exp(-((x-cx)**2+(y-cy)**2)/g(pin.k+'r')**2),ang=g(pin.k+'a')*D,z=g(pin.k+'s')/100;r.x+=u*(px-x+z*((x-cx)*Math.cos(ang)-(y-cy)*Math.sin(ang)));r.y+=u*(py-y+z*((x-cx)*Math.sin(ang)+(y-cy)*Math.cos(ang)))}
r.x+=g('bend')*y*y/40000;return [r.x,r.y]})}))}
return a.filter(p=>p.length>=2)}
function field(f,r,s,c){if(s<f.in||s>f.out)return vec();let g=k=>val(f,k,s,c),d=r.clone().sub(vec().applyMatrix4(world(f,s,c))),u=clamp(1-d.length()/g('range'))*g('power');return(f.field=='距离'?d.normalize():f.field=='旋涡'?vec(-d.y,d.x,0).normalize():vec(Math.sin(r.y*.034+s*3),Math.cos(r.x*.024+s*5),0)).multiplyScalar(u)}
function paint(x,a,l,s,c){let g=k=>val(l,k,s,c);x.beginPath();for(let p of a){x.moveTo(...p[0]);for(let q of p.slice(1))x.lineTo(...q);if(!l||l.closed&&!l.ops.some(o=>o.type=='修剪路径'))x.closePath()}
if(!l||l.closed&&!l.ops.some(o=>o.type=='修剪路径')){x.fillStyle=l?g('fill'):'#fff';x.fill(l?.type=='路径'?'evenodd':'nonzero')}if(l&&g('line')){x.lineWidth=g('line');x.strokeStyle=g('stroke');x.stroke()}}
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
let env=can(1024,512),grad=env.createLinearGradient(0,0,0,512)
;['#17172a','#88899c','#fff6e5','#373346','#100f18','#876049','#181322'].forEach((v,i)=>grad.addColorStop(i/6,v));env.fillStyle=grad;env.fillRect(0,0,1024,512);env.fillStyle='#fff';for(let i of [30,220,550,840])env.fillRect(i,60,48,320)
let environment=new T.CanvasTexture(env.canvas);environment.mapping=T.EquirectangularReflectionMapping;environment.colorSpace=T.SRGBColorSpace
let tex=can(512,512);for(let i=0;i<512**2;i++){let v=100+rnd(i)*150;tex.fillStyle='rgb('+v+','+v+','+v+')';tex.fillRect(i%512,i>>9,1,1)}
const noise=new T.CanvasTexture(tex.canvas);noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.repeat.set(.004,.004)
function geometry(a,d,b,twist){let paths=new T.ShapePath()
for(let p of a){if(p.length<3)continue;paths.moveTo(...p[0]);for(let q of p.slice(1))paths.lineTo(...q);paths.currentPath.closePath()}
let shapes=paths.toShapes(true);if(!shapes.length)return new T.BufferGeometry()
let geo=d>0?new T.ExtrudeGeometry(shapes,{depth:d,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelSegments:3,steps:twist?12:1}):new T.ShapeGeometry(shapes);geo.translate(0,0,-d/2)
if(twist){let p=geo.attributes.position;for(let i=0;i<p.count;i++){let v=vec().fromBufferAttribute(p,i);v.applyAxisAngle(vec(0,1,0),v.y*twist*D/300);p.setXYZ(i,...v.toArray())}geo.computeVertexNormals()}return geo}

function mesh(l,s,c){
let g=k=>val(l,k,s,c),geo=geometry(outline(l,s,c),Math.max(0,g('depth')),g('bevel'),g('twist')),opacity=g('opacity')/100,mat=new T.MeshStandardMaterial({color:g('fill'),metalness:g('metal'),roughness:g('rough'),emissive:g('fill'),emissiveIntensity:g('emissive'),side:T.DoubleSide,transparent:opacity<1,opacity,...(l.texture?{map:noise,bumpMap:noise,bumpScale:.54}:{})}),m=new T.Mesh(geo,mat);m.matrixAutoUpdate=false;m.matrix.copy(world(l,s,c));m.matrixWorld.copy(m.matrix);m.castShadow=l.cast;m.receiveShadow=l.receive;m.userData.id=l.id;return m}
function dispose(o){o.geometry?.dispose();o.material?.dispose();o.shadow?.dispose()}
function emitterParts(l,s,c){let parts=simulate(l,s,c);if(!l.emitters?.length)return parts;return parts.concat(...l.emitters.map(e=>simulate({...l,id:e.id,source:e.source,surface:e.surface,v:{...l.v,seed:l.v.seed+e.seed}},s,c)))}
function simulate(l,s,c){
let g=(k,u)=>val(l,k,u,c),dt=1/60,N=Math.floor((s-l.in)*60+1e-6),state=cache.get(l.id)
if(!state||state.i>N)state={i:-1,parts:[],num:0,total:0}
let src=find(l.source,c),col=find(l.collider,c)
while(state.i<N){let u=l.in+(++state.i)*dt,random=()=>rnd(++state.num+g('seed',u)*932),em=vec().applyMatrix4(world(l,u,c)),coll=col&&mesh(col,u,c),ray=new T.Raycaster(),extra=[]
state.total+=Math.max(0,g('rate',u))*dt
if(state.total>=1){let surface=src&&mesh(src,u,c),p=surface?.geometry.attributes.position,points=[]
if(p)for(let i=0;i<p.count;i++)points.push(vec().fromBufferAttribute(p,i).applyMatrix4(surface.matrix))
let edge=null
if(l.surface=='曲线'&&src){let sum=0;edge=[];for(let path of outline(src,u,c)){let pts=path.map(q=>vec(...q).applyMatrix4(surface.matrix));if(src.closed)pts.push(pts[0]);for(let i=1;i<pts.length;i++){let A=pts[i-1],B=pts[i],length=A.distanceTo(B);if(length)edge.push({A,B,length,end:sum+=length})}}}
if(l.surface=='局部')points=points.sort((a,b)=>a.distanceToSquared(em)-b.distanceToSquared(em)).slice(0,Math.max(3,Math.floor(points.length*.13)))
while(state.total>=1){state.total--
let j=Math.floor(random()*points.length),r=points[j]?.clone()||em.clone()
if(l.surface=='表面'&&p?.count>=3){let k=j-j%3,b=random(),d=random()*(1-b);r=points[k].clone().multiplyScalar(1-b-d).addScaledVector(points[k+1],b).addScaledVector(points[k+2],d)}
if(edge?.length){let d=random()*edge.at(-1).end,e=edge.find(e=>e.end>=d);r=e.A.clone().lerp(e.B,1-(e.end-d)/e.length)}
let v=vec(random()-.5,random()-.65,random()-.4).normalize().multiplyScalar(g('speed',u)*(.35+random()))
let emitter=src||l,origin=r.clone().applyMatrix4(world(emitter,u,c).invert()),old=origin.applyMatrix4(world(emitter,u-dt,c));v.addScaledVector(r.clone().sub(old),60*g('inherit',u))
state.parts.push({r,v,path:[r.clone()],start:u,life:g('life',u)*(.6+random()*.6)})}
if(surface)dispose(surface)}
state.parts=state.parts.filter(p=>p.start+p.life>u)
for(let p of state.parts){let {r,v,path}=p,force=vec(...g('force',u));force.y+=g('gravity',u);force.addScaledVector(em.clone().sub(r).normalize(),g('attract',u))
for(let id of l.fields){let f=find(id,c);if(f)force.add(field(f,r,u,c))}
v.addScaledVector(force,dt).multiplyScalar(Math.exp(-dt*g('drag',u)))
if(coll){let previous=world(col,u-dt,c),moved=r.clone().applyMatrix4(previous.clone().invert()).applyMatrix4(coll.matrix),delta=r.clone().addScaledVector(v,dt).sub(moved);ray.set(moved,delta.clone().normalize());ray.far=delta.length()+.01;let hit=ray.intersectObject(coll)[0];if(hit){let normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(coll.matrix)),cv=hit.point.clone().sub(hit.point.clone().applyMatrix4(coll.matrix.clone().invert()).applyMatrix4(previous)).multiplyScalar(60);v.sub(cv);let vn=v.dot(normal);v.addScaledVector(normal,-vn).multiplyScalar(1-g('friction',u)).addScaledVector(normal,-vn*g('bounce',u)).add(cv);r.copy(hit.point);if(!p.hit)for(let j=0;j<g('secondary',u);j++)extra.push({r:r.clone(),v:v.clone().multiplyScalar(random()).add(vec(random()*100,random()*100,0)),path:[r.clone()],start:u,life:.5,hit:true});p.hit=true}}
r.addScaledVector(v,dt);path.push(r.clone());if(path.length>2+g('trail',u)*60)path.shift()}
state.parts.push(...extra);if(coll)dispose(coll)}
cache.set(l.id,state);return state.parts}
function particles(l,s,c){s=l.frozen??s;let a=[],colors=[],g=k=>val(l,k,s,c),color=new T.Color()
for(let p of emitterParts(l,s,c)){let u=clamp((s-p.start)/p.life),size=mix(g('width'),g('endSize'),u),path=p.path;color.set(p.hit?g('hit'):g('fill')).lerp(new T.Color(g('endColor')),u)
for(let i=1;i<path.length;i++){let A=path[i-1],B=path[i],perp=vec(A.y-B.y,B.x-A.x,0).normalize().multiplyScalar(size*.5),q=i/(path.length-1)
for(let [point,k] of [[A,-1],[A,1],[B,1],[A,-1],[B,1],[B,-1]]){a.push(...point.clone().addScaledVector(perp,k*q).toArray());colors.push(...color.clone().multiplyScalar(q*(1-u)*2).toArray())}}}
let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));return new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:g('opacity')/100,depthWrite:false,blending:T.AdditiveBlending}))}
let lastCamera,hits=[]
function visible(l,s){s=l.frozen??s;return l.show&&s>=l.in&&s<=l.out}
function scene3(ls,s,c){
let scene=new T.Scene(),group=new T.Group();scene.add(group);group.scale.y=-1;scene.environment=environment;scene.environmentIntensity=1.35
let cam=c.layers.find(l=>l.type=='摄像机'&&visible(l,s)),camera=new T.PerspectiveCamera(cam?val(cam,'fov',s,c):40,c.w/c.h,1,30000),flip=v=>v.multiply(vec(1,-1,1))
camera.position.copy(cam?flip(vec().applyMatrix4(world(cam,s,c))):vec(c.w/2,-c.h/2,c.h/2/Math.tan(20*D)));camera.lookAt(cam?flip(vec(...val(cam,'target',s,c))):vec(c.w/2,-c.h/2,0));camera.updateMatrixWorld()
for(let l of c.layers)if(l.type=='灯光'&&visible(l,s)){let color=val(l,'fill',s,c),v=val(l,'intensity',s,c),sun=l.light=='平行光'?new T.DirectionalLight(color,v):new T.PointLight(color,v*340000);sun.position.copy(vec().applyMatrix4(world(l,s,c)));if(sun.target){sun.target.position.set(...val(l,'target',s,c));group.add(sun.target);Object.assign(sun.shadow.camera,{left:-900,right:900,bottom:-900,top:900,far:5000});sun.shadow.camera.updateProjectionMatrix()}sun.castShadow=true;sun.shadow.bias=-.0005;group.add(sun)}
for(let l of ls)group.add(l.type=='粒子'?particles(l,s,c):mesh(l,s,c))
if(renderer.domElement.width!=c.w||renderer.domElement.height!=c.h)renderer.setSize(c.w,c.h,false)
let x=can(c.w,c.h),ap=cam&&val(cam,'aperture',s,c)
renderer.render(scene,camera);x.drawImage(renderer.domElement,0,0)
if(c.id==C.id){lastCamera=camera;hits=group.children.filter(o=>o.userData.id)}
if(ap){let origin=camera.position.clone(),dir=camera.getWorldDirection(vec()),focus=origin.clone().addScaledVector(dir,val(cam,'focus',s,c)),right=vec(1,0,0).applyQuaternion(camera.quaternion),up=vec(0,1,0).applyQuaternion(camera.quaternion)
for(let i=1;i<=10;i++){camera.position.copy(origin).addScaledVector(right,Math.cos(i*PI/5)*ap).addScaledVector(up,Math.sin(i*PI/5)*ap);camera.lookAt(focus);renderer.render(scene,camera);x.globalAlpha=1/(i+1);x.drawImage(renderer.domElement,0,0)}camera.position.copy(origin);camera.lookAt(focus);camera.updateMatrixWorld()}
group.children.forEach(dispose);return x}
function backdrop(x,l,s,c){
let heat=val(l,'intensity',s,c);s=Math.min(s,14);x.save();x.scale(c.w/1280,c.h/720);x.fillStyle=val(l,'fill',s,c);x.fillRect(0,0,1280,720)
let g=x.createRadialGradient(640,389,25,640,370,710);g.addColorStop(0,'rgba(248,73,14,'+clamp(heat*.57)+')');g.addColorStop(.6,'rgba(129,35,10,'+clamp(heat*.2)+')');g.addColorStop(1,'#050609');x.fillStyle=g;x.fillRect(0,0,1280,720)
x.globalAlpha=.065;x.globalCompositeOperation='overlay';x.fillStyle=x.createPattern(tex.canvas,'repeat');x.fillRect(0,0,1280,720);x.globalAlpha=1;x.globalCompositeOperation='source-over'
let src=find(l.source,c);if(src&&s<3){x.save();matrix2(x,world(src,s,c));let alpha=clamp((3-s)*1.5);x.globalAlpha=.045*alpha;paint(x,outline(src,3,c));x.globalAlpha=.82*alpha;x.strokeStyle='#fd954b';x.lineWidth=1.65;x.shadowBlur=9;x.shadowColor='#ff6d23';x.stroke();x.clip();x.globalAlpha=.22*alpha;x.lineWidth=1;for(let i=-700;i<700;i+=9){x.beginPath();x.moveTo(i,-320);x.lineTo(i-320,320);x.stroke()}x.restore()}x.translate(640,360);x.strokeStyle='#ffad7935';x.lineWidth=1
for(let r of [272,280,323]){x.beginPath();x.arc(0,0,r,0,2*PI);x.stroke()}
for(let i=0;i<180;i++){x.rotate(PI/90);x.fillStyle=i%15?'#ffb08340':'#ffaa69';x.fillRect(0,285,1,i%15?4:13)}
x.font='16px Consolas';x.fillStyle='#efb185';x.textAlign='center';x.fillText('F  O  R  G  E',-475,6);x.fillText('N °   0  1',475,6)
for(let side of [-1,1]){x.fillRect(side*363-30,0,60,1);for(let y of [-294,294]){x.fillRect(side*570-8,y,16,1);x.fillRect(side*570,y-8,1,16)}}
x.font='18px "Microsoft YaHei"';x.fillText('锻    字    /    壹',0,-296);x.font='13px Consolas';x.fillText('T H E   E L E M E N T S',0,308)
for(let i=1;i<290;i++){let v=rnd(i*5),r=v**5*2.5+.35;x.globalAlpha=clamp(heat*(.25+v));x.fillStyle=i%4?'#ff6125':'#ffd787';x.shadowColor='#ff4400';x.shadowBlur=r*4;x.beginPath();x.arc(rnd(i)*1280-640+20*Math.sin(s+i),360-((rnd(i+90)*720+s*(12+42*v))%720),r,0,7);x.fill()}
x.restore()}
function effects(x,l,s,c){
for(let f of l.fx){let v=val(l,f.k,s,c);if(!v)continue;let y=can(c.w,c.h)
if(f.type=='发光'){y.filter='blur('+v+'px)';y.drawImage(x.canvas,0,0);x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.42;x.drawImage(y.canvas,0,0);x.restore();continue}
y.filter=({高斯模糊:'blur('+Math.abs(v)+'px)',投影:'drop-shadow(10px 14px '+v+'px black)',色相:'hue-rotate('+v+'deg)',饱和度:'saturate('+v+'%)',亮度:'brightness('+v+'%)'})[f.type];y.drawImage(x.canvas,0,0);x=y}
return x}
function matrix2(x,m){let e=m.elements;x.setTransform(e[0],e[1],e[4],e[5],e[12],e[13])}
function render(c,s,chain=[],sampling=false){
let o=can(c.w,c.h);if(chain.some(o=>o.id==c.id))return o
let all=c.layers.filter(l=>visible(l,s)),three=all.filter(l=>l.three&&!['灯光','摄像机'].includes(l.type)),mattes=new Map()
if(c.blur&&!sampling&&all.some(l=>l.blur)){let pixels=new Float32Array(c.w*c.h*4),im=o.createImageData(c.w,c.h)
for(let i=0;i<7;i++){let time=clamp(s+(c.phase+c.angle*i/6)/360/c.fps,0,c.dur),sample={...c,layers:c.layers.map(l=>l.blur?l:{...l,frozen:s})},d=render(sample,time,chain,true).getImageData(0,0,c.w,c.h).data
for(let j=0;j<d.length;j+=4){let a=d[j+3]/7;pixels[j]+=d[j]*a;pixels[j+1]+=d[j+1]*a;pixels[j+2]+=d[j+2]*a;pixels[j+3]+=a}}
for(let j=0;j<pixels.length;j+=4){let a=pixels[j+3];if(a){im.data[j]=pixels[j]/a;im.data[j+1]=pixels[j+1]/a;im.data[j+2]=pixels[j+2]/a;im.data[j+3]=a}}o.putImageData(im,0,0);return o}
let sampleTime=s;function single(l,s=l.frozen??sampleTime){let x=can(c.w,c.h),g=k=>val(l,k,s,c)
if(l.decor)backdrop(x,l,s,c)
else if(l.three)x=scene3(three,s,c)
else if(l.type=='调整')x.drawImage(o.canvas,0,0)
else{x.save();matrix2(x,world(l,s,c));if(l.type=='预合成'){let sub=comp(l.ref);if(sub)x.drawImage(render(sub,l.mapping?g('remap'):s-l.in,[...chain,c]).canvas,-sub.w/2,-sub.h/2)}
else {let a=outline(l,s,c);if(a.some(q=>q.alpha<1)){for(let p of a){x.globalAlpha=p.alpha;paint(x,[p],l,s,c)}}else paint(x,a,l,s,c)}x.restore()}
for(let m of l.masks){let y=can(c.w,c.h);matrix2(y,world(l,s,c));y.beginPath();let [a,b]=g(m.k).map(Math.abs);if(m.type=='自由路径')drawpath(y,g(m.k+'p'));else if(m.type=='矩形')y.rect(-a/2,-b/2,a,b);else y.ellipse(0,0,a/2,b/2,0,0,7);y.fill();x.save();x.filter='blur('+g(m.k+'f')+'px)';x.globalCompositeOperation=m.inv?'destination-out':'destination-in';x.drawImage(y.canvas,0,0);x.restore()}
return effects(x,l,s,c)}
for(let l of all.reverse()){
if(['空对象','摄像机','灯光','音色','空间场'].includes(l.type)||l.three&&l!=three[0])continue
let x=single(l),m=find(l.matte,c);if(m){let y=single(m);if(l.maskMode.includes('亮度')){let im=y.getImageData(0,0,c.w,c.h),d=im.data;for(let j=0;j<d.length;j+=4)d[j+3]*=(d[j]*.21+d[j+1]*.72+d[j+2]*.07)/255;y.putImageData(im,0,0)}x.globalCompositeOperation=l.maskMode.includes('反转')?'destination-out':'destination-in';x.drawImage(y.canvas,0,0)}
o.globalAlpha=l.three?1:clamp(val(l,'opacity',s,c)/100);o.globalCompositeOperation=({'正常':'source-over','相加':'lighter','滤色':'screen','正片叠底':'multiply','叠加':'overlay'})[l.blend];o.drawImage(x.canvas,0,0)}
return o}


const icons={选择:'M5 3l14 10-7 1-4 7Z',移动:'M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3',旋转:'M5 8a8 8 0 1 1-1 8M4 3v6h6',缩放:'M4 10V4h6M14 20h6v-6M4 4l16 16',锚点:'M2 12h20M12 2v20M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0',矩形:'M3 5h18v14H3Z',椭圆:'M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0',路径:'M3 21l3-12 10-6 5 5-6 10Z M3 21l8-8 M10 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0',文字:'M4 7V4h16v3M12 4v16M8 20h8',图钉:'M5 12l7-5 1-4 8 8-4 1-5 7Z M8 16l-6 6',撤销:'M3 10h12a5 5 0 0 1 0 10H9M8 5l-5 5 5 5',重做:'M21 10H9a5 5 0 0 0 0 10h6M16 5l5 5-5 5',保存:'M4 3h13l4 4v14H3V3ZM8 3v6h8V3M8 21v-7h8v7',项目:'M2 6h8l2 2h10v12H2Z',合成:'M3 3h18v18H3ZM3 8h18M8 8v13',添加:'M4 12h16M12 4v16',时间轴:'M4 5h16M4 12h9M4 19h14M10 2v20',曲线:'M3 3v18h18M5 17C16 17 8 5 21 5',节点:'M3 4h6v6H3ZM15 14h6v6h-6ZM9 7h8v7',显示:'M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',锁定:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3',摄像机:'M2 6h13v12H2ZM15 10l6-4v12l-6-4',灯光:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',音色:'M7 17V6l12-3v12M7 17a3 3 0 1 0-6 0 3 3 0 1 0 6 0M19 15a3 3 0 1 0-6 0 3 3 0 1 0 6 0',三维几何:'M12 2l10 5v10l-10 5-10-5V7ZM2 7l10 5 10-5M12 12v10',播放:'M6 3l14 9-14 9Z',暂停:'M8 4v16M16 4v16',上一帧:'M5 5v14M19 5L8 12l11 7Z',下一帧:'M19 5v14M5 5l11 7-11 7Z',网格:'M3 3h18v18H3ZM9 3v18M15 3v18M3 9h18M3 15h18',关键帧:'M12 2l10 10-10 10L2 12Z',粒子:'M12 2v20M2 12h20M5 5l14 14M5 19L19 5',属性:'M3 6h5m4 0h9M3 17h10m4 0h4M8 4h4v4H8ZM13 15h4v4h-4Z',删除:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3'}
const icon=n=>'<svg viewBox="0 0 24 24" stroke="currentColor" fill="'+(n=='播放'?'currentColor':'none')+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(icons[n]||icons.合成)+'"/></svg>',esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(a,n=a,label='',cls='')=>'<button title="'+esc(n)+'" data-a="'+a+'" class="'+cls+'">'+(icons[n]?icon(n):'')+(label||(!icons[n]?n:''))+'</button>',sp='<div class=sp></div>',sep='<div class=sep></div>',html=(id,s)=>$(id).innerHTML=s
let timer
function toast(s){$('notice').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3000)}
function menu(e,items){let p=$('popup');p.innerHTML=items.map(([a,n])=>btn(a,n,n)).join('');p.hidden=false;p.style.left=Math.min(e.clientX,innerWidth-p.offsetWidth-10)+'px';p.style.top=Math.max(4,Math.min(e.clientY,innerHeight-p.offsetHeight-8))+'px'}
function snapshot(){return JSON.stringify([P,C.id,S,t])}
function save(){past.push(snapshot());if(past.length>100)past.shift();future=[];cache.clear()}
function restore(a,b){if(!a.length)return;b.push(snapshot());let id;[P,id,S,t]=JSON.parse(a.pop());C=comp(id);sel=[];cache.clear();refresh()}
function select(id,multi=false){settings=false;editing='';S=!id?[]:multi?[id,...S.filter(i=>i!=id)]:[id];sel=[];prop='pos';guides=true;refresh()}
function create(type){let l=layer(type);if(type=='路径'){l.closed=false;l.v.line=4;tool='路径'}if(type=='预合成')l.ref=P.comps.find(x=>x!=C)?.id||'';S=[l.id];prop='pos';guides=true;sel=[];return l}
function precompose(){if(!S.length)return;save();let sub=copy(C);sub.name='预合成 '+P.comps.length;sub.id=uid();sub.layers=C.layers.filter(l=>S.includes(l.id));let needed=new Set(S)
for(let l of sub.layers)for(let p=find(l.parent);p;p=find(p.parent))needed.add(p.id)
for(let l of C.layers)if(!S.includes(l.id)&&(needed.has(l.id)||sub.layers.some(o=>[o.matte,o.source,o.collider,o.morphTo,...o.fields].includes(l.id))||sub.layers.some(o=>o.three)&&['摄像机','灯光'].includes(l.type))){let ref=copy(l);if(!['摄像机','灯光'].includes(l.type))ref.show=false;sub.layers.push(ref)}
let i=C.layers.indexOf(sub.layers[0]);C.layers=C.layers.filter(l=>!S.includes(l.id));for(let o of sub.layers)if(S.includes(o.id)&&C.layers.some(l=>l.parent==o.id)){let proxy=copy(o);proxy.show=false;C.layers.push(proxy)}P.comps.push(sub);let l=create('预合成');l.name=sub.name;l.ref=sub.id;C.layers.shift();C.layers.splice(i,0,l);refresh()}
function parent(l,id){for(let p=find(id);p;p=find(p.parent))if(p==l)return toast('父级不能循环')
let m=world(l,t,C,true);l.parent=id;if(id)m.premultiply(world(find(id)).invert());let p=vec(),q=new T.Quaternion(),z=vec();m.decompose(p,q,z);let r=new T.Euler().setFromQuaternion(q);for(let [k,v] of Object.entries({pos:p.toArray(),scale:z.multiplyScalar(100).toArray(),rx:r.x/D,ry:r.y/D,rotation:r.z/D}))put(l,k,v)}
const labels={pos:'位置',anchor:'锚点',scale:'缩放 %',rotation:'旋转 Z',rx:'旋转 X',ry:'旋转 Y',opacity:'不透明度',size:'尺寸',radius:'圆角',fill:'基础色',stroke:'描边',line:'线宽',path:'路径',font:'字号',spacing:'字距',leading:'行距',begin:'起点 %',finish:'终点 %',offset:'偏移',soft:'软边',shift:'位移',spin:'旋转',grow:'缩放 %',fade:'不透明度',depth:'挤出深度',bevel:'倒角',metal:'金属度',rough:'粗糙度',emissive:'自发光',bend:'弯曲',twist:'扭转',intensity:'强度',target:'目标点',fov:'视角',focus:'对焦距离',aperture:'光圈',rate:'发射速率',speed:'初速度',inherit:'继承速度',life:'寿命',drag:'阻力',seed:'种子',gravity:'重力',force:'方向力',attract:'吸引力',bounce:'反弹',friction:'摩擦',trail:'拖尾秒数',width:'宽度',endSize:'末端宽度',endColor:'结束颜色',hit:'碰撞色',secondary:'二次发射',range:'范围',power:'力度',frequency:'频率 Hz',gain:'音量',remap:'重映射',write:'书写 %',halo:'发光'}
let closed=new Set()
function group(n,body,fold=false){let id=n.split(' ')[0];return '<details data-group="'+id+'" '+(closed.has(id)!=!fold?'open':'')+'><summary>'+n+'</summary>'+body+'</details>'}
function fieldUI(k,n=labels[k]||k,l=active()){
let v=val(l,k),a=l.keys[k],key=a?.find(q=>Math.abs(q.t-t)<.0001),input=(v,i=0)=>'<input data-v="'+k+'" data-i="'+i+'" type="'+(typeof v=='string'?'color':'number')+'" step="any" value="'+fmt(v)+'">'
return '<div class=line><button data-a="anim:'+k+'" title="开关关键帧" class="'+(a?'active':'')+'">'+(key?'◆':'◇')+'</button><label data-a="prop:'+k+'">'+esc(n)+'</label>'+(Array.isArray(v)&&Array.isArray(v[0])||k=='path'?btn('edit:'+k,'编辑点'):Array.isArray(v)?v.map(input).join(''):input(v))+'<button data-a="expr:'+k+'" class="'+(l.ex[k]!=null?'active':'')+'" title="表达式">ƒx</button></div>'+(l.ex[k]!=null?'<textarea data-ex="'+k+'" placeholder="value + time * 10">'+esc(l.ex[k])+'</textarea>':'')}
function setting(k,n,opts,obj=active()){let v=obj[k],attr='data-set="'+k+'" '+(obj==C?'data-comp':'')
return '<div class=line><label>'+n+'</label>'+(opts?'<select '+attr+'>'+opts.map(o=>{let [id,label]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(id)+'" '+(id==v?'selected':'')+'>'+esc(label)+'</option>'}).join('')+'</select>':'<input '+attr+' type="'+(typeof v=='number'?'number':typeof v=='boolean'?'checkbox':'text')+'" '+(v===true?'checked':'')+' step=any value="'+esc(v)+'">')+'</div>'}
let settings=false,editing=''
function properties(){
let l=active(),a='',p=$('props'),scroll=p.dataset.layer==l?.id?p.scrollTop:0;p.dataset.layer=l?.id||''
html('propbar',icon('属性')+'<b>'+(settings?'合成设置':'属性')+'</b>'+sp+btn('settings',settings?'返回图层':'合成设置'))
if(settings||!l){a=group('合成参数',Object.entries({name:'名称',w:'宽度',h:'高度',fps:'帧率',dur:'时长 / 秒',start:'工作区起',end:'工作区止',blur:'运动模糊',angle:'快门角度',phase:'快门相位'}).map(([k,n])=>setting(k,n,null,C)).join(''));if(!l)a='<div class=pad>未选择图层</div>'+a}
else{
let type=l.type,F=s=>s.split(' ').map(k=>fieldUI(k)).join(''),refs=[['','无'],...C.layers.filter(o=>o!=l).map(o=>[o.id,o.name])],ref=(k,n)=>setting(k,n,refs)
a='<div class="bar"><span style="color:'+l.color+'">'+icon(type)+'</span><input data-set=name style="background:none;flex:1" value="'+esc(l.name)+'">'+(S.length>1?S.length+' 个图层':'')+btn('more','•••')+'</div>'
a+=group('变换',F('pos scale rotation opacity')+(l.three?F('rx ry'):'')+F('anchor')+ref('parent','父级'))
if(type=='文字')a+=group('文字','<textarea data-v="text">'+esc(l.v.text)+'</textarea><small>自绘「火」及系统黑体支持的中西文</small>'+F('font leading spacing write')+setting('align','对齐',['居中','左对齐','右对齐']))+group('文字动画器',setting('unit','选择',['字','词','行'])+F('begin finish offset soft shift spin grow fade'),true)
if(type=='摄像机')a+=group('镜头',F('target fov focus aperture'))
else if(type=='灯光')a+=group('照明',setting('light','类型',['平行光','点光'])+F('fill intensity target'))
else if(type=='音色')a+=group('合成器',setting('wave','波形',['sine','triangle','square','sawtooth'])+F('frequency gain'))
else if(type=='空间场')a+=group('空间场',setting('field','类型',['距离','噪声','旋涡'])+F('range power'))
else if(type=='预合成')a+=group('时间',setting('ref','源合成',P.comps.filter(x=>x!=C).map(x=>[x.id,x.name]))+setting('mapping','重映射')+F('remap'))
else if(type=='粒子')a+=group('发射',ref('source','几何源')+setting('surface','取样',['表面','曲线','局部'])+(l.emitters||[]).map((o,i)=>'<div class=row>'+esc(find(o.source)?.name||'点')+' · '+o.surface+sp+btn('remove:emitters:'+i,'删除')+'</div>').join('')+btn('emitter','添加','附加发射器')+F('rate speed inherit life drag seed gravity force attract'))+group('碰撞与拖尾',ref('collider','碰撞体')+F('bounce friction hit secondary trail width endSize fill endColor'))
else if(!['空对象','调整'].includes(type)){
a+=group('外观',F('fill stroke line')+(type=='文字'?'':type=='路径'?F('path')+(l.contours||[]).map((k,i)=>fieldUI(k,'轮廓 '+(i+2))).join('')+setting('closed','闭合')+btn('contour','添加','新建孔洞'):F('size radius'))+(l.decor?F('intensity'):'')+ref('source','几何源')+ref('morphTo','形变目标')+fieldUI('morph','形变 %')+(type!='路径'?btn('convert','路径','转为贝塞尔路径'):''))
a+=group('三维材质',setting('three','启用 3D')+F('depth bevel metal rough emissive bend twist')+setting('texture','锻造纹理')+setting('cast','投射阴影')+setting('receive','接收阴影'))
}
a+=group('图层选项',setting('in','入点')+setting('out','出点')+setting('blur','运动模糊')+setting('blend','混合',['正常','相加','滤色','正片叠底','叠加'])+ref('matte','轨道遮罩')+setting('maskMode','模式',['Alpha','Alpha 反转','亮度','亮度反转']))
for(let [k,n] of [['ops','路径操作'],['masks','蒙版'],['fx','效果'],['pins','图钉'],['nodes','程序节点']]){
a+=group(n+' · '+l[k].length,l[k].map((o,i)=>'<div class=row>'+esc(o.type||'图钉')+sp+btn('up:'+k+':'+i,'↑')+btn('remove:'+k+':'+i,'删除')+'</div>'+Object.keys(l.v).filter(v=>v.startsWith(o.k)).map(v=>fieldUI(v,({d:'偏移',r:'半径',a:'角度',s:'缩放',p:'轮廓',f:'羽化'})[v.slice(o.k.length)]||o.type||'位置')).join('')+(k=='masks'?btn('invert:'+i,o.inv?'取消反转':'反转'):'')).join('')+btn('add:'+k,'添加','添加'+n))}
a+=group('场影响',C.layers.filter(f=>f.type=='空间场'&&f!=l).map(f=>btn('field:'+f.id,esc(f.name),esc(f.name),l.fields.includes(f.id)?'on':'')).join('')||'暂无空间场')
}
p.innerHTML=a;p.scrollTop=scroll}
$('props').addEventListener('toggle',e=>{let el=e.target;if(el.tagName=='DETAILS'&&el.isConnected&&e.isTrusted){let id=el.dataset.group;if(el.open==(id=='文字动画器'))closed.add(id);else closed.delete(id)}},true)

let left=300
const pad=n=>String(n).padStart(2,'0'),clock=()=>[0,Math.floor(t/60),Math.floor(t%60),Math.floor(t*C.fps+.0001)%C.fps].map(pad).join(':')
function panels(){
html('top','<svg style="width:31px;height:31px" viewBox="0 0 32 32"><path fill="#b297ff" d="M2 26L13 4h8L10 26ZM14 26l9-18 4 8-5 10Z"/><path fill="#8254f5" d="M24 26l4-8 4 8Z"/></svg><b style="font-size:17px;letter-spacing:2px">熔序</b>'+sep+btn('file','文件 ▾')+btn('create','图层 ▾')+btn('settings','合成','合成')+sep+btn('undo','撤销')+btn('redo','重做')+sp+'<div class=row id=tools>'+Object.keys(icons).slice(0,9).map(n=>btn('tool:'+n,n,'',tool==n?'on':'')).join('')+'</div>'+sp+btn('help','?')+btn('save','保存','保存工程','primary'))
html('project','<div class=bar>'+icon('项目')+'<b>项目</b>'+sp+btn('newcomp','添加')+'</div><div class=pad><canvas id=thumb width=320 height=180 style="width:100%;border-radius:5px"></canvas><div class=row style="margin:9px 0"><b>'+esc(C.name)+'</b>'+sp+'<small>'+C.dur+' s</small></div><small>'+C.w+' × '+C.h+'　 /　'+C.fps+' fps</small></div><div class=bar><small>合成　'+P.comps.length+'</small>'+sp+btn('newcomp','新建合成','＋')+'</div><div class="scroll pad">'+P.comps.map(c=>'<div class="item '+(C==c?'selected':'')+'" data-a="comp:'+c.id+'">'+icon('合成')+'<span class=cut>'+esc(c.name)+'</span>'+sp+(C==c?'●':btn('ref:'+c.id,'添加'))+'</div>').join('')+'</div><div class=bar><small>图层类型</small>'+sp+btn('create','添加')+'</div><div class="scroll pad">'+[...new Set(C.layers.map(o=>o.type))].map(n=>'<div class=item data-a="type:'+n+'"><span style="color:'+colors[kinds.indexOf(n)]+'">'+icon(n)+'</span>'+n+sp+'<small>'+C.layers.filter(o=>o.type==n).length+'</small></div>').join('')+'</div>'+sp+'<div class=bar><small>●　WebGL 2</small>'+sp+'<small>'+C.layers.length+' 个图层</small></div>')
html('viewer','<span class=purple>'+icon('合成')+'</span><b>'+esc(C.name)+'</b>'+sp+'<small id=status></small>'+btn('grid','网格','',grid?'on':'')+btn('guide','显示','',guides?'on':'')+sep+btn('zoomout','−')+btn('fit',zoom==1?'适应':fmt(zoom*100)+'%')+btn('zoomin','＋'))
html('transport',btn('mute','音色',muted?'静音':'',muted?'':'purple')+'<canvas width=58 height=18 id=meter></canvas>'+sp+btn('prevkey','上一关键帧','‹◆')+btn('prev','上一帧')+btn('play',playing?'暂停':'播放','','purple')+btn('next','下一帧')+btn('nextkey','下一关键帧','◆›')+sp+'<small id=frame></small>'+btn('loop','循环工作区','↻',C.loop===false?'':'purple'))
html('tabs',['时间轴','曲线','节点'].map((n,i)=>btn('tab:'+i,n,n,'tab '+(mode==i?'active':''))).join('')+sep+'<span id=time></span>'+sp+(mode==2?btn('add:nodes','添加','节点')+btn('bundle','封装选中节点'):mode==1?btn('speed',speedMode?'速度曲线':'值曲线')+btn('inter','插值 ▾'):btn('create','添加','新建图层')+btn('pre','预合成')+btn('snap','吸附','',snap?'on':'')+btn('inter','插值 ▾')+sep+btn('tz-','−')+'<input id=tz type=range min=1 max=8 step=.2 value='+tz+'>'+btn('tz+','＋')))
}
let speedMode=false,curveData=[],nodeSel=[],link=null
function timeline(){
let el=$('bottom'),y=el.scrollTop,x=el.scrollLeft;left=Math.max(246,el.clientWidth*.214)
if(mode==1){el.innerHTML='<canvas id=graph></canvas>';graph();return}
if(mode==2){nodes();return}
let units=C.dur/tz,step=[.1,.2,.5,1,2,5,10,30,60,120,600].find(v=>v>=units*52/(el.clientWidth-left))||600,wide=(el.clientWidth-left-12)*tz
let h='<div id=tracks style="--left:'+left+'px;--tick:'+100*step/C.dur+'%;width:'+(left+wide)+'px"><div class="track ruler"><div class=name><small>图层名称</small>'+sp+'<small>模式　 /　 开关</small></div><div class=lane id=ruler style="cursor:ew-resize;background-image:repeating-linear-gradient(90deg,#585862 0 1px,transparent 1px 10%);background-position:bottom;background-size:var(--tick) 6px;background-repeat:repeat-x"><div style="height:3px;position:absolute;background:#9d81fa;bottom:0;left:'+100*C.start/C.dur+'%;width:'+100*(C.end-C.start)/C.dur+'%"></div>'
for(let i=0;i<C.dur;i+=step)h+='<span style="left:'+100*i/C.dur+'%">'+fmt(i)+'s</span>'
h+='</div></div>'
C.layers.forEach((l,i)=>{let on=S.includes(l.id),open=opened.has(l.id),rows=Object.keys(l.keys)
h+='<div class=track><div class="name '+(on?'selected':'')+'" data-id="'+l.id+'">'+btn('show:'+l.id,'显示','',l.show?'':'dim')+btn('lock:'+l.id,'锁定','',l.lock?'purple':'dim')+'<small>'+pad(i+1)+'</small>'+btn('open:'+l.id,open?'⌄':'›')+'<span style="color:'+l.color+'">'+icon(l.type)+'</span><span class=cut>'+esc(l.name)+'</span>'+sp+btn('more:'+l.id,'•••')+'</div><div class=lane><div class=clip data-clip="'+l.id+'" style="--c:'+l.color+';left:'+100*l.in/C.dur+'%;width:'+100*(l.out-l.in)/C.dur+'%;'+(on?'outline:1px solid '+l.color:'')+'">'+esc(l.name)+'</div></div></div>'
if(open)for(let k of (compact?rows.slice(0,3):rows)){h+='<div class=track><div class=name data-id="'+l.id+'" data-k="'+k+'" style="padding-left:61px"><span class=purple>◇</span>'+(labels[k]||k)+sp+'<small data-read="'+l.id+':'+k+'"></small></div><div class=lane>'+l.keys[k].map((q,i)=>'<div class="diamond '+(sel.includes(q)?'chosen':'')+'" data-key="'+l.id+':'+k+':'+i+'" title="'+fmt(q.t)+'s" style="left:'+q.t*100/C.dur+'%"></div>').join('')+'</div></div>'}})
el.innerHTML=h+'<div id=head></div></div>';el.scrollTop=y;el.scrollLeft=x}
function graph(){
let l=active(),el=$('graph');if(!el)return
let w=el.width=$('bottom').clientWidth-6,h=el.height=$('bottom').clientHeight-6,x=el.getContext('2d');curveData=[];if(!l)return
let keys=Object.keys(l.keys);if(!l.keys[prop]&&!l.ex[prop])prop=keys[0]||'pos'
let a=l.keys[prop]||[],v=s=>val(l,prop,s),num=s=>{let r=v(s);if(speedMode){let b=v(s+.001);return (Array.isArray(r)?Math.hypot(...r.map((z,i)=>b[i]-z)):b-r)*1000}return Array.isArray(r)?r[0]:Number(r)||0},values=Array.from({length:501},(_,i)=>num(i*C.dur/500)),min=Math.min(...values),max=Math.max(...values),X=s=>80+s*(w-110)/C.dur,Y=v=>h-26-(v-min)*(h-62)/(max-min||1)
x.font='12px Microsoft YaHei';x.fillStyle='#cab5ff';x.fillText(l.name+'   /   '+(labels[prop]||prop)+(Array.isArray(v(0))&&!speedMode?' X':''),10,17)
for(let i=0;i<=4;i++){let y=mix(min,max,i/4);x.fillStyle='#999';x.fillText(fmt(y),10,Y(y));x.fillRect(78,Y(y),w-96,.2)}
x.strokeStyle='#b490ff';x.lineWidth=2;x.beginPath();values.forEach((v,i)=>x.lineTo(X(i*C.dur/500),Y(v)));x.stroke()
a.forEach((q,i)=>{let px=X(q.t),py=Y(num(q.t));for(let sign of [-1,1]){let b=a[i+sign];if(!b)continue;let side=sign>0?'right':'left',handle=q[side]||[.33,0],hx=mix(px,X(b.t),handle[0]),hy=mix(py,Y(num(b.t)),handle[1]);x.beginPath();x.moveTo(px,py);x.lineTo(hx,hy);x.strokeStyle='#9786be';x.stroke();x.fillStyle='#9fb2fd';x.fillRect(hx-3,hy-3,6,6);curveData.push({q,side,hx,hy,px,py,bx:X(b.t),by:Y(num(b.t))})}
x.fillStyle=sel.includes(q)?'#ffc05f':'#fff';x.fillRect(px-5,py-5,10,10);curveData.push({q,hx:px,hy:py,factor:(max-min||1)/(h-62)})})
x.fillStyle='#c5a7ff';x.fillRect(X(t),0,1,h)}
function nodeType(n){return ['标量','向量','颜色','场'].includes(n?.type)?n.type:'几何'}
function ports(n){let p={};if(nodeType(n)=='几何'&&n.type!='几何输入')p.input='几何';if(['圆环分布','波形','变换'].includes(n.type))p.amount='标量';if(n.type=='变换')p.offset='向量';if(n.type=='显示输出')p.tint='颜色';if(n.type=='场变形')p.effect='场';return Object.entries(p)}
function portColor(type){return ({几何:'#b190ff',标量:'#a4b6cd',向量:'#68d4ff',颜色:'#ffb45a',场:'#7ade95'})[type]}
function nodes(){let l=active();if(!l)return html('bottom','<div class=pad>选择图层以编辑节点</div>')
let a=l.nodes,el=$('bottom'),x=el.scrollLeft,y=el.scrollTop
el.innerHTML='<div id=board style="position:relative;min-width:2000px;min-height:800px;background:radial-gradient(#363745 1px,transparent 1px) 0 0/18px 18px"><svg style="position:absolute;width:100%;height:100%">'+a.map(n=>ports(n).map(([key,type],i)=>{let o=a.find(b=>b.id==n[key]);return o?'<path d="M'+(o.x+145)+' '+(o.y+45)+' C'+(o.x+210)+' '+(o.y+45)+' '+(n.x-60)+' '+(n.y+68+i*24)+' '+(n.x+14)+' '+(n.y+68+i*24)+'" fill="none" stroke="'+portColor(type)+'" stroke-width="2"/>':''}).join('')).join('')+'</svg>'+(a.length?'':'<div class=pad>＋ 添加节点，依次点击输出与输入端口连线。右击输入断开，Shift 多选。</div>')+a.map((n,i)=>'<div class=node data-node="'+n.id+'" style="left:'+n.x+'px;top:'+n.y+'px;border-color:'+(nodeSel.includes(n.id)?'#bc9dff':'#525462')+'"><div class=row><b>'+esc(n.type)+'</b>'+sp+btn('cloneNode:'+i,'⧉')+btn('remove:nodes:'+i,'×')+'</div><div class=row>'+'<small style="color:'+portColor(nodeType(n))+'">'+nodeType(n)+(n.group?' · 组 '+n.group:'')+'</small>'+sp+'<button class=port style="background:'+portColor(nodeType(n))+';outline:'+(link==n.id?'2px solid white':'none')+'" title="输出" data-a="output:'+i+'"></button></div>'+ports(n).map(([k,type])=>'<div class=row style="height:18px"><button title="输入 '+type+'" data-a="input:'+i+':'+k+'" class=port style="background:'+portColor(type)+'"></button><small>'+type+'　'+esc(a.find(o=>o.id==n[k])?.type||'本层')+'</small></div>').join('')+(['几何输入','场'].includes(n.type)?'<select data-src="'+i+'"><option value="">本层</option>'+C.layers.filter(o=>o!=l).map(o=>'<option value="'+o.id+'" '+(n.src==o.id?'selected':'')+'>'+esc(o.name)+'</option>').join('')+'</select>':Object.keys(l.v).filter(k=>k.startsWith(n.k)).map(k=>fieldUI(k,k==n.k?'参数':'偏移')).join(''))+'</div>').join('')+'</div>';el.scrollLeft=x;el.scrollTop=y}

let handles=[],ratio=1
function project(v,l,s=t){let u=v.clone().applyMatrix4(world(l,s));if(l.three&&lastCamera&&!['摄像机','灯光'].includes(l.type)){u.y*=-1;u.project(lastCamera);return [(u.x+1)*C.w/2,(1-u.y)*C.h/2]}return [u.x,u.y]}
function local(x,y,l,z=0){let inv=world(l).invert();if(!l.three||!lastCamera||['摄像机','灯光'].includes(l.type))return vec(x,y,z).applyMatrix4(inv)
let ray=new T.Raycaster();ray.setFromCamera({x:2*x/C.w-1,y:1-2*y/C.h},lastCamera);let a=ray.ray.origin.clone(),b=ray.ray.at(1,vec());a.y*=-1;b.y*=-1;a.applyMatrix4(inv);b.applyMatrix4(inv);return a.lerp(b,(z-a.z)/(b.z-a.z))}
function overlay(){let x=$('hud').getContext('2d');x.clearRect(0,0,C.w,C.h);handles=[]
let r=4/ratio;x.lineWidth=1.15/ratio;x.strokeStyle='#ffffff25'
if(grid)for(let i=0;i<Math.max(C.w,C.h);i+=50){x.beginPath();x.moveTo(i,0);x.lineTo(i,C.h);x.moveTo(0,i);x.lineTo(C.w,i);x.stroke()}
if(!guides||playing||exporting)return
for(let id of S){let l=find(id);if(!l)continue;let p=v=>project(vec(...v),l),line=(a,b)=>{x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()},dot=(a,kind,data)=>{x.fillStyle='#191626';x.fillRect(a[0]-r,a[1]-r,r*2,r*2);x.strokeRect(a[0]-r,a[1]-r,r*2,r*2);handles.push({a,kind,data,l})}
x.strokeStyle='#be9fff';let a=outline(l,t,C).flat(),w=val(l,'size'),min=[0,1].map(i=>a.length?Math.min(...a.map(q=>q[i])):-w[i]/2),max=[0,1].map(i=>a.length?Math.max(...a.map(q=>q[i])):w[i]/2),corners=[min,[max[0],min[1]],max,[min[0],max[1]]].map(p)
corners.forEach((v,i)=>{line(v,corners[(i+1)%4]);dot(v,'缩放')});let center=p(val(l,'anchor'));dot(center,'锚点')
if(l.type=='空间场'){x.beginPath();x.arc(...center,Math.abs(val(l,'range')),0,7);x.stroke()}
if(l.type=='摄像机'||l.type=='灯光'){let target=val(l,'target');x.strokeStyle='#ffd28d';let origin=val(l,'pos');center=origin.slice(0,2);line(center,target);dot(target.slice(0,2),'target');dot(center,'移动');x.fillStyle='#ffcd77';x.font='22px sans-serif';x.fillText(l.name,...center)}
if(l.three)for(let i=0;i<3;i++){let dest=val(l,'anchor').slice();dest[i]+=110;x.strokeStyle=['#ff5e64','#53ef86','#599cff'][i];line(center,p(dest))}
x.strokeStyle='#ffc36c';for(let pin of l.pins)dot(p(val(l,pin.k)),'pin',pin)
let k=editing&&l.v[editing]?editing:'path';if(l.v[k]&&Array.isArray(l.v[k]))val(l,k).forEach((q,i)=>{if(!Array.isArray(q))return;dot(p(q.slice(0,2)),'point',[k,i]);for(let j of [2,4])if(q[j]||q[j+1]){let v=p([q[0]+q[j],q[1]+q[j+1]]);line(p(q.slice(0,2)),v);dot(v,'tangent',[k,i,j])}})
let A=l.keys.pos;if(A?.length){x.strokeStyle='#67d9ff';let prev;for(let i=0;i<=120;i++){let s=mix(A[0].t,A.at(-1).t,i/120),v=project(vec(...val(l,'anchor',s)),l,s);if(prev)line(prev,v);prev=v}
for(let q of A){let v=project(vec(...val(l,'anchor',q.t)),l,q.t);dot(v,'motion',q);for(let k of ['out','in'])if(q[k]){let offset=vec(...q[k]).transformDirection(new T.Matrix4());let linear=world(l,q.t,true).invert();if(l.parent)linear.multiply(world(find(l.parent),q.t));let h=project(vec(...val(l,'anchor',q.t)).add(offset.multiplyScalar(vec(...q[k]).length()).applyMatrix3(new T.Matrix3().setFromMatrix4(linear))),l,q.t);line(v,h);dot(h,'spatial',[q,k,v])}}}
}}
const gl=$('stage').getContext('webgl2',{preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:false}),program=gl.createProgram()
for(let [type,source] of [[gl.VERTEX_SHADER,'#version 300 es\nout vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0,1);}'],[gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;in vec2 uv;uniform sampler2D pic;out vec4 color;void main(){color=texture(pic,uv);}']]){let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);gl.attachShader(program,sh)}
gl.linkProgram(program);gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
function draw(){
err='';lastCamera=null;hits=[]
let view=$('view');ratio=Math.min((view.clientWidth-30)/C.w,(view.clientHeight-24)/C.h)*zoom
for(let el of [$('stage'),$('hud')]){if(el.width!=C.w||el.height!=C.h){el.width=C.w;el.height=C.h}el.style.width=C.w*ratio+'px';el.style.height=C.h*ratio+'px'}
let result=render(C,t)
gl.viewport(0,0,C.w,C.h);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,result.canvas);gl.drawArrays(gl.TRIANGLES,0,3)
$('thumb').getContext('2d').drawImage(result.canvas,0,0,320,180);overlay()
$('time').textContent=clock();$('frame').textContent=pad(Math.round(t*C.fps))+' / '+C.dur*C.fps+' F'
if($('head'))$('head').style.left=left+($('tracks').clientWidth-left)*t/C.dur+'px'
for(let el of document.querySelectorAll('[data-read]')){let [id,k]=el.dataset.read.split(':'),v=val(find(id),k);el.textContent=Array.isArray(v)?v.map(fmt).join('  ').slice(0,24):fmt(v)}
let l=active();if(l)for(let el of document.querySelectorAll('[data-v]'))if(el!=document.activeElement){let v=val(l,el.dataset.v);el.value=Array.isArray(v)?fmt(v[+el.dataset.i]):fmt(v)}
$('status').textContent=err||'活动摄像机　·　'+Math.round(ratio*100)+'%'
if(mode==1)graph()
let meter=$('meter').getContext('2d');meter.clearRect(0,0,58,18);let energy=0
for(let l of C.layers.filter(l=>l.type=='音色')){let gain=visible(l,t)?val(l,'gain'):0;energy+=gain;if(playing&&audio&&!muted){let a=voices.get(l.id);if(!a){let osc=audio.createOscillator(),amp=audio.createGain();osc.connect(amp).connect(audio.destination);amp.gain.value=0;osc.start();a={osc,amp};voices.set(l.id,a)}a.osc.type=l.wave;a.osc.frequency.value=val(l,'frequency');a.amp.gain.setTargetAtTime(gain,audio.currentTime,.01)}}
for(let i=0;i<14;i++){meter.fillStyle=i<energy*85?'#74d6ad':'#414250';meter.fillRect(4*i,8-i*.32,2,4+i*.64)}}
function refresh(){panels();properties();timeline();draw();let l=active();if(l?.lock&&!settings)for(let el of $('props').querySelectorAll('input,button,select,textarea'))el.disabled=true}
let audio,voices=new Map(),startTime
function stop(){playing=false;for(let a of voices.values())a.osc.stop();voices.clear();let b=document.querySelector('[data-a=play]');if(b)b.innerHTML=icon('播放')}
function play(){if(exporting)return;if(playing){stop();draw();return}
if(!muted){audio??=new AudioContext();audio.resume()}playing=true;if(t>=C.end||t<C.start)t=C.start;startTime=performance.now()-t*1000;panels();tick()}
function tick(){if(!playing||exporting)return;t=(performance.now()-startTime)/1000;if(t>C.end){if(C.loop===false){t=C.end;stop()}else{t=C.start;startTime=performance.now()-t*1000}}draw();if(playing)requestAnimationFrame(tick)}
function seek(v){stop();t=clamp(v,0,C.dur);draw()}
let fps=60,backup
window.videoExport={runs:['demo'],async begin(run,opt){stop();if(!exporting)backup=snapshot();exporting=true;fps=opt.fps;cache.clear();demo();compact=true;settings=false;mode=0;zoom=tz=1;grid=guides=false;sel=[];refresh();return {frames:15*fps}},async frame(i){t=i/fps;draw();gl.finish()},end(){exporting=false;if(backup){let id;[P,id,S,t]=JSON.parse(backup);C=comp(id);opened=new Set(S);backup=null;cache.clear();refresh()}}}
window.onresize=refresh

let clipboard=[],compact=true;demo();refresh()
function objects(){return C.layers.flatMap(l=>Object.entries(l.keys).flatMap(([k,a])=>a.map(q=>({l,k,q}))))}
function remove(){save();if(sel.length){for(let {l,k,q} of objects())if(sel.includes(q)){l.keys[k]=l.keys[k].filter(o=>o!=q);if(!l.keys[k].length){delete l.keys[k];l.v[k]=q.v}}sel=[]}else{for(let l of C.layers)if(S.includes(l.parent))parent(l,'');C.layers=C.layers.filter(l=>l.lock||!S.includes(l.id));S=[]}refresh()}
function interpolate(v){save();let [dir,m]=v.split('/');for(let q of sel){if(dir!='离开'){q.a=m;delete q.left}if(dir!='进入'){q.b=m;delete q.right}}refresh()}
function addOp(k,type,ref){save();let l=active(),id='v'+uid(),a={type,k:id,id:ref}
if(k=='ops'){l.v[id]=type=='重复器'?3:type=='修剪路径'?50:1;if(type=='重复器')l.v[id+'d']=[100,0];if(type=='修剪路径'&&!l.v.line)l.v.line=4}
if(k=='fx')l.v[id]=type=='色相'?90:['亮度','饱和度'].includes(type)?150:12
if(k=='masks'){l.v[id]=[230,180];l.v[id+'f']=0;if(type=='自由路径'){l.v[id+'p']=[[-100,100],[0,-100],[100,100]];editing=id+'p';guides=true}}
if(k=='nodes'){let i=l.nodes.length;a.id=uid();a.x=24+200*i;a.y=32;if(ports(a).length)a.input=l.nodes.filter(o=>nodeType(o)=='几何'&&o.type!='显示输出').at(-1)?.id;if(type=='标量')l.v[id]=5;if(type=='向量')l.v[id]=[30,20];if(type=='颜色')l.v[id]='#ff7722';if(type=='圆环分布'){l.v[id]=6;l.v[id+'r']=240}if(type=='波形')l.v[id]=30;if(type=='变换'){l.v[id]=60;l.v[id+'d']=[100,0]}mode=2}
l[k].push(a);refresh();if(k=='nodes')$('bottom').scrollLeft=Math.max(0,a.x+200-$('bottom').clientWidth)}
function action(str,e={}){
let [a,b,d,f]=str.split(':'),l=active();$('popup').hidden=true
let options=(prefix,arr)=>menu(e,arr.map(n=>[prefix+':'+n,n]))
switch(a){
case 'file':return menu(e,[['new','新建空工程'],['demo','载入锻字示例'],['load','打开工程'],['save','保存工程'],['newcomp','新建合成']])
case 'new':save();C=composition();P={name:'未命名',comps:[C]};S=[];sel=[];t=mode=0;settings=true;break
case 'demo':save();demo();compact=true;sel=[];settings=guides=false;mode=0;break
case 'load':return $('file').click()
case 'save':{let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([snapshot()],{type:'application/json'}));link.download=P.name+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return}
case 'help':return alert('熔序 · 操作指南\n\n空格 播放　J / K 跳关键帧　← → 逐帧\nV 选择　Y 锚点　G 路径　双击结束路径\n双击图层名称改名，右击显示操作。\n单击属性左侧菱形开启动画，修改数值自动打帧。点击属性名查看曲线。Shift 多选，Alt 拖动拉伸时间。\n运动路径点双击添加空间手柄，双击控制点清除。\nCtrl + D 复制　Ctrl + Shift + C 预合成\nCtrl + Z / Ctrl + Y 撤销与重做')
case 'settings':settings=!settings;break
case 'newcomp':save();C=composition('合成 '+(P.comps.length+1));P.comps.push(C);t=mode=0;S=[];sel=[];settings=true;break
case 'comp':C=comp(b);S=[];t=0;sel=[];settings=false;break
case 'ref':save();create('预合成').ref=b;settings=false;break
case 'create':return options('make',kinds)
case 'make':save();create(b);settings=false;break
case 'convert':{let a=outline(l,t,C);if(!a.length)return;save();let n=create('路径');n.name=l.name+' · 路径';n.closed=true;n.contours=[];a.forEach((p,i)=>{let k=i?'c'+uid():'path';if(i)n.contours.push(k);n.v[k]=p.map(q=>[q[0],q[1],0,0,0,0])});for(let k of ['fill','pos','rotation','scale','stroke','line','anchor','depth','bevel','rx','ry'])n.v[k]=copy(val(l,k));n.parent=l.parent;n.three=l.three;l.show=false;tool='选择';editing='path';break}
case 'contour':{save();editing='c'+uid();(l.contours??=[]).push(editing);l.v[editing]=[[-46,-46],[-46,46],[46,46],[46,-46]];if(area(l.v.path)<0)l.v[editing].reverse();guides=true;break}
case 'tool':tool=b;guides=true;editing='';if(b=='文字'){save();create('文字');settings=false;tool='选择'}break
case 'type':return select(C.layers.find(o=>o.type==b).id)
case 'undo':return restore(past,future)
case 'redo':return restore(future,past)
case 'play':return play()
case 'mute':muted=!muted;if(muted)stop();break
case 'loop':C.loop=C.loop===false;break
case 'prev':case 'next':return seek((Math.round(t*C.fps)+(a=='next'?1:-1))/C.fps)
case 'prevkey':case 'nextkey':{let times=objects().filter(({l})=>!S.length||S.includes(l.id)).map(o=>o.q.t);return seek(a=='prevkey'?Math.max(0,...times.filter(s=>s<t-.0001)):Math.min(C.dur,...times.filter(s=>s>t+.0001)))}
case 'grid':grid=!grid;break
case 'guide':guides=!guides;break
case 'zoomout':zoom/=1.2;break
case 'zoomin':zoom*=1.2;break
case 'fit':zoom=1;break
case 'snap':snap=!snap;break
case 'tz+':tz=clamp(tz+1,1,8);break
case 'tz-':tz=clamp(tz-1,1,8);break
case 'tab':mode=+b;break
case 'pre':return precompose()
case 'speed':speedMode=!speedMode;break
case 'show':case 'lock':save();find(b)[a]=!find(b)[a];break
case 'open':compact=false;if(opened.has(b))opened.delete(b);else opened.add(b);break
case 'more':if(b&&!S.includes(b)){S=[b];sel=[];settings=false;refresh()}return menu(e,[['rename','重命名'],['duplicate','复制图层'],['raise','上移'],['lower','下移'],['pre','预合成'],['delete','删除']])
case 'rename':{let name=prompt('图层名称',l.name);if(name){save();l.name=name}break}
case 'duplicate':save();S=S.map(findId=>{let old=find(findId),n=copy(old);n.name+=' 副本';n.id=uid();C.layers.splice(C.layers.indexOf(old),0,n);return n.id});break
case 'raise':case 'lower':save();{let i=C.layers.indexOf(l);C.layers.splice(i,1);C.layers.splice(Math.max(0,i+(a=='raise'?-1:1)),0,l)}break
case 'delete':return remove()
case 'anim':{let current=copy(val(l,b));save();prop=b;compact=false;opened.add(l.id);if(l.keys[b]?.some(q=>Math.abs(q.t-t)<.0001)){l.keys[b]=l.keys[b].filter(q=>Math.abs(q.t-t)>.0001);if(!l.keys[b].length){l.v[b]=current;delete l.keys[b]}}else{let v=copy(val(l,b));l.keys[b]??=[];put(l,b,v)}break}
case 'prop':prop=b;mode=1;break
case 'expr':save();if(l.ex[b]!=null)delete l.ex[b];else l.ex[b]='value';prop=b;break
case 'edit':editing=b;tool='选择';guides=true;break
case 'inter':return options('interp',['双向/线性','双向/贝塞尔','双向/定格','进入/贝塞尔','离开/贝塞尔','进入/线性','离开/线性'])
case 'interp':return interpolate(b)
case 'field':save();if(l.fields.includes(b))l.fields=l.fields.filter(i=>i!=b);else l.fields.push(b);break
case 'emitter':if(!b)return menu(e,C.layers.filter(o=>o!=l).map(o=>['emitter:'+o.id,esc(o.name)]));save();(l.emitters??=[]).push({id:uid(),source:b,surface:l.surface,seed:l.emitters.length+1});break
case 'add':if(!l)return toast('请先选择图层');if(b=='pins'){tool='图钉';guides=true;toast('在画布上点击放置图钉');break}
return options('op:'+b,({ops:['修剪路径','重复器','并集','差集','交集'],fx:['高斯模糊','发光','投影','色相','饱和度','亮度'],masks:['矩形','椭圆','自由路径'],nodes:['几何输入','圆环分布','变换','波形','场变形','显示输出','标量','向量','颜色','场']})[b])
case 'op':if(['并集','差集','交集'].includes(d)&&!f)return menu(e,C.layers.filter(o=>o!=l).map(o=>[str+':'+o.id,esc(o.name)]));return addOp(b,d,f)
case 'remove':case 'up':save();{let arr=l[b],item=arr.splice(+d,1)[0];if(a=='up')arr.splice(Math.max(0,+d-1),0,item)}break
case 'invert':save();l.masks[b].inv=!l.masks[b].inv;break
case 'output':link=l.nodes[b].id;return nodes()
case 'input':if(link!=l.nodes[b].id){let type=ports(l.nodes[b]).find(p=>p[0]==d)?.[1];if(link&&nodeType(l.nodes.find(n=>n.id==link))!=type)return toast('需要'+type+'端口');save();l.nodes[b][d]=link;link=null}break
case 'cloneNode':{save();let n=copy(l.nodes[b]),k='v'+uid();for(let v of Object.keys(l.v))if(v.startsWith(n.k))l.v[v.replace(n.k,k)]=copy(l.v[v]);n.k=k;n.id=uid();n.y+=132;l.nodes.push(n);break}
case 'bundle':save();{let group=uid().slice(0,3);for(let n of l.nodes)if(nodeSel.includes(n.id))n.group=group}break
}
refresh()}
document.addEventListener('click',e=>{let btn=e.target.closest('[data-a]');if(btn)action(btn.dataset.a,e);else $('popup').hidden=true})
$('file').onchange=async e=>{try{let data=JSON.parse(await e.target.files[0].text());if(!data[0].comps)throw Error();save();let id;[P,id,S,t]=data;C=comp(id);mode=0;sel=[];settings=false;refresh()}catch{toast('无法读取工程')}e.target.value=''}
document.addEventListener('change',e=>{let el=e.target,d=el.dataset,l=active(),v=el.type=='number'?+el.value:el.type=='checkbox'?el.checked:el.value;if(el.id=='tz'){tz=+v;timeline();draw();return}
if(!('v'in d||'set'in d||'ex'in d||'src'in d))return
save();if(d.v){let old=copy(base(l,d.v,t));if(Array.isArray(old)){old[+d.i]=v;v=old}put(l,d.v,v);prop=d.v}
if(d.set){if(d.set=='parent')parent(l,v);else if('comp'in d){if(d.set=='dur')C.end=Math.max(.1,v);C[d.set]=v;C.dur=Math.max(.1,C.dur);C.fps=clamp(C.fps,1,240);C.w=clamp(C.w,16,4096);C.h=clamp(C.h,16,4096);t=Math.min(t,C.dur)}else l[d.set]=v}
if(d.ex)l.ex[d.ex]=v;if(d.src)l.nodes[d.src].src=v
if(d.v&&mode==0){timeline();draw()}else refresh()})
document.onkeydown=e=>{if(e.target.matches('input,textarea,select')){if(e.key=='Enter'&&(e.ctrlKey||e.target.tagName=='INPUT'))e.target.blur();return}if(exporting)return
let k=e.key.toLowerCase(),cmd=e.ctrlKey||e.metaKey
if(cmd&&k=='c'&&!e.shiftKey){clipboard=copy(objects().filter(o=>sel.includes(o.q)).map(({l,k,q})=>({id:l.id,k,q})));return}
if(cmd&&k=='v'&&clipboard.length){save();sel=[];let time=Math.min(...clipboard.map(o=>o.q.t));for(let item of clipboard){let l=find(item.id),q=copy(item.q);if(!l)continue;q.t+=t-time;l.keys[item.k]??=[];put(l,item.k,q.v,q.t);let target=l.keys[item.k].find(o=>o.t==q.t);Object.assign(target,q);sel.push(target)}refresh();return}
let a=cmd?({z:e.shiftKey?'redo':'undo',y:'redo',d:'duplicate',s:'save',c:e.shiftKey?'pre':''})[k]:({' ':'play',f9:'interp:双向/贝塞尔',delete:'delete',backspace:'delete',arrowleft:'prev',arrowright:'next',j:'prevkey',k:'nextkey',v:'tool:选择',g:'tool:路径',y:'tool:锚点',escape:'tool:选择'})[k]
if(a){e.preventDefault();action(a)}}

function drag(e,move,end=refresh){let x=e.clientX,y=e.clientY;window.onpointermove=ev=>{if(ev.buttons)move(ev,ev.clientX-x,ev.clientY-y)};window.onpointerup=()=>{window.onpointermove=window.onpointerup=null;end()}}
function keyAt(el){let [id,k,i]=el.dataset.key.split(':');return find(id).keys[k][i]}
function timeSnap(s){return clamp(snap?Math.round(s*C.fps)/C.fps:s,0,C.dur)}
$('bottom').onpointerdown=e=>{
if(e.target.closest('button,input,select,textarea')||e.button)return
let el=e.target,l=active(),z=el.closest('.name'),r=$('ruler')?.getBoundingClientRect(),factor=C.dur/r?.width
if(z?.dataset.id){settings=false;editing='';let id=z.dataset.id;S=e.shiftKey?[id,...S.filter(i=>i!=id)]:[id];prop=z.dataset.k||'pos';sel=[];guides=true;refresh();return}
let node=el.closest('.node')
if(node){let n=l.nodes.find(n=>n.id==node.dataset.node);nodeSel=e.shiftKey?[...nodeSel,n.id]:[n.id];let a=l.nodes.filter(o=>nodeSel.includes(o.id)||n.group&&n.group==o.group).map(o=>[o,o.x,o.y]);save();nodes();return drag(e,(_,dx,dy)=>{a.forEach(([o,x,y])=>{o.x=Math.max(0,x+dx);o.y=Math.max(0,y+dy)});nodes()})}
if(el.id=='graph'){
let rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,h=curveData.find(o=>Math.hypot(o.hx-x,o.hy-y)<8);if(!h)return seek((x-80)*C.dur/(rect.width-110))
let {q,side}=h,value=copy(q.v),time=q.t;sel=[q];save();return drag(e,(ev,dx,dy)=>{if(side){q[side]=[clamp((x+dx-h.px)/(h.bx-h.px),.01,.99),clamp((y+dy-h.py)/(h.by-h.py||-100),-3,3)];q[side=='left'?'a':'b']='贝塞尔'}else{q.t=timeSnap(time+dx*C.dur/(rect.width-110));if(!speedMode){if(Array.isArray(value))q.v[0]=value[0]-dy*h.factor;else if(typeof value=='number')q.v=value-dy*h.factor}l.keys[prop].sort((a,b)=>a.t-b.t)}cache.clear();draw()})}
if(!r)return
if(el.closest('#ruler')){let scrub=ev=>seek(timeSnap((ev.clientX-r.left)*factor));scrub(e);return drag(e,scrub)}
if(el.dataset.key){if(find(el.dataset.key.split(':')[0]).lock)return;let q=keyAt(el),[id,k]=el.dataset.key.split(':');S=[id];prop=k;if(!sel.includes(q))sel=e.shiftKey?[...sel,q]:[q];let start=sel.map(q=>q.t),min=Math.min(...start),max=Math.max(...start);save();timeline();draw()
return drag(e,(ev,dx)=>{sel.forEach((p,i)=>p.t=timeSnap(start[i]+dx*factor*(e.altKey&&max>min?(start[i]-min)/(max-min):1)));for(let o of C.layers)for(let a of Object.values(o.keys))a.sort((a,b)=>a.t-b.t);cache.clear();timeline();draw()})}
if(el.dataset.clip){let l=find(el.dataset.clip);if(l.lock)return;let rect=el.getBoundingClientRect(),a=l.in,b=l.out,keys=objects().filter(o=>o.l==l).map(o=>[o.q,o.q.t]);save();S=[l.id];settings=false;sel=[];return drag(e,(ev,dx)=>{if(e.clientX-rect.left<9)l.in=Math.min(b,timeSnap(a+dx*factor));else if(rect.right-e.clientX<9)l.out=Math.max(a,timeSnap(b+dx*factor));else{let d=clamp(timeSnap(a+dx*factor)-a,-a,C.dur-b);l.in=a+d;l.out=b+d;keys.forEach(([q,s])=>q.t=s+d)}cache.clear();timeline();draw()})}
if(el.closest('.lane')){let box=document.createElement('div');document.body.append(box);sel=[];drag(e,(ev,dx,dy)=>{let x=Math.min(e.clientX,ev.clientX),y=Math.min(e.clientY,ev.clientY);box.style.cssText='position:fixed;pointer-events:none;z-index:20;background:#9977ff33;border:1px solid #ba9fff;left:'+x+'px;top:'+y+'px;width:'+Math.abs(dx)+'px;height:'+Math.abs(dy)+'px';sel=[...document.querySelectorAll('.diamond')].filter(o=>{let r=o.getBoundingClientRect();return r.x>=x&&r.x<=x+Math.abs(dx)&&r.y>=y&&r.y<=y+Math.abs(dy)}).map(keyAt);timeline();draw()},()=>{box.remove();if(!sel.length)seek(timeSnap((e.clientX-r.left)*factor));refresh()})}}
$('bottom').oncontextmenu=e=>{e.preventDefault();let id=e.target.closest('.name')?.dataset.id;if(id)action('more:'+id,e);else if(e.target.closest('[data-a^="input:"]')){link=null;action(e.target.closest('button').dataset.a,e)}else if(e.target.dataset.key){sel=[keyAt(e.target)];action('inter',e)}}
$('bottom').ondblclick=e=>{if(e.target.closest('.name')?.dataset.id)action('rename')}
const xy=e=>{let r=$('hud').getBoundingClientRect();return [(e.clientX-r.left)*C.w/r.width,(e.clientY-r.top)*C.h/r.height]},near=([x,y])=>handles.slice().reverse().find(h=>Math.hypot(h.a[0]-x,h.a[1]-y)<9/ratio)
function pick(x,y){
let hit;if(lastCamera){let ray=new T.Raycaster();ray.setFromCamera({x:2*x/C.w-1,y:1-2*y/C.h},lastCamera);hit=ray.intersectObjects(hits).map(h=>find(h.object.userData.id)).find(l=>l&&!l.lock)}
for(let l of C.layers){if(!visible(l,t)||l.lock||['灯光','摄像机','音色','调整','空间场'].includes(l.type))continue;if(l.three){if(hit)return hit;continue}
let v=local(x,y,l),ctx=can(1,1);paint(ctx,outline(l,t,C),l,t,C);if(ctx.isPointInPath(v.x,v.y)||ctx.isPointInStroke(v.x,v.y))return l}}
$('hud').onpointerdown=e=>{
if(e.button||exporting)return;stop();settings=false
let [x,y]=xy(e),l=active(),h=near([x,y])
if(['矩形','椭圆'].includes(tool)){save();let n=create(tool);n.v.pos=[x,y,0];tool='选择';return drag(e,ev=>{let [a,b]=xy(ev);n.v.pos=[(x+a)/2,(y+b)/2,0];n.v.size=[Math.abs(x-a),Math.abs(y-b)];refresh()})}
if(tool=='路径'){if(e.detail>1){tool='选择';refresh();return}save();if(l?.type!='路径'||l.closed)l=create('路径');let p=copy(val(l,'path')),q=local(x,y,l).toArray().slice(0,2);if(p.length>2&&Math.hypot(q[0]-p[0][0],q[1]-p[0][1])<10/ratio){l.closed=true;tool='选择';refresh();return}
p.push(q);put(l,'path',p);draw();return drag(e,ev=>{let v=local(...xy(ev),l);q[4]=v.x-q[0];q[5]=v.y-q[1];q[2]=-q[4];q[3]=-q[5];draw()})}
if(l&&tool=='图钉'&&h?.kind!='pin'){save();let k='p'+uid(),p=local(x,y,l).toArray().slice(0,2);l.pins.push({k,p});Object.assign(l.v,{[k]:p,[k+'r']:160,[k+'a']:0,[k+'s']:100});tool='选择';guides=true;refresh();return}
if(h)l=h.l;else if(tool=='选择'||!l){l=pick(x,y);if(!l)return select(null);if(!S.includes(l.id)||e.shiftKey)select(l.id,e.shiftKey)}
if(l.lock)return
save();let kind=h?.kind||tool,data=h?.data,pos=val(l,'pos'),scale=val(l,'scale'),rot=val(l,'rotation'),anchor=val(l,'anchor'),m=world(l),pinv=l.parent?world(find(l.parent)).invert():new T.Matrix4(),center=project(vec(...anchor),l),angle=(a,b)=>Math.atan2(b-center[1],a-center[0]),distance=(a,b)=>Math.hypot(a-center[0],b-center[1]),initial=local(x,y,l),old=kind=='motion'?data.v.slice():null
guides=true;overlay()
drag(e,ev=>{cache.clear();let [a,b]=xy(ev),v=local(a,b,l),diff=v.clone().applyMatrix4(world(l)).applyMatrix4(pinv).sub(local(x,y,l).applyMatrix4(world(l)).applyMatrix4(pinv))
if(kind=='target')put(l,'target',[a,b,val(l,'target')[2]])
else if(kind=='移动'&&['摄像机','灯光'].includes(l.type))put(l,'pos',[pos[0]+a-x,pos[1]+b-y,pos[2]])
else if(kind=='pin')put(l,data.k,[v.x,v.y])
else if(kind=='point'||kind=='tangent'){let [k,i,j]=data,p=copy(val(l,k)),q=p[i];if(!j&&!ev.altKey){q[0]=v.x;q[1]=v.y}else{j=j||4;q[j]=v.x-q[0];q[j+1]=v.y-q[1];if(ev.altKey){q[6-j]=-q[j];q[7-j]=-q[j+1]}}put(l,k,p)}
else if(kind=='motion'){let inverse=l.parent?world(find(l.parent),data.t).invert():new T.Matrix4();data.v=vec(...old).add(l.three?diff:vec(a-x,b-y,0).applyMatrix3(new T.Matrix3().setFromMatrix4(inverse))).toArray()}
else if(kind=='spatial'){let [q,k,p]=data;q[k]=vec(a-p[0],b-p[1],0).applyMatrix3(new T.Matrix3().setFromMatrix4(l.parent?world(find(l.parent),q.t).invert():new T.Matrix4())).toArray()}
else if(kind=='锚点'){put(l,'anchor',v.toArray());put(l,'pos',v.clone().applyMatrix4(m).applyMatrix4(pinv).toArray())}
else if(kind=='旋转')put(l,'rotation',rot+(angle(a,b)-angle(x,y))/D)
else if(kind=='缩放')put(l,'scale',scale.map((n,i)=>i==2?n:n*distance(a,b)/(distance(x,y)||1)))
else put(l,'pos',vec(...pos).add(diff).toArray());draw()})}
$('hud').ondblclick=e=>{if(tool=='路径'){tool='选择';refresh();return}let h=near(xy(e));if(h?.kind=='motion'){save();h.data.in=[-70,0,0];h.data.out=[70,0,0];draw()}if(h?.kind=='spatial'){save();delete h.data[0][h.data[1]];draw()}}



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
