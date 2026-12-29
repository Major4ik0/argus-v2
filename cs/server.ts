import {Lobby} from "./lobby"
import {leaderboard} from "./standings"
import type {RecordLine} from "./match-log"
const port=8779
const proxyKey=process.env.CS_PROXY_KEY
if(!proxyKey)throw Error("Launch through ARGUS")
import {uniqueNick,chatText} from "./src/social"
import {maps,snoki,parseRules,type Rules} from "./src/rules"

import type {ServerWebSocket} from "bun"

const built=await Bun.build({entrypoints:["src/app.tsx"],target:"browser",define:{__SNOKI__:JSON.stringify(snoki),"process.env.NODE_ENV":'"production"'}})
if(!built.success) throw new AggregateError(built.logs)
const assets=new Map<string,Blob>([["/app.js",built.outputs[0]]])
for(const name of ["index.html","style.css","dust.bmp","game.dat","files.json"])assets.set("/"+name,Bun.file("public/"+name))
for(const name of ["xash.wasm","libref_webgl2.wasm","filesystem_stdio.wasm","libmenu.wasm","valve/extras.pk3"])assets.set("/"+name,Bun.file("vendor/xash/dist/"+name))
for(const name of ["cl_dlls/client","cl_dlls/menu","dlls/cs"])assets.set("/"+name+".wasm",Bun.file("vendor/cs/"+name+"_emscripten_wasm32.wasm"))

for(const [url,file] of assets)if(url!=="/game.dat")assets.set(url,new Blob([await file.arrayBuffer()],{type:file.type}))
if(snoki)for(const ext of ["json","dat"])assets.set("/zombi."+ext,Bun.file("public/zombi."+ext))
for(const map of maps)for(const ext of ["bsp","bmp","nav"]){
 const path="/maps/"+map+"."+ext
 if(map===snoki&&ext==="nav")continue
 assets.set(path,Bun.file("public"+path))
}
type Session={snokiRole?:string,account?:string,ticket?:string,nick:string,lastChat?:number,code:string,slot:number,bots:number,rules:Rules}
type Peer=ServerWebSocket<Session>
const stats=leaderboard(process.env.CS_DB!)
type Match={id:string,owners:Map<number,string>,results:RecordLine[],saved:Map<string,{account?:string,slot:number,nick:string,until:number}>,rules:Rules,code:string,key:string,bots:number,peers:Map<number,Peer>,child:Bun.Subprocess,
 ready:boolean,started:number,heartbeat:number,emptySince:number,next:number}
import {Outbox} from "../game-runtime/outbox.cjs"
import {dirname,join} from "node:path"
const outbox=new Outbox(join(dirname(process.env.CS_DB!), "events.json"))
const rooms=new Map<string,Match>()
const lobby=new Lobby((code,bots,rules)=>{
 if(rooms.size>=1)return false
 create(bots,rules,code)
 return true
},(name,count)=>outbox.notice(name,count))
function retire(m:Match,result?:string){
 if(rooms.get(m.code)!==m)return
 rooms.delete(m.code);lobby.remove(m.code);lobby.notice("Завершение матча");lobby.notice("Отключение игрока",clients(m))
 for(const p of m.peers.values())p.close(result?4411:4410,result||"Матч закрыт")
 if(m.child.exitCode===null)m.child.kill()
}
function create(bots:number,rules:Rules,code:string){
 const key=crypto.randomUUID()
 const native=snoki&&rules.map===snoki
 const child=Bun.spawn([process.execPath,native?"snoki.mjs":"dedicated.ts"],{
  env:{...(native?{CS_SNOKI_MAP:snoki,CS_SNOKI_DOCKER:process.env.CS_SNOKI_DOCKER||""}:{}),PATH:process.env.PATH,MATCH_KEY:key,RULES:JSON.stringify(rules),BOTS:String(bots)},stdout:"inherit",stderr:"inherit",windowsHide:true
 })
 const m:Match={id:crypto.randomUUID(),owners:new Map(),results:[],saved:new Map(),rules,code,key,bots,peers:new Map(),child,ready:false,started:Date.now(),heartbeat:Date.now(),emptySince:Date.now(),next:2}
 rooms.set(code,m)
 child.exited.then(result=>{if(rooms.get(m.code)===m)outbox.notice("Сбой");console.log("Match exit",code,result);retire(m)})
 return m
}
function clients(m:Match){return m.peers.size-Number(m.peers.has(1))}
function admit(p:Peer){
 const m=rooms.get(p.data.code)!
 if(snoki&&m.rules.map===snoki)m.peers.get(1)?.send("role:"+p.data.slot+":"+p.data.snokiRole)
 p.send(JSON.stringify({ticket:p.data.ticket,nick:p.data.nick,code:p.data.code,slot:p.data.slot,rules:rooms.get(p.data.code)!.rules}))}
