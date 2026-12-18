import type {Zone} from "./rig"
import type {Unit} from "./world"
import {contactDistance,wallHeight} from "./terrain"
export type Impact={x:number,y:number,z:number,age:number,id:number}
export class Combat {
 private serial=0
 marks:Impact[]=[]
 wounds:{part?:Zone,side:number,from:number,head:boolean,slot:number,angle:number,amount:number,age:number}[]=[]
 feed:{by:string,victim:string,weapon:string,head:boolean,team:number,age:number}[]=[]
 tick(){
  this.marks=this.marks.filter(m=>++m.age<5)
  this.wounds=this.wounds.filter(h=>++h.age<16)
  this.feed=this.feed.filter(k=>++k.age<90)
 }
 miss(grid:number[][],p:Unit,start:number,dx:number,dy:number,slope:number,hue:number){
  const d=contactDistance(grid,p.x,p.y,start,dx,dy,slope,48)
  if(!Number.isFinite(d)||d<.01)return
  const t=d-.005/Math.hypot(1,slope),z=start+t*slope
  const i=Math.floor(p.x+dx*(d+.0001)),j=Math.floor(p.y+dy*(d+.0001))
  if(grid[j]?.[i]===1&&z>wallHeight(grid,i,j,hue))return
  const round=(n:number)=>Math.round(n*1000)/1000
  this.marks.push({x:round(p.x+dx*t),y:round(p.y+dy*t),z:round(z),id:++this.serial,age:0})
 }
 record(attacker:Unit|undefined,target:Unit,source:{x:number,y:number},amount:number,weapon:string,head=false,part?:Zone,side=0){
  if(amount<=0)return
  this.wounds.push({part,side,from:attacker?.slot??0,head,slot:target.slot,angle:Math.atan2(source.y-target.y,source.x-target.x),amount,age:0})
  if(this.wounds.length>16)this.wounds.shift()
  if(!target.hp){
   this.feed.unshift({by:attacker?.nick??"—",victim:target.nick,weapon,head,team:attacker?.team??0,age:0})
   this.feed.length=Math.min(4,this.feed.length)
  }
 }
}
