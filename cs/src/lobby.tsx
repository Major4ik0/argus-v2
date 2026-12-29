import React,{useEffect,useRef,useState} from "react"
import {base,embedded,zombiePage} from "./base"
import type {Options} from "./engine"
import type {Lobby} from "../lobby"
import {mapTitle,levels,clock,snoki} from "./rules"

type Snapshot=ReturnType<Lobby["snapshot"]>
type Room=Snapshot["rooms"][number]
export function useLobby(enabled:boolean){
 const [data,update]=useState<Snapshot>({me:"",rooms:[]})
 const [error,warn]=useState(""),[busy,setBusy]=useState(false)
 const version=useRef(0)
 async function request(body?:object){
  const n=++version.current
  if(body){setBusy(true);warn("")}
  try{
   const res=await fetch(base+"/lobby",body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{cache:"no-store"})
   const value=await res.json()
   if(!res.ok)throw Error(value.error||"Ошибка комнаты")
   if(version.current===n){update({...value,rooms:value.rooms.filter((r:Room)=>(r.map===snoki)===zombiePage)});if(!body)warn(old=>old==="Связь с лобби потеряна"?"":old)}
   return true
  }catch(e){if(version.current===n)warn(body?String((e as Error).message):"Связь с лобби потеряна");return false}
  finally{if(body)setBusy(false)}
 }
 useEffect(()=>{
  if(!embedded||!enabled||busy)return
  request()
  const timer=setInterval(()=>request(),2000)
  return ()=>clearInterval(timer)
 },[enabled,busy])
 const waiting=data.rooms.find(r=>r.member&&!r.active)
 return {...data,waiting,error,busy,request,warn}
}
type Props={l:ReturnType<typeof useLobby>,opt:Options,select:(code:string)=>void,enter:(room:Room)=>void}
export function LobbyPanel({l,opt,select,enter}:Props){
 const [name,title]=useState(""),[password,pass]=useState(""),[target,to]=useState("")
 const r=l.waiting,chosen=l.rooms.find(x=>x.code===opt.code)
 const action=(action:string,target?:string)=>l.request({action,code:r?.code,target})
 const items=[...l.rooms].sort((a,b)=>Number(b.invited)-Number(a.invited))
 const create=()=>{const {map,difficulty,minutes,money,rounds,bots}=opt
  l.request({action:"create",name,password,bots,rules:{map,difficulty,minutes,money,rounds}}).then(ok=>{if(ok)pass("")})}
 async function join(){
  if(chosen?.member)return enter(chosen)
  if(await l.request({action:"join",code:opt.code,password})){
   pass("")
   if(chosen?.active)enter(chosen)
  }
 }
 return <fieldset className="lobby" disabled={l.busy||!l.me}>
 {r?<><small>КОМНАТА № {r.code} · {r.locked?"С ПАРОЛЕМ":"ОТКРЫТАЯ"}</small>
 <h2>{r.name}</h2><p>{mapTitle(r.map)} · {r.rounds} раундов по {clock(r.minutes)} · $ {r.money} · Боты {r.bots} {r.bots?levels[r.difficulty]:""}</p>
 <h3>Участники · {r.players} / {8-r.bots}</h3>
 {r.members.map(m=><div className="person" key={m}><span>{m}{m===l.me?" (вы)":""}</span>{m===r.owner?<small>Администратор</small>:r.admin&&<>
 <button onClick={()=>action("transfer",m)}>Передать права</button><button onClick={()=>action("kick",m)}>Исключить</button></>}</div>)}
 {r.admin?<><h3>Пригласить через ARGUS</h3>
 <div className="person"><input aria-label="Игровой ник" placeholder="Игровой ник" maxLength={128} value={target} onChange={e=>to(e.target.value)}/><button disabled={!target.trim()} onClick={async()=>{if(await action("invite",target))to("")}}>Пригласить</button></div>
 <p>Уведомление появится в разделе игр указанного пользователя.{r.locked?" Пароль передайте отдельно.":""}</p>
 {r.sent.map(m=><div className="person" key={m}><span>{m}</span><button onClick={()=>action("revoke",m)}>Отозвать</button></div>)}
 <button className="go" onClick={()=>action("start")}>Начать матч →</button>
 <button className="room" onClick={()=>{if(confirm("Закрыть комнату для всех?"))action("close")}}>Закрыть комнату</button></>:<>
 <p>Матч начнётся автоматически, когда администратор запустит карту.</p><button className="room" onClick={()=>action("leave")}>Выйти из комнаты</button></>}
 </>:opt.mode==="host"?<><h3>Название комнаты</h3><input aria-label="Название комнаты" placeholder="Например, Вечерняя игра" maxLength={48} value={name} onChange={e=>title(e.target.value)}/></>:<>
 <h3>Комнаты ARGUS · {items.length}</h3>
 {!items.length&&<p>Пока нет комнат. Создайте первую во вкладке «Создать матч».</p>}
 {items.map(x=><div key={x.code}><button className="room" aria-pressed={opt.code===x.code} onClick={()=>{select(x.code);pass("");l.warn("")}}>
 {x.invited?"Приглашение · ":""}{x.name} · № {x.code} · {x.locked?"С паролем":"Открытая"}<br/>
 {x.owner} · {mapTitle(x.map)} · {x.players}/{8-x.bots} · {x.active?"В игре":"Сбор игроков"}</button>
 {x.invited&&<button onClick={()=>l.request({action:"decline",code:x.code})}>Отклонить</button>}</div>)}
 <h3>Код комнаты</h3><input aria-label="Код комнаты" inputMode="numeric" placeholder="6 цифр" value={opt.code} onChange={e=>{select(e.target.value.replace(/\D/g,"").slice(0,6));pass("")}}/>
 </>}
 {!r&&<>{(opt.mode==="host"||chosen?.locked&&!chosen.member)&&<><h3>Пароль {opt.mode==="host"?"· необязательно":""}</h3><input aria-label="Пароль комнаты" type="password" autoComplete="new-password" maxLength={64} value={password} onChange={e=>pass(e.target.value)}/></>}
 <button className="go" disabled={opt.mode==="host"?!name.trim():opt.code.length!==6} onClick={opt.mode==="host"?create:join}>{opt.mode==="host"?"Создать комнату":chosen?.active?"Подключиться к игре":"Войти в комнату"} →</button></>}
 {l.error&&<p role="alert">{l.error}</p>}
 </fieldset>
}
