export type Side="CT"|"TERRORIST"
export type RecordLine={slot:number,team:Side,kills:number,deaths:number,rounds:number}
export class MatchLog{
 private users=new Map<number,number>()
 private playing=new Map<number,Side>()
 private rows=new Map<number,RecordLine>()
 private active=false
 private completed:RecordLine[][]=[]
 private roundKills=new Map<number,number>()
 private roundDeaths=new Map<number,number>()

 private team(slot:number,team:string){
  if(team!=="CT"&&team!=="TERRORIST"){this.playing.delete(slot);return}
  this.playing.set(slot,team)
  const old=this.rows.get(slot)
  if(old)old.team=team
  else this.rows.set(slot,{slot,team,kills:0,deaths:0,rounds:0})
 }
 read(line:string){
  const connected=line.match(/<([0-9]+)><[^>]*><>" connected, address "192\.168\.77\.(\d+)(?::\d+)?"/)
  if(connected){this.users.set(+connected[1],+connected[2]);return}
  const join=line.match(/<(\d+)><[^>]*><[^>]*>" joined team "(\w+)"/)
  if(join){const slot=this.users.get(+join[1]);if(slot)this.team(slot,join[2]);return}
  const left=line.match(/<(\d+)><[^>]*><[^>]*>" disconnected/)
  if(left){const slot=this.users.get(+left[1]);if(slot)this.playing.delete(slot);this.users.delete(+left[1]);return}
  if(line.includes('World triggered "Game_Commencing"')||line.includes('World triggered "Restart_Round_')){
   this.completed=[]
   this.active=false
  }
  if(line.includes('World triggered "Round_Start"')){
   this.active=true
   this.roundKills.clear()
   this.roundDeaths.clear()
  }
  if(this.active&&line.includes('World triggered "Round_End"')){
   this.completed.push([...this.playing].map(([slot,team])=>({
    slot,team,rounds:1,kills:this.roundKills.get(slot)||0,deaths:this.roundDeaths.get(slot)||0
   })))
   this.active=false
  }
  const kill=line.match(/<(\d+)><[^>]*><([^>]*)>" killed ".*?<(\d+)><[^>]*><([^>]*)>" with /)
  if(kill&&this.active){
   const killer=this.rows.get(this.users.get(+kill[1])!),victim=this.rows.get(this.users.get(+kill[3])!)
   if(killer&&kill[2]!==kill[4])this.roundKills.set(killer.slot,(this.roundKills.get(killer.slot)||0)+1)
   if(victim)this.roundDeaths.set(victim.slot,(this.roundDeaths.get(victim.slot)||0)+1)
  }
 }
 results(limit=100){
  const totals=new Map<number,RecordLine>()
  // A lobby reset can emit a complete extra round before competitive play.
  for(const round of this.completed.slice(-limit))for(const row of round){
   const prev=totals.get(row.slot)
   totals.set(row.slot,{...row,rounds:1+(prev?.rounds||0),kills:row.kills+(prev?.kills||0),deaths:row.deaths+(prev?.deaths||0)})
  }
  return [...totals.values()]
 }
}
