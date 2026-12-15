module.exports=async({p,log,save})=>{log.result=await p.evaluate(()=>window.geoChecks());save()}
