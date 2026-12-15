const fs=require('fs'),path=require('path'),url=require('url'),pw=require('playwright');
const dir='production/',out=dir+'frames/',read=x=>fs.readFileSync(x,'utf8'),file=x=>url.pathToFileURL(path.resolve(x)).href;
fs.mkdirSync(out,{recursive:true})
const img=x=>'data:image/png;base64,'+fs.readFileSync(dir+'astra/'+x+'.png').toString('base64')
const portrait=Object.fromEntries(['常态','得意','开心','思考','头顶铁盆','震惊','尴尬地笑'].map(k=>[k,img(k)]))
const movies=Object.fromEntries(['starship','harbor','jelly-tank','ae-editor','nested-os','tower-defense'].map(key=>[key,path.resolve('media',key+'.mp4')]))
const css=read(dir+'studio.css')
async function run(){
let b=await pw.chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-background-networking','--disable-gpu']});try{
let p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});p.on('pageerror',e=>console.log(e.message));await p.goto(file('stage.html'));await p.addStyleTag({content:css})
let info=await p.evaluate(async portrait=>{
window.portrait=portrait
DATA.copy.armor[2][3]='API 等值按三类 token 分别计价，1 美元折 6.7133 元。订阅分摊＝本题 API 等值 × 24.70 ÷ 1,480.95，比例取自原榜 Astra。两项不相加，不含阅卷及制片。'
DATA.copy.armor[3][2]='本轮只测首轮作答。不限时榜保留原榜 15 位，Low 没做不限时续答，不补零分。'
await document.fonts.ready
return {tasks:DATA.tasks.map(t=>({key:t.key,c:t.c,no:t.no,name:t.title,api:t.usd*6.7133,sub:t.usd*24.7/220.6,ms:t.ms,score:t.points,rank:DATA.base.tasks[t.key].find(r=>r.isLow).rank})),pages:preview.pages.map(({title,c,n,note})=>({title,c,n,note}))}
},portrait)
fs.writeFileSync(dir+'info.json',JSON.stringify(info,null,2))
const seq=[],issues=[],add=(label,n,opts={})=>seq.push({label,n:Math.round(n*60),...opts})
const snap=async id=>{await p.evaluate(async()=>{await Promise.all([...document.querySelectorAll('main img')].map(x=>x.decode()));await document.fonts.ready});await p.screenshot({path:out+id+'.png',animations:'disabled'})}
const getPage=(i,j=0)=>p.evaluate(([i,j])=>{preview.go(i,j);document.querySelector('#stripe')?.remove();},[i,j])
async function take(i,id,dur,options={},title){
const meta=await p.evaluate(([i,id])=>{
let $=x=>document.querySelector('main '+x),main=document.querySelector('main'),page=preview.pages[i],t=DATA.tasks.find(t=>page.title.startsWith(t.title+' · ')),cash=x=>'¥'+x.toFixed(2)
const add=(box,cl,html)=>box.insertAdjacentHTML('beforeend','<div class="'+cl+'">'+html+'</div>')
const art=(name)=>'<img src="'+portrait[name]+'">'
if($('.hero')){
$('.purple').innerHTML='<div class="halo"></div>'+art(i?'开心':'常态')
if(id==='credit'){
$('.left').innerHTML='<div class="tag">//　CREDITS　 /　制作与素材</div><h2>AI 十项全能　<mark>LOW</mark></h2><p>原题、原榜与视觉素材<br>望月佬　/　Wendystar0628</p><p>角色形象设计参考：小叶子XIYZ<br>美术和制作：喵了个猫了个咪了个猫</p><p class="link">https://github.com/Xzms0/MeowAI</p>'
$('.foot').textContent='个人复测　/　2026.12.15　　　题库　github.com/Wendystar0628/AI-All-Round-Bench　　　立绘　MeowAI · MIT'
}
}
if(i===88){let row=document.querySelectorAll('.paper p')[2];row.querySelector('span').innerHTML='API 按三类 token 计价，1 美元折 6.7133 元。订阅分摊＝本题 API 等值 × <mark>24.70 ÷ 1,480.95</mark>，比例取自原榜 Astra。<mark>两项不相加</mark>，不含阅卷及制片。'}
if($('.stats')){
$('.stats').querySelectorAll('p:not(:first-of-type)').forEach(e=>e.remove())
add($('.stats'),'rmb','<div>订阅分摊估值<b>≈ '+cash(t.usd*24.7/220.6)+'</b></div><div>API 等值<b>'+cash(t.usd*6.7133)+'</b></div>')
}
if($('.quota')){
$('.quota .panel:last-child').innerHTML='<div class="tag">// COST　同一批作答的两种估算</div><h2>API 等值　¥539.21</h2><p>每百万 token 单价，按人民币计</p><p>输入 53.7064　缓存 2.68532　输出 268.532</p><h2>订阅分摊　<mark>约 ¥8.99</mark></h2><p>¥539.21 × (24.70 ÷ 1,480.95)</p>'
$('.foot').textContent='原榜 OpenAI Pro 200 同型号样本　·　分摊按比例估算，非实测账单　·　各项用未舍入值计算，合计后取到分'
}
if($('.foot'))$('.foot').textContent=$('.foot').textContent.replace('　·　悬停圆点可查数值','')
if($('.chapter'))add($('.chapter'),'code','ASTRA　/　LOW　　　DECATHLON　·　2026')
if($('.pull')){
let m=['常态','开心','思考','得意','思考','震惊','尴尬地笑','思考','得意','常态','开心','思考','尴尬地笑'][DATA.tasks.indexOf(t)]
add($('.pull'),'bust',art(m))
}
if(id==='amount'){
main.innerHTML='<div class="tag">// COST　　CNY　/　人民币</div><h1>每题花了多少钱？</h1><section class="costlist">'+[DATA.tasks.slice(0,7),DATA.tasks.slice(7)].map((ts,i)=>'<div><div class="ct"><b>作答项目</b><b>订阅分摊</b><b>API 等值</b></div>'+ts.map(x=>'<div><span><em>'+String(x.no).padStart(2,'0')+'</em>'+x.title.replace('风味动效设计编辑器',' 编辑器').replace(' 3D 渲染','').replace('果冻冲击与造浪水槽','果冻与水槽')+'</span><b>'+cash(x.usd*24.7/220.6)+'</b><b>'+cash(x.usd*6.7133)+'</b></div>').join('')+(i?'<div class="sum"><span>13 题合计</span><b>¥8.99</b><b>¥539.21</b></div>':'')+'</div>').join('')+'</section><div class="foot">两种方式分别估算同一批作答　·　不相加　·　合计使用各题未舍入金额　·　不含评审及制片</div>'
}
if(id==='setup'){
main.innerHTML='<div class="tag">// PROTOCOL　　个人复测</div><h1>把推理强度调到 Low</h1><div class="rules"><div><p><b>01</b>十个项目，十三道原题</p><p><b>02</b>每题新开会话，第一次交卷就收</p><p><b>03</b>六道设计题，双评均分打九折</p><p><b>04</b>插入原榜对照，保留原选手分数</p></div>'+art('头顶铁盆')+'</div><div class="foot">Codex 桌面端　·　i9-13900HX　/　RTX 5070 Ti Laptop　·　后台另有计算任务　·　详细说明见片末「叠甲」</div>'
}
const rc=x=>{let a=x.getBoundingClientRect();return [a.x,a.y,a.width,a.height].map(v=>Math.round(v/2)*2)}
let reveals=[...main.querySelectorAll('.parts>div,.tiles>div,.bars>div,.steps>div,.group>div,.timebars>div,.rules p,.comments>div,.comments p,.rmb>div,.skills>span,.judges,.panel,.costlist>div>div:not(.ct)')].map(rc)
let bad=[...main.querySelectorAll('.paper,.comm,.factwrap,.list,.pull,.breakdown,.costlist,.pair,.hero,.grading,.bust,.unlimited,.show')].filter(x=>x.getBoundingClientRect().bottom>($(".foot")?.getBoundingClientRect().top??1032)+3).map(x=>x.className+' '+Math.round(x.getBoundingClientRect().bottom))
return {reveals,bad}
},[i,id])
if(meta.bad.length)issues.push([id,meta.bad])
await snap(id);add(title||info.pages[i].title,dur,{id,idx:i,reveal:meta.reveals,...options})
}

