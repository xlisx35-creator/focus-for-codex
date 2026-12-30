const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process')
const {randomUUID}=require('node:crypto')
const {store,chats}=require('./app/core.cjs'),link=require('./app/link.cjs')
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'focus-'))
test('priority, ownership, version conflict, completion, restart',()=>{
 const dir=temp(),a=randomUUID(),b=randomUUID(),s=store(dir)
 const x=s.apply({op:'add',title:'first'},a).task
 const y=s.apply({op:'add',title:'second'},a).task
 s.apply({op:'add',title:'foreign'},b)
 assert.equal(s.apply({op:'add',title:'second'},a).result,'exists')
 s.apply({op:'move',id:x.id,version:1,target:y.id})
 const t=s.apply({op:'take'},a).task
 assert.equal(t.id,x.id)
 assert.throws(()=>s.apply({op:'done',id:x.id,version:t.version},b))
 const w=s.apply({op:'status',id:t.id,version:t.version,status:'Жду тебя'},a).task
 assert.throws(()=>s.apply({op:'done',id:t.id,version:t.version},a))
 assert.equal(s.apply({op:'take'},a).task.id,y.id)
 assert.equal(s.apply({op:'take'},a).result,'empty')
 s.apply({op:'done',id:w.id,version:w.version},a);s.close()
 const again=store(dir)
 assert.equal(again.apply({op:'list'},a).length,1)
 assert(again.read().find(i=>i.id===x.id).done);again.close()
})
test('integration, local CLI and disconnect preserve user text',()=>{
 const home=temp(),dir=temp(),file=path.join(home,'AGENTS.md'),id=randomUUID()
 fs.writeFileSync(file,'# Existing instructions\n')
 for(let i=0;i<2;i++)link(home,dir,process.execPath,'on')
 assert.equal(fs.readFileSync(file,'utf8').split('focus-desktop:begin').length,2)
 assert.match(fs.readFileSync(file,'utf8'),/FOCUS[.]md/)
 assert(!fs.readFileSync(file,'utf8').includes('take ID'))
 assert.match(fs.readFileSync(path.join(dir,'FOCUS.md'),'utf8'),/take ID VERSION/)
 const env={...process.env,CODEX_THREAD_ID:id}
 const win=process.platform==='win32'
 const args=win?['-NoProfile','-File',path.join(dir,'focus.ps1')]:[path.join(dir,'focus')]
 const out=cp.execFileSync(win?'pwsh':'/bin/sh',[...args,'add','Пример задачи'],{env,encoding:'utf8'})
 assert.equal(JSON.parse(out).task.thread,id)
 fs.appendFileSync(file,'New note\n')
 link(home,dir,process.execPath,'off')
 assert(!fs.existsSync(path.join(dir,'FOCUS.md')))
 assert.equal(fs.readFileSync(file,'utf8').trim().replace(/\n+/g,'\n'),'# Existing instructions\nNew note')
 fs.writeFileSync(path.join(home,'session_index.jsonl'),JSON.stringify({id,thread_name:'Demo'}))
 assert.equal(chats(home)[0].label,'Demo')
})
