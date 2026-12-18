import {guns,type Unit} from "./world"

export type Pose=Unit & {draw:number,death:number,aiming:number}
export class Motion{
 poses=new Map<number,Pose>()
 stamp=0
 sample(units:Unit[],now:number,local:number,zoom:boolean){
  const dt=Math.min(.09,(now-this.stamp)/1000)
  this.stamp=now
  const k=1-Math.exp(-dt*26)
  return units.map(u=>{
   const prev=this.poses.get(u.slot)
   const p={...u,draw:0,death:0,aiming:0}
   if(prev&&prev.rounds===u.rounds){
    for(const key of ["x","y","crouch","lift","z","stride","motion","forward","strafe","land","vz"] as const)p[key]=prev[key]+(u[key]-prev[key])*k
    if(u.reload&&prev.reload)p.reload=prev.reload+(u.reload-prev.reload)*k
    p.draw=prev.gun!==u.gun?1:Math.max(0,prev.draw-dt*3.4)
    p.death=u.hp?0:Math.min(1,prev.death+dt*2.7)
    p.aiming=prev.aiming+(Number(u.slot===local&&zoom&&!u.reload)-prev.aiming)*(1-Math.exp(-dt*18))
   }
   this.poses.set(u.slot,p)
   return p
  })
 }
}
