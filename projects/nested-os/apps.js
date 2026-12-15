const base=p=>p.split('/').pop(),dir=p=>p.slice(0,p.lastIndexOf('/')),range=n=>Array.from({length:n},(_,i)=>i)
function files(s,w,v,{cmd:k,arg:a,value:b,ctrl,ok}){
 v.path??='/Demo';v.sel??=[];v.name??='新文件.txt'
 let f=s.fs,h=v.sel[0],dest=v.path+'/'+v.name
 try{
 if((k=='nav'||k=='navPath')&&(f[a||b]===null||!(a||b))){v.path=a||b||'';v.sel=[]}
 if(k=='name')v.name=b
 if(k=='item'||k=='fileMenu'){v.sel=ctrl?[...new Set([...v.sel,a])]:[a];v.name=base(a);v.menu=k=='fileMenu'}
 if(k=='openItem'||k=='open'){let path=k=='open'?h:a;if(f[path]===null){v.path=path;v.sel=[]}else if(path)openFile(s,path)}
 if(k=='edit'&&h)openApp(s,'editor',h)
 if(k=='copy'||k=='cut')s.clip={paths:v.sel,cut:k=='cut'}
 if(k=='drop'){dest=v.path+'/'+a;if(dest in f&&!ok){s.dialog={text:'覆盖 '+dest+'？',m:{cmd:k,arg:a,value:b,wid:w.id}}}else{call(s,'write',dest,b);notify(s,'已接收 '+a)}}
 if(k=='newfile'||k=='folder'){if(dest in f)throw Error('文件已存在');call(s,'write',dest,'');if(k=='folder')f[dest]=null;notify(s,'已创建 '+dest)}
 if(['paste','rename','trash','recover'].includes(k)){
 for(let path of k=='paste'?s.clip.paths:v.sel){
 let dst=k=='paste'?v.path+'/'+base(path):k=='rename'?dest:k=='trash'?'/Trash/'+base(path):s.trash?.[path]||'/Documents/'+base(path)
 if(dst==path||dst.startsWith(path+'/')||dst in f)throw Error('目标重名或路径冲突')
 if(k=='trash'){s.trash??={};s.trash[dst]=path}
 for(let q of Object.keys(f).filter(z=>z==path||z.startsWith(path+'/'))){
 let r=dst+q.slice(path.length)
 if(f[q]===null)f[r]=null;else call(s,'write',r,call(s,'read',q))
 if(k!='paste'||s.clip.cut)delete f[q]
 }}
 notify(s,'文件操作完成');v.sel=[];persist=true}
 }catch(e){notify(s,e.message)}
 let list=Object.keys(f).filter(x=>dir(x)==v.path).sort((a,b)=>a.localeCompare(b))
 if(k&&k!='fileMenu')v.menu=false
 let ops=btn('打开','open','','files-open')+btn('编辑','edit')+btn('复制','copy','','files-copy')+btn('剪切','cut')+btn('粘贴','paste','','files-paste')+btn('重命名','rename')+(v.path=='/Trash'?btn('恢复','recover'):btn('删除','trash'))+btn('导出','download',v.sel[0])+btn('导入','upload')
 return '<div class="row">'+btn('↑','nav',dir(v.path))+field('files-path','navPath',v.path,'class="grow"')+field('','name',v.name)+btn('新建文件','newfile','','files-new-file')+btn('新建目录','folder','','files-new-folder')+'</div><div class="row">'+ops+'</div>'+(v.menu?'<div class="row">'+esc(v.name)+btn('编辑源码','edit')+btn('复制所选','copy')+btn('移动到回收站','trash')+'</div>':'')+'<div class="split"><nav>'+Object.keys(f).filter(x=>f[x]===null&&!dir(x)).map(x=>btn(ico('files')+({Documents:'文档',Downloads:'下载',Trash:'回收站',Demo:'示例 Demo',System:'系统',Programs:'程序'}[base(x)]||base(x)),'nav',x,'files-nav','data-file-path="'+esc(x)+'"')).join('')+'</nav><div class="grow" data-testid="files-list">'+list.map(x=>btn(ico(f[x]===null?'files':x.endsWith('.scene')?'player':x.endsWith('.sheet')?'spreadsheet':'editor')+esc(base(x))+'<small>'+ (f[x]===null?'目录':size(f[x])+' B')+'</small>','item',x,'files-item','data-file-path="'+esc(x)+'" class="file '+(v.sel.includes(x)?'chosen':'')+'"')).join('')+(list.length?'':'<p>空目录 · 可拖放文件到这里</p>')+'</div></div>'
}
function saveDoc(s,v){
 let data=v.cells?json({cells:v.cells,bold:v.bold}):v.text
 if(v.path==compiler){compile(data);s.compiler=compile(data)(data);compile(s.compiler)}
 call(s,'write',v.path,data);v.dirty=false;notify(s,'已保存 '+v.path)}
