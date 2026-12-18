import {clearShot,ground} from "./terrain"
import {surfaces} from "./gallery"
import type {Unit} from "./world"

export type Pickup={id:number,gun:number,ammo:number,reserve:number,x:number,y:number,z:number,a:number}

export function nearby(g:number[][],p:Unit,items:Pickup[]){
 if(!p.hp||p.z>.01||p.throwTime)return
 const floor=ground(g[0].length,p.x)+p.lift
 let nearest:Pickup|undefined,range=.95
 for(const item of items){
  const x=item.x-p.x,y=item.y-p.y,d=Math.hypot(x,y)
  if(d>=range||Math.abs(item.z-floor)>.31)continue
  if(d>.001&&!clearShot(g,p.x,p.y,floor+.38,x/d,y/d,(item.z+.07-floor-.38)/d,d))continue
  range=d;nearest=item
 }
 return nearest
}

export class Armory {
 items:Pickup[]=[]
 private next=1
 drop(grid:number[][],p:Unit){
  const gun=p.primary
  if(!gun)return
  const w=grid[0].length,feet=ground(w,p.x)+p.lift
  let x=p.x,y=p.y,z=feet
  const dx=Math.cos(p.a),dy=Math.sin(p.a)
  const tx=x+dx*.38,ty=y+dy*.38
  const {base,ceiling}=surfaces(grid,tx,ty,feet,.12)
  const surface=Math.max(ground(w,tx),base)
  if(ceiling>surface+.12&&Math.abs(surface-feet)<.12&&clearShot(grid,x,y,feet+.18,dx,dy,0,.38)){
   x=tx;y=ty;z=surface
  }
  this.items.push({id:this.next++,gun,ammo:p.ammo[gun],reserve:p.reserve[gun],x,y,z,a:p.a})
  if(this.items.length>32)this.items.shift()
  p.primary=p.gun=p.reload=0
  p.ammo[gun]=p.reserve[gun]=0
 }
 take(grid:number[][],p:Unit,id:number){
  const item=nearby(grid,p,this.items)
  if(!item||item.id!==id)return
  this.items.splice(this.items.indexOf(item),1)
  this.drop(grid,p)
  p.primary=p.gun=item.gun
  p.ammo[item.gun]=item.ammo
  p.reserve[item.gun]=item.reserve
  p.reload=0
 }
}
