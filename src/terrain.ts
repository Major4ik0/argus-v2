import {galleries,galleryContact} from "./gallery"
// Linear inclines at both entrances to the elevated central district.
export function ground(width:number,x:number){
 return width===29?Math.max(0,Math.min(2,x-10,19-x))*.23:0
}
export function roof(width:number,x:number){
 return Math.max(ground(width,x),ground(width,x+1))
}
export function wallHeight(grid:number[][],x:number,y:number,hue:number){
 const gallery=galleries.get(grid)
 const tall=gallery&&Math.abs(x-14)<6&&Math.abs(y-gallery.row)<7
 return roof(grid[0].length,x)+(tall?2.75:1.6)+((Math.floor(x/4)+Math.floor(y/5)+hue)%4)*.36
}
// Within each cell floor and bullet altitude are linear, so checking both
// endpoints is sufficient, including shots grazing the lip of an incline.
export function contactDistance(grid:number[][],x:number,y:number,z:number,dx:number,dy:number,slope:number,distance:number){
 const first=galleryContact(grid,x,y,z,dx,dy,slope,distance)
 distance=Math.min(distance,first)
 const width=grid[0].length
 let i=Math.floor(x),j=Math.floor(y),d=0
 const sx=dx<0?-1:1,sy=dy<0?-1:1
 let tx=dx?(i+Number(dx>0)-x)/dx:Infinity,ty=dy?(j+Number(dy>0)-y)/dy:Infinity
 while(d<distance){
  const next=Math.min(distance,tx,ty),cell=grid[j]?.[i]
  if(cell===undefined||cell===1)return d
  const gap=(t:number)=>z+slope*t-(cell?roof(width,i)+1:ground(width,x+dx*t))
  const a=gap(d),b=gap(next)
  if(a<=0)return d
  if(b<=0)return d+(next-d)*a/(a-b)
  d=next
  if(tx<ty){i+=sx;tx+=Math.abs(1/dx)}else{j+=sy;ty+=Math.abs(1/dy)}
 }
 return first
}
export function clearShot(grid:number[][],x:number,y:number,z:number,dx:number,dy:number,slope:number,distance:number){
 return contactDistance(grid,x,y,z,dx,dy,slope,distance)===Infinity
}