function editor(s,w,v,{cmd:k,value:b}){
 v.path??='/Documents/程序.js';v.text??=call(s,'read',v.path)??'#!step\napi("print",api("time"))'
 if(k=='filename'){v.path=b;v.dirty=true}
 if(k=='text'){v.text=b;v.dirty=true}
 try{if(k=='save'||k=='run')saveDoc(s,v)
 if(k=='run'){let p=call(s,'spawn',base(v.path),v.path);notify(s,'启动 PID '+p.id);openApp(s,'tasks')}}catch(e){notify(s,e.message)}
 return '<div class="row">'+field('editor-filename','filename',v.path,'class="grow"')+btn('保存','save','','editor-save')+btn('▷ 运行','run')+'</div><textarea spellcheck="false" class="code" data-c="text" data-testid="editor-text">'+esc(v.text)+'</textarea>'}
function systems(s,w,v,{cmd:k,arg:a}){
 try{
 if(k=='snapshot'){let path='/Documents/'+a+'-'+Math.round(s.time)+'.snap';call(s,'write',path,json(find(a)));notify(s,'快照已保存')}
 if(k=='fork'||k=='restore')restore(s,a,k=='fork')
 if(k=='show')openApp(s,'system',a)
 }catch(e){notify(s,e.message)}
 return '<div class="pad"><h2>'+esc(s.name)+' / 直属子系统　'+btn('＋ 新建','launch','new','create-child')+'</h2>'+children(s).map(x=>'<div class="box"><b>'+x.id+' · '+x.state+' · '+(x.time/1000).toFixed(2)+' s</b>'+btn('显示','show',x.id)+sysbtn(x,x.state=='paused'?'resume':'pause',x.state=='paused'?'继续':'暂停')+sysbtn(x,'step','单步 33 ms')+options('','speed',x.rate,[0.25,0.5,1,2,4,8],x.id)+sysbtn(x,'restart','重启')+sysbtn(x,'kernel','内核','kernel-open').replace('system-kernel-open','kernel-open')+btn('快照','snapshot',x.id)+btn('停止','stopSystem',x.id)+esc(x.error)+'</div>').join('')+'<h3>快照 / Documents</h3>'+Object.keys(s.fs).filter(p=>p.endsWith('.snap')).map(p=>'<p>'+esc(p)+btn('恢复','restore',p)+btn('分叉','fork',p)+'</p>').join('')+'</div>'}
function tasks(s,w,v,{cmd:k,arg:a,value:b}){
 let q=proc(s,a)
 if(['budget','ram','disk'].includes(k))s[k]=Math.max(1,+b||1)
 if(k=='hold')q.hold=!q.hold
 if(k=='kill')kill(s,q)
 if(k=='cap')q.cap=Math.max(1,+b||1)
 return '<div class="pad"><h2>'+esc(s.name)+'　'+Math.floor(s.time)+' ms　执行 '+s.used+' / 拨付 '+s.grant+'</h2>预算 '+field('tasks-budget','budget',s.budget,'type=number')+' 内存 '+(memory(s)/1048576).toFixed(2)+' / '+field('tasks-memory','ram',s.ram,'type=number')+' 存储 '+(storage(s)/1048576).toFixed(2)+' / '+field('tasks-storage','disk',s.disk,'type=number')+' MiB<table><tr><th>PID · 归属</th><th>进程</th><th>状态 / 输出</th><th>本步 / 累计</th><th>剩余 / 消息</th><th>内存 B</th><th>上限</th><th>操作</th></tr>'+s.ps.map(p=>'<tr><td>'+p.id+' '+(p.owner||'')+'</td><td>'+esc(p.name)+'</td><td>'+esc(p.error|| (p.dead?'结束':p.hold?'挂起':p.recv||p.wait>s.time?'等待':p.used?'运行':'就绪'))+' '+esc(p.out)+(p.art?graphic(p.art):'')+'</td><td>'+p.used+' / '+p.total+(p.child?'<br>内核 '+p.child.overhead+' 内部 '+p.internal:'')+'</td><td>'+p.remaining+' / '+p.q.length+'</td><td>'+mem(p)+'</td><td>'+field(p.child?'tasks-grant':'','cap',p.cap,'type=number '+(p.child?target(p.child.id):''),p.id)+'</td><td>'+btn(p.hold?'继续':'挂起','hold',p.id)+btn('结束','kill',p.id)+'</td></tr>').join('')+'</table>'+inspect().browsers.map(t=>'Chromium · '+esc(t.url)+'（独立设备）').join('<br>')+'</div>'}
