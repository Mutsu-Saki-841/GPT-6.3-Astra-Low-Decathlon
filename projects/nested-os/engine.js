function wm(s,m){
 if(!m)return
 // 可修改命中映射与焦点策略
 let {cmd:k,arg:a,wid}=m
 const hit=target=>s.ws.find(item=>item.id===target&&!item.min)
 let w=k=='task'?win(s,wid):hit(wid),p=w&&proc(s,w.pid)
 const raise=item=>{s.ws=s.ws.filter(z=>z!==item);s.ws.push(item);item.min=false}
 if(wid&&!w)return
 if(w&&!m.forward&&k!='task'&&k!='move'&&k!='resize'&&k!='close'&&!w.min)raise(w)
 s.menu=null
 switch(k){
 case 'start':case 'context':s.menu=a;break
 case 'launch':{let active=s.ws.filter(z=>!z.min).at(-1);if(a=='notifications'&&active?.appId==a)active.min=true;else openApp(s,a);break}
 case 'file':openFile(s,a);break
 case 'choose':s.selected=a;break
 case 'task':if(s.ws.filter(z=>!z.min).at(-1)==w)w.min=true;else raise(w);break
 case 'minimize':w.min=true;break
 case 'maximize':w.mode=w.mode=='max'?'':'max';break
 case 'move':case 'resize':Object.assign(w,a);break
 case 'close':
 if(w.target&&!m.ok){s.dialog={text:'停止 '+w.target+' 及其全部后代？',m};break}
 if((p?.v.dirty||p?.q.some(q=>['text','formula','pasteCells'].includes(q.cmd)))&&!m.ok){s.dialog={text:'有未保存的修改，放弃修改？',m,save:true};break}
 if(w.target)kill(s,carrierLocal(s,w.target))
 if(p)kill(s,p);else s.ws=s.ws.filter(z=>z!=w)
 break
 case 'yes':case 'saveclose':case 'no':{
 let d=s.dialog;s.dialog=null
 if(k=='saveclose'){let q=proc(s,win(s,d.m.wid).pid);saveDoc(s,q.v);d.m.ok=true}
 if(k!='no')wm(s,{...d.m,ok:true});break}
 case 'pause':case 'resume':case 'step':case 'restart':case 'kernel':case 'speed':case 'stopSystem':{
 let x=carrierLocal(s,a)?.child;if(!x)break
 if(k=='kernel')openApp(s,'editor',sys+a+'.kernel')
 if(k=='restart'){restart(s,x);openApp(s,'system',a)}
 if(k=='stopSystem')kill(s,carrierLocal(s,a))
 if(k=='speed')x.rate=+m.value
 if(k=='step'&&x.state=='paused')x.step=true
 if(['pause','resume'].includes(k)&&['running','paused'].includes(x.state))x.state=k=='pause'?'paused':'running'
 break}
 case 'project':s.menu={type:'project',wid};break
 case 'target':{let dest=all(root).find(x=>x.ws.some(z=>z.source==s.id&&z.sw==wid));openApp(dest||find(a),'projection',{source:s.id,sw:wid,title:s.id+'　↗　'+w.title,kind:w.appId});break}
 case 'focus':case 'clear':break
 default:
 if(w?.source){let x=find(w.source);if(!blocked(x)){let dest=win(x,w.sw);if(dest)call(x,'send',dest.pid,{...m,wid:w.sw,forward:true})}}
 else if(p){let result=call(s,'send',p.id,m);if(result!='已发送')notify(s,result)}
 }
 changed=true}
