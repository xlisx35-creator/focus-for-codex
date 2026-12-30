const $=id=>document.getElementById(id),page=$('page'),api=window.focusAPI.call
let state,tasks=[],mode='list',historyOpen=false,drag,latest=0
const el=(tag,text,cls='')=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n}
function button(text,fn,cls='',tip=text){
 const b=el('button',text,cls);b.title=tip;b.onclick=fn;return b
}
function error(e){$('msg').hidden=false;$('msg').textContent=e.message.split('Error: ').pop()}
window.onunhandledrejection=e=>error(e.reason)
function reset(name){mode=name;$('limits').hidden=name!=='list';page.replaceChildren();$('msg').hidden=true;$('mini').textContent=name==='mini'?'+':'−'}
function header(){
 const done=tasks.filter(t=>t.done).length
 $('count').textContent=done+' / '+tasks.length
 $('pin').classList.toggle('on',state.pin);$('pin').textContent=state.pin?'◆':'◇'
}
$('quit').onclick=()=>api('close')
$('pin').onclick=async()=>{state=await api('pin');header()}
$('mini').onclick=()=>{if(mode==='mini')list();else if(mode==='list')reset('mini');else list()}
$('settings').onclick=()=>settings()
function applyTheme(){
 document.documentElement.dataset.theme=state.theme
 for(const b of page.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(b.dataset.choice===state.theme))
}
function settings(welcome=false){
 reset('settings')
 if(!welcome){
  const row=el('div','','pair appearance'),choices=el('div','','flex themes')
  for(const [key,name] of [['light','Светлая'],['dark','Тёмная']]){
   const b=button(name,async()=>{state=await api('theme',key);applyTheme()})
   b.dataset.choice=key
   choices.append(b)
  }
  row.append(el('b','Тема'),choices)
  page.append(row);applyTheme()
 }
 const linked=state.linked
 page.append(el('h3',linked?'Codex подключён':'Связать Фокус с Codex?'),
 el('p',linked?'В новом чате напиши "Добавь в Фокус" или "Возьми следующую задачу из Фокуса". Отключение удалит инструкции Фокуса и сохранит задачи.':'Фокус добавит свой блок в AGENTS.md в папке Codex и сохранит копию файла, если он есть. Для выбора чата приложение читает названия и проекты на этом компьютере.'),
 el('p','Задачи хранятся локально. По команде Codex получает список дел текущего чата и обновляет статусы.'))
 const bar=el('div','','flex')
 bar.append(button(linked?'Отключить':'Подключить',async()=>{state=await api('link',!linked);if(state.linked)settings();else list()},linked?'warn':'primary'),button(state.seen?'К списку':'Позже',async()=>{state=await api('later');list()},linked?'primary':''))
 page.append(bar)
 if(!welcome){
  const credit=el('small','Разработчик ','credit')
  const profile=el('a','@Nikolay_Shev')
  profile.href='https://t.me/Nikolay_Shev'
  profile.title='Открыть профиль в Telegram'
  profile.onclick=e=>{e.preventDefault();api('developer')}
  credit.append(profile)
  page.append(credit)
 }
}
async function refresh(force=false){
 const n=++latest,rows=await api('tasks')
 if(n!==latest||drag)return
 if(force||JSON.stringify(tasks)!==JSON.stringify(rows)){
  tasks=rows;header();if(mode==='list')list()
 }
}
async function change(op,t,extra={}){
 const r=await api('apply',{op,id:t?.id,version:t?.version,...extra})
 mode='list';await refresh(true)
 if(r.result==='exists')error(Error('Такая задача уже есть в списке'))
}
function card(t){
 const n=el('div','',t.done?'row done':'row')
 if(!t.done){
  const g=button('⠿',null,'grip','Перетащить');g.draggable=true
  g.ondragstart=e=>{drag=t;e.dataTransfer.setData('text/plain',t.id);e.dataTransfer.effectAllowed='move';e.dataTransfer.setDragImage(n,12,16)}
  g.ondragend=()=>{drag=null;document.querySelectorAll('.before,.after').forEach(x=>x.classList.remove('before','after'))}
  n.append(g)
  const below=e=>e.clientY>n.getBoundingClientRect().top+n.offsetHeight/2
  n.ondragover=e=>{if(!drag||drag===t)return;e.preventDefault();n.className='row '+(below(e)?'after':'before')}
  n.ondragleave=e=>{if(!n.contains(e.relatedTarget))n.className='row'}
  n.ondrop=e=>{e.preventDefault();if(!drag||drag===t)return;const a=drag;drag=null;change('move',a,{target:t.id,after:below(e)})}
 }
 const check=button(t.done?'✓':'',()=>change(t.done?'restore':'done',t),'check',t.done?'Вернуть':'Готово')
 const body=button('',()=>edit({...t}),'body',t.title)
 const info=el('small')
 info.append(el('span',t.done?'Готово':t.status,t.done?'on':t.status.startsWith('Жду')?'wait':''),t.project)
 body.append(el('b',t.title),info);n.append(check,body)
 if(t.thread)n.append(button('↗',()=>api('open',t.thread),'purple','Открыть чат Codex'))
 return n
}
function list(){
 const offset=page.querySelector('.list')?.scrollTop||0
 reset('list');header()
 const done=tasks.filter(t=>t.done).sort((a,b)=>b.done-a.done),left=tasks.length-done.length
 const stats=el('div','','pair'),bar=el('div','','bar'),fill=el('b')
 stats.append(el('b',!left&&done.length?'Всё сделано! ✓':'Готово '+done.length+' из '+tasks.length,'mint'),el('small','Осталось '+left))
 fill.style.width=100*done.length/(tasks.length||1)+'%';bar.append(fill)
 const actions=el('div','','flex')
 actions.append(button('＋  Задача',()=>edit({}),'primary'),button('Чаты Codex',()=>pick({}),'purple'))
 const rows=el('div','','list')
 for(const t of tasks)if(!t.done)rows.append(card(t))
 if(done.length){
  const today=done.filter(t=>new Date(t.done).toDateString()===new Date().toDateString()).length
  rows.append(button((historyOpen?'▾':'▸')+'  Выполнено '+done.length+'   ·   сегодня '+today,()=>{historyOpen=!historyOpen;list()},'history'))
  if(historyOpen)for(const t of done)rows.append(card(t))
 }
 if(!tasks.length){
  const empty=el('div','','empty')
  empty.append(el('b','С чего начнём?'),el('br'),'Добавь дело или выбери чат Codex.')
  rows.append(empty)
 }
 page.append(stats,bar,actions,rows);rows.scrollTop=offset
}
function input(name,value,max){
 const i=el('input');i.maxLength=max;i.value=value||'';i.placeholder=name;page.append(el('label',name),i);return i
}
function edit(t){
 reset('edit')
 const title=input('Задача',t.title,180),status=input('Статус',t.status||'В плане',24),pills=el('div','','flex compact')
 for(const s of ['В плане','В работе','Жду тебя'])pills.append(button(s,()=>status.value=s,'purple'))
 page.append(pills)
 const project=input('Проект',t.project,60)
 const read=()=>({...t,title:title.value,status:status.value,project:project.value})
 const line=el('div','','flex')
 line.append(button(t.thread?'↗ '+(t.chat||t.project||'Чат Codex'):'＋  Привязать чат',()=>pick(read()),'purple wide'))
 if(t.thread)line.append(button('×',()=>edit({...read(),thread:'',chat:''}),'','Отвязать чат'))
 const save=()=>change(t.id?'edit':'add',t,read())
 const bar=el('div','','flex actions');bar.append(button('Сохранить',save,'primary'),button('Отмена',list))
 if(t.id)bar.append(button('Удалить',e=>{e.target.textContent='Точно?';e.target.onclick=()=>change('delete',t)},'warn'))
 page.append(line,bar);title.onkeydown=e=>{if(e.key==='Enter')save()};title.focus();title.select()
}
async function pick(t){
 reset('pick')
 const q=input('Поиск по чату или проекту','',100),rows=el('div','','list')
 page.append(rows,button('Назад',()=>Object.keys(t).length?edit(t):list(),'wide actions'));q.focus()
 rows.classList.add('chat-list')
 rows.append(el('p','Загружаю чаты…'))
 let choices
 try{choices=await api('chats')}catch{choices=null}
 if(!page.contains(rows))return
 if(!choices){
  rows.replaceChildren(el('p','Не удалось загрузить список чатов.'),button('Повторить',()=>pick(t),'purple'))
  return
 }
 q.oninput=()=>{
  rows.replaceChildren()
  rows.scrollTop=0
  for(const c of choices.filter(c=>(c.project+' '+c.label).toLowerCase().includes(q.value.trim().toLowerCase())).slice(0,60)){
   const n=el('div','','row'),b=button('',()=>edit({...t,title:t.title||c.label,project:c.project,thread:c.id,chat:c.label}),'body',c.label)
   b.append(el('b',c.label),el('small',c.project));n.append(b);rows.append(n)
  }
  if(!rows.childElementCount)rows.append(el('p',choices.length?'Ничего не найдено':'Открой Codex и создай чат на этом компьютере.'))
 }
 q.oninput()
}
document.onkeydown=e=>{if(e.key==='Escape')list()}
function fitWindow(){
 const footer=$('limits')
 const extra=footer.offsetHeight?footer.offsetHeight-1:0
 document.documentElement.style.setProperty('--footer-height',extra+'px')
 api('size',document.querySelector('main').scrollHeight+2+extra)
}
const observer=new ResizeObserver(fitWindow)
observer.observe(page)
observer.observe($('limits'))
async function limits(){
 const footer=$('limits')
 const rows=await api('limits')
 footer.replaceChildren()
 const now=new Date()
 const tomorrow=new Date(now)
 tomorrow.setDate(now.getDate()+1)
 for(const {left,minutes,reset,updated} of rows){
  const ring=el('div','','ring')
  ring.style.setProperty('--amount',left+'%')
  const date=new Date(reset)
  const time=date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})
  const day=date.toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})
  const when=date.toDateString()===now.toDateString()?time:
   date.toDateString()===tomorrow.toDateString()?'завтра':day
  const label=minutes===10080?'Неделя':minutes+' мин'
  ring.title=label+' · осталось '+left+'% · сброс '+day+' в '+time+' · данные от '+new Date(updated).toLocaleString('ru-RU')
  ring.setAttribute('aria-label',ring.title)
  ring.append(el('b',left+'%'),el('small','↻ '+when))
  if(rows.length>1){
   const group=el('div','','window-limit')
   const period=minutes%1440===0?minutes/1440+' д':minutes%60===0?minutes/60+' ч':minutes+' м'
   group.append(ring,el('small',period))
   footer.append(group)
  }else footer.append(ring)
 }
 fitWindow()
}
async function init(){
 state=await api('info');applyTheme();await refresh(true);if(!state.seen&&!state.linked)settings(true)
 limits();setInterval(limits,30000)
 setInterval(()=>refresh(),1300)
}
init()



