import React,{useState} from "react"
import {standard,ranges,type Preferences} from "./preferences"
export function OptionsPanel({value,change,back,live}:{value:Preferences,change:(p:Preferences)=>void,back:()=>void,live:boolean}){
 const [warning,warn]=useState(false)
 function apply(p:Preferences){
  change(p)
  try{localStorage.setItem("argus.options",JSON.stringify(p))}catch{warn(true)}
 }
 return <div className="shade"><section className="panel" role="dialog" aria-label="Настройки">
 <small>АРГУС &nbsp; / &nbsp; НАСТРОЙКИ</small>
 <h2>Параметры игры</h2>
 {ranges.map(([key,title,min,max,step])=><label key={key} className="slider">
 <span>{title}</span><output>{value[key]}{key==="sensitivity"?"":"%"}</output>
 <input aria-label={title} type="range" min={min} max={max} step={step} value={value[key]} onChange={e=>apply({...value,[key]:Number(e.target.value)})}/>
 </label>)}
 <p>{live?"Масштаб рендера изменится со следующего запуска карты. Остальные настройки действуют сразу.":"Меньший масштаб рендера снижает нагрузку на видеокарту."}</p>
 {warning&&<p role="alert">Браузер запретил сохранение настроек.</p>}
 <div className="row"><button onClick={()=>apply({...standard})}>По умолчанию</button><button aria-pressed="true" onClick={back}>Готово</button></div>
 </section></div>
}
