module.exports=async({p,file,fs,wait,shot,log,save})=>{
let data=JSON.parse(fs.readFileSync(file('roundtrip.json'))),ls=data[0].comps[0].layers,l=ls.find(l=>l.type=='矩形')
data[2]=[l.id];data[3]=2;ls[0].show=false
const load=async()=>{await p.locator('#file').setInputFiles({name:'curve.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await wait(180)}
await load()
const box=await p.locator('#hud').boundingBox(),xy=(x,y)=>[box.x+box.width*x/1280,box.y+box.height*y/720],a=async x=>p.locator('[data-a="'+x+'"]').first().click()
await a('guide');await shot('beforeSpatial');await p.mouse.dblclick(...xy(640,360));await wait(260);await shot('afterSpatial');log.doubleClick=log.errors.slice();save();
l.keys.pos[0].out=[100,-300,0];l.keys.pos[1].in=[-100,-200,0];await load();await wait(200);await shot('openSpatial');log.loaded=log.errors.slice();log.status=await p.locator('#status').textContent();save()
}