function settings(s,w,v,{cmd:k,value:b}){
 if(k=='clockRate')s.rate=+b;if(['wall','accent','scale','name'].includes(k)){s[k]=b;persist=true}
 return '<div class="pad"><h2>个性化</h2><div class="box">系统名称　'+field('','name',s.name)+'<p>桌面壁纸　'+options('settings-wallpaper','wall',s.wall,[[0,'峡湾晨曦'],[1,'暮色山谷'],[2,'琥珀海岸']])+'</p>强调色彩　'+options('settings-accent','accent',s.accent,[['#087c82','青碧'],['#8055d2','紫藤'],['#d35031','赤陶']])+'<p>界面缩放　'+options('settings-scale','scale',s.scale,[0.8,1,1.1,1.25,1.5])+'</p>虚拟时间倍率　'+options('','clockRate',s.rate,[.25,.5,1,2,4,8])+'</div></div>'}
function clip(t){if(t)root.clips.unshift(t);root.clips.length=Math.min(root.clips.length,20)}
function widgets(s,w,v,{cmd:k,value:b}){
 v.seconds??=60;v.month??=0;v.elapsed??=0
 if(k=='seconds')v.seconds=+b
 if(k=='timer'){s.alarm=s.time+(v.paused||v.seconds*1000);v.paused=0}
 if(k=='pauseTimer'&&s.alarm){v.paused=s.alarm-s.time;s.alarm=0}
 if(k=='resetTimer')s.alarm=v.paused=0
 if(k=='note'){s.note=b;persist=true}
 if(k=='saveNote')notify(s,'便笺已保存')
 if(k=='watch'){if(v.start){v.elapsed+=s.time-v.start;v.start=0}else v.start=s.time}
 if(k=='zero')v.elapsed=v.start=0
 if(k=='next')v.month++;if(k=='prev')v.month--
 if(k=='dnd'){s.dnd=!s.dnd;persist=true}
 let d=new Date(epoch+s.time);d.setDate(1);d.setMonth(d.getMonth()+v.month)
 let notifications='<div class="box" data-testid="widget-notifications"><h3>通知中心 '+btn(s.dnd?'取消免打扰':'免打扰','dnd')+'</h3>'+s.notes.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>'
 if(w.appId=='notifications')return notifications
 return '<div class="cards"><div class="box"><h2>'+new Date(epoch+s.time).toLocaleTimeString()+'</h2>'+btn('‹','prev')+d.getFullYear()+' / '+(d.getMonth()+1)+btn('下月 ›','next')+'<div class="calendar">'+range(d.getDay()+new Date(d.getFullYear(),d.getMonth()+1,0).getDate()).map(i=>'<span>'+(i<d.getDay()?'':i-d.getDay()+1)+'</span>').join('')+'</div></div><div class="box"><h3>倒计时　'+Math.ceil((s.alarm?s.alarm-s.time:v.paused||0)/1000)+' 秒</h3>'+field('widget-timer-input','seconds',v.seconds,'type=number')+btn('开始','timer','','widget-timer-start')+btn('暂停','pauseTimer','','widget-timer-pause')+btn('重置','resetTimer','','widget-timer-reset')+'<h3>秒表 '+((v.elapsed+(v.start?s.time-v.start:0))/1000).toFixed(2)+'</h3>'+btn('启动 / 暂停','watch')+btn('归零','zero')+btn('快捷设置','launch','settings')+'</div><div class="box"><h3>便笺 '+btn('保存','saveNote','','widget-note-save')+'</h3><textarea data-testid="widget-note-text" data-c="note">'+esc(s.note)+'</textarea></div><div class="box" data-testid="widget-clipboard-list"><h3>剪贴板</h3>'+esc(s.clips.join(' · '))+'</div>'+notifications+'</div>'}

