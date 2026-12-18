import {Arena} from "./src/world"
const arena=new Arena(JSON.parse(process.env.RULES!),Number(process.env.BOTS))
const ws=new WebSocket("ws://127.0.0.1:8779/simulation",process.env.MATCH_KEY!)
ws.binaryType="arraybuffer"
ws.onopen=()=>ws.send("ready")
ws.onclose=()=>process.exit(0)
ws.onmessage=e=>{
 if(typeof e.data==="string")return
 const b=new Uint8Array(e.data)
 if(b.length>512)return
 try{arena.input(b[0],JSON.parse(new TextDecoder().decode(b.subarray(1))))}catch{}
}
setInterval(()=>{
 if(ws.readyState!==1||arena.over)return
 arena.tick()
 if(arena.clock%100===0)ws.send("alive")
 const users=arena.players.filter(p=>p.slot>0)
 const bytes=new TextEncoder().encode(" "+JSON.stringify(arena.state()))
 for(const p of users){bytes[0]=p.slot;ws.send(bytes.slice())}
 if(arena.over){
  ws.send("stats:"+JSON.stringify(users.map(p=>({...p,team:p.team===2?"CT":"TERRORIST"}))))
  ws.send("finished:"+arena.score[2]+":"+arena.score[1])
 }
},50)
