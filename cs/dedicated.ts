import {MatchLog} from "./match-log"
const port=8779
import {gameArgs,defaults,type Rules} from "./src/rules"
import {Xash3D,Net} from './vendor/xash/dist/index'
import {mount,lib} from './src/engine'
const origin='http://127.0.0.1:'+port
const files:Record<string,string>={"/game.dat":"public/game.dat","/files.json":"public/files.json"}
for(const name of ["xash.wasm","libref_webgl2.wasm","filesystem_stdio.wasm","libmenu.wasm","valve/extras.pk3"])files["/"+name]="vendor/xash/dist/"+name
for(const name of ["cl_dlls/client","cl_dlls/menu","dlls/cs"])files["/"+name+".wasm"]="vendor/cs/"+name+"_emscripten_wasm32.wasm"
const rules:Rules=process.env.RULES?JSON.parse(process.env.RULES):defaults
for(const ext of ["bsp","nav"]){
 const path="/maps/"+rules.map+"."+ext
 files[path]="public"+path
}
const token=process.env.MATCH_KEY
if(!token)throw Error('Use start.cmd')
const ws=new WebSocket(origin.replace('http:','ws:')+'/simulation',token)
ws.binaryType='arraybuffer'
ws.onclose=()=>process.exit(0)
await new Promise<void>((ok,fail)=>{ws.onopen=()=>ok();ws.onerror=fail})
// Emscripten's web build still queries screen dimensions and polls stdin in dedicated mode.
Object.assign(globalThis,{
 prompt:()=>null,screen:{width:640,height:480},window:globalThis,location:new URL(origin),document:{URL:origin,location:new URL(origin)},
 requestAnimationFrame:(fn:FrameRequestCallback)=>setTimeout(()=>fn(performance.now()),16),
 fetch:async(p:string)=>{const file=files[new URL(p,origin).pathname];return file?new Response(Bun.file(file)):new Response(null,{status:404})}
})
const args=['-dedicated','-game','cstrike','-console','+maxplayers','8','+deathmatch','1','+sv_lan','1','+sv_timeout','12','+bot_join_after_player','0','+bot_auto_vacate','0',...gameArgs(rules,Number(process.env.BOTS))]
let ready=false,finished=false
const stats=new MatchLog()
const finalScores=new Map<string,number>()
function log(line:string){
 stats.read(line)
 if(process.env.CS_VERIFY&&/connected, address|joined team|Round_End/.test(line))console.log(line)
 if(/World triggered "Round_(Start|End)"|Team "(CT|TERRORIST)" scored/.test(line))console.log(line)
 const result=line.match(/: Team "(CT|TERRORIST)" scored "(\d+)" with "\d+" players\s*$/)
 if(result&&!finished){
  finalScores.set(result[1],Number(result[2]))
  if(finalScores.size===2){
   finished=true
   ws.send("stats:"+JSON.stringify(stats.results(rules.rounds)))
   ws.send("finished:"+finalScores.get("CT")+":"+finalScores.get("TERRORIST"))
  }
 }
 if(!ready && line.includes('player server started')){
  ready=true
  setTimeout(()=>{engine.Cmd_ExecuteString('mp_timelimit 0');engine.Cmd_ExecuteString('log on');ws.send('ready')},150)
 }
 if(/mp_maxrounds|mp_winlimit|mp_timelimit|mp_roundtime|mp_startmoney|bot_difficulty|Unknown command|Bot +n\/a|server started|loopback|192\.168\.77\.|Unknown command "bot_quota"/.test(line))console.log(line)
}
const engine=new Xash3D({dynamicLibraries:['dlls/cs_emscripten_wasm32.wasm','dlls/mp_emscripten_wasm32.wasm'],module:{arguments:args,locateFile:(p:string)=>origin+(lib[p]||'/'+p.replace(/^\//,'')),print:log,printErr:console.warn}})
const net=new Net({sendto({ip,data}){
 if(ws.readyState!==1||ws.bufferedAmount>1048576)return
 const packet=new Uint8Array(data.length+1)
 packet[0]=ip[3];packet.set(data,1);ws.send(packet)
}})
engine.net=net
ws.onmessage=({data})=>{
 if(data==='status'){if(ready)engine.Cmd_ExecuteString('status');return}
 const id=new Uint8Array(data)[0]
 net.incoming.enqueue({ip:[192,168,77,id],port:27005,data:new Int8Array(data.slice(1))})
}
await engine.init()
await mount(engine,()=>{},rules.map)
engine.em!.FS.writeFile('/rodir/cstrike/game_init.cfg',new TextEncoder().encode('bot_enable 1\n'))
engine.main()
setTimeout(()=>{if(ready)for(const c of ["mp_maxrounds","mp_winlimit","mp_timelimit","mp_roundtime","mp_startmoney","bot_difficulty","status"])engine.Cmd_ExecuteString(c)},5000)
setInterval(()=>{if(ready)ws.send('alive')},3000)
