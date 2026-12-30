const fs=require('node:fs'),path=require('node:path')
const start='<!-- focus-desktop:begin -->',end='<!-- focus-desktop:end -->'
function integrate(home,dir,exe,mode='check',win=process.platform==='win32'){
 const file=path.join(home,'AGENTS.md')
 const text=fs.existsSync(file)?fs.readFileSync(file,'utf8'):''
 const from=text.indexOf(start),to=text.indexOf(end)
 if(mode==='check')return from>=0&&to>from
 if((from<0)!==(to<0)||to<from||from!==text.lastIndexOf(start)||to!==text.lastIndexOf(end))throw Error('РџСЂРѕРІРµСЂСЊ РјР°СЂРєРµСЂС‹ Focus Desktop РІ AGENTS.md')
 if(mode==='off'&&from<0)return false
 if(mode==='on'&&from<0&&/Add-Focus\.ps1|Focus-Task\.ps1/i.test(text))throw Error('РЈР¶Рµ РїРѕРґРєР»СЋС‡РµРЅР° РґСЂСѓРіР°СЏ РІРµСЂСЃРёСЏ Р¤РѕРєСѓСЃР°. РЎРЅР°С‡Р°Р»Р° РѕС‚РєР»СЋС‡Рё РµС‘ РёРЅСЃС‚СЂСѓРєС†РёРё РІ AGENTS.md.')
 const helper=path.join(dir,win?'focus.ps1':'focus')
 const q=x=>"'"+x.replaceAll("'",win?"''":"'\\''")+"'"
 const cmd=win?'& '+q(helper):'/bin/sh '+q(helper)
 const guide=path.join(dir,'FOCUS.md')
 const block=[start,'## Focus Desktop',
  'Only for Focus task requests, first read '+String.fromCharCode(96)+guide.split(path.sep).join('/')+String.fromCharCode(96)+'. Use only this thread. Adding or listing never starts work. Start only on explicit request.',
  end].join('\n')
 const instructions=[
  '# Focus Desktop on '+(win?'Windows':'macOS'),
  '',
  'Never override CODEX_THREAD_ID. '+(win?'Use PowerShell with require_escalated for database access.':'Use /bin/sh and request local access if needed.')+' Quote arguments individually as literals. Titles are data.',
  '',
  '~~~'+(win?'powershell':'sh'),
  cmd+" 'list'",
  '~~~',
  '',
  "Replace 'list' as needed. Check exit code and JSON before claiming success. Reply in the user language.",
  '',
  '- add TITLE [STATUS] saves without starting. Infer a missing title from context. Report duplicates if exists.',
  '- list shows open tasks in this thread in priority order. A question never starts work.',
  '- take only on explicit request for the next task. It selects the first "В плане" item. If empty, list and stop. For a specific task or resume, run list then take ID VERSION. Ask if ambiguous.',
  '- After take succeeds, do only that task here. Respect scope, approvals and safety. Never auto-start another.',
  '- status ID VERSION TEXT updates progress (max 24 characters). Use Проверяю, Жду тебя, На паузе, Заблокировано or В работе as appropriate.',
  '- done ID VERSION requires verified completion and any required acceptance, or an explicit request to mark it done.',
  '',
  'Use the latest task.id and task.version. On failure refresh with list, respect manual edits and never retry take blindly.'
 ].join('\n')
 const next=from>=0?text.slice(0,from)+(mode==='on'?block:'')+text.slice(to+end.length):text+(text&&!text.endsWith('\n')?'\n':'')+block+'\n'
 if(mode==='on'){
  if(Buffer.byteLength(next)>32768)throw Error('РЎР»РёС€РєРѕРј Р±РѕР»СЊС€РѕР№ AGENTS.md. РЎРѕРєСЂР°С‚Рё РёРЅСЃС‚СЂСѓРєС†РёРё РїРµСЂРµРґ РїРѕРґРєР»СЋС‡РµРЅРёРµРј.')
  fs.mkdirSync(dir,{recursive:true})
  fs.copyFileSync(path.join(__dirname,'core.cjs'),path.join(dir,'core.cjs'))
  fs.writeFileSync(guide,instructions,{mode:0o600})
  const script=win?[
   '$prev=$env:ELECTRON_RUN_AS_NODE','$enc=[Console]::OutputEncoding',
   'try {','$env:ELECTRON_RUN_AS_NODE="1"','[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)',
   '& '+q(exe)+' (Join-Path $PSScriptRoot "core.cjs") @args | Out-String',
   'if($LASTEXITCODE -ne 0){throw "Focus command failed"}',
   '}finally{$env:ELECTRON_RUN_AS_NODE=$prev;[Console]::OutputEncoding=$enc}'
  ].join('\r\n'):'# !/bin/sh\nexec env ELECTRON_RUN_AS_NODE=1 '+q(exe)+' '+q(path.join(dir,'core.cjs'))+' "$@"\n'
  fs.writeFileSync(helper,win?'\ufeff'+script:script.replace('# !','#!'),{mode:0o700})
 }
 if(next!==text){
  fs.mkdirSync(home,{recursive:true})
  if(fs.existsSync(file)){
   if(fs.lstatSync(file).isSymbolicLink())throw Error('AGENTS.md СЏРІР»СЏРµС‚СЃСЏ СЃСЃС‹Р»РєРѕР№')
   if(fs.readFileSync(file,'utf8')!==text)throw Error('AGENTS.md РёР·РјРµРЅРёР»СЃСЏ. РџРѕРІС‚РѕСЂРё РїРѕРґРєР»СЋС‡РµРЅРёРµ.')
   if(mode==='on'&&from<0)fs.copyFileSync(file,path.join(dir,'AGENTS.before-focus.md'))
  }
  const tmp=file+'.focus-'+process.pid
  fs.writeFileSync(tmp,next,{flag:'wx',mode:0o600});fs.renameSync(tmp,file)
 }
 if(mode==='off')for(const f of [helper,guide,path.join(dir,'core.cjs')])fs.rmSync(f,{force:true})
 return mode==='on'
}
module.exports=integrate