setInterval(()=>{
 const now=Date.now()
 if(!rooms.size&&!lobby.rooms.size)return
 lobby.sweep()
 for(const m of rooms.values()){
  lobby.refreshSeats(m.code,[...m.peers.values()].flatMap(p=>p.data.account?[p.data.account]:[]),now)
  if(now-m.heartbeat>30000 || (!m.ready&&now-m.started>45000) ||
     (m.emptySince&&now-m.emptySince>lobby.policy.empty*1000))retire(m)
 }
},3000)
const server=Bun.serve<Session,{}>({
 hostname:"127.0.0.1",port,
 async fetch(req,srv){
  const u=new URL(req.url)
  const deny=()=>new Response(null,{status:403})
  if(!["localhost:"+port,"127.0.0.1:"+port].includes(u.host))return deny()
  if(u.pathname==="/simulation"){
   const m=[...rooms.values()].find(m=>req.headers.get("sec-websocket-protocol")===m.key)
   if(!m||m.peers.has(1))return deny()
   if(srv.upgrade(req,{data:{nick:"",code:m.code,slot:1,bots:m.bots,rules:m.rules}}))return
   return deny()
  }
  if(req.headers.get("x-cs-key")!==proxyKey)return deny()
  if(req.headers.get("x-manager")===proxyKey){
   if(u.pathname==="/_health")return new Response(null,{status:204})
   if(u.pathname==="/_manager"){
    const {policy,command:c,ack}=await req.json() as {ack?:string,policy:typeof lobby.policy,command:{action:string,code:string,player:string}|null}
    lobby.policy=policy
    if(c?.action==="purge"){for(const m of rooms.values())retire(m);for(const code of lobby.rooms.keys())lobby.remove(code)}
    else if(c?.action==="finish")for(const m of rooms.values())retire(m)
    else if(c){
     const r=lobby.rooms.get(c.code),m=rooms.get(c.code)
     if(!r)return deny()
     if(c.action==="kick"){
      if(!r.members.delete(c.player))return deny()
      r.reserved.delete(c.player);r.blocked.add(c.player)
      if(r.owner===c.player)r.owner=[...r.members][0]||""
      if(m)for(const [slot,account] of m.owners)if(account.toLowerCase()===c.player)m.owners.delete(slot)
      if(m)for(const peer of m.peers.values())if(peer.data.account?.toLowerCase()===c.player)peer.close(4403)
     }
     if(c.action==="close"||!r.members.size){
      if(m)retire(m)
      else lobby.remove(c.code)
     }
    }
    return Response.json({batch:outbox.poll(ack),connections:[...rooms.values()].reduce((n,m)=>n+clients(m),0),
     rooms:[...lobby.rooms.values()].map(r=>({name:r.name,code:r.code,owner:r.owner,members:[...r.members],
      active:r.active,bots:r.bots,locked:!!r.password,created:r.created,touched:r.touched,started:rooms.get(r.code)?.started}))})
   }
  }
  const account=decodeURIComponent(req.headers.get("x-cs-user")||"")
  if(!account)return deny()
  if(u.pathname==="/lobby"){
    const headers={"Cache-Control":"no-store"}
    if(req.method==="POST"){
     if(req.headers.get("content-type")!=="application/json"||Number(req.headers.get("content-length")??Infinity)>4096)return deny()
     try{
      const error=lobby.act(account,await req.json())
      if(error)return Response.json({error},{headers,status:400})
     }catch{return Response.json({error:"Ошибка обработки запроса"},{headers,status:400})}
    }else if(req.method!=="GET")return deny()
    return Response.json(lobby.snapshot(account),{headers})
   }
   if(u.pathname==="/stats")return Response.json(stats.report(account),{headers:{"Cache-Control":"no-store"}})
   if(u.pathname==="/account")return Response.json({username:account},{headers:{"Cache-Control":"no-store"}})
  if(u.pathname==="/room"){
   const rules=parseRules(u.searchParams)
   if(!rules)return deny()
   const code=u.searchParams.get("code")||"", bots=u.searchParams.get("bots")||"0"
   if(!/^([0-9]{6})?$/.test(code)||!/[0-6]/.test(bots)||bots.length!==1)return deny()
   if(!lobby.allowed(code,account!))return deny()
   if(srv.upgrade(req,{data:{account,snokiRole:req.headers.get("x-snoki-role")||"player",ticket:req.headers.get("x-cs-ticket")||undefined,nick:decodeURIComponent(req.headers.get("x-cs-nick")||"")||account,rules,code,slot:0,bots:Number(bots)}}))return
   return new Response(null,{status:400})
  }
  const file=assets.get(u.pathname==="/"?"/index.html":u.pathname)
  if(!file)return new Response(null,{status:404})
  const headers=new Headers({"Connection":"close","Cache-Control":"no-store","Cross-Origin-Resource-Policy":"same-origin","X-Frame-Options":"DENY"})
  if(u.pathname==="/app.js")headers.set("Content-Type","text/javascript")
  return new Response(u.pathname==="/game.dat"?Bun.file("public/game.dat"):file,{headers})
 },
 websocket:{
  maxPayloadLength:65536,idleTimeout:120,
  open(ws){
   const data=ws.data
   const m=rooms.get(data.code)
   if(!m)return ws.close(4404)
   if(data.slot===1){
    if(m.peers.has(1))return ws.close(4403)
    m.peers.set(1,ws);return
   }
   const now=Date.now()
   for(const [key,p] of m.saved)if(p.until<=now)m.saved.delete(key)
   if(data.account&&[...m.peers.values()].some(p=>p.data.account?.toLowerCase()===data.account!.toLowerCase()))return ws.close(4408)
   if(data.ticket){
    const previous=m.saved.get(data.ticket)
    if(!previous||previous.account!==data.account)return ws.close(4409)
    m.saved.delete(data.ticket)
    data.slot=previous.slot
    data.nick=data.nick||previous.nick
    m.emptySince=0
    m.peers.set(data.slot,ws);lobby.notice("Подключение")
    admit(ws)
    return
   }
   if(!lobby.policy.join||clients(m)+m.saved.size>=lobby.policy.seats-m.bots)return ws.close(4429)
   data.ticket=crypto.randomUUID()
   while(m.peers.has(m.next)||[...m.saved.values()].some(p=>p.slot===m.next))m.next=m.next===254?2:m.next+1
   data.nick=uniqueNick(data.nick,[...m.peers.values()].map(peer=>peer.data.nick).concat([...m.saved.values()].map(p=>p.nick)))
   data.slot=m.next
   if(data.account)m.owners.set(data.slot,data.account)
   m.next=m.next===254?2:m.next+1
   m.emptySince=0
   m.peers.set(data.slot,ws);lobby.notice("Подключение")
   if(m.ready)admit(ws)
  },
  message(ws,raw){
   const {slot,code}=ws.data,m=rooms.get(code)
   if(!m||m.peers.get(slot)!==ws)return
   if(typeof raw==="string"){
    if(slot!==1){
     const now=Date.now()
     if(!m.ready||!raw.startsWith("chat:")||raw.length>330||now-(ws.data.lastChat??0)<450)return
     const text=chatText(raw.slice(5))
     if(!text)return
     ws.data.lastChat=now
     const message=JSON.stringify({nick:ws.data.nick,text})
     for(const [id,p] of m.peers)if(id!==1)p.send(message)
     return
    }
    m.heartbeat=Date.now()
    if(raw.startsWith("stats:")){
     m.results=JSON.parse(raw.slice(6))
     if(process.env.CS_VERIFY)console.log("Results",raw)
     return
    }
    const end=raw.match(/^finished:(\d+):(\d+)$/)
    if(end&&m.ready){
     const result="Матч завершён · Спецназ "+end[1]+" — "+end[2]+" Террористы"
     console.log(m.code,result)
     try{
      const players=m.results.filter(p=>m.owners.has(p.slot)).map(p=>({...p,account:m.owners.get(p.slot)!}))
      stats.save({id:m.id,map:m.rules.map,ct:Number(end[1]),t:Number(end[2]),started:m.started,players})
     }catch{outbox.notice("Ошибка записи");console.error("Statistics write failed")}
     retire(m,result)
     return
    }
    if(raw==="ready"&&!m.ready){
     m.ready=true
     for(const [id,p] of m.peers)if(id!==1)admit(p)
     setTimeout(()=>{if(m.peers.get(1)===ws)ws.send("status")},6000)
    }
    return
   }
   if(!raw.length||!m.ready)return
   const target=m.peers.get(slot===1?raw[0]:1)
   if(!target||target===ws||target.getBufferedAmount()>524288)return
   const packet=Buffer.from(raw)
   packet[0]=slot
   target.sendBinary(packet)
  },
  close(ws,reason){
   const {slot,code}=ws.data,m=rooms.get(code)
   if(m?.peers.get(slot)!==ws)return
   if(slot!==1&&m.ready&&ws.data.ticket&&reason!==4001)m.saved.set(ws.data.ticket,{account:ws.data.account,slot,nick:ws.data.nick,until:Date.now()+15000})
   if(slot!==1)lobby.notice("Отключение игрока")
   if(slot!==1&&snoki&&m.rules.map===snoki)m.peers.get(1)?.send("leave:"+slot)
   m.peers.delete(slot)
   if(slot===1)retire(m)
   else if(!clients(m))m.emptySince=Date.now()
  }
 }
})
console.log(server.url.href)