function send(s,m){if(s===root&&m.cmd=='outerClock'){if(m.arg=='step')s.step=true;else s.state=s.state=='running'?'paused':'running';changed=true;return}if(!blocked(s)){if(!s.parentId){try{wm(s,m)}catch(e){notify(s,e.message)}}else{let q=s.ps[0]?.q;if(q?.length&&['resize','move','seek','text'].includes(m.cmd)&&q.at(-1).cmd==m.cmd)q.pop();call(s,'send',1,m)}}}
function openFile(s,path){
 let ext=path.split('.').pop()
 if(s.fs[path]===null)return openApp(s,'files',path)
 if(ext=='snap')return restore(s,path,true)
 openApp(s,ext=='sheet'&&!s.parentId?'spreadsheet':ext=='scene'&&s.parentId?'player':'editor',path)}
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const test=id=>id?' data-testid="'+id+'" ':''
const btn=(label,k,a='',id='',extra='')=>'<button '+test(id)+' data-c="'+k+'" data-a="'+esc(a)+'" '+extra+'>'+label+'</button>'
const field=(id,k,v,extra='',a='')=>'<input '+test(id)+' data-c="'+k+'" data-a="'+esc(a)+'" value="'+esc(v)+'" '+extra+'>'
const options=(id,k,v,list,a='')=>'<select '+test(id)+' data-c="'+k+'" data-a="'+a+'">'+list.map(t=>{let [x,l]=Array.isArray(t)?t:[t,t];return '<option data-value="'+esc(x)+'" value="'+esc(x)+'" '+(x==v?'selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select>'
const target=(id)=>'data-target-system-id="'+id+'"'
function sysbtn(x,k,t,id=k){return btn(t,k,x.id,'system-'+id,target(x.id))}
function ico(k){let [color,g]=icons[k]||['#728dba','M6 3h12v18H6z'];return '<svg class="ico" viewBox="0 0 32 32" style="--i:'+color+'"><rect width="32" height="32" rx="8" fill="currentColor"/><path d="M0 22L32 9V0H0" fill="#fff" opacity=".13"/><path transform="translate(4 4)" d="'+g+'" stroke="white" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'}
const icons={files:['#eea538','M2 6h8l2 3h10v11H2zM2 12h20'],spreadsheet:['#14a67b','M3 4h18v16H3zM3 10h18M3 15h18M10 4v16'],editor:['#527de1','M5 19l1-5L17 3l4 4-11 11zM14 6l4 4M14 20h7'],browser:['#197fd0','M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M16 7l-2 7-7 3 3-7z'],tasks:['#368b99','M2 13h5l3-8 4 14 3-9 2 3h3'],player:['#7951ce','M7 3l14 9-14 9z'],charts:['#ed695f','M4 19v-6m7 6V4m7 15V9'],new:['#089f99','M12 4v16M4 12h16'],systems:['#5263b4','M2 8l10-5 10 5-10 5zM2 13l10 5 10-5M2 17l10 5 10-5'],widgets:['#ea765b','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],settings:['#63788d','M5 6h16M3 12h18M3 18h16M8 3v6M16 9v6M9 15v6'],help:['#328fba','M7 8a5 5 0 1 1 6 5l-1 2M12 19v1']}
function desktop(s){
 let id=s.id,inner=s.parentId,m=s.menu,A=apps(s),active=s.ws.filter(w=>!w.min).at(-1),d=s.dialog
 return `<section class="desk wall${s.wall}" data-system-id="${id}" data-testid="os-desktop" style="--a:${s.accent};width:100%;height:100%;zoom:${s.scale}" data-key="${id}">
 ${!inner&&s.state=='paused'?'<div class="freeze"><div class="box">根系统已暂停 '+btn('单步 33.33 ms','outerClock','step')+btn('继续','outerClock','resume')+'</div></div>':''}<div class="icons">${A.map(k=>btn(ico(k)+titles[k],'choose',k,k=='new'&&inner?'new-shortcut':k=='new'?'system-new':'desktop-icon','data-app-id="'+k+'" class="'+(k==s.selected?'selected':'')+'"')).join('')}${!inner?btn(ico('spreadsheet')+'sample.sheet','choose',bookPath,'desktop-icon','data-file-path="'+bookPath+'"'):''}</div>
 <div class="brand">S T R A T A　 /　 ${esc(s.name)}<small>${inner?'FLIGHT LAB　·　'+id:'桌面工作站　　01'}</small></div>
 <div class="area">${[...s.ws].sort((a,b)=>+a.id.slice(1)-b.id.slice(1)).map(w=>{let i=s.ws.indexOf(w);
 let x=w.target&&find(w.target),source=w.source&&find(w.source),sw=source&&win(source,w.sw),p=source?proc(source,sw?.pid):proc(s,w.pid),a=w.appId
 return `<article data-key="${w.id}" data-window-id="${w.id}" data-system-id="${id}" data-app-id="${a}" data-testid="app-window" ${source?'data-source-system-id="'+source.id+'" data-source-window-id="'+w.sw+'" data-source-app-id="'+w.kind+'"':''} class="${w==active?'active ':''}${w.mode||''}" style="z-index:${i+1};left:${w.x}%;top:${w.y}%;width:${w.width}%;height:${w.height}%;${w.min?'display:none':''}">
 <header data-testid="window-titlebar">${ico(w.kind||a)}<strong>${esc(w.title)}${p?.v.dirty?' •':''}</strong>
 ${x?sysbtn(x,x.state=='paused'?'resume':'pause',x.state=='paused'?'▷ 继续':'Ⅱ 暂停')+sysbtn(x,'restart','重启')+sysbtn(x,'kernel','内核','kernel-open').replace('system-kernel-open','kernel-open')+btn('管理','launch','systems'):''}
 ${['player','charts'].includes(a)?btn('↗ 投送','project','','window-project'):''}
 ${btn('─','minimize','','window-minimize')+btn('□','maximize','','window-maximize')+btn('×','close','','window-close')}</header>
 <div class="content">${x?desktop(x):p?.error?'<div class="pad">异常 · '+esc(p.error)+'</div>':viewMarkup(p,w)}
 ${x&&x.state!='running'||x&&carrier(x)?.hold||source&&blocked(source)||p?.hold?'<div class="freeze"><b '+test(x?.error?'kernel-error':'paused')+'>'+esc(x?.error||x?.state||'已挂起 / 来源暂停')+'</b></div>':''}</div>
 <i class="edge north"></i><i class="edge south"></i><i class="edge east"></i><i class="edge west"></i><i data-testid="window-resize"></i></article>`
 }).join('')}</div>
 <footer>${btn(ico('systems'),'start','start','start-toggle')}${A.slice(0,inner?4:3).map(k=>btn(ico(k),'launch',k,k=='new'?'system-new':'pin-'+k,'title="'+titles[k]+'"')).join('')}<div class="running">${s.ws.map(w=>btn(ico(w.kind||w.appId)+esc(w.target||w.title),'task','','taskbar-item','data-window-id="'+w.id+'" class="'+(w==active?'current':'')+'"')).join('')}</div>
 ${!inner?btn('Ⅱ','outerClock','toggle')+btn('◫','launch','widgets','widgets-toggle'):''}<span>${esc(s.name)}　${new Date(epoch+s.time).toTimeString().slice(0,8)}</span>${btn('♧','launch','notifications','notifications-toggle')}</footer>
 ${m?'<aside data-testid="start-menu"><h3>'+esc(s.name)+'</h3>'+(m.type=='project'?anc(s).map(x=>btn('投送至 '+esc(x.name),'target',x.id,'project-target',target(x.id)+' data-window-id="'+m.wid+'"')).join(''):'<input placeholder="搜索应用" data-search>'+A.map(k=>btn(ico(k)+titles[k],'launch',k,'launch-'+k)).join(''))+'</aside>':''}
 ${d?'<div class="freeze"><div class="box">'+esc(d.text)+'<br>'+(d.save?btn('保存','saveclose'):'')+btn('确认','yes')+btn('取消','no')+'</div></div>':''}
 ${s.toast>s.time&&!s.dnd?'<div class="toast">'+esc(s.notes[0])+'</div>':''}</section>`
}
let epoch=Date.now(),views=[]
function viewMarkup(p,w){
 if(!p)return ''
 let html=w.source?w.output?.html:p.html
 views.push(html||'')
 return '<div class="appbody" data-view="'+(views.length-1)+'"></div>'
}
function submitViews(){
 for(let s of all(root))for(let w of s.ws)if(w.source){
 let source=find(w.source),p=source&&proc(source,win(source,w.sw)?.pid)
 if(!p||p.hold&&w.output)continue
 if(!w.output||w.output.token!=p.screen?.token){w.output={token:p.screen?.token,resource:copy(p.screen?.resource)}}
 w.output.html=p.html
 if(p.screen)w.output.frame=copy(p.screen.frame)
 }}
function frameCopy(v){let {pose,frameTime,fxTime,angle,zoom,elev,camera,live}=v;return copy({pose,frameTime,fxTime,angle,zoom,elev,camera,live})}
function morph(el,node){
 if(el.nodeType==3){if(el.data!=node.data)el.data=node.data;return}
 if(el.tagName=='WEBVIEW'||el.tagName=='CANVAS')return
 for(let a of [...el.attributes])if(!node.hasAttribute(a.name)&&!['data-system-id','data-window-id','aria-label'].includes(a.name))el.removeAttribute(a.name)
 for(let a of node.attributes)if(el.getAttribute(a.name)!=a.value)el.setAttribute(a.name,a.value)
 if(el.matches('textarea,input,select')&&el!=document.activeElement&&!el.hasAttribute('data-search')&&el.value!=node.value)el.value=node.value
 if(el.matches('textarea,canvas,[data-web],[data-view]'))return
 let i=0
 for(let c of [...node.childNodes]){
 let e=el.childNodes[i++],key=c.dataset?.key
 if(key&&e?.dataset?.key!=key){let existing=[...el.children].find(x=>x.dataset.key==key);if(existing){el.insertBefore(existing,e);e=existing}}
 if(!e||e.nodeName!=c.nodeName||key!=e.dataset?.key){el.insertBefore(c,e||null);if(e&&!e.dataset?.key)e.remove()}else morph(e,c)
 }
 while(el.childNodes.length>i)el.lastChild.remove()
}
function paint(){
 changed=false;views=[];submitViews()
 let main=document.querySelector('main'),tmp=document.createElement('main');tmp.innerHTML=desktop(root)
 morph(main,tmp)
 for(let e of main.querySelectorAll('[data-view]')){let html=views[e.dataset.view];if(e.lastHTML===html)continue;let fresh=e.cloneNode(false);fresh.removeAttribute('data-view');fresh.innerHTML=html;let index=e.dataset.view;e.removeAttribute('data-view');morph(e,fresh);e.dataset.view=index;e.lastHTML=html}
 for(let e of main.querySelectorAll('[data-testid]:not([aria-label]),button:not([aria-label]),input:not([aria-label]),select:not([aria-label]),textarea:not([aria-label])')){
 let desk=e.closest('section'),w=e.closest('article')
 if(!desk)continue
 e.dataset.systemId=desk.dataset.systemId
 if(w&&w.closest('section')==desk)e.dataset.windowId=w.dataset.windowId
 if(!e.ariaLabel)e.ariaLabel=e.title||e.textContent?.trim().slice(0,32)||e.dataset.testid||e.dataset.c||'输入'
 }
 syncWeb();window.renderViews?.()
}

function context(e){
 let d=e.target.closest('section'),t=e.target.closest('[data-c]'),a=e.target.closest('article')
 if(!d)return {}
 let s=find(d.dataset.systemId),wid=t?.dataset.windowId||(a?.closest('section')==d?a.dataset.windowId:null)
 return {s,wid,t,w:win(s,wid),d,a}}
function emit(e,cmd,arg,value){
 let {s,wid,t}=context(e);if(s)send(s,{wid,cmd:cmd||t?.dataset.c,arg:arg??t?.dataset.a,value:value??t?.value,ctrl:e.ctrlKey,shift:e.shiftKey,ok:false})}
document.onclick=e=>{
 let {s,t,w}=context(e);if(!s)return
 if(t?.matches('input,select,textarea')||e.target.matches('canvas'))return
 if(t?.dataset.c=='start'&&s.menu)return emit(e,'clear')
 if(t?.dataset.c=='choose'&&t.dataset.a=='new'&&e.detail<2)return emit(e,'launch','new')
 if(t?.dataset.c=='download'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s.fs[t.dataset.a]]));a.download=t.dataset.a.split('/').pop();a.click();return}
 if(t?.dataset.c=='upload'){let f=document.createElement('input');f.type='file';f.onchange=async()=>{let b=f.files[0];emit(e,'drop',b.name,await b.text())};f.click();return}
 if(t?.dataset.c=='cell')return
 emit(e,t?undefined:w?'focus':'clear')}
document.ondblclick=e=>{let {t}=context(e);if(t?.dataset.a=='new')return;if(t?.dataset.c=='choose')emit(e,t.dataset.a.startsWith('/')?'file':'launch');else if(t?.dataset.c=='item')emit(e,'openItem');else if(!t&&e.target.closest('header'))emit(e,'maximize')}
document.oncontextmenu=e=>{e.preventDefault();let {t}=context(e);emit(e,t?.dataset.c=='item'?'fileMenu':'context','context'==t?.dataset.c?'context':t?.dataset.a||'context')}
document.oninput=e=>{let t=e.target;delete t.dataset.typed;if(t.hasAttribute('data-search')){for(let b of t.parentElement.querySelectorAll('button'))b.hidden=!b.innerText.includes(t.value);return}
 if(t.matches('textarea,[type=range]'))emit(e)}
document.onchange=e=>{if(e.target.matches('input:not([type=range]),select')&&!e.target.hasAttribute('data-search'))emit(e)}
document.onkeydown=e=>{
 let t=e.target,k=e.key
 if(k=='Escape'){for(let s of all(root))if(s.menu||s.dialog)send(s,{cmd:s.dialog?'no':'clear'});return}
 if(k=='Enter'&&t.matches('input')){e.preventDefault();if(t.dataset.typed){delete t.dataset.typed;emit(e)}t.blur();if(t.dataset.c=='formula')t.closest('article').querySelector('td.chosen')?.focus();return}
 if(t.matches('textarea,input,select,webview'))return
 if(t.dataset.c=='cell'){
 if(e.ctrlKey){if('czy'.includes(k))emit(e,'key',k);return}
 if(k.length==1||k=='Delete'||k=='Backspace'){e.preventDefault();let f=t.closest('article').querySelector('[data-testid=sheet-formula]');f.focus();f.value=k.length==1?k:'';f.dataset.typed='1'}
 if(k.startsWith('Arrow')){e.preventDefault();let a=offset(t.dataset.a,(k=='ArrowRight')-(k=='ArrowLeft'),(k=='ArrowDown')-(k=='ArrowUp'));t.closest('table').querySelector('[data-a="'+a+'"]')?.focus();emit(e,'cell',a)}
 }}
document.oncopy=e=>{let t=e.target;if(t.matches('textarea,input'))clip(t.value.slice(t.selectionStart,t.selectionEnd))}
document.onpaste=e=>{if(e.target.dataset.c=='cell'){e.preventDefault();emit(e,'pasteCells','',e.clipboardData.getData('text'))}}
document.onpointerdown=e=>{
 let {s,wid,w,t,a,d}=context(e);if(!s||blocked(s))return
 if(t?.dataset.c!='item'){for(let x=s;x.parentId;x=parent(x)){let y=parent(x),outer=y.ws.find(z=>z.target==x.id);if(outer&&y.ws.filter(z=>!z.min).at(-1)!=outer)send(y,{cmd:'focus',wid:outer.id})}}
 if(w&&!w.min&&s.ws.at(-1)!=w&&t?.dataset.c!='item'&&t?.dataset.c!='task')send(s,{wid,cmd:'focus'})
 if(t?.dataset.c=='cell'){t.focus();selecting={wid,s};emit(e);return}
 if(t?.dataset.c=='item'&&e.button==0){transfer={s,wid,path:t.dataset.a,x:e.clientX,y:e.clientY};return}
 if(!w||t||!e.target.closest('header,i'))return
 let r=a.parentElement.getBoundingClientRect(),b=a.getBoundingClientRect()
 drag={s,wid,r,x:e.clientX,y:e.clientY,w:b.width,h:b.height,l:b.left-r.left,u:b.top-r.top,resize:e.target.tagName=='I',edge:e.target.classList[1]}
 e.target.setPointerCapture(e.pointerId);e.preventDefault()}
document.onpointermove=e=>{
 if(drag){
 let {s,wid,r,x,y,l,u,w,h,resize}=drag,dx=e.clientX-x,dy=e.clientY-y
 let arg=resize?{width:Math.max(25,(w+dx)*100/r.width),height:Math.max(25,(h+dy)*100/r.height)}:{mode:e.clientX<r.left+12?'left':e.clientX>r.right-12?'right':e.clientY<r.top+5?'max':'',x:Math.max(0,Math.min(88,(l+dx)*100/r.width)),y:Math.max(0,Math.min(92,(u+dy)*100/r.height))}
 if(resize&&drag.edge){let {edge}=drag;if(edge=='east'||edge=='west')delete arg.height;else delete arg.width;if(edge=='west'){arg.x=Math.min(l+w-r.width*.25,l+dx)*100/r.width;arg.width=(l+w)*100/r.width-arg.x}if(edge=='north'){arg.y=Math.max(0,Math.min(u+h-r.height*.25,u+dy))*100/r.height;arg.height=(u+h)*100/r.height-arg.y}}send(s,{wid,cmd:resize?'resize':'move',arg})}
 if(selecting&&e.target.dataset.c=='cell')send(selecting.s,{wid:selecting.wid,cmd:'cell',arg:e.target.dataset.a,shift:true})
 if(transfer&&Math.hypot(e.clientX-transfer.x,e.clientY-transfer.y)>6){
 transfer.moved=true;document.querySelector('.drop')?.classList.remove('drop');e.target.closest('[data-app-id=files] .content')?.classList.add('drop')
 }}
document.onpointerup=e=>{
 if(transfer?.moved){let {s,w,wid}=context(e),{path,s:src}=transfer
 if(w?.appId=='files'&&!blocked(src)&&typeof src.fs[path]=='string')send(s,{wid,cmd:'drop',arg:path.split('/').pop(),value:call(src,'read',path)})}
 document.querySelector('.drop')?.classList.remove('drop');drag=transfer=selecting=null}
window.onblur=()=>{drag=transfer=selecting=null}
function inspect(){
 let o={systems:[],windows:[],players:[],browsers:[],charts:[],projections:[]}
 for(let s of all(root)){
 let {id,parentId,name,state}=s;o.systems.push({id,parentId,name,state:state=='running'&&blocked(s)?'paused':state,localState:state})
 for(let w of s.ws){let v=proc(s,w.pid)?.v||{},b={windowId:w.id,systemId:id},a=w.appId,state=w.min?'minimized':w.mode||'normal'
 o.windows.push({...b,id:w.id,title:w.title,appId:a,state})
 if(a=='player'){let {position,duration,rate,scene,frameTime}=v;o.players.push({...b,position,duration,rate,scene,frameTime,state:v.state})}
 if(a=='charts'){let {sourceTitle,range,chartType,connectionState}=v;o.charts.push({...b,sourceTitle:sourceTitle||books().find(z=>z[0]==v.book)?.[1]||'',range:range||'A1:D4',chartType:chartType||'柱状图',connectionState:connectionState||'未连接'})}
 if(a=='browser')for(let t of v.tabs||[])o.browsers.push({...b,...t})
 if(w.source)o.projections.push({...b,sourceSystemId:w.source,sourceWindowId:w.sw,sourceAppId:w.kind,state})
 }}return o}
function begin(reset=false){
 root=init();count=0;links={}
 if(reset){localStorage.clear();stateFile.write('{}');persist=false;views=[];cache.clear();epoch=Date.now();serial=0}
 try{let saved=JSON.parse(stateFile.load()||'{}');Object.assign(root,saved);count=root.counter||0;root.compiler=root.fs[compiler]}catch{}
 paint();window.bench={version:1,ready:async()=>true,reset:async()=>begin(true),inspect:async()=>inspect()}}
let frame=0
function tick(){
 if(!root)return
 if(root.state=='running'||root.step){run(root,root.budget,1000/30);root.step=false}
 for(let s of all(root)){
 if(blocked(s))continue
 for(let w of [...s.ws]){
 if(w.source&&!win(find(w.source)||{ws:[]},w.sw)){s.ws.splice(s.ws.indexOf(w),1);notify(s,'投送来源已关闭')}
 }
 }
 if(root.alarm&&root.time>=root.alarm){root.alarm=0;notify(root,'倒计时结束')}
 if(changed||frame%15==0)paint()
 if(persist&&frame%15==0){persist=false;let {fs,wall,accent,name,scale,note,dnd}=root;try{if(!stateFile.write(json({counter:count,fs,wall,accent,name,scale,note,dnd})))throw Error()}catch{notify(root,'本地保存空间不足')}}
 frame++}

const copy=structuredClone,json=JSON.stringify,size=o=>(json(o)||'').length*2,scenePath='/Demo/helicopter-24.scene',bookPath='/Demo/sample.sheet',sys='/System/',control=sys+'control.js',compiler=sys+'compiler.js'
let root,count=0,cache=new Map(),links={},changed=true,persist=false,drag,selecting,transfer
const titles={files:'文件管理器',spreadsheet:'电子表格',widgets:'小组件',browser:'浏览器',editor:'程序编辑器',tasks:'进程管理器',settings:'设置',player:'场景播放器',charts:'图表工作台',systems:'子系统',help:'操作指南',projection:'投送',system:'系统',new:'新建子系统',notifications:'通知中心'}
const apps=s=>s.id=='outer'?['files','spreadsheet','browser','widgets','editor','tasks','settings','new','systems','help']:['player','charts','files','new','editor','tasks','systems','settings','help']
const live=p=>!p.dead&&!p.error,children=s=>s.ps.filter(p=>p.child).map(p=>p.child),all=s=>[s,...children(s).flatMap(all)],find=id=>all(root).find(s=>s.id==id),parent=s=>find(s.parentId),anc=s=>s.parentId?[parent(s),...anc(parent(s))]:[],proc=(s,id)=>s.ps.find(p=>p.id==id),win=(s,id)=>s.ws.find(w=>w.id==id),carrierLocal=(s,id)=>s.ps.find(p=>p.child?.id==id),carrier=s=>carrierLocal(parent(s),s.id),blocked=s=>!s||s.state!='running'||(s.parentId&&(carrier(s)?.hold||blocked(parent(s))))
function notify(s,t){s.notes.unshift(t);s.notes.length=Math.min(40,s.notes.length);s.toast=s.time+2500;changed=true}
function storage(s){return size(s.fs)+children(s).reduce((a,x)=>a+storage(x),0)}
function memory(s){return s.ps.reduce((a,p)=>a+mem(p),size(s.ws)+size(s.kernel))}
function mem(p){return p.child?memory(p.child):size({...p,html:null})+(p.html?.length||0)*2+(p.gpu||0)}
function fits(s,n,store=false){return [s,...anc(s)].every(x=>(store?storage(x):memory(x))+n<=(store?x.disk:x.ram)*1048576)}
function compile(code){
 if(!cache.has(code)){
 if(typeof code!='string'||/\b(window|globalThis|document|fetch|require|import|eval|Function|constructor|prototype|__proto__|setTimeout|setInterval|navigator|localStorage|stateFile|XMLHttpRequest|WebSocket|location|self)\b/.test(code))throw Error('受限接口或文件不存在')
 cache.set(code,Function('"use strict"; return ('+code+'\n)')())
 }return cache.get(code)}
function translate(source){
 if(!source.startsWith('#!step'))return source
 let rows=source.trim().split('\n').slice(1)
 if(rows.some(r=>/\b(?:for|while|do|class|function|this|root|find|call|compile|openApp|newChild)\b|=>/.test(r)))throw Error('逐行程序请使用 p.pc 跳转，仅经 api 调用')
 return '(p,api)=>{switch(p.pc++){'+rows.map((r,i)=>'case '+i+':{'+r+';break}').join('\n')+'default:api("exit")}}'
}
function call(s,...args){return compile(s.kernel)(s,...args)}
function kernel(s,op,a,b,c){
 const quantum=1200
 switch(op){
 case 'boot':s.ws=[];s.ps=[];s.seq=0;s.time=s.cursor=0
 call(s,'spawn','窗口管理',sys+'wm.js')
 if(s.parentId)openApp(s,'player')
 break
 case 'spawn':{
 let src=b?compile(s.compiler)(s.fs[b]??b):''
 if(!c&&s.ps.length&&src&&/\b(?:while|for)\s*\(/.test(src))throw Error('普通进程请用 p.pc 跳转，循环不能放在单步内部')
 if(src&&typeof compile(src)!='function')throw Error('程序需要函数')
 let p={id:++s.seq,name:a,src,v:{},pc:0,q:[],total:0,used:0,cap:20000,wait:0,remaining:0,owner:c}
 s.ps.push(p);return p}
 case 'send':{
 let dest=proc(s,a)
 if(!dest||!live(dest))return '目标不存在'
 let value=copy(b)
 if((dest.q.length>32||size(value)>8192)&&!fits(s,size(value)))return '内存不足'
 dest.q.push(value);return '已发送'}
 case 'read':return s.fs[a]
 case 'write':
 if(!a.startsWith('/')||typeof b!='string')throw Error('路径或内容错误')
 if(!fits(s,size(b)-size(s.fs[a])+size(a),true))throw Error('存储不足')
 s.fs[a]=b;for(let q of s.ps)if(q.name=='文件管理器')q.dirty=true;persist=true;return '写入成功'
 case 'display':if(a.html!==b){a.html=b;changed=true}break
 case 'present':{
 let v=a.v
 if(!a.screen||a.screen.token!=v.token){
 let {record,controls,inputs,...resources}=v.resource
 a.screen={token:v.token,resource:copy(resources)}
 }
 a.screen.frame=frameCopy(v);changed=true;break}
 case 'tick':{
 let left=Math.min(a,s.budget);s.grant=left;s.time+=b*s.rate;s.overhead=0
 for(let p of s.ps)p.used=0
 let idle=0
 while(left>0&&idle<s.ps.length){
 let p=s.ps[s.cursor++%s.ps.length];idle++
 if(!live(p)||p.hold||p.used>=p.cap||p.wait>s.time||p.recv&&!p.q.length)continue
 let n=Math.min(left,p.cap-p.used,p.child?p.cap:quantum),spent=0
 if(p.child){
 let x=p.child
 if(p.used||x.state!='running'&&!x.step)continue
 spent=1;s.overhead++
 if(n>1){let cost=run(x,n-1,x.step?1000/30/x.rate:b*s.rate);spent+=cost;x.step=false;p.internal=cost-x.overhead}
 }else{
 try{
 while(spent<n&&live(p)){
 if(p.wait>s.time||p.recv&&!p.q.length)break
 if(!p.remaining){p.remaining=work(s,p);if(!p.remaining)break;p.charge=p.remaining;s.overhead++}
 let paid=Math.min(n-spent,p.remaining);spent+=paid;p.remaining-=paid
 if(!p.remaining){
 p.recv=false;execute(s,p)
 if(p.owner||p.id==1||p.role){p.lastTick=s.time;break}
 }
 }
 }catch(e){p.error=e.message;notify(s,p.name+' · '+p.error)}
 }
 if(spent){idle=0;p.used+=spent;p.total+=spent;left-=spent}
 }
 s.used=s.grant-left;return s.used}
 default:throw Error('未知调用 '+op)
 }}
function work(s,p){
 if(p.lastTick==s.time)return 0
 let m=p.q[0],n=m?Math.ceil(size(m)/128):0
 if(p.id==1)return m?3+n:0
 if(p.role)return roleWork(s,p,n)
 if(p.owner){
 let w=win(s,p.owner);if(!w)return 0
 if(w.appId=='player'){if(m?.cmd=='record')n+=Math.ceil(size(p.v.resource)/128);if(p.v.state=='playing'||m)return 6+n}
 if(w.appId=='charts'&&p.v.until>s.time-50)return 5+n
 if(!m&&['tasks','systems','widgets','notifications'].includes(w.appId)&&(!p.lastTick||s.time-p.lastTick>=200))return 6+n
 if(w.appId=='charts'&&json(books())!=p.books){p.books=json(books());p.dirty=true}if(!m&&!p.dirty)return 0
 if(m?.cmd=='snapshot')n+=Math.ceil(size(find(m.arg))/256)
 if(['fork','restore','openItem'].includes(m?.cmd))n+=Math.ceil(size(s.fs[m.arg])/256)
 if(m?.cmd=='paste')n+=(s.clip?.paths||[]).reduce((a,x)=>a+Math.ceil(size(s.fs[x])/256),0)
 if(w.appId=='spreadsheet')n+=Math.ceil(size(p.v.cells||s.fs[p.v.path])/64)+Object.keys(p.v.cells||{}).length
 if(w.appId=='files'||w.appId=='editor')n+=Math.ceil(size(s.fs[p.v.path]||s.fs[p.v.sel?.[0]])/256)
 return 5+n
 }
 return 1+n+Math.ceil(size(p.v)/128)+Math.ceil((p.src?.length||0)/512)
}
function execute(s,p){
 let api=(op,a,b,c)=>{
 switch(op){
 case 'time':return s.time
 case 'id':return p.id
 case 'sleep':p.wait=s.time+a;return
 case 'receive':if(!p.q.length){p.recv=true;p.pc--;return}return p.q.shift()
 case 'exit':return kill(s,p)
 case 'start':return call(s,'spawn',a,a).id
 case 'end':return kill(s,proc(s,a))
 case 'print':p.out=String(a);changed=true;return
 case 'draw':if(!Array.isArray(a))throw Error('需要矩形数组');p.art=copy(a);changed=true;return
 case 'scene':{
 let r=typeof a=='string'?JSON.parse(call(s,'read',a)):copy(a)
 if(!r.parts||!r.camera)throw Error('场景格式错误')
 let w=win(s,p.view)
 if(!w){w=openApp(s,'player');p.view=w.id}
 let player=proc(s,w.pid);if(!fits(s,size(r)+r.parts.length*8192))throw Error('显示内存不足')
 Object.assign(player.v,{resource:r,pose:copy(b||{}),frameTime:b?.t||0,token:player.v.token+1});player.dirty=true;return w.id
 }
 case 'sensor':return copy(proc(s,p.owner)?.v.pose)
 case 'drive':return drive(s,p,a)
 case 'boot':case 'tick':case 'display':case 'present':case 'spawn':throw Error('保留调用')
 default:return call(s,op,a,b,c)
 }}
 let fn=compile(p.src)
 if(p.id==1){try{fn(s,p.q.shift())}catch(e){notify(s,e.message)}}
 else if(p.role){fn(p,api,p.role=='pilot'?undefined:s);if(['flight','fx'].includes(p.role))call(s,'present',proc(s,p.owner))}
 else if(p.owner){
 p.dirty=false;let w=win(s,p.owner)
 let html=fn(s,w,p.v,p.q.shift()||{},p)
 if(html!=null)call(s,'display',p,html)
 if(w.appId=='player'&&p.v.resource)call(s,'present',p)
 }else{
 fn(p,api)
 if((size(p.v)>2048||s.ram<2||p.art)&&!fits(s,0)){p.v={};delete p.art;throw Error('内存配额不足')}
 }
}
function run(s,n,dt){try{return call(s,'tick',n,dt)}catch(e){s.state='error';s.error=e.message;changed=true;return 0}}
function kill(s,p){if(!p)return
 if(p.view)kill(s,proc(s,win(s,p.view)?.pid));delete p.art;delete p.screen;if(p.v.link)delete links[p.v.link];if(p.child){p.child.state='stopped';for(let x of all(p.child).reverse()){for(let q of x.ps)if(q.v.link)delete links[q.v.link];x.ps=x.ps.filter(y=>y.child);x.ws=[];x.state='stopped'}}
 if(p.owner&&!p.role){s.ws=s.ws.filter(w=>w.id!=p.owner);for(let q of s.ps)if((q.owner==p.owner||q.role&&q.owner==p.id)&&q!=p)kill(s,q)}
 Object.assign(p,{dead:true,q:[],v:{},gpu:0,html:'',src:'',remaining:0});changed=true}
function init(id='outer',parentId=null){
 let s={id,name:id,parentId,state:'running',budget:20000,rate:1,ram:256,disk:256,scale:1,accent:'#087c82',wall:parentId?1:0,notes:[],clips:[],fs:fixtures(),kernel:kernel.toString(),compiler:translate.toString()}
 call(s,'boot');return s}
function newChild(s,x){
 let id=x?.id||'inner-'+(++count),path=sys+id+'.kernel'
 if(!x){let template=s.fs[sys+'kernel.js']||kernel.toString();call(s,'write',path,template);x=init(id,s.id);if(!fits(s,storage(x),true)||!fits(s,memory(x)))throw Error('新系统超出存储或内存配额');if(template!=x.kernel)restartTemplate(x,template)}
 let p=call(s,'spawn','承载','');p.child=x;p.name=id
 openApp(s,'system',id);persist=true;return x}
function restartTemplate(x,template){x.kernel=template;try{call(x,'boot')}catch(e){x.state='error';x.error=e.message}}
function restart(s,x){
 for(let q of x.ps)if(q.v.link)delete links[q.v.link];carrierLocal(s,x.id).dead=false;carrierLocal(s,x.id).hold=false;for(let t of all(root))t.ws=t.ws.filter(w=>!all(x).some(y=>y.id==w.source));let sub=children(x);x.kernel=s.fs[sys+x.id+'.kernel'];x.compiler=x.fs[compiler];x.error='';x.state='running'
 try{call(x,'boot');for(let y of sub){newChild(x,y);restart(x,y)}}catch(e){x.state='error';x.error=e.message}
 changed=true}
function restore(s,path,fork){
 let x=JSON.parse(s.fs[path]),old=carrierLocal(s,x.id),map={}
 if(old&&!fork){for(let y of all(old.child)){for(let q of y.ps)if(q.v.link)delete links[q.v.link];for(let z of all(root))for(let w of z.ws)if(w.source==y.id)delete w.output}}
 if(fork||!old){for(let y of all(x))map[y.id]='inner-'+(++count)}
 for(let y of all(x)){
 let id=y.id;y.parentId=y==x?s.id:map[y.parentId]||y.parentId
 if(map[id]){y.name=y.id=map[id];let par=y==x?s:all(x).find(z=>z.id==y.parentId);par.fs[sys+y.id+'.kernel']=y.kernel}
 for(let w of y.ws){w.target=map[w.target]||w.target;w.source=map[w.source]||w.source}
 for(let p of y.ps){if(p.child)p.name=map[p.child.id]||p.child.id;if(p.v.connectionState){delete p.v.link;p.v.connectionState='已恢复，待重新连接';p.dirty=true}}
 }
 if(fork||!old)newChild(s,x);else{old.child=x;old.dead=false;openApp(s,'system',x.id)}
 changed=true}
function openApp(s,app,path){
 if(app=='new')return newChild(s)
 let old=s.ws.find(w=>w.appId==app&&(app=='system'?w.target==path:app=='projection'?w.source==path.source&&w.sw==path.sw:app=='spreadsheet'||app=='editor'?proc(s,w.pid).v.path==path:!['files','player','charts'].includes(app)))
 if(old)return focusWin(s,old)
 let i=s.ws.length,large=['system','player','browser'].includes(app)
 let w={id:'w'+(++s.seq),appId:app,title:titles[app],x:large?9:12+i%4*4,y:large?4:7+i%4*5,width:large?89:73,height:large?92:76}
 if(app=='system'){w.target=path;w.title=path+'　/　子系统'}
 else if(app=='projection')Object.assign(w,path)
 else{
 let p=call(s,'spawn',titles[app],sys+app+'.js',w.id);w.pid=p.id;p.v.path=path;p.dirty=true
 if(app=='player'||app=='charts')setupMedia(s,p,app,path)
 }
 s.ws.push(w);changed=true;return w}
function focusWin(s,w){s.ws=s.ws.filter(x=>x!=w);s.ws.push(w);w.min=false;changed=true;return w}
function fixtures(){
 let f={'/Demo':null,'/Documents':null,'/Downloads':null,'/Trash':null,'/System':null,'/Programs':null,[scenePath]:sceneData,[sys+'physics.js']:integrate.toString(),[compiler]:translate.toString(),[control]:autopilot.toString(),'/Programs/二号坪.js':landing.toString(),[sys+'wm.js']:wm.toString(),[sys+'kernel.js']:kernel.toString(),
 '/Programs/累加.js':'#!step\np.v.i=0;p.v.sum=0\np.v.sum+=++p.v.i\nif(p.v.i<1000)p.pc=1\napi("print",p.v.sum)',
 '/Programs/持续.js':'#!step\np.v.i=(p.v.i||0)+1;p.pc=0',
 '/Programs/接收.js':'#!step\np.v.msg=api("receive")\napi("print",p.v.msg);p.pc=0',
 '/Programs/发送.js':'#!step\napi("print",api("send",2,"你好，云端"))',
 [bookPath]:bookData}
 for(let [k,v] of Object.entries(programs))f[sys+k+'.js']=v.toString()
 return f}

