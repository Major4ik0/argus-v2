import {writeFileSync,rmSync} from "node:fs"
import {createSocket} from "node:dgram"
import {Buffer} from "node:buffer"
const query=Buffer.from("ffffffff54536f7572636520456e67696e6520517565727900","hex")
function socket(receive,fail){
 const s=createSocket("udp4")
 s.on("error",fail)
 s.on("message",receive)
 s.connect(27017,process.env.CS_SNOKI_DOCKER==="1"?"snoki":"127.0.0.1")
 return s
}
export function attach(ws,map){
 const peers=new Map(),roles=new Map()
 let ready=false,closed=false
 const drop=id=>{
  const p=peers.get(id)
  if(p?.lease)rmSync(p.lease,{force:true})
  p?.socket.close()
  peers.delete(id)
  roles.delete(id)
 }
 const stop=()=>{
  if(closed)return
  closed=true
  clearInterval(timer)
  probe.close()
  for(const id of peers.keys())drop(id)
  ws.close()
 }
 const probe=socket(data=>{
  if(data.length<8||data.readUInt32LE()!==0xffffffff||data[4]!==73||data[5]!==48)return
  const [,level,game]=data.toString("latin1",6).split("\0")
  if(level?.toLowerCase()!==map||game!=="cstrike")return stop()
  if(ws.readyState!==1)return
  const type=ready?"alive":"ready"
  ready=true
  ws.send(type)
 },stop)
 const ping=()=>{if(ws.readyState===1)probe.send(query)}
 const timer=setInterval(ping,3000)
 probe.once("connect",ping)
 ws.binaryType="arraybuffer"
 ws.onclose=ws.onerror=stop
 ws.onmessage=({data})=>{
  if(!ready||closed)return
  if(typeof data==="string"){
   const grant=/^role:(\d+):(vip|admin|player)$/.exec(data)
   if(grant)roles.set(Number(grant[1]),grant[2])
   if(/^leave:\d+$/.test(data))drop(Number(data.slice(6)))
   return
  }
  const bytes=Buffer.from(data),id=bytes[0]
  if(bytes.length<2||bytes.length>4097||id<2||id>254)return
  if(!peers.has(id)){
   if(peers.size>=16)return
   const udp=socket(packet=>{
    if(ws.readyState===1&&ws.bufferedAmount<524288&&packet.length<=4096)
     ws.send(Buffer.concat([Buffer.from([id]),packet]))
   },()=>drop(id))
   const state={socket:udp,second:0,count:0,pending:[]}
   peers.set(id,state)
   udp.once("connect",()=>{
    if(peers.get(id)!==state)return
    if(process.env.CS_SNOKI_DOCKER==="1"){
     const {address,port}=udp.address()
     if(!/^\d+\.\d+\.\d+\.\d+$/.test(address)||address==="0.0.0.0")return stop()
     state.lease="/run/snoki-roles/"+address+"_"+port+".txt"
     const role=roles.get(id)
     rmSync(state.lease,{force:true})
     if(role==="vip"||role==="admin")writeFileSync(state.lease,role+"\n",{mode:0o644})
    }
    for(const packet of state.pending)udp.send(packet)
    state.pending=null
   })
  }
  const p=peers.get(id),second=Math.floor(Date.now()/1000)
  if(second!==p.second){p.second=second;p.count=0}
  if(++p.count>160)return
  if(p.pending){if(p.pending.length<8)p.pending.push(bytes.subarray(1))}
  else p.socket.send(bytes.subarray(1))
 }
 return stop
}
if(process.env.MATCH_KEY&&process.env.CS_SNOKI_MAP)
 attach(new WebSocket("ws://127.0.0.1:8779/simulation",process.env.MATCH_KEY),process.env.CS_SNOKI_MAP)
