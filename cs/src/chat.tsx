import React,{useEffect,useRef} from "react"
import {chatText,type ChatLine} from "./social"
export function Chat({open,lines,finish,solo}:{open:boolean,lines:ChatLine[],finish:(text:string)=>void,solo:boolean}){
 const log=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight},[lines,open])
 return <div className={"chat"+(open?" writing":"")}>
  {open&&<small>{solo?"ТРЕНИРОВКА · ТОЛЬКО ВЫ":"ЧАТ КОМНАТЫ"} · ENTER — ОТПРАВИТЬ · ESC — ЗАКРЫТЬ</small>}
  <div ref={log} role="log">{lines.slice(open?0:-4).map((line,i)=><div key={lines.length-i+"-"+line.nick+"-"+line.text}><strong>{line.nick}</strong> {line.text}</div>)}</div>
  {open&&<form onSubmit={e=>{e.preventDefault();finish(chatText(String(new FormData(e.currentTarget).get("message")||"")))}}>
   <input autoFocus name="message" aria-label="Сообщение" maxLength={160} placeholder="Сообщение…" autoComplete="off"/><button>Отправить</button>
  </form>}
 </div>
}
