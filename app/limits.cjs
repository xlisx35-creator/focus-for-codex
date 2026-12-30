const fs=require('node:fs'),path=require('node:path')
module.exports=function limits(home){
 const now=Date.now()
 const files=[]
 for(let day=0;day<8;day++){
  const date=new Date(now-day*86400000)
  const dir=path.join(home,'sessions',String(date.getFullYear()),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0'))
  try{
   for(const name of fs.readdirSync(dir)){
    if(!name.endsWith('.jsonl'))continue
    const file=path.join(dir,name)
    files.push({file,time:fs.statSync(file).mtimeMs})
   }
  }catch{}
 }
 let latest=0,rows=[]
 for(const {file,time} of files.sort((a,b)=>b.time-a.time).slice(0,12)){
  if(time<latest)break
  let fd
  try{
   fd=fs.openSync(file,'r')
   const size=fs.fstatSync(fd).size
   const buf=Buffer.alloc(Math.min(size,262144))
   fs.readSync(fd,buf,0,buf.length,size-buf.length)
   for(const line of buf.toString().split('\n').reverse()){
    if(!line.includes('"rate_limits"'))continue
    let event
    try{event=JSON.parse(line)}catch{continue}
    const r=event.payload?.rate_limits,updated=Date.parse(event.timestamp)
    if(r?.limit_id!=='codex'||!(updated>latest))continue
    latest=updated
    rows=[r.primary,r.secondary].filter(w=>w&&Number.isFinite(w.used_percent)&&w.window_minutes>0&&w.resets_at*1000>now).map(w=>({
     left:Math.max(0,Math.min(100,Math.round(100-w.used_percent))),minutes:w.window_minutes,reset:w.resets_at*1000,updated
    })).sort((a,b)=>a.reset-b.reset)
    break
   }
  }catch{}finally{if(fd!==undefined)fs.closeSync(fd)}
 }
 return rows
}
