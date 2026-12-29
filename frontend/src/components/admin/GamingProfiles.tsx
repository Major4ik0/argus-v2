import { useEffect, useState } from 'react'
import axios from 'axios'

type Player = {uid:number;login:string;nick?:string;changes?:number;changed?:string;grantor?:number;status?:string;revision:number;request_id?:number}
type Card = {snoki:string;revision:number;grant:boolean;request?:{id:number;status:string};audit:{id:number;at:string;action:string;actor:number;old?:string;new?:string;grantor?:number}[];requests:{id:number;reason:string;status:string;desired?:string}[]}
type Data = {rows:Player[];report:{games:Record<string,{title:string;players:{nick:string;points:number;games:number;wins:number}[]}>;unresolved:{game:string;legacy:string}[]}}
const api='/api/v1/admin/games/profiles'
const state:Record<string,string>={snoki:'CS Zombi',pending:'На рассмотрении',approved:'Одобрена',rejected:'Отклонена',grant:'Выдано разрешение',revoke:'Отзыв',request:'Заявка',approve:'Одобрение',reject:'Отказ',choose:'Назначение имени'}
export default function GamingProfiles(){
 const [data,set]=useState<Data>(),[card,open]=useState<Card>(),[uid,select]=useState<number>()
 const [q,query]=useState(''),[filter,change]=useState(''),[error,fail]=useState('')
 const [revision,reset]=useState(0)
 useEffect(()=>{
  let live=true,busy=false
  async function load(){
   if(busy)return
   busy=true
   try{
    const [table,details]=await Promise.all([axios.get<Data>(api),uid?axios.get<Card>(api+'/'+uid):undefined])
    if(live){set(table.data);open(details?.data);fail('')}
   }catch{if(live){set(undefined);open(undefined);fail('Не удалось получить игровые профили. Проверьте права доступа.')}}
   finally{busy=false}
  }
  void load()
  const timer=setInterval(load,10000)
  return ()=>{live=false;clearInterval(timer)}
 },[uid,revision])
 async function apply(action:string){
  if(!card||!uid)return
  try{
   await axios.post(api+'/'+uid,{action,revision:card.revision,request_id:card.request?.id})
   open(undefined);reset(n=>n+1)
  }catch{open(undefined);set(undefined);fail('Действие отклонено. Обновите список.')}
 }
 async function changeSnoki(role:string){
  if(!card||!uid)return
  try{
   await axios.put(api+'/'+uid+'/snoki',{role,revision:card.revision})
   open(undefined);reset(n=>n+1)
  }catch{fail('Не удалось изменить привилегии. Обновите профиль.')}
 }
 const rows=data?.rows||[]
 const login=(id:number)=>rows.find(p=>p.uid===id)?.login||String(id)
 const known=new Map(rows.map(p=>[p.nick,p.login]))
 return <section className="admin-card grid gap-3">
  <h3>Игровые профили</h3>
  {error&&<p role="alert">{error}</p>}
  <div className="flex flex-wrap gap-2">
   <input className="admin-input" placeholder="Логин или ник" value={q} onChange={e=>query(e.target.value)}/>
   <select className="admin-input" value={filter} onChange={e=>change(e.target.value)}>
    <option value="">Все профили</option><option value="empty">Без ника</option><option value="active">С ником</option>
    <option value="pending">Ожидают решения</option><option value="grant">Разрешена смена</option>
   </select>
  </div>
  <div className="overflow-auto"><table className="w-full text-left text-sm"><thead><tr>
   {['Логин','Ник','Смены','Последняя смена UTC','Разрешение','Заявка'].map(t=><th key={t}>{t}</th>)}
  </tr></thead><tbody>
  {rows.filter(p=>(p.login+' '+(p.nick||'')).toLowerCase().includes(q.toLowerCase())&&
   (!filter||({empty:!p.nick,active:!!p.nick,pending:p.status==='pending',grant:!!p.grantor} as Record<string,boolean>)[filter]))
   .map(p=><tr key={p.uid}><td><button className="admin-button" disabled={!p.nick} onClick={()=>{if(uid!==p.uid){open(undefined);select(p.uid)}}}>{p.login}</button></td>
   <td>{p.nick||'—'}</td><td>{p.changes??0}</td><td>{p.changed||'—'}</td><td>{p.grantor?'Да':'Нет'}</td><td>{state[p.status||'']||'—'}</td></tr>)}
  </tbody></table></div>
  {card&&uid&&<article className="grid gap-2">
   <h4>{login(uid)}</h4>
   <fieldset className="grid gap-2"><legend>CS Zombi · привилегии SNoKi</legend>
   <div className="flex flex-wrap gap-2">{[['player','Игрок'],['vip','VIP'],['admin','Игровой администратор']].map(([value,label])=>
    <button key={value} className="admin-button" aria-pressed={card.snoki===value} disabled={card.snoki===value} onClick={()=>changeSnoki(value)}>{card.snoki===value?'Текущая роль · ':''}{label}</button>)}</div>
   <small>Выберите «Игрок», чтобы отозвать права. Изменения вступят в силу при следующем подключении.</small></fieldset><div className="flex flex-wrap gap-2">
   {card.request?.status==='pending'?<>
    <button className="admin-button" onClick={()=>apply('approve')}>Одобрить</button>
    <button className="admin-button" onClick={()=>apply('reject')}>Отклонить</button></>:
    <button className="admin-button" onClick={()=>apply(card.grant?'revoke':'grant')}>{card.grant?'Отозвать':'Разрешить одну смену'}</button>}
   </div>
   {card.requests.map(r=><p key={r.id}>№{r.id} · {state[r.status]} · {r.reason} · {r.desired}</p>)}
   {card.audit.map(a=><p key={a.id}>{a.at} UTC · {login(a.actor)} · {a.action==='snoki'?'CS Zombi':a.old?'Смена имени':state[a.action]} · {a.old} {a.new} {a.grantor&&' · ROOT '+login(a.grantor)}</p>)}
  </article>}
  {data&&<details><summary>Рейтинг и сверка</summary>
   {Object.values(data.report.games).map(g=><div key={g.title}><h4>{g.title}</h4>
    {g.players.map(p=><p key={p.nick}>{known.get(p.nick)} · {p.nick} · {p.points} · побед {p.wins} из {p.games}</p>)}</div>)}
   {data.report.unresolved.map(r=><p key={r.game+r.legacy}>Нужна сверка · {r.game} · {r.legacy}</p>)}
  </details>}
 </section>
}