const col=i=>String.fromCharCode(65+i),offset=(a,x,y)=>col(a.charCodeAt(0)-65+x)+(+a.slice(1)+y)
function rect(a,b=a){
 let x=a.charCodeAt(0),y=b.charCodeAt(0),u=+a.slice(1),v=+b.slice(1)
 if(![a,b].every(z=>/^[A-Z]([1-9]|[1-9][0-9]|100)$/.test(z)))throw Error('#REF!')
 return range(Math.abs(u-v)+1).map(i=>range(Math.abs(x-y)+1).map(j=>String.fromCharCode(Math.min(x,y)+j)+(Math.min(u,v)+i)))}
function recalc(c){
 let out={},stack=new Set()
 function val(a){
 if(a in out)return out[a]
 if(stack.has(a))throw Error('#循环!')
 if(!/^[A-Z]([1-9]|[1-9][0-9]|100)$/.test(a))throw Error('#REF!')
 stack.add(a)
 try{
 let t=String(c[a]??'')
 if(!t.startsWith('='))return out[a]=t
 let expr=t.slice(1).toUpperCase().replace(/\s+/g,''),i=0
 function number(a){let x=val(a);if(String(x).startsWith('#'))throw Error(x);return Number(x)||0}
 function ref(){let m=expr.slice(i).match(/^[A-Z]+\d+/);if(!m)throw Error('#REF!');i+=m[0].length;return m[0]}
 function consume(x){if(expr.startsWith(x,i)){i+=x.length;return true}return false}
 function atom(){
 if(consume('-'))return -atom()
 if(consume('+'))return atom()
 if(consume('(')){let n=sum();if(!consume(')'))throw Error('#REF!');return n}
 if(consume('SUM(')){
 let result=0
 do{result+=sum()}while(consume(','))
 if(!consume(')'))throw Error('#REF!')
 return result}
 if(/[A-Z]/.test(expr[i]||'')){let a=ref();return consume(':')?rect(a,ref()).flat().reduce((n,z)=>n+number(z),0):number(a)}
 let m=expr.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)throw Error('#REF!');i+=m[0].length;return +m[0]}
 function product(){let n=atom();for(;;){if(consume('*'))n*=atom();else if(consume('/')){let d=atom();if(!d)throw Error('#DIV/0!');n/=d}else return n}}
 function sum(){let n=product();for(;;){if(consume('+'))n+=product();else if(consume('-'))n-=product();else return n}}
 let n=sum();if(i!=expr.length)throw Error('#REF!')

 return out[a]=n
 }finally{stack.delete(a)}}
 for(let a in c)try{val(a)}catch(e){out[a]=e.message.startsWith('#')?e.message:'#REF!'}
 return out}
function spreadsheet(s,w,v,{cmd:k,arg:a,value:b,shift}){
 if(!v.cells){v.path??='/Documents/新工作簿.sheet';Object.assign(v,JSON.parse(s.fs[v.path]||'{}'));v.cells??={};v.bold??={};v.undo=[];v.redo=[];v.sel=v.end='A1';v.ver=0;v.values=recalc(v.cells)}
 if(k=='cell'){if(!shift)v.sel=a;v.end=a}
 if(k=='filename'){v.path=b;v.dirty=true}
 let rows=rect(v.sel,v.end),set=new Set(rows.flat())
 if(k=='key'&&a=='c'){let t=rows.map(r=>r.map(x=>v.values[x]??'').join('\t')).join('\n');clip(t);copyText(t);notify(s,'已复制 '+t)}
 if(k=='formula'||k=='pasteCells'||k=='bold'||k=='key'&&['z','y'].includes(a)){
 let before=copy({cells:v.cells,bold:v.bold})
 if(k=='key'){let [from,to]=a=='z'?[v.undo,v.redo]:[v.redo,v.undo];if(from.length){to.push(before);Object.assign(v,from.pop())}}
 else{v.undo.push(before);v.redo=[]
 if(k=='bold')for(let x of set)v.bold[x]=!v.bold[x]
 else b.replace(/\r/g,'').split('\n').forEach((r,i)=>r.split('\t').forEach((n,j)=>v.cells[offset(v.sel,j,i)]=n))}
 v.values=recalc(v.cells);v.ver++;v.dirty=true;publish(w.id,v)
 }
 if(k=='save')try{saveDoc(s,v)}catch(e){notify(s,e.message)}
 return '<div class="row">'+field('sheet-filename','filename',v.path,'class=grow')+btn('保存','save','','sheet-save')+btn('撤销','key','z')+btn('重做','key','y')+btn('复制','key','c')+btn('B','bold')+'</div><div class="row">'+v.sel+'　ƒx '+field('sheet-formula','formula',v.cells[v.sel],'class=grow')+'</div><div class="grid" data-testid="sheet-grid"><table><tr><th></th>'+range(26).map(i=>'<th>'+col(i)+'</th>').join('')+'</tr>'+range(100).map(i=>'<tr><th>'+(i+1)+'</th>'+range(26).map(j=>{let x=col(j)+(i+1);return '<td tabindex="0" data-c="cell" data-a="'+x+'" data-testid="sheet-cell" data-cell-address="'+x+'" class="'+(set.has(x)?'chosen ':'')+(v.bold[x]?'bold':'')+'">'+esc(v.values[x])+'</td>'}).join('')+'</tr>').join('')+'</table></div>'}
