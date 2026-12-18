import {nearby} from "./armory"
import {feedback} from "./feedback"
import {galleries} from "./gallery"
import {grenades} from "./grenades"
import {inZone,plantTime,defuseTime} from "./objective"
import {Motion} from "./motion"
import {shotSound,cue} from "./view"
import {guns} from "./world"
import {layout} from "./assets"
import {scene} from "./scene"
import {Arena} from "./world"
import {attachArena} from "./controls"
import {loadPreferences,picture} from "./preferences"
import {loadKeys,label} from "./keys"
import {restore,remember,forget} from "./reconnect"
import {wsBase} from "./base"
import type {Options} from "./engine"
import type {Connection} from "./reconnect"
export function start(canvas:HTMLCanvasElement,opt:Options,session:Connection|null,notify:any,receive:any,ready:any){
 const render=scene(canvas,opt.map)
 const hud=document.createElement("canvas")
 hud.style.pointerEvents="none"
 canvas.after(hud)
 const c=hud.getContext("2d")!,id=session?.slot??2
 const {grid,sites}=layout(opt.map)
 const solo=session?null:new Arena(opt,opt.bots)
 const held=new Set<string>()
 const motion=new Motion()
 const heard=new Map<number,number>()
 let pickup:number|undefined,drop=false
 let toss:number|undefined,lastBurst=0,lastRound=-1,message="",until=0
 let beep=0,jump=false,step=0,mag=0,air=false,weaponId=0
 let prefs=loadPreferences(),a=opt.team===1?0:Math.PI,tilt=0,done=false,shop=false,board=false,hit=-500,last=0,buy=0,swap=0,reload=false,lastHits=0,mark=-500,trigger=false
 let state:ReturnType<Arena["state"]>|undefined,audio:AudioContext|undefined
 const cmd=(key:string)=>{
  if(!shop&&state&&(key==="drop"||key==="pickup")){
   const me=state.players.find(p=>p.slot===id)
   if(!me?.hp)return
   if(key==="drop")drop=!!me.primary
   else pickup=nearby(grid,me,state.items)?.id
   if(!drop&&!pickup){message=key==="drop"?"Нет основного оружия":"Подойдите ближе к оружию";until=performance.now()+900}
   return
  }
  const kind=grenades.findIndex(g=>g.key===key)
  if(kind>=0&&!shop){
   const player=state?.players.find(p=>p.slot===id)
   if(!player?.pack[kind]||player.reload||player.throwTime||player.flash||state!.buyTime>17){
    message=!player?.pack[kind]?grenades[kind].name+(player&&(player.purchased&(1<<kind))?" · использовано":" · купите в магазине"):"Бросок пока недоступен"
    until=performance.now()+1150
   }else toss=kind
  }
  if(key==="buy"){canvas.focus();shop=!shop;held.clear();trigger=false}
  if(key.startsWith("swap"))swap=state?.players.find(p=>p.slot===id)?.gun?2:1
  if(key==="jump")jump=true
  if(key==="reload")reload=true
  if(key==="+attack"&&!shop)trigger=true
  if(key.includes("showscores"))board=key.startsWith("+")
  if(key.startsWith("+"))held.add(key.slice(1))
  if(key.startsWith("-"))held.delete(key.slice(1))
  if(key.includes(" "))prefs=loadPreferences()
 }
 attachArena((dx,dy)=>{if(shop)return;const m=prefs.sensitivity*(held.has("attack2")?.55:1);a+=dx*.001*m;tilt=Math.max(-1.42,Math.min(1.42,tilt-dy*.0008*m))},cmd)
 picture(canvas,prefs)
 window.addEventListener("pointerdown",()=>{audio??=new AudioContext();audio.resume()})
 let active=true
 const reset=()=>{drop=false;pickup=undefined;toss=undefined;held.clear();board=false;trigger=false;shop=false}
 window.addEventListener("relay-active",e=>{active=(e as CustomEvent).detail;reset()})
 window.addEventListener("blur",reset)
 document.addEventListener("pointerlockchange",()=>{
  reset()
  document.body.classList.toggle("captured",document.pointerLockElement===canvas)
 })
 function key(e:KeyboardEvent){
  if(active&&e.type==="keydown"&&!e.repeat&&/^Digit[0-7]$/.test(e.code)){
   const n=Number(e.code[5])
   if(shop){buy=n;shop=false}else if(n===1||n===2)swap=n
   return
  }
  const k=Object.entries(loadKeys()).find(([,v])=>v===e.code)?.[0]
  if(e.type==="keyup"&&k?.startsWith("+"))cmd("-"+k.slice(1))
  if(active&&e.type==="keydown"&&document.activeElement===canvas&&k&&!e.repeat)cmd(k)
 }
 window.addEventListener("keydown",key);window.addEventListener("keyup",key)
 function finish(text:string){done=true;hud.remove();forget();window.dispatchEvent(new CustomEvent("argus-ended",{detail:text}))}
 function bind(conn:Connection){
  session=conn;remember(conn,opt.team)
  conn.socket.binaryType="arraybuffer"
  conn.socket.onmessage=e=>{
   if(typeof e.data==="string")receive(JSON.parse(e.data))
   else state=JSON.parse(new TextDecoder().decode(new Uint8Array(e.data,1)))
  }
  conn.socket.onclose=async e=>{
   if(e.code>=4400)return finish(e.reason||"Матч закрыт")
   const next=await restore(conn,wsBase()+"/room?code="+opt.code,notify)
   if(next){bind(next);notify("В игре")}else finish("Соединение потеряно")
  }
 }
 if(session){bind(session);window.addEventListener("argus-reconnect",()=>session?.socket.close(4002))}
 const timer=setInterval(()=>{
  if(done){clearInterval(timer);return}
  if(!active)reset()
  if(!active&&solo)return
  const down=(key:string)=>Number(held.has(key))
  const zoom=held.has("attack2")
  const input={a,toss,drop,pickup,use:!shop&&!!down("use"),jump,aim:Math.tan(tilt),walk:!!down("walk"),duck:!!down("duck"),zoom,buy,reload,swap,f:down("forward")-down("back"),s:down("moveright")-down("moveleft"),pulse:!shop&&(trigger||!!down("attack")),team:opt.team,nick:session?.nick||opt.nick||"Пилот"}
  pickup=undefined;drop=false;toss=undefined;jump=trigger=reload=false;buy=swap=0
  if(solo){
   solo.input(id,input);solo.tick();state=solo.state()
   if(solo.over)finish("Итог · "+state.score[2]+" — "+state.score[1])
  }else if(session?.socket.readyState===1)session.socket.send(new TextEncoder().encode(" "+JSON.stringify(input)))
 },50)
 function frame(){
  if(done)return
  requestAnimationFrame(frame)
  if(!state)return
  const poses=motion.sample(state.players,performance.now(),id,held.has("attack2"))
  const me=poses.find(p=>p.slot===id)
  if(!state||!me)return
  const w=Math.min(1280,Math.max(400,Math.round(innerWidth*prefs.resolution/100))),h=Math.round(w*innerHeight/innerWidth)
  if(canvas.width!==w||canvas.height!==h||hud.width!==w||hud.height!==h){canvas.width=hud.width=w;canvas.height=hud.height=h}
  const eye=.5-.15*me.crouch+me.z-.055*me.land+.012*me.motion*Math.sin(2*me.stride)-me.death*.36
  const now=performance.now()
  const nextStep=Math.floor(me.stride/Math.PI),phase=me.reload?1+Math.floor((1-me.reload/guns[me.gun].time)*3):0
  if(audio&&me.hp){
   const vol=prefs.volume/100
   if(nextStep!==step&&me.motion>.1)cue(audio,vol*me.motion,115,.105)
   if(air&&me.z<.01)cue(audio,vol,78,.17)
   if(mag!==phase&&phase)cue(audio,vol,[0,680,360,950][phase],.065)
   if(me.gun!==weaponId)cue(audio,vol,480,.11)
  }
  step=nextStep;mag=phase;air=me.z>=.01;weaponId=me.gun
  if(me.shots!==last){
   hit=now;last=me.shots
   tilt=Math.min(1.42,tilt+.005+me.heat*.002)
   if(audio)shotSound(audio,prefs.volume/100,me.gun)
  }
  if(me.hits!==lastHits){mark=now;lastHits=me.hits}
  const scoped=me.aiming>.75&&!me.reload
  const device=state.device,site=device?.site,using=device?.operator===id
  const effects=state.effects
  if(me.rounds!==lastRound){lastRound=me.rounds;lastBurst=0}
  for(const b of effects.bursts)if(b.id>lastBurst){
   lastBurst=b.id
   const vol=prefs.volume/100/(1+.24*Math.hypot(me.x-b.x,me.y-b.y))
   if(audio){
    if(b.kind===0)shotSound(audio,vol,3)
    cue(audio,vol,[95,430,1550][b.kind],b.kind===1?.7:.35)
   }
  }
  for(const p of poses){
   if(p.slot===id)continue
   const prev=heard.get(p.slot)
   if(audio&&prev!==undefined&&p.shots>prev){
    const dx=p.x-me.x,dy=p.y-me.y,d=Math.hypot(dx,dy)
    shotSound(audio,prefs.volume*.008/(1+.24*d),p.gun,Math.sin(Math.atan2(dy,dx)-a))
   }
   heard.set(p.slot,p.shots)
  }
  render(me,poses,a,tilt,eye,now,hit,effects,state.combat.marks,state.items,site,using)
  if(site&&audio&&now>beep){
   cue(audio,prefs.volume/100,1050,.085)
   beep=now+Math.max(145,Math.min(1000,device!.ticks*3))
  }
  c.clearRect(0,0,w,h)
  if(me.blind){
   c.fillStyle="rgba(236,237,226,"+Math.min(1,me.blind/20)+")"
   c.fillRect(0,0,w,h)
  }
  c.save();c.translate(w/2,h/2)
  if(scoped&&me.gun===3){
   c.fillStyle="#050705";c.beginPath();c.rect(-w/2,-h/2,w,h);c.arc(0,0,h*.45,0,Math.PI*2);c.fill("evenodd")
   c.fillRect(-w/2,0,w,1);c.fillRect(0,-h/2,1,h)
  }
  c.fillStyle=now-mark<130?"#ff7249":"#b3ff7f"
  for(let i=0;i<4;i++){c.fillRect(4+me.heat*1.6,-1,8,2);c.rotate(Math.PI/2)}
  c.restore()
  c.font="bold "+Math.max(14,w/55)+"px system-ui";c.textAlign="center"
  const bar=(y:number,t:string)=>{c.fillStyle="#0a1827df";c.fillRect(0,y-24,w,34);c.fillStyle="#e0f6ff";c.fillText(t,w/2,y)}
  const t=state.remaining
  const badge=(x:number,y:number,t:string,color:string,align=0)=>{
   const width=c.measureText(t).width+24,left=x-align*width
   c.fillStyle="#101922dc";c.fillRect(left,y,width,32)
   c.fillStyle=color;c.fillRect(left,y,width,2);c.fillText(t,left+width/2,y+22)
  }
  badge(w/2,8,"Дозор  "+state.score[2]+"    "+Math.floor(t/60)+":"+String(t%60).padStart(2,"0")+"    "+state.score[1]+"  Рейд","#e8ebdd",.5)
  const gun=guns[me.gun]
  badge(12,h-44,"+ "+me.hp+"   Броня "+me.armor,me.hp<30?"#ff8b67":"#d4ecf8")
  badge(12,h-80,"$"+me.money,"#ffcf76")
  badge(w-12,h-44,(w>600?gun.name+"   ":"")+(me.reload?"Перезарядка":me.ammo[me.gun]+" / "+me.reserve[me.gun]),"#ffcf76",1)
  if(state.buyTime>17&&!shop)bar(h*.28,(state.result?state.result+"  ·  ":"")+"Подготовка "+(state.buyTime-17)+"  ·  B — магазин")
  if(device&&!shop&&!board){
   const zone=site?(me.team===2&&inZone(me,site)?site:null):me.team===1?sites.find(s=>inZone(me,s)):null
   const goal=site?"Устройство на "+site.label+" · "+t+" с":me.team===1?"Установите на A или B":"Защитите A и B"
   badge(w/2,document.pointerLockElement===canvas?46:92,goal,site?"#ff8b67":"#ffcf76",.5)
   if(me.hp&&zone&&state.buyTime<=17){
    const action=site?"Обезвреживание":"Установка"
    const fraction=device.progress/(site?defuseTime:plantTime)
    const hint=using?action+" · "+Math.floor(fraction*100)+"%":"Стойте и удерживайте "+label(loadKeys()["+use"])+" · "+action
    badge(w/2,h*.67,hint,"#ffcf76",.5)
    if(using){
     c.fillStyle="#151c23";c.fillRect(w*.35,h*.67+35,w*.3,6)
     c.fillStyle="#ffcf76";c.fillRect(w*.35,h*.67+35,w*.3*fraction,6)
    }
   }
  }
  if(!shop&&!board){
   const k=Math.max(4,Math.floor(w/150)),ox=15,oy=document.pointerLockElement===canvas?15:96
   c.fillStyle="#101b1ebb";c.fillRect(ox,oy,grid[0].length*k,grid.length*k)
   c.fillStyle="#d6c6a482";grid.forEach((row,y)=>row.forEach((cell,x)=>{if(cell)c.fillRect(ox+x*k,oy+y*k,k,k)}))
   const gallery=galleries.get(grid)
   if(gallery){
    c.fillStyle=me.lift>1.2?"#74e3ffbd":"#74e3ff4a"
    c.fillRect(ox+12*k,oy+(gallery.row-1)*k,5*k,2*k)
    c.fillStyle="#ffcf78"
    for(const x of [12,16])for(let i=0;i<3;i++)c.fillRect(ox+x*k,oy+(gallery.row+1+i*.7)*k,k,1.5)
   }
   c.fillStyle="#ffb24c";c.font="bold 14px sans-serif"
   for(const s of sites){
    const x=ox+(s.x+.5)*k,y=oy+(s.y+.5)*k
    if(site?.label===s.label){c.strokeStyle="#ff6848";c.beginPath();c.arc(x,y,10+Math.sin(now*.012)*2,0,7);c.stroke()}
    c.fillText(s.label,x,y+5)
   }
   for(const p of state.players)if(p.team===me.team&&p.hp){
    c.fillStyle=p.slot===id?"#d1ff80":"#5adeef";c.beginPath();c.arc(ox+p.x*k,oy+p.y*k,3,0,7);c.fill()
   }
   c.strokeStyle="#d1ff80";c.beginPath();c.moveTo(ox+me.x*k,oy+me.y*k);c.lineTo(ox+me.x*k+Math.cos(a)*11,oy+me.y*k+Math.sin(a)*11);c.stroke()
  }
  const binds=loadKeys()
  const item=nearby(grid,me,state.items)
  if(item&&!shop&&!board&&!using&&now>=until){
   const action=me.primary?"Обменять на":"Подобрать"
   badge(w/2,h*.75,label(binds.pickup)+"  ·  "+action+" "+guns[item.gun].name+"   "+item.ammo+" / "+item.reserve,"#9fe4df",.5)
  }
  const inventory=grenades.map((g,i)=>me.pack[i]?label(binds[g.key])+" "+g.name:"").filter(Boolean).join("   ")
  if(inventory&&!shop&&me.hp)badge(w-12,h-80,inventory,"#b7d8c6",1)
  if(now<until&&!shop)badge(w/2,h*.75,message,"#ffcf76",.5)
  if(shop){
   const zone=me.team===1?me.x<4:me.x>grid[0].length-4
   const gap=Math.min(36,(h-50)/9),top=(h-gap*8)/2
   c.save();c.font="bold "+Math.min(17,gap*.56)+"px system-ui"
   c.fillStyle="#101922f5";c.fillRect(0,top-gap*.75,w,9*gap)
   const lines=[!state.buyTime?"Время покупки истекло":!zone?"Вернитесь на базу":"Снаряжение   ·   "+state.buyTime+" с   ·   $"+me.money,
    ...guns.slice(1).map((g,j)=>(j+1)+"    "+g.name+"    $"+g.cost),"4    Броня    $600",
    ...grenades.map((g,j)=>(j+5)+"    "+g.name+"    ["+label(binds[g.key])+"]    "+(me.pack[j]?"Куплено":me.purchased&(1<<j)?"Использовано":"$"+g.price)),"0    Закрыть    ·    "+label(binds.drop)+"  выбросить    "+label(binds.pickup)+"  подобрать"]
   lines.forEach((line,j)=>{c.fillStyle=j===0?"#ffcf76":j>=5&&j<=7?"#a7e4c4":"#e0f6ff";c.fillText(line,w/2,top+gap*j)})
   c.restore()
  }
  if(!shop&&!board)feedback(c,state.combat,id,a,document.pointerLockElement===canvas)
  if(!me.hp)bar(h*.36,"Возвращение в следующем раунде")
  if(board)state.players.forEach((p,i)=>bar(72+i*35,p.nick+"    "+p.kills+" / "+p.deaths))
 }
 ready(()=>{},opt,session?.nick||opt.nick,(text:string)=>session?.socket.send("chat:"+text))
 notify("В игре");frame()
}
