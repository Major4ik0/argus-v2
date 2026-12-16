import React,{useEffect,useState} from "react"
import {actions,defaults,label,valid,type Keys} from "./keys"
export function Bindings({keys,close}:{keys:Keys,close:(k?:Keys)=>void}){
 const [draft,set]=useState({...keys}),[target,listen]=useState(""),[error,warn]=useState("")
 useEffect(()=>{
  function capture(e:KeyboardEvent|MouseEvent|WheelEvent){
   if(!target&&!(e instanceof KeyboardEvent))return
   e.stopImmediatePropagation()
   e.preventDefault()
   if(e instanceof KeyboardEvent&&e.code==="Escape"){if(target)listen("");else close();return}
   if(!target)return
   if(e.type==="mousedown"){
    const swallow=(click:MouseEvent)=>{click.preventDefault();click.stopImmediatePropagation()}
    window.addEventListener("click",swallow,{capture:true,once:true})
    window.addEventListener("mouseup",()=>setTimeout(()=>window.removeEventListener("click",swallow,true),0),{capture:true,once:true})
   }
   const code=e instanceof KeyboardEvent?e.code:e instanceof WheelEvent?(e.deltaY<0?"WheelUp":"WheelDown"):"Mouse"+e.button
   if(!valid(code)){warn("Выберите букву кроме M, пробел, Tab, Ctrl, Shift, запятую, точку или кнопку мыши.");return}
   const other=Object.keys(draft).find(k=>draft[k]===code)
   set({...draft,...(other?{[other]:draft[target]}:{}),[target]:code})
   listen("");warn("")
  }
  const opts={capture:true,passive:false}
  window.addEventListener("keydown",capture,opts)
  window.addEventListener("mousedown",capture,opts)
  window.addEventListener("wheel",capture,opts)
  return ()=>{window.removeEventListener("keydown",capture,true);window.removeEventListener("mousedown",capture,true);window.removeEventListener("wheel",capture,true)}
 },[target,draft])
 return <div className="shade" onContextMenu={e=>e.preventDefault()}><section className="bindings">
 <h2>Управление</h2><p>{error||(target?"Нажмите клавишу, кнопку мыши или прокрутите колесо. Esc — отмена.":"Выберите действие. Занятые клавиши поменяются местами.")}</p>
 <div className="keygrid">{actions.map(([cmd,name])=><button key={cmd} aria-pressed={cmd===target} onClick={()=>{listen(cmd);warn("")}}>{name}<strong>{cmd===target?"…":label(draft[cmd])}</strong></button>)}</div>
 <p>M — команда · F2 — управление · 1–9 — выбор · 0 — выход из магазина</p>
 <div className="row"><button onClick={()=>set({...defaults})}>Сбросить</button><button onClick={()=>close()}>Отмена</button><button aria-pressed="true" onClick={()=>{try{localStorage.setItem("argus.keys",JSON.stringify(draft));close(draft)}catch{warn("Браузер запретил сохранение")}}}>Сохранить</button></div>
 </section></div>
}
