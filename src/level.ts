import {galleries} from "./gallery"
import {ground,roof,wallHeight} from "./terrain"
import {Mesh} from "./geometry"
import {art,layout} from "./assets"
export function level(map:string){
 const {grid,hue,sites}=layout(map),m=new Mesh(),w=grid[0].length,h=grid.length
 const gallery=galleries.get(grid)
 const cold=hue>130&&hue<285
 const wall=cold?0xa9bbc0:0xe6c294,trim=cold?0x466276:0x9c6344
 const floor=art(1536,1536)
 floor.scale(1536/32,1536/32)
 floor.fillStyle=cold?"#999faa":"#ccb596";floor.fillRect(0,0,32,32)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const t=grid[y][x],seed=(x*53+y*17+hue)%31
  const a=ground(w,x),b=ground(w,x+1),base=roof(w,x)
  m.face([x,y,a],[x+1,y,b],[x+1,y+1,b],[x,y+1,a],0xffffff,2)
  if(!t)continue
  floor.shadowColor="#261d16";floor.shadowBlur=19;floor.fillStyle="#674923";floor.fillRect(x,y,1,1)
  if(t===1){
   const H=wallHeight(grid,x,y,hue)
   m.box(x+.5,y+.5,H/2,1,1,H,wall,1)
   m.box(x+.5,y+.5,H,1.08,1.08,.085,trim)
   m.box(x+.5,y+.5,base+.105,1.02,1.02,.21,trim,1)
   if(seed%6===0){
    m.box(x+.5,y+.5,H+.23,.55,.68,.46,wall,1)
    m.group(x+.35,y+.5,H+.67,0,90,0,()=>m.tube(0,0,0,.54,.066,0x596062))
   }
   for(let i=0;i<4;i++){
    const dx=[1,0,-1,0][i],dy=[0,1,0,-1][i]
    if(grid[y+dy]?.[x+dx]!==0)continue
    m.group(x+.5+dx*.5,y+.5+dy*.5,base,i*90,0,0,()=>{
     const door=(seed+i)%5===0
     const z=door?.53:1.26
     m.box(.012,0,z,.03,.56,door?1.06:.45,0x383c39)
     if(door){
      for(let j=-3;j<=3;j++)m.box(.032,j*.071,z,.02,.067,.99,0x75472e,3)
      for(const a of [.24,.76])m.box(.045,0,a,.018,.5,.04,0x302a25)
     }else{
      for(let j=-2;j<=2;j++)m.box(.04,j*.11,z,.06,.02,.45,trim)
      m.box(.05,0,z-.24,.13,.65,.05,trim)
     }
     if(seed%3===0)for(let j=-3;j<=3;j++)m.group(.125,j*.105,z+(door?.62:.32),0,17,0,()=>m.box(0,0,0,.31,.105,.024,j%2?0xf7dfb4:cold?0x336771:0xb34227))
    })
   }
  }else{
   if(a!==b)m.box(x+.5,y+.5,base-.12,1,1,.24,trim,1)
   m.group(x+.5,y+.5,base+.5,0,0,0,()=>{
    const wood=t===2
    m.box(0,0,0,.97,.97,1,wood?0xaf7747:0x42737a,wood?3:1)
    for(let i=0;i<4;i++)m.group(0,0,0,i*90,0,0,()=>{
     const edge=wood?0x69412a:0x2d4648
     for(const z of [-.454,.454])m.box(.49,0,z,.032,1,.088,edge)
     for(const y of [-.451,.451])m.box(.49,y,0,.034,.084,.9,edge)
     if(wood)m.group(.495,0,0,0,0,45,()=>m.box(0,0,0,.025,1.13,.082,edge))
     else for(let j=-3;j<=3;j++)m.box(.49,j*.11,0,.024,.038,.82,0x385c60)
    })
   })
  }
 }
 floor.shadowBlur=0;floor.strokeStyle=floor.fillStyle="#b0391b";floor.font="bold 1px Arial";floor.textAlign="center";floor.lineWidth=.065
 for(const s of sites){
  floor.beginPath();floor.arc(s.x+.5,s.y+.5,.91,0,7);floor.stroke();floor.fillText(s.label,s.x+.5,s.y+.86)
 }
 if(gallery){
  for(const b of gallery.solids)m.box(b.x,b.y,b.z,b.l,b.w,b.h,b.color,b.material)
  for(const x of [12.5,16.5])for(let i=0;i<12;i++)
   m.box(x,gallery.row+3-i/6-.018,.46+1.34*(i+1)/12+.002,.98,.035,.005,0xe6a43b)
  for(const x of [13.35,15.65]){
   for(const z of [1.99,2.77])m.box(x,gallery.row+.328,z,1.24,.033,.049,trim)
   m.box(x,gallery.row+.342,2.55,.52,.042,.27,cold?0x30516b:0x694331)
   for(let j=0;j<3;j++)m.box(x+(j-1)*.11,gallery.row+.37,2.55,.053,.025,.146,0xf2dda3)
  }
  for(const x of [12.4,14.5,16.6]){
   m.box(x,gallery.row-.36,1.641,.42,.18,.05,0x393e3d)
   m.box(x,gallery.row-.36,1.612,.36,.13,.017,0xffd998,4)
  }
 }
 return {m,w,floor:floor.canvas}
}
