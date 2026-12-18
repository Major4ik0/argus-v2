import {rig} from "./rig"
import type {Pose} from "./motion"
import {guns} from "./world"
import {Mesh} from "./geometry"
const black=0x20232a,steel=0x505863,glove=0x453e33
function gun(m:Mesh,p:Pick<Pose,"gun"|"reload">,kick:number,first:boolean){
 const g=p.gun,l=[.116,.215,.32,.41][g],stock=g===2?0x84472a:0x353d40
 const t=p.reload?1-p.reload/guns[g].time:0
 const drop=Math.sin(Math.min(1,t*1.35)*Math.PI)
 m.box(.035,0,0,.135,.038,.046,black)
 m.box(0,0,-.045,.038,.033,.09,stock)
 m.box(.027,0,-.032,.044,.014,.007,steel)
 m.box(.046,0,-.025,.006,.014,.023,steel)
 m.box(.042-kick*.014,0,.021,.14,.035,.017,steel)
 for(const y of [-.012,.012])m.box(-.014,y,.034,.012,.009,.01,black)
 for(const y of [-.018,.018]){
  for(let i=0;i<6;i++)m.box(-.017+i*.005,y,.019,.002,.003,.018,black)
  m.box(.053,y,.018,.036,.002,.012,black)
  m.box(.053,y,.019,.029,.003,.008,0x776b52)
 }
 if(!g)m.box(.09,0,.033,.011,.007,.008,0xfe9b45,4)
 m.tube((l+.06)/2,0,.008,l-.06,.011,black)
 m.tube(l,0,.008,.03,.014,steel)
 if(g){
  m.box(-.08,0,0,.115,.033,.043,stock)
  m.box(-.14,0,-.013,.018,.041,.076,black)
  m.box(.14,0,.003,g===1?.075:.112,.044,.038,stock)
  for(let i=0;i<6;i++)m.box(.1+i*.012,0,.037,.006,.034,.008,steel)
  for(let i=0;i<6;i++)m.box(.115+i*.01,0,0,.004,.046,.039,black)
  if(g===3){
   m.box(.058,0,.045,.06,.02,.026,black)
   m.tube(.055,0,.07,.17,.022,steel)
   for(const x of [-.03,.14])m.tube(x,0,.07,.053,.031,black)
   m.tube(-.057,0,.07,.003,.024,0x29606a)
  }else{
   m.box(l-.038,0,.03,.013,.008,.048,black)
   m.box(l-.038,0,.056,.008,.006,.006,0xff9632,4)
  }
 }
 m.group(g?.077:0,-drop*.05,(g?-.065:-.079)-drop*.16,0,drop*22,0,()=>{
  m.box(0,0,0,g?.042:.032,.028,g===3?.052:.096,black)
  for(const x of [-.01,0,.01])m.box(x,0,0,.004,.03,.074,steel)
 })
 if(first){
  const alloy=0x76808a
  // Machined rear sight, slide serrations, pins and charging handle.
  for(const sign of [-1,1]){
   m.box(-.014,sign*.012,.035,.014,.009,.012,black)
   m.box(-.0215,sign*.012,.036,.001,.004,.004,0xf3d891,4)
   m.box(.035,sign*.019,.009,.131,.002,.003,alloy)
   for(const at of [-.018,.021,.081])
    m.group(at,sign*.019,-.003,90,0,0,()=>m.tube(0,0,0,.003,.003,alloy,7))
  }
  m.box(.025,0,.03,.063,.008,.0015,0x353c44)
  m.box(.009,-.022,.001,.032,.006,.008,steel)
  if(g===0){
   for(let j=0;j<5;j++)m.box(.058+j*.006,0,.03,.002,.022,.001,black)
   m.box(.011,0,.03,.027,.014,.002,0x22262a)
   m.box(.011,0,.031,.023,.011,.002,0x907952)
  }else{
   m.group(.043-.035*Math.max(0,Math.sin((t-.72)*11))*Number(t>.72),-.027,0,90,0,0,()=>{
    m.tube(0,0,0,.019,.004,alloy);m.tube(-.009,0,0,.009,.008,black)
   })
   for(const x of [-.082,-.127])m.box(x,0,0,.009,.036,.046,black)
   if(g===2){
    for(let i=0;i<5;i++)m.box(.124+i*.012,0,.026,.004,.045,.009,0x422f23)
   }
   if(g===3){
    m.group(.073,0,.1,0,90,0,()=>m.tube(0,0,0,.024,.016,black))
    m.tube(-.059,0,.07,.002,.019,0x123243)
    m.tube(-.061,-.008,.078,.002,.005,0x74bdc7)
   }
  }
  m.box(0,.01,-.062,.065,.066,.062,glove)
  m.group(-.066,.054,-.119,-24,-34,0,()=>m.tube(0,0,0,.195,.041,0x57534a))
  const x=(g?.145:.029)-drop*.072,y=-.028-drop*.045,z=-.037-drop*.19
  m.group(x,y,z,0,0,0,()=>{
   m.box(0,0,0,.066,.061,.055,glove)
   for(let i=-1;i<=2;i++)m.box(i*.015,0,.019,.013,.058,.031,0x272827)
   m.group(-.096,-.045,-.065,26,-32,0,()=>m.tube(0,0,0,.22,.036,0x595648))
   m.group(-.035,-.017,-.025,26,-32,0,()=>m.tube(0,0,0,.032,.039,black))
  })
 }
 if(kick>.52){
  m.tube(l+.055,0,.008,.085,.023,0xffce56,4)
  m.box(l+.047,0,.008,.06,.013,.096,0xffe890,4)
 }
}
export function soldier(m:Mesh,p:Pose,jump:number){
 const suit=p.team===1?0xae5436:0x3e6791,band=p.team===1?0xf0af6c:0x78bddd
 const {bones,lead,sway,torso,run}=rig(p,jump)
 const deg=180/Math.PI
 m.group(p.x,p.y,p.z,p.a*deg,0,p.death*87,()=>{
  for(const b of bones){
   const [length,width,height]=b.size
   m.group(...b.center,b.yaw*deg,b.pitch*deg,0,()=>{
    switch(b.part){
     case "foot":
      m.box(0,0,0,length,width,height,black)
      m.box(0,0,-.031,length+.002,width+.003,.013,0x15181b)
      break
     case "shin":
      m.box(0,0,0,length,width,height,0x343a3c)
      break
     case "knee":
      m.box(0,0,0,length,width,height,black)
      m.box(.042,0,0,.009,.071,.052,glove)
      break
     case "thigh":
      m.box(0,0,0,length,width,height,suit)
      m.box(0,b.side*.052,0,.081,.017,.07,glove)
      break
     case "arm":
      m.box(0,0,0,length,width,height,suit)
      m.box(-.012,0,0,.031,width+.005,height+.006,band)
      break
     case "forearm":
      m.box(0,0,0,length,width,height,glove)
      m.box(length*.28,0,0,.029,width+.008,height+.008,black)
      break
     case "pelvis":
      m.box(0,0,0,length,width,height,suit)
      m.box(0,0,.018,length+.006,width+.01,.03,black)
      break
     case "belly":m.box(0,0,0,length,width,height,suit);break
     case "chest":
      m.box(0,0,0,length,width,height,suit)
      m.box(0,0,0,length+.004,width-.025,height+.006,0x292f30)
      break
     case "head":break // Helmet, goggles and mask below.
     default:m.box(0,0,0,length,width,height,black)
    }
   })
  }
  m.group(lead,sway,torso,0,0,0,()=>{
   m.box(-.11,0,0,.058,.16,.17,glove)
   for(let i=-1;i<=1;i++)m.box(.092,i*.061,-.036,.036,.056,.079,glove)
   m.box(-.138,0,0,.012,.12,.028,band)
   for(const sign of [-1,1]){
    m.group(.083,sign*.069,.042,0,0,sign*11,()=>m.box(0,0,0,.03,.033,.154,glove))
    m.box(0,sign*.106,-.117,.089,.056,.06,glove)
    m.box(-.014,sign*.088,.184,.073,.033,.081,0x31393a)
    m.box(-.015,sign*.105,.184,.045,.011,.049,glove)
   }
   m.box(-.087,-.103,.081,.039,.037,.083,black)
   m.box(-.087,-.103,.155,.009,.009,.088,steel)
   m.box(.015,0,.183,.148,.148,.171,black)
   m.box(.091,0,.197,.018,.134,.046,0x987357)
   m.box(.102,0,.198,.019,.142,.042,0x262b30)
   for(const sign of [-1,1]){
    m.box(.114,sign*.034,.199,.007,.055,.028,0x40606a)
    m.box(.119,sign*.034,.207,.003,.046,.005,0x91abb1)
   }
   for(let j=0;j<3;j++)m.box(.095,0,.14+j*.012,.011,.072,.005,0x454947)
   m.group(0,0,.29,0,90,0,()=>{
    m.tube(0,0,0,.038,.085,glove)
    m.tube(.061,0,0,.016,.11,black)
   })
   m.box(.098,0,.255,.029,.053,.036,glove)
   m.group(0,0,.253,0,90,0,()=>m.tube(0,0,0,.085,.104,suit))
   m.group(.17,0,.104-.023*run,0,5*run+44*Math.sin(p.reload/guns[p.gun].time*Math.PI),0,()=>gun(m,p,p.flash===guns[p.gun].delay?1:0,false))
  })
 })
}
export function hands(m:Mesh,p:Pose,now:number,shot:number){
 const kick=Math.max(0,1-(now-shot)/125),reload=Math.sin(Math.PI*p.reload/guns[p.gun].time),side=1-p.aiming
 const sway=Math.sin(p.stride)*p.motion*side
 const run=p.motion*p.motion*side,lean=p.strafe*side
 m.group(.276-.026*kick-.012*run,.108*side+.009*sway-.012*lean,-.062-.022*side-.006*Math.abs(sway)-.009*run-.009*p.land-.119*p.draw+.002*Math.sin(now*.002)-.04*p.vz,-6*side-2*lean,-7*kick+42*p.draw-19*reload+3*run,-36*reload-4*lean+1.6*sway,()=>gun(m,p,kick,true))
}

export function dropped(m:Mesh,item:import("./armory").Pickup){
 m.group(item.x,item.y,item.z+.03,item.a*180/Math.PI+90,0,90,()=>{
  gun(m,{gun:item.gun,reload:0},0,false)
 })
}
