import type {Combat} from "./combat"
import {surfaces} from "./gallery"
import type {Unit} from "./world"
import {ground,roof,clearShot} from "./terrain"
export const grenades=[
 {name:"Осколочная",key:"frag",price:300,color:0xdf7731},
 {name:"Дымовая",key:"smoke",price:300,color:0x9eb7a2},
 {name:"Световая",key:"flashbang",price:200,color:0xffdd85}
]
type Position={x:number,y:number,z:number}
export type Projectile=Position & {vx:number,vy:number,vz:number,kind:number,owner:number,team:number,time:number}
export type Cloud=Position & {time:number,r:number}
export type Burst=Position & {kind:number,time:number,id:number}
export function obscured(clouds:Cloud[],a:Position,b:Position){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z
 return clouds.some(c=>{
  const t=Math.max(0,Math.min(1,((c.x-a.x)*x+(c.y-a.y)*y+(c.z-a.z)*z)/(x*x+y*y+z*z||1)))
  return Math.hypot(a.x+x*t-c.x,a.y+y*t-c.y,a.z+z*t-c.z)<c.r*.9
 })
}
export function eyes(p:Unit,w:number){
 return {x:p.x,y:p.y,z:ground(w,p.x)+p.lift+p.z+.5-.15*p.crouch}
}
export class Effects {
 flying:Projectile[]=[]
 clouds:Cloud[]=[]
 bursts:Burst[]=[]
 serial=0
 launch(p:Unit,kind:number,aim:number,width:number){
  if(!Number.isInteger(kind)||!p.pack[kind]||p.reload||p.throwTime||!p.hp)return false
  const angle=Math.atan(Number.isFinite(aim)?aim:0)+.18,v=.32*Math.cos(angle)
  this.flying.push({...eyes(p,width),vx:v*Math.cos(p.a),vy:v*Math.sin(p.a),vz:.32*Math.sin(angle)+p.vz*.35,
   kind,owner:p.slot,team:p.team,time:kind===2?24:32})
  p.pack[kind]=0;p.throwTime=11
  return true
 }
 tick(g:number[][],players:Unit[],combat?:Combat){
  const w=g[0].length
  this.bursts=this.bursts.filter(b=>--b.time>0)
  this.clouds=this.clouds.filter(c=>{
   c.time--
   c.r=1.95*Math.min(1,(201-c.time)/12,c.time/30)
   return c.time>0
  })
  const surface=(x:number,y:number)=>{
   const i=Math.floor(x),cell=g[Math.floor(y)]?.[i]
   return cell===0?ground(w,x):cell===2||cell===3?roof(w,i)+1:Infinity
  }
  this.flying=this.flying.filter(b=>{
   b.vz-=.016
   // Resolve axes separately to slide along walls and bounce off corners.
   for(let j=0;j<4;j++){
    const x=b.x+b.vx/4,y=b.y+b.vy/4
    const hit=(x:number,y:number)=>surfaces(g,x,y,b.z-.035,.005).ceiling<b.z+.035
    if(hit(x,b.y)||surface(x,b.y)>b.z-.035+.025)b.vx*=-.58
    else b.x=x
    if(hit(b.x,y)||surface(b.x,y)>b.z-.035+.025)b.vy*=-.58
    else b.y=y
    const {base,ceiling}=surfaces(g,b.x,b.y,b.z-.035,.005)
    b.z+=b.vz/4
    if(b.z+.035>ceiling){b.vz=-Math.abs(b.vz)*.5;b.z=ceiling-.035}
    const floor=Math.max(base,surface(b.x,b.y))+.035
    if(b.z<floor){
     b.z=floor;b.vz=b.vz<-.032?-b.vz*.42:0
     b.vx*=.81;b.vy*=.81
    }
   }
   if(--b.time>0)return true
   this.burst(g,b,players,combat)
   return false
  })
 }
 burst(g:number[][],b:Projectile,players:Unit[],combat?:Combat){
  const {x,y,z,kind}=b
  this.bursts.push({x,y,z,kind,time:6,id:++this.serial})
  if(kind===1){
   this.clouds.push({x,y,z:z+.43,time:200,r:.16})
   return
  }
  const owner=players.find(p=>p.slot===b.owner)
  for(const p of players){
   if(!p.hp||p.team===b.team&&p.slot!==b.owner)continue
   const target=eyes(p,g[0].length),dx=p.x-x,dy=p.y-y,dz=target.z-z
   const d=Math.hypot(dx,dy),range=Math.hypot(d,dz)
   if(range>=(kind===0?3.5:7))continue
   if(d>.001&&!clearShot(g,x,y,z,dx/d,dy/d,dz/d,d))continue
   if(kind===2){
    if(obscured(this.clouds,b,target))continue
    const facing=Math.max(0,(-dx*Math.cos(p.a)-dy*Math.sin(p.a))/(d||1))
    p.blind=Math.max(p.blind,Math.ceil(54*(1-range/7)*(.18+.82*facing)))
   }else{
    const damage=Math.round(124*(1-range/3.5)),blocked=Math.min(p.armor,Math.floor(damage*.42))
    const lost=Math.min(p.hp,damage-blocked)
    p.armor-=blocked;p.hp-=lost
    combat?.record(owner,p,b,lost,"Осколочная")
    if(!p.hp)p.deaths++
    if(owner&&owner!==p&&damage){
     owner.hits++
     if(!p.hp){owner.kills++;owner.money=Math.min(16000,owner.money+300)}
    }
   }
  }
 }
}
