const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {DatabaseSync}=require('node:sqlite')
const {randomUUID}=require('node:crypto')
const valid=id=>typeof id==='string'&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
function clean(s,max){
 if(typeof s!=='string'||!s.trim()||s.length>max||/[\r\n\0]/.test(s))throw Error('Проверь текст, максимум '+max+' символов')
 return s.trim()
}
function chats(home){
 let db
 try{
  const file=fs.readdirSync(home).filter(x=>/^state_\d+\.sqlite$/.test(x)).sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))[0]
  db=new DatabaseSync(path.join(home,file),{readOnly:true})
  const cols=db.prepare('pragma table_info(threads)').all().map(c=>c.name)
  const title=cols.includes('name')?"coalesce(nullif(name,''),title)":"title"
  const rows=db.prepare("select id,substr("+title+",1,160) as label,cwd from threads where archived=0 and source in ('vscode','cli','mcp','appServer') order by updated_at desc").all()
  if(!rows.length)throw Error("Empty chat index")
  return rows.filter(r=>valid(r.id)&&r.label&&r.label!=='Guardian review').map(r=>({id:r.id,label:r.label.slice(0,160),project:path.basename(r.cwd||'').slice(0,60)}))
 }catch{
  try{
   const seen=new Set()
   return fs.readFileSync(path.join(home,'session_index.jsonl'),'utf8').split('\n').reverse().flatMap(line=>{
    try{const r=JSON.parse(line);if(valid(r.id)&&r.thread_name&&r.thread_name!=='Guardian review'&&!seen.has(r.id)){seen.add(r.id);return [{id:r.id,label:r.thread_name.slice(0,160),project:'Codex'}]}}catch{}
    return []
   })
  }catch{return null}
 }finally{db?.close()}
}
function store(dir){
 fs.mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(path.join(dir,'tasks.sqlite'))
 db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, body TEXT NOT NULL);')
 db.prepare("INSERT OR IGNORE INTO state VALUES(1,'[]')").run()
 const read=()=>JSON.parse(db.prepare('SELECT body FROM state WHERE id=1').get().body)
 function apply(req,thread){
  const local=thread===undefined
  if(!local&&!valid(thread))throw Error('Нет ID чата Codex')
  db.exec('BEGIN IMMEDIATE')
  try{
   const all=read(), active=all.filter(t=>!t.done&&(local||t.thread===thread))
   const {op,id,version}=req
   let t,out
   if(op==='list')out=local?all:active
   else if(op==='add'){
    const title=clean(req.title,180)
    const linked=local?req.thread||'':thread
    if(linked&&!valid(linked))throw Error('Неверный ID чата')
    t=active.find(a=>a.thread===linked&&a.title.toLowerCase()===title.toLowerCase())
    if(t)out={result:'exists',task:t}
    else{
     t={id:randomUUID(),thread:linked,title,project:String(req.project||'').trim().slice(0,60),status:clean(req.status||'В плане',24),done:0,version:1}
     all.unshift(t);out={result:'added',task:t}
    }
   }else{
    if(op==='take'&&!id){
     t=active.find(a=>a.status==='В плане')
     if(!t)out={result:'empty'}
    }else{
     t=(local?all:active).find(a=>a.id===id)
     if(!t||t.version!==Number(version))throw Error('Задача изменилась или недоступна. Обнови список.')
    }
    if(t){
     if(op==='take')t.status='В работе'
     else if(op==='status'){
      const value=clean(req.status,24)
      if(/^(готово|выполнено|done)$/i.test(value))throw Error('Используй done')
      t.status=value
     }else if(op==='done')t.done=Date.now()
     else if(local&&op==='restore'){t.done=0;t.status='В плане'}
     else if(local&&op==='delete')all.splice(all.indexOf(t),1)
     else if(local&&op==='edit'){
      if(req.thread&&!valid(req.thread))throw Error('Неверный чат')
      Object.assign(t,{title:clean(req.title,180),project:String(req.project||'').trim().slice(0,60),thread:req.thread||'',status:clean(req.status,24)})
     }else if(local&&op==='move'){
      const dest=active.find(a=>a.id===req.target)
      if(!dest||t.done||dest===t)throw Error('Обнови список')
      all.splice(all.indexOf(t),1);all.splice(all.indexOf(dest)+(req.after?1:0),0,t)
     }else throw Error('Unknown command')
     if(op!=='move')t.version++
     out={result:op,task:t}
    }
   }
   if(op!=='list'&&!['empty','exists'].includes(out.result))db.prepare('UPDATE state SET body=? WHERE id=1').run(JSON.stringify(all))
   db.exec('COMMIT');return out
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {read,apply,close:()=>db.close()}
}
module.exports={store,chats,valid}
if(require.main===module){
 try{
  const [op,a,b,c]=process.argv.slice(2),thread=process.env.CODEX_THREAD_ID
  if(!valid(thread)||!['list','add','take','status','done'].includes(op))throw Error('Use inside Codex: list | add TITLE [STATUS] | take [ID VERSION] | status ID VERSION TEXT | done ID VERSION')
  const req=op==='add'?{op,title:a,status:b,project:path.basename(process.cwd())}:{op,id:a,version:b,status:c}
  const s=store(__dirname)
  const result=s.apply(req,thread);s.close()
  console.log(JSON.stringify(result))
 }catch(e){console.error(e.message);process.exitCode=1}
}