const labels={
starship:[[0,'编队全景'],[6,'掠过舰体'],[12,'机库'],[19,'舰桥'],[25,'动力中庭'],[33,'舱内通道'],[40,'四轮命中'],[65,'护盾展开'],[70,'回到编队']],
harbor:[[0,'港口全景'],[6,'码头与渔船'],[11,'雨伞与岸壁'],[18,'山坡民居'],[23,'驾驶舱'],[27,'仓库与候船室'],[35,'水下视角'],[39,'灯塔'],[43,'渔船离港'],[50,'雨后全景']],
'jelly-tank':[[0,'中心冲击'],[5.8,'多球碰撞'],[12.4,'偏心冲击'],[17.4,'水槽造浪'],[25,'浪涌与浮球'],[31,'回流与白水']],
'ae-editor':[[0,'原生示例动画'],[15,'拖动时间轴'],[17.08,'把「火」换成「金」'],[19.63,'第二次锻打'],[24.33,'缩放曲线与撤销']],
'tower-defense':[[0,'分段内网'],[18,'骨干流域'],[36,'气隙深层']],
'nested-os':[[0,'四层桌面与内核'],[10,'图表跨层联动'],[20,'默认飞行回放'],[35,'替换飞控程序'],[39,'二号坪降落']]
}
const lens={starship:80,harbor:60,'jelly-tank':36.4,'ae-editor':30,'tower-defense':54,'nested-os':54}
async function movie(i,t){
let cues=[],items=labels[t.key]
for(let [j,[sec,name]] of items.entries()){
let id=i+'v'+j
await p.evaluate(([t,j,name,count])=>{
let main=document.querySelector('main'),c=DATA.copy.extra[t.c-1][0]
main.innerHTML='<div class="demotop"><b><em>'+String(t.c).padStart(2,'0')+'</em>'+c+'</b><strong><i>'+String(j+1).padStart(2,'0')+'</i>'+name+'</strong><span>'+t.name.replace(' 3D 渲染','')+'　✦</span></div><div class="timeline">'+Array.from({length:count},(_,k)=>'<i class="'+(k===j?'on':k<j?'past':'')+'"></i>').join('')+'</div><section class="corners"></section>'
},[t,j,name,items.length]);await snap(id);cues.push([Math.round(sec*60),id,name])
}
add(t.name+' · 作品实录',lens[t.key],{id:cues[0][1],idx:i,movie:movies[t.key],cues})
}
async function scroll(i,title,dur){
let cfg=await p.evaluate(async i=>{
const page=preview.pages[i],A=[...document.querySelectorAll('main .list')],o=[]
for(let [k,x] of A.entries()){
let ar=[],count=i===90&&k===1?2:4
for(let j=0;j<count;j++){
let tmp=document.createElement('div');tmp.innerHTML=page.render(j*(count===2?2:1));ar.push(...[...tmp.querySelectorAll('.list')[k].querySelectorAll('.rankline')].map(li=>li.outerHTML))
}
x.innerHTML=ar.join('');x.style.height='450px';x.style.overflow='hidden'
let a=x.getBoundingClientRect()
o.push({x:Math.floor(a.x/2)*2,y:Math.floor(a.y/2)*2,w:Math.ceil(a.width/2)*2,h:540,H:ar.length*60,low:[...x.children].findIndex(li=>li.classList.contains('low'))})
}
return o
},i)
await take(i,i,dur,{scroll:cfg})
await p.setViewportSize({width:1920,height:2020});for(let [k,m] of cfg.entries()){
await p.evaluate(async ([k,m])=>{
document.getElementById('stripe')?.remove()
let list=document.querySelectorAll('main .list')[k].cloneNode(true);list.removeAttribute('style')
let box=document.createElement('div');box.id='stripe';box.style='position:absolute;left:0;top:0;width:'+m.w+'px;height:'+m.H+'px;background:#f4f4fa;overflow:hidden;z-index:500'
box.innerHTML='<div id="innerStrip" style="width:'+m.w/1.2+'px;transform:scale(1.2);transform-origin:top left;color:#171526;font-size:29px;font-weight:720;font-variant-numeric:tabular-nums"></div>';box.firstChild.append(list);document.body.append(box)
await Promise.all([...box.querySelectorAll('img')].map(img=>img.decode()))
},[k,m]);await p.screenshot({path:out+i+'s'+k+'.png',clip:{x:0,y:0,width:m.w,height:m.H},captureBeyondViewport:true})
}await p.setViewportSize({width:1920,height:1080})
}
for(const [i,g] of info.pages.entries()){
let name=g.title,t=info.tasks.find(t=>name.startsWith(t.name+' · ')),kind=name.split(' · ').pop()
if(process.env.ONLY&&!process.env.ONLY.split(',').includes(String(i)))continue
await getPage(i)
if(!i){await take(i,i,6);await getPage(i);await take(i,'setup',11,{},'测试说明');continue}
if(kind==='章节'){await take(i,i,3.2,{chapter:true});continue}
if(kind==='实机画面'&&movies[t.key]){await movie(i,t);continue}
if(kind==='水槽')continue
if(kind==='实机画面'&&t.key==='drawing'){
for(let j=0;j<5;j++){
await p.evaluate(([j,root])=>{
document.querySelector('.show').outerHTML='<section class="parts">'+DATA.draw.slice(j*5,j*5+5).map(([name,z,score,max],k)=>'<div><span>'+String(j*5+k+1).padStart(2,'0')+'</span><img src="'+root+'/'+String(j*5+k+1).padStart(2,'0')+'/轴测-1.png"><b>'+name+'</b><p>'+score+' / '+max+'</p></div>').join('')+'</section><div class="foot">作答过程保存的轴测图　·　五件一组　/　'+(j+1)+' of 5　·　分数按原题检查结果显示</div>'
},[j,file('../projects/drawing/scratch')])
await take(i,i+'a'+j,4,{parts:true},'机械结构重建 · 第 '+(j+1)+' 组');await getPage(i)
}continue}
if(kind==='单题榜'||[90,91,94,95,96,97,98].includes(i)){await scroll(i,name,i===90?23:i>90?16:17);continue}
if(kind==='不限时对照'){for(let j=0;j<2;j++){await getPage(i,j);await take(i,i+'u'+j,4.5)}continue}
if(kind==='双评与细项'){await take(i,i,10);for(let j=1;j<g.n;j++){await getPage(i,j);await take(i,i+'d'+j,4.5,{},t.name+' · 评分明细 '+j)}continue}
const times={题卡:10,实机画面:9,点评:12,测试结果:14,85:15,86:13,87:18,88:21,89:12,92:14,93:14,99:6}
await take(i,i,times[i]||times[kind]||9)
if(i===86){await getPage(i);await take(i,'amount',16,{},'分题开销 · 人民币')}
if(i===99){await getPage(i);await take(i,'credit',8,{},'制作与素材')}
if(i%10===0)console.log(i,name)
}
console.log('size',seq.length,seq.reduce((s,x)=>s+x.n,0)/60,'issues',issues)
fs.writeFileSync(dir+(process.env.ONLY?'sample':'seq')+'.json',JSON.stringify(seq,null,1))
}finally{await b.close()}}
run().catch(e=>{console.error(e);process.exitCode=1})
