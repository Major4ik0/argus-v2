import {base,wsBase} from "./base"
import {handshake,restore,remember,forget,type Connection} from "./reconnect"
import {nickname,type ChatLine} from "./social"
import {maps,snoki,gameArgs,type Rules} from "./rules"
import {loadPreferences,picture} from "./preferences"
import {keyboard,loadKeys} from "./keys"
import {mouseDistance} from "./controls"
import {Xash3D, Net} from "../vendor/xash/dist/index"
export type Options=Rules & {ticket?:string,nick:string,mode:"solo"|"host"|"join", team:number,bots:number,code:string}
async function room(code:string,opt:Options):Promise<Connection>{
 const url=wsBase()+"/room?code="+encodeURIComponent(code)+"&bots="+opt.bots+"&map="+opt.map+"&difficulty="+opt.difficulty+"&minutes="+opt.minutes+"&money="+opt.money+"&rounds="+opt.rounds+"&nick="+encodeURIComponent(nickname(opt.nick))
 if(code&&opt.ticket){
  try{return await handshake(url,opt.ticket)}
  catch(e:any){if(e.code!==4409)throw e}
 }
 return handshake(url)
}
async function get(path:string){
 const res=await fetch(base+path)
 if(!res.ok)throw Error("Не удалось загрузить "+path)
 return res
}
export async function mount(engine:Xash3D,progress:(value:number)=>void,map:string){
 const fs=engine.em!.FS
 const layers=map===snoki?["game","zombi"]:["game"]
 const dirs=new Set<string>()
 for(const layer of layers){
 const list:[string,number][] = await (await get(layer==="game"?"/files.json":"/zombi.json")).json()
 const total=list.reduce((sum,[,n])=>sum+n,0)
 const reader=(await get("/"+layer+".dat")).body!.getReader()
 let current=new Uint8Array(0) as Uint8Array<ArrayBufferLike>,offset=0,loaded=0,last=-1

 for(const [name,length] of list){
  const path="/rodir/"+name,dir=path.slice(0,path.lastIndexOf("/"))
  if(!dirs.has(dir)){fs.mkdirTree(dir);dirs.add(dir)}
  const data=new Uint8Array(length)
  let pos=0
  while(pos<length){
   if(offset===current.length){
    const chunk=await reader.read()
    if(chunk.done)throw Error("Неполный пакет ресурсов")
    current=chunk.value;offset=0
   }
   const n=Math.min(length-pos,current.length-offset)
   data.set(current.subarray(offset,offset+n),pos)
   pos+=n;offset+=n
  }
  if(layer==="game"||!name.endsWith("/liblist.gam"))fs.writeFile(path,data)
  loaded+=length
  const p=Math.floor((layers.indexOf(layer)+loaded/total)*100/layers.length)
  if(last!==p){progress(p);last=p;await new Promise(r=>setTimeout(r,0))}
 }
 }
 fs.writeFile("/rodir/extras.pk3",new Uint8Array(await (await get("/valve/extras.pk3")).arrayBuffer()))
 if(!maps.includes(map))throw Error("Карта недоступна")
 if(map!=="de_dust2")for(const ext of map===snoki?["bsp"]:["bsp","nav"]){
  const path="/maps/"+map+"."+ext
  fs.writeFile("/rodir/cstrike"+path,new Uint8Array(await (await get(path)).arrayBuffer()))
 }
 fs.writeFile("/rodir/cstrike/motd.txt",new TextEncoder().encode("ARGUS / "+map))
 if(map!==snoki)fs.writeFile("/rodir/filesystem_stdio.wasm",new Uint8Array(await (await get("/filesystem_stdio.wasm")).arrayBuffer()))
 fs.chdir("/rodir")
}
export const lib:Record<string,string>={
 "xash.wasm":"/xash.wasm","filesystem_stdio.wasm":"/filesystem_stdio.wasm",
 "libref_webgl2.wasm":"/libref_webgl2.wasm","libvgui_support.wasm":"/libmenu.wasm",
 "cl_dlls/client_emscripten_wasm32.wasm":"/cl_dlls/client.wasm",
 "cl_dlls/menu_emscripten_wasm32.wasm":"/cl_dlls/menu.wasm",
 "dlls/hl_emscripten_wasm32.wasm":"/dlls/cs.wasm",
 "dlls/cs_emscripten_wasm32.wasm":"/dlls/cs.wasm",
 "dlls/mp_emscripten_wasm32.wasm":"/dlls/cs.wasm"
}
export async function play(canvas:HTMLCanvasElement,opt:Options,progress:(n:number)=>void,notify:(s:string)=>void,receive:(line:ChatLine)=>void,ready:(select:(team:number)=>void,rules:Rules,nick:string,send:(text:string)=>void)=>void){
 const prefs=loadPreferences()
 picture(canvas,prefs)
 const scale=Math.min(1,1920/innerWidth,1080/innerHeight)*prefs.resolution/100
 canvas.width=Math.max(640,Math.round(innerWidth*scale/2)*2)
 canvas.height=Math.max(480,Math.round(innerHeight*scale/2)*2)
 const session=opt.mode==="solo"?null:await room(opt.mode==="join"?opt.code:"",opt)
 const rules=session?.rules??opt
 const nick=session?.nick||(nickname(opt.nick)||"Player")
 function send(text:string){
  if(!session)receive({nick,text})
  else if(session.socket.readyState===1)session.socket.send("chat:"+text)
  else receive({nick:"Система",text:"Нет связи с комнатой"})
 }
 document.title="ARGUS · "+rules.map
 let socket=session?.socket
 let stopped=false
  const announce=()=>notify("Комната "+session?.code+" · "+rules.map)
 if(session){
  remember(session,opt.team)
  announce()
  window.addEventListener("pagehide",()=>{stopped=true;socket?.close()},{once:true})
  window.addEventListener("argus-reconnect",()=>socket?.close(4002),{once:false})
 }
 const args=["-game","cstrike","-console","-windowed","-width",String(canvas.width),"-height",String(canvas.height),"-ref","webgl2","+hud_scale",String(Math.max(1,canvas.height/480)),"+volume",String(prefs.volume/100),"+name",nick]
 if(session)args.push("+connect","192.168.77.1:27015",...(rules.map===snoki?["gs"]:[]))
 else args.push("+maxplayers","8","+deathmatch","1","+sv_lan","1","+bot_auto_vacate","0",...gameArgs(opt,opt.bots))
 const probe=new URLSearchParams(location.search).has("mousecheck")
 let inspect=false
 let joined=false
 function select(team:number){
  if(session)remember(session,team)
  engine.Cmd_ExecuteString("jointeam "+team)
  setTimeout(()=>engine.Cmd_ExecuteString("joinclass 5"),350)
 }
 function log(line:string){
  console.info(line)
  if(inspect&&line.trim())notify((document.pointerLockElement===canvas?"LOCK":"FREE")+" ΔX "+mouseDistance+" | "+line.trim().slice(-80))
  if(!joined&&line.includes("Setting up renderer")){
   joined=true
   setTimeout(()=>{if(!session)engine.Cmd_ExecuteString("mp_timelimit 0");select(opt.team);ready(select,rules,nick,send)},1500)
  }
 }
 const {attachMouse}=await import("./controls")
 const mod=rules.map===snoki?await zombieEngine():await WebAssembly.compileStreaming(get("/xash.wasm"))
 const hooks={instantiateWasm(imports:WebAssembly.Imports,done:(instance:WebAssembly.Instance,mod:WebAssembly.Module)=>void){
  const instance=new WebAssembly.Instance(mod,imports)
  attachMouse(instance.exports,cmd=>engine.Cmd_ExecuteString(cmd))
  done(instance,mod)
 }}
 const engine=new Xash3D({canvas,dynamicLibraries:["dlls/cs_emscripten_wasm32.wasm","dlls/mp_emscripten_wasm32.wasm"],
  module:{...hooks,arguments:args,locateFile:(p:string)=>lib[p]?base+lib[p]:p,print:log,printErr:console.warn}})
 if(socket&&session){
  const net=new Net({sendto({ip,data}){
    if(!socket||socket.readyState!==1||socket.bufferedAmount>524288)return
    const bytes=new Uint8Array(data.length+1)
    bytes[0]=ip[3];bytes.set(data,1);socket.send(bytes)
  }})
  engine.net=net
  const handle=(e:MessageEvent)=>{
   if(typeof e.data==="string"){receive(JSON.parse(e.data));return}
   const id=new Uint8Array(e.data)[0]
   net.incoming.enqueue({ip:[192,168,77,id],port:id===1?27015:27005,data:new Int8Array(e.data.slice(1))})
  }
  function bind(ws:WebSocket,seat:Connection){
   ws.onmessage=handle
   ws.onclose=async event=>{
    if(stopped)return
    if(event.code===4403||event.code===4411||event.code===4410){
     forget()
     window.dispatchEvent(new CustomEvent("argus-ended",{detail:event.reason||"Матч закрыт"}))
     return
    }
    const next=await restore(seat,wsBase()+"/room?code="+seat.code,notify)
    if(stopped){next?.socket.close();return}
    if(next){
     socket=seat.socket=next.socket
     bind(socket,seat)
     announce()
    }else window.dispatchEvent(new CustomEvent("argus-ended",{detail:"Связь прервана. Можно вернуться через главное меню."}))
   }
  }
  bind(socket,session)
 }
 try{
  await engine.init()
  await mount(engine,progress,rules.map)
  const controls=[...(rules.map===snoki?["cl_allowdownload 0","cl_download_ingame 0","rate 25000"]:[]),"exec default.cfg","hud_utf8 1","cl_charset utf-8","vgui_utf8 1","unbind m","setinfo _vgui_menus 0","hud_fastswitch 1",...keyboard(loadKeys()),...Array.from({length:10},(_,i)=>"bind "+i+" slot"+(i||10)),"bind LEFTARROW +left","bind RIGHTARROW +right","bind UPARROW +lookup","bind DOWNARROW +lookdown","sensitivity "+prefs.sensitivity,"volume "+prefs.volume/100,"+mlook",""].join("\n")
  engine.em!.FS.writeFile("/rodir/cstrike/autoexec.cfg",new TextEncoder().encode(controls))
  engine.main()
  if(probe)setInterval(()=>{
   if(!joined)return
   inspect=true
   try{engine.Cmd_ExecuteString("viewpos")}finally{inspect=false}
  },500)
  setTimeout(()=>{if(!joined)notify("Нет ответа от карты. Вернитесь в меню.")},30000)
 }catch(error){stopped=true;socket?.close();throw error}
}


// Xash 1.2.2 has a fixed heap. Change only the memory section of
// the private client copy, keeping the original module for classic CS.
async function zombieEngine(){
 const bytes=new Uint8Array(await (await get("/xash.wasm")).arrayBuffer())
 let offset=8
 while(offset<bytes.length){
  const type=bytes[offset++]
  let length=0,shift=0,b
  do{
   if(offset>=bytes.length||shift>28)throw Error("Invalid WASM section")
   b=bytes[offset++];length+=(b&127)*2**shift;shift+=7
  }while(b&128)
  if(type===5){
   if(length===6&&[1,1,128,32,128,32].every((v,i)=>bytes[offset+i]===v)){
    bytes[offset+3]=bytes[offset+5]=96
   }
   break
  }
  offset+=length
 }
 return WebAssembly.compile(bytes)
}
