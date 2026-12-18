import assert from "node:assert/strict"
import {maps,layout} from "./src/assets"
import {Arena,ray} from "./src/world"
import {defaults} from "./src/rules"
const designs=new Set()
for(const map of maps){
 const {grid}=layout(map);designs.add(JSON.stringify(grid))
 const queue=[[1,1]],seen=new Set(["1,1"])
 for(const [x,y] of queue)for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
  if(!grid[j][i]&&!seen.has(i+","+j)){queue.push([i,j]);seen.add(i+","+j)}
 }
 assert.equal(queue.length,grid.flat().filter(v=>!v).length)
 const world=new Arena({...defaults,map,minutes:1,rounds:1},2)
 for(let tick=0;tick<1920&&!world.over;tick++){
  world.input(2,{a:tick*.031,f:1,s:0,pulse:true,nick:"Test",team:2,buy:0})
  world.tick()
  for(const p of world.players)assert(ray(grid,p.x,p.y,p.a).d>0)
 }
 assert(world.over)
}
assert.equal(designs.size,35)
console.log("35 unique connected arenas, collision and round tests OK")
const key=crypto.randomUUID(),base="http://127.0.0.1:8779"
const child=Bun.spawn([process.execPath,"server.ts"],{env:{...process.env,CS_PROXY_KEY:key,CS_DB:":memory:"},stdout:"inherit",stderr:"inherit"})
const headers=(n:string)=>({"x-cs-key":key,"x-cs-user":n,"content-type":"application/json"})
const call=async(n:string,b:any)=>{
 const r=await fetch(base+"/lobby",{method:"POST",headers:headers(n),body:JSON.stringify(b)})
 if(!r.ok)throw Error(n+" "+b.action+" "+await r.text());return r.json()
}
const sockets:WebSocket[]=[]
try{
 await Bun.sleep(900)
 assert.equal((await fetch(base+"/game.dat",{headers:headers("P")})).status,404)
 if(process.env.CHECK_COMBAT){
  const code=(await call("West",{action:"create",name:"Duel",bots:0,rules:defaults})).rooms[0].code
  await call("East",{action:"join",code})
  await call("West",{action:"start",code})
  const feeds:string[]=[],marks:string[]=[]
  await Promise.all(["West","East"].map((nick,i)=>new Promise<void>((ok,fail)=>{
   const ws=new WebSocket(base.replace("http","ws")+"/room?code="+code,{headers:headers(nick)})
   sockets.push(ws);ws.binaryType="arraybuffer"
   const timer=setTimeout(()=>fail(Error("duel timeout "+nick)),18000)
   ws.onmessage=e=>{
    let a=0,f=0,pulse=false
    if(typeof e.data!=="string"){
     const frame=JSON.parse(new TextDecoder().decode(new Uint8Array(e.data,1)))
     const me=frame.players.find((u:any)=>u.nick===nick)
     if(!me)return
     if(frame.combat.marks.length)marks[i]??=JSON.stringify(frame.combat.marks[0])
     if(frame.combat.feed.length){
      feeds[i]??=JSON.stringify(frame.combat.feed[0]);clearTimeout(timer);ok();return
     }
     if(me.y>1.55){a=-Math.PI/2;f=1}
     else if(!i&&frame.buyTime<=17&&!me.flash&&!me.heat){
      if(!me.shots){a=Math.PI;pulse=true}
      else if(frame.players.every((t:any)=>t.y<=1.55))pulse=true
     }
    }
    ws.send(new TextEncoder().encode(" "+JSON.stringify({a,f,s:0,pulse,nick,team:i+1})))
   }
  })))
  assert(marks[0]&&marks[0]===marks[1])
  assert(feeds[0]&&feeds[0]===feeds[1])
  assert.equal(JSON.parse(feeds[0]).victim,"East")
  console.log("Both clients received identical impact and elimination data")
 }else if(!process.env.CHECK_OBJECTIVE){
 const code=(await call("P",{action:"create",name:"Test",bots:2,rules:defaults})).rooms[0].code
 await call("Q",{action:"join",code})
 await call("P",{action:"start",code})
 const smokeFrames:string[]=[],dropFrames:string[]=[]
 await Promise.all(["P","Q"].map((n,i)=>new Promise<void>((ok,fail)=>{
 const ws=new WebSocket(base.replace("http","ws")+"/room?code="+code,{headers:headers(n)})
 sockets.push(ws);ws.binaryType="arraybuffer"
 let tossed=false
 const timeout=setTimeout(()=>fail(Error("timeout")),10000)
 ws.onmessage=e=>{
 if(typeof e.data==="string"){ws.send(new TextEncoder().encode(" "+JSON.stringify({a:0,f:0,s:0,nick:"spoof",team:i+1,buy:i===0?(process.env.CHECK_PICKUP?1:6):0})));return}
 const {players,effects,buyTime,items}=JSON.parse(new TextDecoder().decode(new Uint8Array(e.data,1)))
 if(process.env.CHECK_PICKUP){
  const owner=players.find(p=>p.nick==="P")
  if(!owner)return
  const send=(data:object)=>ws.send(new TextEncoder().encode(" "+JSON.stringify({a:0,f:0,s:0,nick:n,team:i+1,...data})))
  if(!i&&!tossed&&players.length===4&&owner.primary===1){tossed=true;send({drop:true})}
  if(items.length&&!dropFrames[i]){
   dropFrames[i]=JSON.stringify(items[0])
   if(!i)send({pickup:items[0].id})
  }
  if(!dropFrames[i]||items.length||owner.primary!==1)return
  assert.equal(owner.ammo[1],25)
 }
 if(process.env.CHECK_SMOKE){
  if(!i&&!tossed&&buyTime<=17){
   tossed=true;ws.send(new TextEncoder().encode(" "+JSON.stringify({a:0,f:0,s:0,nick:n,team:1,toss:1})))
  }
  if(!effects.clouds.length)return
  smokeFrames[i]??=JSON.stringify(effects.clouds[0])
 }
 if(players.length===4&&players.some(p=>p.nick===n)){clearTimeout(timeout);ok()}
 }
 })))
 if(process.env.CHECK_SMOKE){
  assert.equal(smokeFrames.length,2)
  assert.equal(smokeFrames[0],smokeFrames[1])
  console.log("Same smoke position, radius and lifetime received by both clients")
 }
 if(process.env.CHECK_PICKUP){
  assert(dropFrames[0]&&dropFrames[0]===dropFrames[1])
  console.log("Both clients observed the same drop and pickup")
 }
 console.log("2 player + 2 bot snapshot OK")
 }else{
  const map="relay26",{grid,sites}=layout(map),site=sites[0]
  const room=(await call("Red",{action:"create",name:"Objective",bots:0,rules:{...defaults,map}})).rooms.find((r:any)=>r.name==="Objective").code
  await call("Blue",{action:"join",code:room})
  await call("Red",{action:"start",code:room})
  const observed:number[]=[]
  await Promise.all(["Red","Blue"].map((nick,i)=>new Promise<void>((ok,fail)=>{
   const ws=new WebSocket(base.replace("http","ws")+"/room?code="+room,{headers:headers(nick)})
   sockets.push(ws);ws.binaryType="arraybuffer"
   const timeout=setTimeout(()=>fail(Error("objective timeout "+nick)),40000)
   let path:number[][]|undefined
   ws.onmessage=e=>{
    let a=0,f=0,use=false
    if(typeof e.data!=="string"){
     const state=JSON.parse(new TextDecoder().decode(new Uint8Array(e.data,1)))
     if(state.device?.site?.label==="A"){
      observed[i]??=state.device.ticks
      clearTimeout(timeout);ok();return
     }
     const p=state.players.find((u:any)=>u.nick===nick)
     if(!p)return
     if(!path){
      const queue=[[[Math.floor(p.x),Math.floor(p.y)]]],seen=new Set<string>()
      for(const steps of queue){
       const [x,y]=steps.at(-1)!
       if(x===site.x&&y===site.y){path=steps;break}
       for(const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(!grid[v][u]&&!seen.has(u+","+v)){seen.add(u+","+v);queue.push([...steps,[u,v]])}
       }
      }
     }
     if(!path)return fail(Error("no path"))
     while(path.length&&Math.hypot(path[0][0]+.5-p.x,path[0][1]+.5-p.y)<.13)path.shift()
     if(path.length){a=Math.atan2(path[0][1]+.5-p.y,path[0][0]+.5-p.x);f=1}
     else use=i===0
    }
    ws.send(new TextEncoder().encode(" "+JSON.stringify({a,f,s:0,nick,team:i+1,use})))
   }
  })))
  assert.deepEqual(observed,[700,700])
  console.log("Both clients received site A and a 35-second countdown")
 }
}finally{for(const s of sockets)s.close();child.kill();await child.exited}
