import {Armory} from "./armory"
import {intersectBody,shotDamage,type Zone} from "./rig"
import {Combat} from "./combat"
import {surfaces,galleries} from "./gallery"
import {Effects,grenades,eyes,obscured} from "./grenades"
import {advance,freshDevice,inZone,type Attempt} from "./objective"
import type {Site} from "./districts"
import {ground,roof,clearShot} from "./terrain"
import {layout} from "./assets"
import type {Rules} from "./rules"
export type Input={a:number,f:number,s:number,pickup?:number,drop?:boolean,toss?:number,use?:boolean,pulse:boolean,team:number,nick:string,buy?:number,swap?:number,reload?:boolean,walk?:boolean,jump?:boolean,duck?:boolean,aim?:number,zoom?:boolean}
export function ray(g:number[][],x:number,y:number,a:number){
 const dx=Math.cos(a),dy=Math.sin(a),sx=dx<0?-1:1,sy=dy<0?-1:1
 let i=Math.floor(x),j=Math.floor(y),side=false,d=0
 const ux=1/Math.max(1e-10,Math.abs(dx)),uy=1/Math.max(1e-10,Math.abs(dy))
 let tx=(sx>0?i+1-x:x-i)*ux,ty=(sy>0?j+1-y:y-j)*uy
 while(!g[j][i]){
  side=ty<tx
  if(side){j+=sy;d=ty;ty+=uy}else{i+=sx;d=tx;tx+=ux}
 }
 return {d,side,v:g[j][i],u:(side?x+d*dx:y+d*dy)%1}
}
export const guns=[
 {name:"Пистолет P12",cost:0,cap:12,power:28,delay:5,time:28},
 {name:"ПП «Вектор»",cost:750,cap:25,power:21,delay:2,time:35},
 {name:"Карабин R4",cost:2250,cap:30,power:36,delay:3,time:42},
 {name:"Винтовка S7",cost:3900,cap:6,power:92,delay:22,time:51}
]
function unit(slot:number,team:number,nick:string,money:number){
 return {slot,team,nick,x:team===1?1.5:17.5,y:2.5+(Math.abs(slot*5)%14),a:team===1?0:Math.PI,hp:100,kills:0,deaths:0,rounds:0,money,blind:0,throwTime:0,purchased:0,pack:[0,0,0],flash:0,gun:0,primary:0,ammo:[12,0,0,0],reserve:[48,0,0,0],armor:0,reload:0,heat:0,shots:0,hits:0,duck:false,lift:0,z:0,vz:0,crouch:0,stride:0,forward:0,strafe:0,motion:0,land:0,spawn:0}
}
export type Unit=ReturnType<typeof unit>
function route(g:number[][],p:Unit,enemies:{x:number,y:number,lift?:number}[]){
 const w=g[0].length
 const gallery=galleries.get(g)
 // Route to the foot of a stair before pursuing an opponent upstairs.
 if(gallery&&enemies.length){
  const k=gallery.row,up=enemies.every(t=>(t.lift??0)>1.18)
  const stair=p.x<14.5?12.5:16.5
  const steer=(x:number,y:number)=>Math.atan2(y-p.y,x-p.x)
  if(up&&p.lift<1.28){
   if(p.lift>.01||Math.abs(p.x-stair)<.34&&Math.abs(p.y-k-3.5)<.44)return steer(stair,k+.62)
   enemies=[{x:12.5,y:k+3.5},{x:16.5,y:k+3.5}]
  }else if(p.lift>.01){
   if(!up){
    if(p.y<k+.5)return steer(14.5,k+.68)
    if(Math.abs(p.x-stair)>.23)return steer(stair,k+.65)
    return steer(stair,k+3.55)
   }
   if(Math.abs(p.x-14.5)>.15)return steer(14.5,k+.66)
   return steer(14.5,k-.42)
  }
 }
 const goals=new Set(enemies.map(t=>Math.floor(t.y)*w+Math.floor(t.x)))
 const start=Math.floor(p.y)*w+Math.floor(p.x),queue=[start],prev=new Map([[start,start]])
 for(let cell of queue){
  if(goals.has(cell)){
   while(prev.get(cell)!==start)cell=prev.get(cell)!
   return Math.atan2(Math.floor(cell/w)+.5-p.y,cell%w+.5-p.x)
  }
  for(const n of [cell-1,cell+1,cell-w,cell+w])if(!prev.has(n)&&!g[Math.floor(n/w)][n%w]){
   if(gallery&&!p.lift&&[12,16].includes(n%w)&&[1,2].includes(Math.floor(n/w)-gallery.row))continue
   queue.push(n);prev.set(n,cell)
  }
 }
 return p.a
}
export class Arena{
 players:Unit[]=[]
 inputs=new Map<number,Input>()
 seen=new Map<number,number>()
 g:number[][]
 score=[0,0,0]
 remaining:number
 over=false
 armory=new Armory()
 combat=new Combat()
 effects=new Effects()
 clock=0
 hue:number
 sites:Site[]
 device=freshDevice()
 result=""
 get buyTime(){return this.device.site?0:Math.max(0,Math.ceil(this.remaining-this.rules.minutes*60+20))}
 spawn(p:Unit){
  p.x=p.team===1?1.5:this.g[0].length-1.5
  p.y=p.spawn||p.y
  p.forward=p.strafe=p.lift=p.z=p.vz=p.land=p.motion=p.stride=p.crouch=0
  return p
 }
 constructor(public rules:Rules,bots:number){
  const map=layout(rules.map);this.g=map.grid;this.hue=map.hue;this.sites=map.sites;this.remaining=rules.minutes*60
  for(let i=0;i<bots;i++)this.players.push(this.spawn(unit(-i-1,1+i%2,"Боец "+(i+1),rules.money)))
 }
 input(slot:number,i:Input){
  if(!i||![i.a,i.f,i.s].every(Number.isFinite)||![1,2,5].includes(i.team)||typeof i.nick!=="string")return
  let p=this.players.find(p=>p.slot===slot)
  if(!p){
   if(this.players.length>=8)return
   const balance=this.players.reduce((s,p)=>s+(p.team===1?1:-1),0)
   p=unit(slot,i.team===5?(balance>0?2:1):i.team,i.nick.slice(0,14),this.rules.money)
   if(this.players.length===1&&this.players[0].slot<0&&this.players[0].team===p.team)this.players[0]=this.spawn(unit(-1,3-p.team,"Боец 1",this.rules.money))
   while(this.players.some(t=>t.team===p!.team&&t.y===p!.y))p.y=1.5+(p.y-.5)%16
   p.spawn=p.y;this.players.push(this.spawn(p))
  }
  if(p.hp){
   if(this.buyTime>0&&(p.team===1?p.x<4:p.x>this.g[0].length-4)){
    const n=i.buy??0
    if(Number.isInteger(n)&&n>=5&&n<=7&&!(p.purchased&(1<<(n-5)))&&!p.pack[n-5]&&p.money>=grenades[n-5].price){
     p.money-=grenades[n-5].price;p.pack[n-5]=1;p.purchased|=1<<(n-5)
    }
    if(n===4&&p.money>=600&&p.armor<100){p.money-=600;p.armor=100}
    if(Number.isInteger(n)&&n>0&&n<4&&p.primary!==n&&p.money>=guns[n].cost){
     this.armory.drop(this.g,p)
     p.gun=p.primary=n;p.money-=guns[n].cost;p.ammo[n]=guns[n].cap;p.reserve[n]=guns[n].cap*3;p.reload=0
    }
   }
   if(!i.buy&&!i.swap&&!p.throwTime&&!p.z&&!i.use&&!i.pulse){
    if(i.drop===true)this.armory.drop(this.g,p)
    else if(i.pickup!==undefined)this.armory.take(this.g,p,i.pickup)
   }
   if(i.swap===1||i.swap===2){p.gun=i.swap===1?p.primary:0;p.reload=0}
   const g=guns[p.gun]
   if(i.reload&&!p.throwTime&&!p.reload&&p.ammo[p.gun]<g.cap&&p.reserve[p.gun])p.reload=g.time
   p.duck=!!i.duck
   if(i.jump&&p.z===0&&!p.vz&&this.buyTime<=17)p.vz=.13
  }
  this.inputs.set(slot,i);this.seen.set(slot,this.clock)
 }
 tick(){
  if(this.over)return
  this.clock++
  this.players=this.players.filter(p=>p.slot<0||this.clock-(this.seen.get(p.slot)??0)<320)
  if(!this.players.some(p=>p.slot>0))return
  this.remaining-=.05
  const attempts:Attempt[]=[]
  const planted=this.device.site
  if(planted)this.device.ticks--
  this.combat.tick()
  this.effects.tick(this.g,this.players,this.combat)
  const living=this.players.filter(p=>p.hp>0)
  for(const p of living){
   if(!p.hp)continue
   if(p.blind)p.blind--
   if(p.throwTime)p.throwTime--
   const ai=p.slot<0,i=this.inputs.get(p.slot)
   const goals=planted?(p.team===2?[planted]:[]):p.team===1?this.sites:[]
   const zone=goals.find(s=>inZone(p,s))
   let f=0,s=0,fire=false,use=false
   if(ai){
    const target=living.filter(t=>{
     const a=eyes(p,this.g[0].length),b=eyes(t,this.g[0].length),d=Math.hypot(b.x-a.x,b.y-a.y)||.001
     return t.team!==p.team&&p.blind<6&&clearShot(this.g,a.x,a.y,a.z,(b.x-a.x)/d,(b.y-a.y)/d,(b.z-a.z)/d,d)&&!obscured(this.effects.clouds,eyes(p,this.g[0].length),eyes(t,this.g[0].length))}).map(t=>({a:Math.atan2(t.y-p.y,t.x-p.x),d:Math.hypot(t.x-p.x,t.y-p.y)})).sort((a,b)=>a.d-b.d)[0]
    const priority=goals.length&&(!target||target.d>6||planted&&this.device.ticks<=140)
    if(zone&&!p.reload&&priority)use=true
    else if(target&&!priority){p.a=target.a+Math.sin(this.clock*.23+p.slot)*(.16-.04*this.rules.difficulty);fire=true;f=target.d>4?.6:0}
    else if(goals.length){
     const site=goals[(Math.abs(p.slot)+p.rounds)%goals.length]
     if(this.clock%3===0)p.a=route(this.g,p,[site])
     f=.8
    }
    else{if(this.clock%4===0)p.a=route(this.g,p,living.filter(t=>t.team!==p.team));f=.75}
   }else if(i&&this.clock-this.seen.get(p.slot)!<6){
    p.a=i.a%(2*Math.PI);f=Math.sign(i.f);s=Math.sign(i.s);fire=!!i.pulse;use=i.use===true&&!i.swap&&!i.buy
   }
   if(i?.toss!==undefined){
    const kind=i.toss
    this.inputs.set(p.slot,{...i,toss:undefined})
    if(this.buyTime<=17&&!i.buy&&!i.swap&&!p.flash)this.effects.launch(p,kind,i.aim??0,this.g[0].length)
   }
   if(p.throwTime){fire=false;use=false}
   if(zone&&use&&!fire&&!f&&!s&&!p.z&&!p.vz&&!p.reload&&this.buyTime<=17){
    attempts.push({player:p,site:zone})
   }
   const px=p.x,py=p.y
   const widthHere=this.g[0].length,oldFloor=ground(widthHere,px)+p.lift
   const body=.85-.29*p.crouch
   p.crouch+=Math.max(-.25,Math.min(.25,Number(p.duck)-p.crouch))
   p.land*=.58
   if(p.vz||p.z){
    p.vz-=.019;p.z+=p.vz
    const cap=surfaces(this.g,p.x,p.y,oldFloor,.001,.06).ceiling-oldFloor-body
    if(p.z>cap){p.z=Math.max(0,cap);p.vz=0}
    if(p.z<=0){p.vz=p.z=0;p.land=1}
   }
   const speed=(p.duck?.046:i?.walk?.069:.124)/Math.max(1,Math.hypot(f,s))
   const x=p.x+(f*Math.cos(p.a)-s*Math.sin(p.a))*speed,y=p.y+(f*Math.sin(p.a)+s*Math.cos(p.a))*speed
   const feet=oldFloor+p.z
   const contact=(x:number,y:number)=>surfaces(this.g,x,y,feet,.125,.06)
   const free=(x:number,y:number)=>contact(x,y).ceiling>=feet+body-.001&&[-.21,.21].every(i=>[-.21,.21].every(j=>{
    const col=Math.floor(x+i),tile=this.g[Math.floor(y+j)][col]
    return !tile||tile>1&&feet>=roof(widthHere,col)+1
   }))
   if(this.rules.minutes*60-this.remaining>=3&&free(x,p.y))p.x=x
   if(this.rules.minutes*60-this.remaining>=3&&free(p.x,y))p.y=y
   const base=ground(widthHere,p.x),landing=Math.max(base,contact(p.x,p.y).base)
   p.lift=landing-base
   if(landing>oldFloor||oldFloor-landing>.13||p.z>0){
    p.z=Math.max(0,feet-landing)
    if(!p.z&&p.vz<0){p.land=1;p.vz=0}
   }
   const dist=Math.hypot(p.x-px,p.y-py)
   const mx=p.x-px,my=p.y-py
   p.motion=p.z?0:dist/.124
   p.forward=p.z?0:(mx*Math.cos(p.a)+my*Math.sin(p.a))/.124
   p.strafe=p.z?0:(my*Math.cos(p.a)-mx*Math.sin(p.a))/.124
   if(!p.z)p.stride+=dist*(5.7+2.6*(1-p.motion))
   const g=guns[p.gun]
   p.heat=Math.max(0,p.heat-.08)
   if(p.flash>0)p.flash--
   if(p.reload){
    if(!--p.reload){
     const n=Math.min(g.cap-p.ammo[p.gun],p.reserve[p.gun])
     p.ammo[p.gun]+=n;p.reserve[p.gun]-=n
    }
    continue
   }
   if(!fire||p.flash||this.rules.minutes*60-this.remaining<3)continue
   if(!p.ammo[p.gun]){
    if(ai)p.reserve[p.gun]=48
    if(p.reserve[p.gun])p.reload=g.time
    continue
   }
   p.ammo[p.gun]--;p.shots++
   p.flash=ai?18-this.rules.difficulty*3:g.delay
   const spread=(.003+(p.z?.16:0)+p.heat*.013+(f||s?.042:0))*(p.duck?.52:1)*(i?.zoom?.6:1)
   const aim=p.a+(Math.random()-.5)*spread
   p.heat=Math.min(5,p.heat+.66)
   const width=this.g[0].length,dx=Math.cos(aim),dy=Math.sin(aim)
   const start=.5+ground(width,p.x)+p.lift+p.z-p.crouch*.15
   const pitch=Number.isFinite(i?.aim)?Math.max(-7,Math.min(7,i!.aim!)):0
   let near=Infinity,hit:Unit|undefined,part:Zone="chest",side=0
   for(const t of living){
    const x=t.x-p.x,y=t.y-p.y,d=x*dx+y*dy
    if(!t.hp||t.team===p.team||d<-.4||d>near+.4||Math.abs(y*dx-x*dy)>.41)continue
    const base=ground(width,t.x)+t.lift+t.z
    const slope=ai?(base+.5-.15*t.crouch-start)/Math.max(.01,d):pitch
    const impact=intersectBody(t,base,[p.x,p.y,start],[dx,dy,slope],near)
    if(!impact||!clearShot(this.g,p.x,p.y,start,dx,dy,slope,impact.distance))continue
    hit=t;near=impact.distance;part=impact.part;side=impact.side
   }
   if(hit){
    const head=part==="head"
    const {amount,absorbed}=shotDamage(g.power,part,hit.armor)
    const lost=Math.min(hit.hp,amount)
    hit.armor-=absorbed;hit.hp-=lost;p.hits++
    this.combat.record(p,hit,p,lost,g.name,head,part,side)
    if(!hit.hp){hit.deaths++;p.kills++;p.money=Math.min(16000,p.money+300)}
   }else this.combat.miss(this.g,p,start,dx,dy,pitch,this.hue)
  }
  for(const p of this.players)if(!p.hp&&p.primary)this.armory.drop(this.g,p)
  const life=(team:number)=>this.players.filter(p=>p.team===team).reduce((a,p)=>a+p.hp,0)
  const both=[1,2].every(t=>this.players.some(p=>p.team===t))
  let w=0
  if(this.sites.length){
   if(planted&&this.device.ticks<=0){w=-1;this.result="Взрыв на "+planted.label}
   else if(both&&!life(2)){w=-1;this.result="Дозор выбыл"}
   else if(!planted&&both&&!life(1)){w=1;this.result="Рейд выбыл"}
   else if(!planted&&this.remaining<=0){w=1;this.result="Время истекло"}
   else if(advance(this.device,attempts)){w=1;this.result="Обезврежено на "+planted!.label}
   else return
   this.device=freshDevice()
  }else{
   if(this.remaining>0&&!(both&&(!life(1)||!life(2))))return
   w=Math.sign(life(2)-life(1))
  }
  this.score[w>0?2:w<0?1:0]++
  for(const p of this.players){
   if(!p.hp){p.pack.fill(0);p.gun=p.primary=p.armor=0;p.ammo=[12,0,0,0];p.reserve=[48,0,0,0]}
   p.purchased=p.throwTime=p.blind=0;p.reload=p.heat=0;p.rounds++;p.money=Math.min(16000,p.money+(w===0?1600:(w>0?2:1)===p.team?2600:1400));p.hp=100;this.spawn(p);p.flash=0
  }
  this.combat.wounds=[];this.combat.marks=[]
  this.armory.items=[]
  this.effects=new Effects()
  this.remaining=this.rules.minutes*60
  this.over=this.score.reduce((a,b)=>a+b)>=this.rules.rounds
 }
 state(){return {items:this.armory.items,combat:this.combat,effects:this.effects,device:this.sites.length?this.device:null,result:this.result,buyTime:this.buyTime,players:this.players,score:this.score,remaining:Math.ceil(this.device.site?this.device.ticks/20:this.remaining)}}
}

