const path=require('path'), fs=require('fs');
const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:path.resolve('web-tools/chrome-win64/chrome.exe'),headless:true,args:['--disable-background-networking','--mute-audio']});
 try{
 const p=await b.newPage();
 const blocks=Array.from({length:10},(_,i)=>Array.from({length:24},(_,j)=>i*24+j));
 blocks.push([0,9,21,31,38,47,60,72,77,87,100,111],[122,129,142,150,156,162,168,177,183,186,189,194],[196,201,207,210,216,222,228,235,239,'60-4799','60-0','loop']);
 for(const [i,list] of blocks.entries()){
 const w=i<10?320:576,cols=i<10?4:3,h=w/16*9;
 await p.setViewportSize({width:w*cols,height:(h+18)*list.length/cols});
 fs.writeFileSync(path.join(__dirname,'view.html'),'<style>body{margin:0;background:#131826;color:white;font:14px/18px monospace;display:grid;grid-template-columns:repeat('+cols+',1fr)}img{width:100%;display:block}</style>'+list.map(j=>'<div><img src="'+(typeof j==='number'?'frames/'+j:j)+'.jpg">'+(typeof j==='number'?j+' / '+(j/3).toFixed(2)+'s':j)+'</div>').join(''));
 await p.goto(require('url').pathToFileURL(path.join(__dirname,'view.html')).href);await p.waitForFunction(()=>[...document.images].every(x=>x.naturalWidth>0),null,{timeout:4000}); await p.screenshot({type:'jpeg',quality:94,path:path.join(__dirname,'contact'+i+'.jpg')});
 }
 }finally{await b.close()}
})()
