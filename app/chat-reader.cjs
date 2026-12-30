const {chats}=require('./core.cjs')
try{
 process.parentPort.postMessage(chats(process.argv[2]))
}catch{
 process.parentPort.postMessage(null)
}
