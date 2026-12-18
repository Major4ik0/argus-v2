import type {Site} from "./districts"
import type {Unit} from "./world"

export const plantTime=60,defuseTime=100,fuseTime=700 // server ticks at 20 Hz
export const inZone=(p:{x:number,y:number},s:Site)=>Math.hypot(p.x-s.x-.5,p.y-s.y-.5)<=.91
export type Device={site:Site|null,ticks:number,operator:number|null,progress:number}
export function freshDevice():Device{return {site:null,ticks:0,operator:null,progress:0}}
export type Attempt={player:Unit,site:Site}
export function advance(device:Device,attempts:Attempt[]){
 const current=attempts.filter(a=>a.player.hp>0)
 const action=current.find(a=>a.player.slot===device.operator)??current[0]
 if(!action){
  device.operator=null;device.progress=0
  return
 }
 const slot=action.player.slot
 device.progress=device.operator===slot?device.progress+1:1
 device.operator=slot
 if(device.progress<(device.site?defuseTime:plantTime))return
 device.operator=null;device.progress=0
 if(device.site)return "Обезврежено"
 device.site=action.site
 device.ticks=fuseTime
}
