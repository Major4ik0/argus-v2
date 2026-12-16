export const actions=[
 ["+attack","Основное действие","Mouse0"],["+attack2","Доп. действие / зум","Mouse2"],
 ["invprev","Предыдущее","WheelUp"],["invnext","Следующее","WheelDown"],
 ["buy","Магазин","KeyB"],["lastinv","Вернуть прошлое","KeyQ"],["+reload","Перезарядка","KeyR"],
 ["+use","Использовать","KeyE"],["drop","Выбросить","KeyG"],["+jump","Прыжок","Space"],
 ["+duck","Присесть","ControlLeft"],["+speed","Шаг","ShiftLeft"],["+forward","Вперёд","KeyW"],
 ["+back","Назад","KeyS"],["+moveleft","Влево","KeyA"],["+moveright","Вправо","KeyD"],
 ["+showscores","Счёт","Tab"],["messagemode","Чат","KeyY"],["buyammo1","Основные патроны","Comma"],["buyammo2","Доп. патроны","Period"]
]
export type Keys=Record<string,string>
export const defaults:Keys=Object.fromEntries(actions.map(([cmd,,key])=>[cmd,key]))
const names:Keys={Mouse0:"ЛКМ",Mouse1:"СКМ",Mouse2:"ПКМ",WheelUp:"Колесо ↑",WheelDown:"Колесо ↓",ControlLeft:"CTRL",ShiftLeft:"SHIFT",Comma:",",Period:".",Space:"SPACE",Tab:"TAB"}
export const label=(code:string)=>names[code]||code.replace(/^Key/,"")
export const valid=(code:string)=>Object.hasOwn(names,code)||(/^Key[A-Z]$/.test(code)&&code!=="KeyM")
export function loadKeys(){
 try{
  const k=JSON.parse(localStorage.getItem("argus.keys")||"null")
  const values=actions.map(([cmd])=>k[cmd])
  if(values.every(valid)&&new Set(values).size===actions.length)return Object.fromEntries(actions.map(([cmd])=>[cmd,k[cmd]]))
 }catch{}
 return {...defaults}
}
const engineKey=(code:string)=>code.startsWith("Key")?label(code).toLowerCase():label(code)
export function keyboard(keys:Keys,old:Keys=defaults){
 const list:string[]=[]
 for(const k of new Set([...Object.values(old),...Object.values(defaults)]))if(!/^(Mouse|Wheel)/.test(k))list.push("unbind "+engineKey(k))
 for(const [cmd] of actions)if(!/^(Mouse|Wheel)/.test(keys[cmd]))list.push("bind "+engineKey(keys[cmd])+" "+cmd)
 return list
}
