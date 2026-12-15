const path=require('path'),url=require('url'),pw=require('playwright');
(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:1920,height:1080}})
await p.goto(url.pathToFileURL(path.resolve('stage.html')).href);await p.addStyleTag({path:'production/studio.css'})
await p.evaluate(async()=>{
preview.go(35,0)
document.querySelector('.tag').innerHTML='<i>//</i> REPLAY　 第 07 副　　<mark>本次提交路线</mark>'
document.querySelector('.factwrap').outerHTML='<section style="position:absolute;left:96px;top:267px;width:915px;height:503px;border:2px solid #a6a3b9;background:#f4f4fa"></section><div style="position:absolute;left:1050px;top:267px;font-size:30px;width:450px"><div class="tag"><i>//</i> STEP　拆解进度</div><div style="height:135px"></div><div style="border-top:2px solid;padding:12px 0">当前移动</div><div style="height:105px"></div><div style="border-top:2px solid;padding:12px 0">移出顺序　/　剩余外框 A</div></div>'
document.querySelector('.foot').textContent='按答案 JSON 的 52 步逐条回放　·　A 为外框，淡化显示以便观察内部移动　·　基准 42 步　/　实际多走 10 步'
await document.fonts.ready
});await p.screenshot({path:'production/frames/lock.png'})
}finally{await b.close()}
})()
