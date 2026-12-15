const fs=require('fs');let s=fs.readFileSync('studio.js','utf8').replaceAll('\r','');function rep(a,b){if(!s.includes(a))throw Error(a);s=s.replaceAll(a,b)};function block(a,b,v){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error(a);s=s.slice(0,i)+v+s.slice(j)};(()=>{
rep("function simulate(l,s,c){",`function emitterParts(l,s,c){let parts=simulate(l,s,c);if(!l.emitters?.length)return parts;return parts.concat(...l.emitters.map(e=>simulate({...l,id:e.id,source:e.source,surface:e.surface,v:{...l.v,seed:l.v.seed+e.seed}},s,c)))}
function simulate(l,s,c){`)
rep("for(let p of simulate(l,s,c))","for(let p of emitterParts(l,s,c))")
rep("if(l.surface=='局部')points=",`let edge=null
if(l.surface=='曲线'&&src){let sum=0;edge=[];for(let path of outline(src,u,c)){let pts=path.map(q=>vec(...q).applyMatrix4(surface.matrix));if(src.closed)pts.push(pts[0]);for(let i=1;i<pts.length;i++){let A=pts[i-1],B=pts[i],length=A.distanceTo(B);if(length)edge.push({A,B,length,end:sum+=length})}}}
if(l.surface=='局部')points=`)
rep("if(l.surface=='曲线'&&points.length)r.lerp(points[(j+1)%points.length],random())",`if(edge?.length){let d=random()*edge.at(-1).end,e=edge.find(e=>e.end>=d);r=e.A.clone().lerp(e.B,1-(e.end-d)/e.length)}`)
rep("setting('surface','取样',['表面','曲线','局部'])+F(",`setting('surface','取样',['表面','曲线','局部'])+(l.emitters||[]).map((o,i)=>'<div class=row>'+esc(find(o.source)?.name||'点')+' · '+o.surface+sp+btn('remove:emitters:'+i,'删除')+'</div>').join('')+btn('emitter','添加','附加发射器')+F(`)
rep("case 'add':if(!l)",`case 'emitter':if(!b)return menu(e,C.layers.filter(o=>o!=l).map(o=>['emitter:'+o.id,esc(o.name)]));save();(l.emitters??=[]).push({id:uid(),source:b,surface:l.surface,seed:l.emitters.length+1});break
case 'add':if(!l)`)
rep("function render(c,s,chain=[],sampling=false){", "function render(c,s,chain=[],sampling=false){")
rep("let A=l.keys.pos;if(A?.length)","let A=l.keys.pos;if(A?.length)")
rep("if(l.type=='摄像机'||l.type=='灯光'){let target","if(l.type=='摄像机'||l.type=='灯光'){let target")
rep("if(el.dataset.key){let q=keyAt(el)","if(el.dataset.key){if(find(el.dataset.key.split(':')[0]).lock)return;let q=keyAt(el)")
rep("let w=el.width=$('bottom').clientWidth-6","let w=el.width=$('bottom').clientWidth-6")
rep("document.addEventListener('change',e=>{let el=e.target","document.addEventListener('change',e=>{let el=e.target")
rep("if(d.ex)l.ex[d.ex]=v;if(d.src)l.nodes[d.src].src=v\nrefresh()",`if(d.ex)l.ex[d.ex]=v;if(d.src)l.nodes[d.src].src=v
if(d.v&&mode==0){timeline();draw()}else refresh()`)
rep("e.target.matches('input,textarea,select')||exporting","e.target.matches('input,textarea,select')||exporting")
rep("if(e.target.matches('input,textarea,select')||exporting)return","if(e.target.matches('input,textarea,select')){if(e.key=='Enter'&&(e.ctrlKey||e.target.tagName=='INPUT'))e.target.blur();return}if(exporting)return")
rep("if(!l||seen.includes(l))return [];","if(!l||seen.includes(l))return [];")
rep("if(!A?.length)return l.v[k];","if(!A?.length)return l.v[k];")
rep("if(prop","if(prop")
})();fs.writeFileSync('studio.js',s)
