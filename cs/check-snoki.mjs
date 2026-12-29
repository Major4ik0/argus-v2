import {strict as assert} from "node:assert"
import {attach} from "./snoki.mjs"
const map=process.argv[2]||"zm_dust2_final"
const pending=new Set([2,3])
const timer=setTimeout(()=>{throw Error("HLDS timeout")},9000)
const server=Bun.serve({
 hostname:"127.0.0.1",port:0,
 fetch(req,s){if(!s.upgrade(req))return new Response(null,{status:400})},
 websocket:{
  message(ws,msg){
   if(msg==="alive")return
   if(msg==="ready"){
    for(const id of pending)setTimeout(()=>ws.sendBinary(Buffer.concat([Buffer.from([id]),Buffer.from("ffffffff54536f7572636520456e67696e6520517565727900","hex")])),600*(id-1))
    return
   }
   assert.equal(msg[5],73)
   assert.equal(msg.toString("latin1",7).split("\0")[1].toLowerCase(),map)
   assert(pending.delete(msg[0]))
   console.log("HLDS protocol",msg[6],"slot",msg[0],map)
   ws.send("leave:"+msg[0])
   if(!pending.size){clearTimeout(timer);ws.close();server.stop()}
  }
 }
})
attach(new WebSocket("ws://127.0.0.1:"+server.port+"/simulation"),map)
