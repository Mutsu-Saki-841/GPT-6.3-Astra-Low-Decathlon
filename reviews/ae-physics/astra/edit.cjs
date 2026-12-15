module.exports=async({p,file,out,log,save,shot,wait,fs,hash})=>{
p.setDefaultTimeout(6000)
let L=s=>p.locator(s).first(),act=async a=>L('[data-a="'+a+'"]').click(),input=async(s,v)=>{let l=L(s);await l.fill(String(v));await l.press('Control+Enter');await wait(100)},scrub=async t=>{let r=await L('#ruler').boundingBox();await p.mouse.click(r.x+r.width*t/15,r.y+13);await wait(90)},make=async k=>{await act('create');await act('make:'+k)},x='input[data-v=pos][data-i="0"]',get=()=>L(x).inputValue(),dump=async f=>{let down=p.waitForEvent('download');await act('save');await (await down).saveAs(file(f+'.json'));return JSON.parse(fs.readFileSync(file(f+'.json')))},stage=async f=>hash(await L('#stage').screenshot({path:file(f+'.png')})),step=async(name,fn)=>{try{await fn();log[name]='ok'}catch(e){log[name]=e.message.slice(0,260)}save()};
await step('sample',async()=>{
await p.evaluate(()=>{window.oscs=0;let f=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){window.oscs++;return f.call(this)}})
await scrub(7.8);await act('play');await wait(780);await act('play');log.oscs=await p.evaluate(()=>window.oscs);log.playtime=await L('#time').textContent()
await scrub(8.33);log.old=await stage('fire');await input('[data-v=text]','金');log.new=await stage('gold');await shot('replace');await scrub(12);await scrub(8.33);log.repeat=await stage('goldAgain');await act('undo');log.undo=await stage('fireUndo');await act('redo');log.redo=await stage('goldRedo');let data=await dump('edited-demo');log.text=data[0].comps[0].layers[0].v.text
})
await step('timeline',async()=>{
await act('file');await act('new');await shot('empty');await make('矩形');await act('anim:pos');await scrub(4);await input(x,1000);await scrub(2);log.mid=await get();log.keys=await p.locator('.diamond').evaluateAll(els=>els.map(e=>e.title));await shot('keys');await act('prop:pos');await shot('graph');await act('speed');await shot('speed');await act('tab:0')
})
await step('expressions',async()=>{
await act('tab:0');await make('椭圆');await act('expr:rotation');let e='[data-ex=rotation]';log.references=[]
for(let v of ['thisComp.layer("矩形").transform.position.valueAtTime(time-1)[0]','wiggle(2,12)','thisLayer.transform.rotation+1','value+time*5']){
await input(e,v);log.references.push([v,await L('[data-v=rotation]').inputValue(),await L('#status').textContent()]);if(v.includes('thisLayer'))await shot('cycle')}
await shot('expressions')
})
await step('saveOpen',async()=>{
const before=await dump('roundtrip');log.layers=before[0].comps[0].layers.map(l=>l.name);await act('file');await act('new');await L('#file').setInputFiles(file('roundtrip.json'));await wait(400);let after=await dump('reopened');log.same=JSON.stringify(before)===JSON.stringify(after);log.afterReload=await L('[data-v=rotation]').inputValue();await input(x,381);log.nextEdit=await get();await act('undo');log.prevEdit=await get();await act('redo');log.afterRedo=await get();await shot('reload')})
await step('nodes',async()=>{await act('tab:2');for(let name of ['几何输入','圆环分布','显示输出']){await act('add:nodes');await act('op:nodes:'+name)}await act('output:0');await act('input:1:input');await act('output:1');await act('input:2:input');await shot('nodes');log.nodeData=(await dump('network'))[0].comps[0].layers[0].nodes})
}
