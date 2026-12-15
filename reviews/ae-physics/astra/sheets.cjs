module.exports=async({p,file,shot,pathToFileURL,fs})=>{
const ae=file('x').includes('ae-editor'),runs=JSON.parse(fs.readFileSync(file('preview.json'))).runs;
let list=runs.flatMap(o=>o.samples.map(([f],i)=>[f,o.id+' '+(i/o.fps).toFixed(2)]))
let w=ae?392:320,h=w*9/16,n=ae?15:24;
for(let j=0;j<list.length;j+=n){
const items=list.slice(j,j+n)
let doc='<style>body{margin:0;background:#101423;color:white;display:grid;grid-template-columns:repeat('+(ae?3:4)+',1fr);font:14px/18px monospace}img{display:block;width:100%}.frame{width:'+w+'px;height:'+h+'px;overflow:hidden}'+(ae?'img{width:173%;transform:translate(-20%,-8%)}':'')+'</style>'+items.map(([f,t])=>'<div><div class=frame><img src="'+f+'.jpg"></div>'+t+'</div>').join('')
fs.writeFileSync(file('index-frames.html'),doc);await p.setViewportSize({width:w*(ae?3:4),height:Math.ceil((h+18)*Math.ceil(items.length/(ae?3:4)))});
await p.goto(pathToFileURL(file('index-frames.html')).href);await shot('sheet'+(j/n))
}
}
