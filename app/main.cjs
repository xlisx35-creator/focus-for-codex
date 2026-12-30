const {app,BrowserWindow,ipcMain,shell,dialog,screen}=require('electron')
const path=require('node:path'),fs=require('node:fs'),os=require('node:os')
const {store,valid}=require('./core.cjs'),link=require('./link.cjs')
const dir=app.commandLine.getSwitchValue('user-data-dir')||path.join(app.getPath('appData'),'Focus Desktop')
app.setName('Focus Desktop');app.setPath('userData',dir)
const home=process.env.CODEX_HOME||path.join(os.homedir(),'.codex')
let pendingChats,chatCache
function readChats(){
 if(chatCache && Date.now()-chatCache.time<10000)return chatCache.rows
 if(!pendingChats){
  pendingChats=new Promise(resolve=>{
   const child=require('electron').utilityProcess.fork(path.join(__dirname,'chat-reader.cjs'),[home],{serviceName:'Focus chat list'})
   const timeout=setTimeout(()=>{child.kill();resolve(null)},6000)
   child.once('message',rows=>{
    if(Array.isArray(rows)&&rows.length)chatCache={time:Date.now(),rows}
    resolve(rows)
   })
   child.once('exit',()=>{clearTimeout(timeout);resolve(null)})
  }).finally(()=>{pendingChats=null})
 }
 return pendingChats
}
let win,db,config={},cfg=path.join(dir,'window.json')
const save=()=>fs.writeFileSync(cfg,JSON.stringify(config))
if(!app.requestSingleInstanceLock())app.quit()
else{
app.on('second-instance',()=>{win?.show();win?.focus()})
app.on('window-all-closed',()=>app.quit())
app.whenReady().then(()=>{
 db=store(dir)
 try{config=JSON.parse(fs.readFileSync(cfg,'utf8'))}catch{}
 const a=screen.getPrimaryDisplay().workArea
 const pos=screen.getAllDisplays().some(({workArea:b})=>config.x>=b.x&&config.y>=b.y&&config.x+356<=b.x+b.width&&config.y+64<=b.y+b.height)
 win=new BrowserWindow({width:356,height:365,x:pos?config.x:a.x+a.width-376,y:pos?config.y:a.y+48,frame:false,transparent:true,resizable:false,show:false,alwaysOnTop:config.pin!==false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:path.join(__dirname,'preload.cjs')}})
 win.setMenu(null)
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.on('moved',()=>{[config.x,config.y]=win.getPosition();save()})
 win.on('closed',()=>{db.close();win=null})
 const info=()=>({pin:win.isAlwaysOnTop(),linked:link(home,dir,process.execPath),seen:config.seen,theme:config.theme==='light'?'light':'dark'})
 ipcMain.handle('focus',async(event,op,p)=>{
  if(event.senderFrame!==win.webContents.mainFrame)throw Error('Access denied')
  switch(op){
   case 'info':return info()
   case 'limits':return require('./limits.cjs')(home)
   case 'theme':
    if(!['light','dark'].includes(p))throw Error('Неизвестная тема')
    config.theme=p;save();return info()
   case 'pin':config.pin=!win.isAlwaysOnTop();win.setAlwaysOnTop(config.pin);save();return info()
   case 'size':{
    const b=screen.getDisplayMatching(win.getBounds()).workArea
    const h=Math.min(Math.max(60,Math.ceil(p)),b.height-16)
    const [x,y]=win.getPosition();win.setBounds({x,y:Math.min(y,b.y+b.height-h),width:356,height:h});return
   }
   case 'close':win.close();return
   case 'later':config.seen=true;save();return info()
   case 'link':link(home,dir,process.execPath,p?'on':'off');config.seen=true;save();return info()
   case 'chats':return readChats()
   case 'developer':await shell.openExternal('https://t.me/Nikolay_Shev');return
   case 'open':if(valid(p))await shell.openExternal('codex://threads/'+p);return
   case 'tasks':return db.read()
   case 'apply':return db.apply(p)
  }
 })
 win.loadFile(path.join(__dirname,'index.html'))
 win.once('ready-to-show',()=>win.show())
}).catch(e=>{dialog.showErrorBox('Focus Desktop',e.message);app.quit()})
}


