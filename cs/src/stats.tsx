import React,{useEffect,useState} from "react"
import {base} from "./base"
import {mapTitle} from "./rules"
type Player={account:string,points:number,games:number,rated:number,wins:number,draws:number,kills:number,deaths:number,rounds:number}
type Game={ended:number,map:string,ct:number,t:number,team:string,outcome:number,kills:number,deaths:number,rated:number,delta:number}
type Data={account:string,board:Player[],history:Game[]}
export function Stats({back}:{back:()=>void}){
 const [data,set]=useState<Data>(),[error,fail]=useState(false)
 useEffect(()=>{
  fetch(base+"/stats",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(set).catch(()=>fail(true))
  function key(e:KeyboardEvent){if(e.code==="Escape")back()}
  window.addEventListener("keydown",key)
  return ()=>window.removeEventListener("keydown",key)
 },[])
 const me=data?.board.find(p=>p.account===data.account)
 const ladder=data?.board.filter(p=>p.rated)||[]
 return <main className="stats"><section>
  <div className="stathead"><small>АРГУС / CS ENGINE</small><button onClick={back}>← Назад</button></div>
  <h2>Статистика и рейтинг</h2>
  {!data?<p>{error?"Не удалось загрузить результаты":"Загрузка…"}</p>:<>
  <h3>{data.account}</h3>
  <div className="numbers">{[["Рейтинг",me?.points??1000],["Матчи",me?.games??0],["Победы",me?.wins??0],["Ничьи",me?.draws??0],["Поражения",me?me.games-me.wins-me.draws:0],["Раунды",me?.rounds??0],["Убийства / смерти",(me?.kills??0)+" / "+(me?.deaths??0)]].map(([key,v])=><div key={key}>{key}<strong>{v}</strong></div>)}</div>
  <h3>Рейтинг игроков</h3>
  <p>Старт — 1000 очков Elo. Для рейтинга нужен хотя бы один игрок ARGUS в каждой команде. Тренировки не учитываются.</p>
  {ladder.length?<div className="scroll"><table><thead><tr>{["Место","Игрок","Elo","Рейтинговые матчи","Все матчи","Победы"].map(t=><th key={t}>{t}</th>)}</tr></thead>
  <tbody>{ladder.map((p,i)=><tr key={p.account} className={p===me?"mine":""}><td>{i+1}</td><td>{p.account}</td><td>{p.points}</td><td>{p.rated}</td><td>{p.games}</td><td>{p.wins}</td></tr>)}</tbody></table></div>:<p>Пока нет рейтинговых матчей.</p>}
  <h3>Мои последние матчи</h3>
  {data.history.length?<div className="scroll"><table><thead><tr>{["Дата","Карта","Команда","Счёт CT / T","Итог","У / С","Elo"].map(t=><th key={t}>{t}</th>)}</tr></thead>
  <tbody>{data.history.map((g,i)=><tr key={i}><td>{new Date(g.ended).toLocaleString("ru-RU")}</td><td>{mapTitle(g.map)}</td><td>{g.team==="CT"?"Спецназ":"Террористы"}</td><td>{g.ct} : {g.t}</td><td className={g.outcome>0?"won":g.outcome<0?"lost":""}>{["Поражение","Ничья","Победа"][g.outcome+1]}</td><td>{g.kills} / {g.deaths}</td><td>{g.rated?(g.delta>0?"+":"")+g.delta:"—"}</td></tr>)}</tbody></table></div>:<p>Здесь появятся результаты завершённых сетевых матчей.</p>}
  </>}
 </section></main>
}
