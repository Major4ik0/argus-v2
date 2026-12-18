import {Database} from "bun:sqlite"
type RecordLine={slot:number,team:"CT"|"TERRORIST",kills:number,deaths:number,rounds:number}
type Entry=RecordLine & {account:string}
type Game={id:string,map:string,ct:number,t:number,started:number,players:Entry[]}
export function leaderboard(file:string){
 const db=new Database(file,{create:true,strict:true})
 db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS games(id TEXT PRIMARY KEY,map TEXT,ct INTEGER,t INTEGER,started INTEGER,ended INTEGER);
 CREATE TABLE IF NOT EXISTS results(game TEXT,account TEXT,team TEXT,kills INTEGER,deaths INTEGER,rounds INTEGER,outcome INTEGER,delta INTEGER,rated INTEGER,PRIMARY KEY(game,account));
 CREATE INDEX IF NOT EXISTS results_player ON results(account);`)
 const rating=db.query("SELECT 1000+coalesce(sum(delta),0) AS points FROM results WHERE account=?")
 const save=db.transaction((g:Game)=>{
  const seen=new Map<string,Entry>()
  for(const entry of g.players){
   const account=entry.account.toLowerCase()
   if(!account||!entry.rounds)continue
   const prev=seen.get(account)
   seen.set(account,{...entry,account,kills:entry.kills+(prev?.kills||0),deaths:entry.deaths+(prev?.deaths||0),rounds:entry.rounds+(prev?.rounds||0)})
  }
  if(!seen.size)return
  if(!db.run("INSERT OR IGNORE INTO games VALUES(?,?,?,?,?,?)",[g.id,g.map,g.ct,g.t,g.started,Date.now()]).changes)return
  const players=[...seen.values()]
  const average=(team:string)=>{
   const side=players.filter(p=>p.team===team)
   return side.length?side.reduce((n,p)=>n+(rating.get(p.account) as {points:number}).points,0)/side.length:null
  }
  const ct=average("CT"),t=average("TERRORIST")
  const outcome=Math.sign(g.ct-g.t)
  const rated=ct!==null&&t!==null
  const delta=rated?Math.round(32*((1+outcome)/2-1/(1+10**((t-ct)/400)))):0
  for(const p of players){
   const sign=p.team==="CT"?1:-1
   db.run("INSERT INTO results VALUES(?,?,?,?,?,?,?,?,?)",[g.id,p.account,p.team,p.kills,p.deaths,p.rounds,sign*outcome,sign*delta,Number(rated)])
  }
 })
 function report(name:string){
  const account=name.toLowerCase()
  const board=db.query(`SELECT account,1000+sum(delta) points,count(*) games,sum(rated) rated,sum(outcome=1) wins,sum(outcome=0) draws,sum(kills) kills,sum(deaths) deaths,sum(rounds) rounds FROM results GROUP BY account ORDER BY points DESC,rated DESC,account`).all() as any[]
  const history=db.query(`SELECT map,ct,t,ended,team,kills,deaths,rounds,outcome,delta,rated FROM results JOIN games ON id=game WHERE account=? ORDER BY ended DESC LIMIT 25`).all(account)
  return {account,board,history}
 }
 return {save,report,close:()=>db.close()}
}
