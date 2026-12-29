import {useLobby,LobbyPanel} from "./lobby"
import {Stats} from "./stats"
import {zombiePage,base,embedded} from "./base"
import {lastMatch,forget} from "./reconnect"
import {Chat} from "./chat"
import {nickname,savedNick,type ChatLine} from "./social"
import {maps,snoki,levels,times,funds,defaults,mapTitle,clock,type Rules} from "./rules"
import {OptionsPanel} from "./options"
import {loadPreferences,picture,type Preferences} from "./preferences"
import {Bindings} from "./bindings"
import {loadKeys,label} from "./keys"
import React,{useEffect,useRef,useState} from "react"
import {createRoot} from "react-dom/client"
import {play,type Options} from "./engine"
import {useControls,run,updateKeys} from "./controls"
const canvas=document.querySelector("canvas")!
const teams=[[2,"Спецназ"],[1,"Террористы"],[5,"Авто"]] as const
const modes=[["solo","Тренировка"],["host","Создать матч"],["join","Войти"]] as const
function App(){
 const [statistics,showStats]=useState(false)
 const [user,identify]=useState("")
 useEffect(()=>{
  if(!embedded)return
  async function check(){
   try{
    const response=await fetch(base+"/account",{cache:"no-store"})
    if(!response.ok)throw Error()
    const {username}=await response.json()
    if(user&&user!==username)throw Error()
    if(!user){identify(username);set(old=>({...old,nick:nickname(username)}))}
   }catch{forget();location.replace("/")}
  }
  check()
  const timer=setInterval(check,15000)
  return ()=>clearInterval(timer)
 },[user])
 const [opt,set]=useState<Options>({...defaults,map:zombiePage?snoki:defaults.map,nick:savedNick(),mode:zombiePage?"host":embedded&&location.search.includes("invites")?"join":"solo",team:2,bots:zombiePage?0:2,code:""})
 const [state,stage]=useState("menu"),[percent,progress]=useState(0),[msg,notify]=useState(""),[error,fail]=useState("")
 const [editing,edit]=useState(false),[keys,setKeys]=useState(loadKeys)
 function settings(){document.exitPointerLock?.();edit(true)}
 const [panel,setPanel]=useState<"game"|"pause"|"options">("game")
 const [prefs,setPrefs]=useState(loadPreferences)
 const [full,setFull]=useState(!!document.fullscreenElement)
 const [clean,setClean]=useState(false)
 const [fsError,setFsError]=useState("")
 const resume=useRef(false)
 const [chatting,chat]=useState(false),[lines,history]=useState<ChatLine[]>([])
 const [scores,score]=useState(false)
 const sendChat=useRef<(text:string)=>void>(()=>{})
 const [roundInput,roundText]=useState(String(defaults.rounds))
 function finishChat(text:string){
  if(text)sendChat.current(text)
  chat(false)
  canvas.focus()
 }
 function openChat(){score(false);chat(true)}
 const [ended,end]=useState("")
 const [last,saveLast]=useState(lastMatch)
 useEffect(()=>{
  function finish(e:Event){document.exitPointerLock?.();end((e as CustomEvent).detail)}
  window.addEventListener("argus-ended",finish)
  return ()=>window.removeEventListener("argus-ended",finish)
 },[])
 const playing=!ended&&state==="play"&&panel==="game"&&!editing
 const hint=useControls(canvas,playing&&!chatting,resume)
 useEffect(()=>{
  if(!scores)return
  run("+showscores")
  function hide(){score(false)}
  window.addEventListener("blur",hide)
  return ()=>{run("-showscores");window.removeEventListener("blur",hide)}
 },[scores])
 useEffect(()=>{
  if(!playing){score(false);chat(false);return}
  function mouseChat(){openChat()}
  window.addEventListener("argus-chat",mouseChat)
  return ()=>window.removeEventListener("argus-chat",mouseChat)
 },[playing])
 function apply(p:Preferences){
  setPrefs(p)
  if(state==="play"){
   picture(canvas,p)
   run("sensitivity "+p.sensitivity)
   run("volume "+p.volume/100)
  }
 }
 function continueGame(){
  resume.current=true
  setPanel("game")
  canvas.focus()
 }
 function pause(){
  document.exitPointerLock?.()
  setPanel("pause")
 }
 async function fullscreen(){
  setFsError("")
  if(clean){setClean(false);return}
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{setClean(true);setFsError("Браузер разрешил только режим без панели во вкладке")}
 }
 useEffect(()=>{
  function sync(){setFull(!!document.fullscreenElement)}
  document.addEventListener("fullscreenchange",sync)
  return ()=>document.removeEventListener("fullscreenchange",sync)
 },[])
 useEffect(()=>{
  if(!playing)return
  let locked=document.pointerLockElement===canvas
  function sync(){
   const wasLocked=locked
   locked=document.pointerLockElement===canvas
   if(wasLocked&&!locked)setPanel("pause")
  }
  document.addEventListener("pointerlockchange",sync)
  return ()=>document.removeEventListener("pointerlockchange",sync)
 },[playing])
 const [rooms,list]=useState<(Rules & {code:string,players:number,bots:number})[]>([])
 useEffect(()=>{
  if(embedded||state!=="menu"||opt.mode!=="join")return
  const stop=new AbortController()
  const refresh=()=>fetch(base+"/rooms",{signal:stop.signal}).then(res=>res.json()).then(list).catch(()=>{})
  refresh()
  const tick=setInterval(refresh,3000)
  return ()=>{stop.abort();clearInterval(tick)}
 },[state,opt.mode])
 const change=useRef<(n:number)=>void>(()=>{})
 function teamMenu(){document.exitPointerLock?.();stage("team")}
 useEffect(()=>{
  function key(e:KeyboardEvent){
   if(editing)return
   if(chatting){
    e.stopImmediatePropagation()
    if(e.code==="Escape"){e.preventDefault();finishChat("")}
    return
   }
   if(playing&&(e.code===keys.messagemode||e.code===keys["+showscores"])){
    e.stopImmediatePropagation();e.preventDefault()
    if(!e.repeat){if(e.code===keys.messagemode)openChat();else score(true)}
    return
   }
   if(scores&&e.code==="Escape"){e.preventDefault();e.stopImmediatePropagation();score(false);return}
   if(e.code==="Escape"&&(state==="play"||panel!=="game")){
    e.stopImmediatePropagation();e.preventDefault()
    if(e.repeat)return
    if(panel==="options")setPanel(state==="play"?"pause":"game")
    else if(panel==="pause")continueGame()
    else pause()
    return
   }
   if(panel!=="game"){e.stopImmediatePropagation();return}
   if(e.code==="F2"&&state==="play"){e.preventDefault();e.stopImmediatePropagation();settings();return}
   if(e.code==="KeyM"&&state==="play"){e.preventDefault();e.stopImmediatePropagation();teamMenu()}
   else if(e.code==="Escape"&&state==="team"){stage("play");canvas.focus()}
  }
  function up(e:KeyboardEvent){
   if(playing&&e.code===keys["+showscores"]){e.stopImmediatePropagation();score(false)}
  }
  window.addEventListener("keydown",key,true)
  window.addEventListener("keyup",up,true)
  return ()=>{window.removeEventListener("keydown",key,true);window.removeEventListener("keyup",up,true)}
 },[state,editing,panel,chatting,keys,scores])
 async function launch(selectedOptions:Options=opt){
  const opt=selectedOptions
  set(opt)
  try{if(!embedded)localStorage.setItem("argus.nick",nickname(opt.nick))}catch{}
  stage("loading");fail("")
  try{await play(canvas,opt,progress,notify,line=>history(old=>[...old.slice(-49),line]),(fn,rules,nick,send)=>{sendChat.current=send;set(prev=>({...prev,nick,rounds:rules.rounds,map:rules.map,difficulty:rules.difficulty,minutes:rules.minutes,money:rules.money}));change.current=fn;stage("play");canvas.focus()})}
  catch(e){if((e as any).code===4404){forget();saveLast(undefined)}console.error(e);fail(String(e));stage("menu");notify("");progress(0)}
 }
 const lobby=useLobby(state==="menu"&&!!user)
 const invites=lobby.rooms.filter(r=>r.invited).length
 const pending=useRef("")
 const enter=(r:typeof lobby.rooms[number])=>{
  const {map,minutes,rounds,money,difficulty,bots,code}=r
  pending.current=""
  setPanel("game");edit(false);showStats(false)
  launch({...opt,map,minutes,rounds,money,difficulty,bots,code,mode:"join",ticket:last?.code===code?last.ticket:undefined})
 }
 useEffect(()=>{
  if(state!=="menu")return
  if(lobby.waiting){pending.current=lobby.waiting.code;return}
  if(!pending.current)return
  const started=lobby.rooms.find(r=>r.code===pending.current&&r.active&&r.member)
  pending.current=""
  if(started)enter(started)
  else fail("Комната закрыта или вы больше не в списке участников.")
 },[lobby.rooms,state])
 const network=embedded&&(lobby.waiting||opt.mode!=="solo")
 const controls=<LobbyPanel l={lobby} opt={opt} select={code=>set({...opt,code})} enter={enter}/>
 const selected=lobby.waiting??(opt.mode==="join"&&state!=="play"?(embedded?lobby.rooms:rooms).find(r=>r.code===opt.code):opt)
 const map=selected?.map??opt.map
 const teamPicker=<><h3>За кого играть</h3><div className="row">{teams.map(([id,name])=><button key={id} aria-pressed={opt.team===id} onClick={()=>set({...opt,team:id})}>{name}</button>)}</div></>
 const screenButton=<button onClick={fullscreen}>{clean?"Вернуть панель":full?"Выйти из полного экрана":"На весь экран"}</button>
 const statsButton=embedded&&<button className="room" onClick={()=>showStats(true)}>Статистика и рейтинг</button>
 if(statistics)return <Stats back={()=>showStats(false)}/>
 if(ended)return <div className="shade"><section className="panel"><h2>{ended}</h2>{statsButton}<a href={zombiePage?"?game=zombi":"./"} className="room">В главное меню</a></section></div>
 if(panel==="options")return <OptionsPanel value={prefs} change={apply} live={state==="play"} back={()=>setPanel(state==="play"?"pause":"game")}/>
 if(editing)return <Bindings keys={keys} close={next=>{if(next){setKeys(next);updateKeys(next)}edit(false);if(state==="play")canvas.focus()}}/>
 if(panel==="pause")return <div className="shade"><section className="panel" role="dialog" aria-label="Меню игры">
  <small>АРГУС &nbsp; / &nbsp; {opt.map.toUpperCase()}</small><h2>Меню игры</h2>
  <p>{msg} · {opt.nick} · Лимит раундов {opt.rounds}</p><p>Раунд {clock(opt.minutes)} · Старт $ {opt.money} · Сложность {levels[opt.difficulty]}</p>
  <button className="go" onClick={continueGame}>Продолжить <span>Esc</span></button>
  <div className="row"><button onClick={()=>setPanel("options")}>Настройки</button><button onClick={settings}>Бинды · F2</button></div>
  <div className="row">{screenButton}<button onClick={()=>{setPanel("game");teamMenu()}}>Команда · M</button></div>
  {fsError&&<p role="alert">{fsError}</p>}
  {opt.mode!=="solo"&&<button className="room" onClick={()=>{window.dispatchEvent(new Event("argus-reconnect"));continueGame()}}>Переподключиться</button>}
  <a className="room" href={zombiePage?"?game=zombi":"./"}>Выйти из матча</a>
 </section></div>
 if(state==="team")return <div className="shade"><section>{teamPicker}<button className="go" onClick={()=>{change.current(opt.team);stage("play");canvas.focus()}}>Выбрать команду</button><button onClick={()=>{stage("play");canvas.focus()}}>Отмена</button></section></div>
 if(state==="play")return <>{msg.startsWith("Восстанавливаем")&&<div className="scoreInfo">{msg}</div>}<Chat open={chatting} lines={lines} solo={opt.mode==="solo"} finish={finishChat}/>{scores&&<div className="scoreInfo" onClick={()=>score(false)}>× &nbsp; {opt.map} · Лимит раундов {opt.rounds} · {opt.nick}</div>}{!full&&!clean&&!chatting&&!scores&&<aside><button onClick={pause}>Меню · Esc</button><button onClick={openChat}>Чат · {label(keys.messagemode)}</button><button onClick={()=>{canvas.focus();score(true)}}>Счёт · {label(keys["+showscores"])}</button><button onClick={()=>{canvas.focus();run("buy")}}>Магазин · {label(keys.buy)}</button><button onClick={settings}>Бинды · F2</button><button onClick={teamMenu}>Команда · M</button>{screenButton}<span>{fsError||msg}</span></aside>}{hint&&!chatting&&!scores&&<div className="hint">{hint}</div>}</>
 return <main>
  <header><b><i/> АРГУС</b><span>{zombiePage?"CS ZOMBI":"CS 1.6"}</span>{embedded?<><em>{user}</em><a style={{flex:"none",padding:"8px 14px",marginLeft:16}} href="/tavern/hub/">← К играм</a></>:<em>Локальная версия</em>}</header>
  <article>
   <div className="map">{!zombiePage&&<img src={base+"/maps/"+map+".bmp"} alt={"План карты "+mapTitle(map)}/>}<div><small>КАРТА &nbsp; / &nbsp; {selected?map.toUpperCase():"ВЫБОР КОМНАТЫ"}</small><h1>{selected?mapTitle(map):"Сеть"}</h1><p>{zombiePage?"SNoKi · Заражение и оборона":selected?clock(selected.minutes)+" · $ "+selected.money+" · раундов "+selected.rounds+" · до 8 участников":"Выберите комнату или введите код"}</p></div></div>
   <section>{state==="loading"?<><small>{msg||(opt.mode==="host"?"Запуск выделенного сервера":opt.mode==="join"?"Подключение":map.toUpperCase())}</small><h2>{percent===100?"Вход в матч":"Загрузка "+percent+"%"}</h2><progress max="100" value={percent}/><a href={zombiePage?"?game=zombi":"./"}>Отменить</a></>:<>
    {lobby.waiting?<>{controls}{teamPicker}</>:<>
    {invites>0&&<button className="room" onClick={()=>set({...opt,mode:"join"})}>Приглашения ARGUS · {invites}</button>}
    <h2>Настройка матча</h2>{statsButton}
    {last&&(!embedded||lobby.rooms.some(r=>r.member&&r.active&&r.code===last.code))&&<button className="go" onClick={()=>launch({...opt,...last,mode:"join"})}>Вернуться в матч № {last.code} · {last.nick}</button>}<div className="row"><button onClick={()=>setPanel("options")}>Настройки</button><button onClick={settings}>Управление и бинды</button></div><h3>Режим</h3>
    <div className="row">{modes.filter(([id])=>!zombiePage||id!=="solo").map(([id,name])=><button key={id} aria-pressed={opt.mode===id} onClick={()=>{set({...opt,mode:id,map:id==="solo"&&opt.map===snoki?defaults.map:opt.map,bots:id==="host"?Math.min(opt.bots,2):opt.bots});fail("")}}>{name}</button>)}</div>
    <div className="rules">
     <label>{embedded?"Игрок ARGUS":"Никнейм"}<input readOnly={embedded} className="identity" value={opt.nick} maxLength={14} placeholder="Player" onChange={e=>set({...opt,nick:nickname(e.target.value)})}/></label>
     {opt.mode!=="join"&&opt.map!==snoki&&<label>Раундов (1–100)<input className="identity" type="number" min={1} max={100} value={roundInput} onChange={e=>{const value=e.target.value;roundText(value);set({...opt,rounds:Number(value)})}}/></label>}
    </div>
    {teamPicker}
    {opt.mode==="join"?embedded?null:<><label><h3>Код комнаты</h3><input inputMode="numeric" placeholder="6 цифр" value={opt.code} onChange={e=>set({...opt,code:e.target.value.replace(/\D/g,"").slice(0,6)})}/></label>{rooms.map(r=><button key={r.code} className="room" aria-pressed={opt.code===r.code} onClick={()=>set({...opt,code:r.code})}>№ {r.code} · {mapTitle(r.map)} · Игроки {r.players} · Боты {r.bots}<br/>{levels[r.difficulty]} · {clock(r.minutes)} · $ {r.money} · раундов {r.rounds}</button>)}</>:<>
    <div className="rules">
     <label>Карта<select value={opt.map} onChange={e=>set({...opt,map:e.target.value,bots:e.target.value===snoki?0:opt.bots})}>{maps.filter(m=>zombiePage?m===snoki:m!==snoki).map(m=><option key={m} value={m}>{mapTitle(m)} · {m}</option>)}</select></label>
     <label>Сложность ботов<select disabled={!opt.bots||opt.map===snoki} value={opt.difficulty} onChange={e=>set({...opt,difficulty:+e.target.value})}>{levels.map((name,i)=><option key={i} value={i}>{name}</option>)}</select></label>
     <label>Время раунда<select disabled={opt.map===snoki} value={opt.minutes} onChange={e=>set({...opt,minutes:+e.target.value})}>{times.map(n=><option key={n} value={n}>{clock(n)}</option>)}</select></label>
     <label>Стартовые деньги<select disabled={opt.map===snoki} value={opt.money} onChange={e=>set({...opt,money:+e.target.value})}>{funds.map(n=><option key={n} value={n}>$ {n}</option>)}</select></label>
    </div>
    {opt.map===snoki?<p>SNoKi · Ботов и правила задаёт сервер HLDS.</p>:<><h3>Боты</h3><div className="row">{(opt.mode==="host"?[0,1,2]:[0,1,2,3,4,5,6]).map(n=><button key={n} aria-pressed={opt.bots===n} onClick={()=>set({...opt,bots:n})}>{n}</button>)}</div></>}</>}
    {network?controls:<button className="go" disabled={embedded&&!user|| (opt.mode==="join"?opt.code.length!==6:!Number.isInteger(opt.rounds)||opt.rounds<1||opt.rounds>100)} onClick={()=>launch()}>{opt.mode==="join"?"Подключиться":zombiePage?"Войти в CS Zombi":opt.mode==="host"?"Создать комнату":"Начать игру"} <span>→</span></button>}
    <p role="status">{error||(network?"":(opt.mode==="solo"?"Сменить команду в игре можно клавишей M.":opt.mode==="host"?"Матч продолжится без создателя. Пустая комната закроется через 3 минуты.":"Выберите активную комнату или введите код."))}</p></>}
   </>}</section>
  </article>
 </main>
}
createRoot(document.getElementById("root")!).render(<App/>)