function copyText(t){navigator.clipboard.writeText(t).catch(()=>{})}
function browser(s,w,v,{cmd:k,arg:a,value:b}){
 v.tabs??=[];v.num??=0
 if(k=='closeTab'){v.tabs=v.tabs.filter(t=>t.tabId!=a);if(!v.tabs.length){kill(s,proc(s,w.pid));return}}
 if(k=='tab')v.active=a
 if(k=='newTab'||!v.tabs.length){v.active='tab'+(++v.num);v.tabs.push({tabId:v.active,url:b||'https://www.bilibili.com/',loadState:'loading'})}
 let t=v.tabs.find(t=>t.tabId==v.active)||v.tabs[0];v.active=t.tabId
 if(k=='url'){t.url=/^https?:\/\//.test(b)?b:'https://'+b;t.action='go'}
 if(['back','forward','reload','stop','go'].includes(k))t.action=k
 return '<div class="row">'+v.tabs.map(t=>btn(esc((t.title||t.url).slice(0,24)),'tab',t.tabId,'browser-tab','data-tab-id="'+t.tabId+'"')+btn('×','closeTab',t.tabId,'browser-close-tab','data-tab-id="'+t.tabId+'"')).join('')+btn('＋','newTab','','browser-new-tab')+'</div><div class="row">'+btn('←','back','','browser-back')+btn('→','forward','','browser-forward')+btn('↻','reload','','browser-reload')+btn('停止','stop')+field('browser-address','url',t.url,'class=grow')+btn('访问','go','','browser-go')+esc(t.loadState)+'</div><div data-web class="grow"></div>'}
function syncWeb(){
 let host=document.querySelector('[data-web]');if(!host)return
 let p=proc(root,win(root,host.closest('article').dataset.windowId).pid),v=p.v
 for(let el of [...host.children])if(!v.tabs.some(t=>t.tabId==el.id))el.remove()
 for(let t of v.tabs){
 let el=host.querySelector('#'+t.tabId)
 if(!el){el=document.createElement('webview');el.id=t.tabId;el.src=t.url
 for(let event of ['did-start-loading','did-stop-loading','did-navigate','did-navigate-in-page','page-title-updated','did-fail-load'])el.addEventListener(event,e=>{
 if(event=='did-start-loading')t.loadState='loading'
 if(event=='did-fail-load'&&e.errorCode!=-3&&e.isMainFrame)t.loadState='失败 '+e.errorDescription
 if(event=='did-stop-loading'&&t.loadState=='loading')t.loadState='loaded'
 if(e.title)t.title=e.title;if(e.url&&e.isMainFrame!==false)t.url=e.url;p.dirty=true})
 host.append(el)}
 el.style.display=t.tabId==v.active?'flex':'none'
 if(t.action){try{if(t.action=='go')el.loadURL(t.url).catch(()=>{});else el[{back:'goBack',forward:'goForward'}[t.action]||t.action]()}catch{}delete t.action}
 }}
window.onmessage=e=>{if(e.source==window&&e.data.tab){let w=root.ws.find(w=>w.appId=='browser');if(w)send(root,{wid:w.id,cmd:'newTab',value:e.data.tab})}}

function books(){return root.ws.filter(w=>w.appId=='spreadsheet').map(w=>[w.id,proc(root,w.pid).v.path])}
function publish(id,v){
 for(let l of Object.values(links))if(l.book==id){
 let data=rect(...l.range.split(':')).map(row=>Object.fromEntries(row.map(z=>[z[0],v.values[z]??''])))
 l.queue.push({data,ver:v.ver,link:l.id,cmd:'update'})}}
let serial=0
function subscribe(s,p){
 let v=p.v,w=win(root,v.book);if(!w)throw Error('请先打开根系统工作簿')
 let doc=proc(root,w.pid).v;rect(...v.range.split(':'))
 delete links[v.link];let id=++serial
 links[id]={id,book:v.book,range:v.range,queue:[],system:s.id,pid:p.id}
 v.link=id;v.sourceTitle=doc.path;v.connectionState='已连接';publish(v.book,doc)}
function receive(p,api,s){
 let owner=proc(s,p.owner),l=links[owner.v.link]
 if(l?.queue.length)api('send',owner.id,l.queue.shift())
 else if(l&&!win(root,l.book)){api('send',owner.id,{cmd:'offline'});delete links[l.id]}}
function charts(s,w,v,{cmd:k,arg:a,value:b,data,ver,link},p){
 let list=books()
 v.range??='A1:D4';v.label??='A';v.series??='D';v.chartType??='柱状图';v.connectionState??='未连接';v.book||=list[0]?.[0]
 if(['range','label','series','chartType','book'].includes(k))v[k]=b
 if(k=='connect')try{subscribe(s,p)}catch(e){v.connectionState=e.message}
 if(k=='disconnect'||k=='offline'){delete links[v.link];v.link=null;v.connectionState=k=='offline'?'数据源已关闭':'已断开'}
 if(k=='update'&&(link==v.link||v.connectionState.startsWith('已恢复'))){v.prev=v.data;v.data=data;v.ver=ver;v.until=s.time+450}
 if(k=='point')v.tip=a
 let [head,...rows]=v.data||[{}],cols=v.series.toUpperCase().split(/[,， ]+/),max=Math.max(1,...rows.flatMap(r=>cols.map(c=>Math.abs(+r[c])||0))),colors=['#148d8a','#7561df','#f39744','#e05b79'],svg=''
 let f=Math.min(1,1-(v.until-s.time)/450)
 for(let j=0;j<cols.length;j++){
 let c=cols[j],color=colors[j%4],pts=[]
 svg+='<text x="'+(80+150*j)+'" y="28" fill="'+color+'">● '+esc(head[c]||c)+'</text>'
 rows.forEach((r,i)=>{
 let n=+r[c]||0,u=+v.prev?.[i+1]?.[c]||0,h=(u+(n-u)*f)*200/max,step=680/rows.length,bw=step*.64/cols.length,x=70+step*(i+.5),y=258-h
 if(!j)svg+='<text x="'+x+'" y="290" text-anchor="middle">'+esc(r[v.label])+'</text>'
 if(v.chartType=='柱状图')x+=bw*(j-(cols.length-1)/2)
 pts.push(x+','+y)
 svg+='<g data-c="point" data-a="'+esc(r[v.label]+' · '+head[c]+' = '+n)+'" fill="'+color+'">'+(v.chartType=='柱状图'?'<rect rx="5" x="'+(x-bw*.45)+'" y="'+Math.min(y,258)+'" width="'+bw*.9+'" height="'+Math.abs(h)+'"/>':'<circle cx="'+x+'" cy="'+y+'" r="7"/>')+'<text x="'+x+'" y="'+(y-10)+'" text-anchor="middle">'+n+'</text></g>'
 })
 if(v.chartType=='折线图')svg+='<polyline pointer-events="none" fill="none" stroke="'+color+'" stroke-width="3" points="'+pts.join(' ')+'"/>'
 }
 return '<div class="row">'+options('chart-source','book',v.book,list.length?list:[['','请打开工作簿']])+field('chart-range','range',v.range,'size=8')+' 标签 '+field('chart-label-column','label',v.label,'size=2')+' 数值 '+field('chart-series','series',v.series,'size=5')+btn('连接','connect','','chart-connect')+btn('断开','disconnect','','chart-disconnect')+options('chart-type','chartType',v.chartType,['柱状图','折线图'])+'</div><h3>　'+esc(v.sourceTitle||'实时数据')+'　'+esc(v.connectionState)+'　v'+(v.ver??'—')+'　'+esc(v.tip)+'</h3><svg class="plot" viewBox="0 0 800 320"><path d="M70 45V258H765" stroke="#9aafbc" fill="none"/>'+svg+'</svg>'}
function setupMedia(s,p,app,path){
 const add=(role,name,src)=>{let q=call(s,'spawn',name,src,p.id);q.role=role;p.v[role]=q.id;return q}
 if(app=='charts'){add('receiver','数据接收',sys+'receive.js');return}
 loadScene(s,p,path||scenePath)
 add('flight','飞行场景',sys+'flight.js');add('fx','环境特效',sys+'fx.js');add('pilot','飞控',control).cap=500}
function loadScene(s,p,path){
 let r=JSON.parse(call(s,'read',path)),v=p.v
 if(!r.parts||!r.camera)throw Error('场景格式错误')
 let gpu=r.parts.length*8192+(r.grass||0)*64+2**20
 if(s===root||find(s.id)){if(!fits(s,gpu-(p.gpu||0)))throw Error('场景内存不足')}
 p.gpu=gpu
 Object.assign(v,{scene:path,resource:r,state:'paused',position:0,frameTime:0,duration:r.duration||15,rate:1,camera:'演出',angle:0,elev:0,zoom:1,wind:0,heading:0,live:false,pose:r.record?.[0]||{},fxTime:0,token:(v.token||0)+1})}
function roleWork(s,p,n){
 let v=proc(s,p.owner)?.v
 if(!v)return 0
 if(p.role=='pilot')return v.live&&v.state=='playing'&&!v.pose.hit?400:0
 if(p.role=='receiver'){let l=links[v.link];return l&&(l.queue.length||!win(root,l.book))?5+Math.ceil(size(l.queue[0])/64):0}
 if(!n)return 0
 let steps=v.live&&p.role=='flight'?Math.max(1,Math.round(p.q[0].t*30)-v.resource.record.length+1):1;return n+Math.ceil(v.resource.parts.length*(p.role=='fx'?.2:1))*steps+5}
function autopilot(p,api){
 let z=api('sensor')
 let lift=9.81+2.2*(7-z.y)-2.4*z.vy
 let rudder=-15*z.roll-5*z.spin
 api('drive',{lift,rudder,thrust:3})}
function drive(s,p,a){
 let v=proc(s,p.owner).v
 v.controls.push({...a,t:v.position+(s.time-v.last)*v.rate/1000,stamp:s.time})}
function flight(p,api,s){
 let m=p.q.shift(),v=proc(s,p.owner).v
 if(m.token!=v.token)return
 let r=v.resource,i=Math.round(m.t*30)
 if(v.live){
 while(r.record.length<=i){
 let last=r.record.at(-1),u=v.controls.findLast(c=>c.t<=last.t+1e-6)||{lift:0,rudder:0,thrust:0},input=v.inputs.findLast(c=>c.t<=last.t+1e-6)||v.inputs[0]
 r.record.push(compile(s.fs[sys+'physics.js'])(last,u,input.wind,input.heading,input.fault,r))
 }}
 v.pose=copy(r.record?.[i]||r.record?.at(-1)||{t:m.t});v.frameTime=m.t;changed=true
}
function fx(p,api,s){let m=p.q.shift(),v=proc(s,p.owner).v;if(m.token==v.token){v.fxTime=m.t;changed=true}}
function player(s,w,v,{cmd:k,arg:a,value:b},p){
 try{
 if(k=='scene')loadScene(s,p,b);if(k=='reloadScene')loadScene(s,p,v.scene)
 if(k=='play'){if(v.live)v.liveEpoch=s.time-(v.position-v.startAt)*1000/v.rate;if(v.position>=v.duration&&!v.live)v.position=0;v.state='playing';v.last=s.time}
 if(k=='pausePlayer')v.state='paused'
 if(k=='stop'||k=='seek'||k=='frame'){v.last=s.time;v.position=k=='stop'?0:Math.min(v.duration,Math.max(0,k=='frame'?v.position+1/30:+b));if(k!='seek')v.state='paused';v.live=false;v.token++}
 if(k=='loop')v.loop=!v.loop
 if(['wind','heading','rate'].includes(k))v[k]=+b
 if(k=='fault')v.fault=true
 if(v.live&&['fault','heading','wind','pick'].includes(k))v.inputs.push({t:v.position,wind:v.wind,heading:v.heading,fault:v.fault})
 if(k=='camera')v.camera=b
 if(k=='orbit'){v.camera='自由';v.angle+=a.x;v.elev=Math.max(-.4,Math.min(1.4,v.elev+a.y));v.zoom=Math.max(.35,Math.min(4,v.zoom*a.z))}
 if(k=='pick'){v.selection=a.name;if(a.ground&&v.live){v.heading=a.heading;v.inputs.push({t:v.position,wind:v.wind,heading:v.heading,fault:v.fault})}}
 if(k=='rehearse'&&v.resource.record){
 if(v.pose.hit){notify(s,'当前已撞击，请跳转到撞击前再续演');return p.html}
 v.live=true;v.last=v.liveEpoch=s.time;v.startAt=v.origin=v.position=v.frameTime;v.controls=[];v.inputs=[{t:v.startAt,wind:v.wind,heading:v.heading,fault:v.pose.fault}];v.fault=!!v.pose.fault;v.state='playing';v.token++
 v.resource.record.length=Math.round(v.position*30)+1
 let q=proc(s,v.pilot);q.src=compile(s.compiler)(s.fs[control]);q.pc=0;q.v={};q.error=null;q.dead=false
 }
 if(k=='record'){let path='/Documents/飞行-'+Math.round(s.time)+'.scene';call(s,'write',path,json({...v.resource,duration:v.frameTime,controls:v.controls,inputs:v.inputs}));notify(s,'已保存 '+path)}
 if(k=='controller')openApp(s,'editor',control)
 if(v.state=='playing'){
 v.position+=(s.time-v.last)*v.rate/1000;v.last=s.time
 if(v.live)v.duration=v.position
 else if(v.position>=v.duration){if(v.loop)v.position=0;else{v.position=v.duration;v.state='paused'}}
 }
 for(let id of [v.flight,v.fx]){
 let q=proc(s,id);if(!q||!live(q))continue
 if(q.q.length&&q.q[0].token!=v.token){q.q=[];q.remaining=0}
 if(q.q.length>(q.remaining?1:0))q.q.pop()
 call(s,'send',id,{t:v.position,token:v.token})
 }
 }catch(e){notify(s,e.message)}
 return '<div class="row dark">'+options('player-open','scene',v.scene,Object.keys(s.fs).filter(x=>x.endsWith('.scene')))+btn('重载','reloadScene')+options('player-camera','camera',v.camera,['演出','跟随','自由'])+'<span data-testid="player-selection">'+esc(v.selection||'点选部件')+'</span><span class="grow"></span>'+btn('飞行排演','rehearse','','rehearsal-start')+btn('飞控','controller','','rehearsal-controller')+'</div>'+(v.live?'<div class="row">风 '+field('rehearsal-wind','wind',v.wind,'type=number')+' 航向 '+field('rehearsal-heading','heading',v.heading,'type=number')+btn('触发故障','fault','','rehearsal-fault')+btn('保存记录','record')+' 高度 '+v.pose.y?.toFixed(1)+' m　姿态 '+v.pose.roll?.toFixed(2)+'</div>':'')+'<canvas data-testid="player-view"></canvas><div class="row dark">'+btn('▶','play','','player-play')+btn('Ⅱ','pausePlayer','','player-pause')+btn('■','stop','','player-stop')+btn('▹|','frame','','player-step')+field('player-seek','seek',v.position,'type=range class=grow min=0 step=.001 max='+v.duration)+field('player-time','seek',v.position.toFixed(2),'type=number step=.01')+' / '+v.duration.toFixed(1)+' s '+options('player-rate','rate',v.rate,[.25,.5,1,1.5,2,4])+btn(v.loop?'循环 ✓':'循环','loop','','player-loop')+'</div>'}
function help(){return '<pre class="pad">'+esc(guide)+'</pre>'}
const programs={files,editor,systems,tasks,settings,widgets,notifications:widgets,spreadsheet,browser,charts,receive,player,flight,fx,help}

function graphic(a){return '<svg viewBox="0 0 160 90" width="160" height="90">'+a.map(o=>'<rect x="'+(+o.x||0)+'" y="'+(+o.y||0)+'" width="'+(+o.w||10)+'" height="'+(+o.h||10)+'" fill="'+esc(o.color||'teal')+'"/>').join('')+'</svg>'}
function landing(p,api){
 let z=api('sensor'),dx=34-z.x
 let target=Math.abs(dx)<1.2&&Math.abs(z.vx)<1?0:6
 api('drive',{lift:9.81+1.42*(target-z.y)-2.8*z.vy,rudder:-15*z.roll-5*z.spin,thrust:Math.min(4,dx*.8-z.vx)})
}

