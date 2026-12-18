import type {Unit} from "./world"
import type {Point} from "./geometry"

// Local coordinates are forward, right, up. Angles are in radians.
export const zones={
 head:["Голова",3],neck:["Шея",1.65],chest:["Грудь",1],belly:["Живот",1.2],pelvis:["Таз",.94],
 arm:["Плечо",.81],forearm:["Предплечье",.69],hand:["Кисть",.48],
 thigh:["Бедро",.86],knee:["Колено",.56],shin:["Голень",.62],foot:["Стопа",.4]
} as const
export type Zone=keyof typeof zones
export type Bone={part:Zone,side:number,center:Point,size:Point,yaw:number,pitch:number}
export function shotDamage(power:number,part:Zone,armor:number){
 const raw=Math.round(power*zones[part][1])
 const protectedZone=part==="chest"||part==="belly"||part==="pelvis"
 const absorbed=protectedZone?Math.min(armor,Math.floor(raw*.35)):0
 return {amount:raw-absorbed,absorbed}
}
export function rig(p:Unit,airHeight=p.z){
 const bones:Bone[]=[]
 function box(part:Zone,center:Point,size:Point,side=0,yaw=0,pitch=0){
  bones.push({part,center,size,side,yaw,pitch})
 }
 function link(part:Zone,a:Point,b:Point,width:number,side:number){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
  box(part,[a[0]+x/2,a[1]+y/2,a[2]+z/2],[Math.hypot(x,y,z)+.018,width,width],side,
   Math.atan2(y,x),-Math.atan2(z,Math.hypot(x,y)))
 }
 const duck=p.crouch,air=Math.min(1,airHeight*6),pace=p.motion
 const phase=p.stride,run=pace*pace,step=Math.sin(phase),sideLean=p.strafe*.039
 const bob=.017*pace*Math.abs(step)+.032*p.land
 const hip=.362-.196*duck-bob-.023*run
 const torso=hip+.173-.073*duck
 const lead=.012+.057*run+.035*duck+.018*air
 const sway=sideLean+.012*Math.cos(phase)*pace
 const tilt=.14*p.forward+.12*duck
 box("pelvis",[0,0,hip],[.161,.213,.088])
 box("belly",[lead*.55,sway*.55,(hip+torso)/2-.006],[.178,.205,.113-.035*duck],0,0,tilt)
 box("chest",[lead,sway,torso+.008],[.197,.224,.182],0,0,tilt)
 box("neck",[lead+.01,sway,torso+.11],[.094,.109,.04])
 box("head",[lead+.023,sway,torso+.218],[.18,.172,.194])
 for(const side of [-1,1]){
  const swing=side*step,lift=Math.max(0,side*Math.cos(phase))
  const root:Point=[0,side*.065,hip]
  const foot:Point=[side*.036+.145*swing*p.forward-.049*duck-.06*air,
   side*(.075+.031*duck)+.079*swing*p.strafe+.056*side*Math.abs(p.strafe),.048+.101*air*(1+side*.32)+.091*lift*pace]
  // Bend equal length upper and lower legs toward the front of the knee.
  const dx=foot[0],dy=foot[1]-root[1],dz=foot[2]-hip
  const length=Math.hypot(dx,dy,dz)||.001
  const bend=Math.sqrt(Math.max(0,.172**2-length**2/4))
  const nx=1-dx*dx/length**2,ny=-dx*dy/length**2,nz=-dx*dz/length**2
  const scale=bend/(Math.hypot(nx,ny,nz)||1)
  const knee:Point=[dx/2+nx*scale,root[1]+dy/2+ny*scale,hip+dz/2+nz*scale]
  link("thigh",root,knee,.103,side)
  link("shin",knee,foot,.085,side)
  box("knee",[knee[0]+.026,knee[1],knee[2]],[.082,.099,.075],side)
  box("foot",[foot[0]+.021,foot[1],foot[2]-.01],[.148,.091,.074],side,side*.1)
  const support=side<0
  const shoulder:Point=[lead,sway+side*.132,torso+.055]
  const elbow:Point=[lead+(support?.109:.021),sway+side*(.157+.017*run),torso-.042+.014*swing*pace]
  const wrist:Point=[lead+(support&&p.gun?.30:.185),sway+side*.032,torso+(support?.066:.044)-.023*run]
  link("arm",shoulder,elbow,.083,side)
  link("forearm",elbow,wrist,.067,side)
  box("hand",wrist,[.063,.059,.069],side)
 }
 return {bones,lead,sway,torso,run}
}

// Inverse of the yaw then pitch transform used by Mesh.group.
function inverse(v:Point,yaw:number,pitch:number):Point{
 const x=v[0]*Math.cos(yaw)+v[1]*Math.sin(yaw)
 return [x*Math.cos(pitch)-v[2]*Math.sin(pitch),v[1]*Math.cos(yaw)-v[0]*Math.sin(yaw),x*Math.sin(pitch)+v[2]*Math.cos(pitch)]
}
export function intersectBody(p:Unit,base:number,origin:Point,ray:Point,limit=Infinity){
 const start=inverse([origin[0]-p.x,origin[1]-p.y,origin[2]-base],p.a,0)
 const direction=inverse(ray,p.a,0)
 let closest:{part:Zone,side:number,distance:number}|undefined
 for(const b of rig(p).bones){
  const o=inverse([start[0]-b.center[0],start[1]-b.center[1],start[2]-b.center[2]],b.yaw,b.pitch)
  const d=inverse(direction,b.yaw,b.pitch)
  let near=0,far=limit
  for(let i=0;i<3;i++){
   const r=b.size[i]/2
   if(Math.abs(d[i])<1e-8){
    if(Math.abs(o[i])>r){far=-1;break}
   }else{
    const t=-o[i]/d[i],extent=r/Math.abs(d[i])
    near=Math.max(near,t-extent);far=Math.min(far,t+extent)
    if(near>far)break
   }
  }
  if(near<=far&&near<limit){
   limit=near;closest={part:b.part,side:b.side,distance:near}
  }
 }
 return closest
}
