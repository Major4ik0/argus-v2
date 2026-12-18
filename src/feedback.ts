import {zones} from "./rig"
import type {Combat} from "./combat"
export function feedback(c:CanvasRenderingContext2D,combat:Combat,id:number,yaw:number,locked:boolean){
 const {width:w,height:h}=c.canvas
 c.save()
 c.translate(w/2,h/2)
 const radius=Math.min(w,h)*.155
 for(const wound of combat.wounds){
  if(wound.slot!==id)continue
  c.save()
  c.rotate(wound.angle-yaw)
  c.globalAlpha=Math.min(1,(16-wound.age)/9)
  c.strokeStyle="#ff6249";c.lineWidth=Math.min(9,3+wound.amount*.07)
  c.beginPath();c.arc(0,0,radius,-1.89,-1.25);c.stroke()
  c.beginPath();c.moveTo(-6,-radius-6);c.lineTo(0,-radius-15);c.lineTo(6,-radius-6)
  c.fillStyle="#ffb38e";c.fill()
  c.restore()
 }
 const dealt=combat.wounds.filter(x=>x.from===id&&x.slot!==id)
 if(dealt.length){
  const age=dealt[dealt.length-1].age,head=dealt.some(x=>x.head)
  c.save()
  c.globalAlpha=Math.min(1,(16-age)/6)
  c.fillStyle=c.strokeStyle=head?"#ffd161":"#faf7de"
  c.font="bold 15px system-ui";c.textAlign="left"
  const last=dealt[dealt.length-1]
  const zone=last.part?zones[last.part][0]+(last.side<0?" · Л":last.side>0?" · П":""):"Осколки"
  c.fillText("−"+last.amount+"  "+zone,24,-12-age)
  if(age<5){
   c.rotate(Math.PI/4);c.lineWidth=2
   for(let j=0;j<4;j++){c.beginPath();c.moveTo(6,0);c.lineTo(13,0);c.stroke();c.rotate(Math.PI/2)}
  }
  c.restore()
 }
 c.restore()
 c.save()
 const size=Math.max(11,Math.min(15,Math.round(w/72)))
 c.font="bold "+size+"px system-ui";c.textAlign="right"
 const top=locked?(w<1350?88:14):128
 combat.feed.forEach((k,i)=>{
  const y=top+i*(size+13),label=k.by+"   ·   "+k.weapon+(k.head?"  ◎":"")+"   →   "+k.victim
  const max=Math.min(w*.52,445),width=Math.min(max,c.measureText(label).width)
  c.globalAlpha=Math.min(1,(90-k.age)/15)
  c.fillStyle="#0c141de8";c.fillRect(w-width-36,y,width+24,size+10)
  c.fillStyle=k.team===1?"#ff996a":"#88d8ff";c.fillRect(w-15,y,3,size+10)
  c.fillStyle=k.head?"#ffdc90":"#eaedf0";c.fillText(label,w-24,y+size+3,max)
 })
 c.restore()
}
