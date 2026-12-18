// The same solids drive the WebGL mesh, player contacts, projectiles and sight lines.
type Solid={x:number,y:number,z:number,l:number,w:number,h:number,color:number,material:number}
export const galleries=new WeakMap<number[][],{row:number,solids:Solid[]}>()
export const deck=1.80
export function addGallery(grid:number[][],row:number,cold:boolean){
 const solids:Solid[]=[]
 const stone=cold?0x91a7af:0xe1bb90,steel=cold?0x26475b:0x684433
 function block(x:number,y:number,z:number,l:number,w:number,h:number,color:number,material=1){
  solids.push({x,y,z,l,w,h,color,material})
 }
 block(14.5,row,deck-.065,5,2,.13,stone)
 for(const x of [13.5,15.5])block(x,row+.5,1.565,.84,.84,.21,steel)
 // The stairs ascend north from the lower courtyard.
 for(const x of [12.5,16.5]){
  for(let j=0;j<12;j++){
   const h=(deck-.46)*(j+1)/12
   block(x,row+3-(j+.5)/6,.46+h/2,1,1/6,h,j%2?stone:0xb29b81)
  }
 }
 // Recessed upper room, two open sides and a central doorway onto the balcony.
 block(14.5,row-.34,deck+1.37,5.1,1.48,.10,steel)
 for(const x of [12.09,16.91]){
  for(const y of [row-.91,row+.25])block(x,y,deck+.66,.18,.18,1.32,steel)
 }
 for(const x of [13.35,15.65]){
  block(x,row+.25,deck+.66,1.22,.13,1.32,stone)
  block(x,row+.25,deck+.08,1.24,.15,.16,steel)
 }
 block(14.5,row+.25,deck+1.19,4.87,.14,.26,steel)
 block(14.5,row-.93,deck+.14,4.8,.14,.28,stone)
 block(14.5,row-.93,deck+1.17,4.8,.14,.30,stone)
 for(const x of [13.6,15.4])block(x,row-.93,deck+.66,.14,.14,1.32,steel)
 block(14.5,row+.94,deck+.14,2.95,.12,.28,stone)
 block(14.5,row+.94,deck+.30,2.95,.14,.04,steel)
 galleries.set(grid,{row,solids})
}
export function surfaces(g:number[][],x:number,y:number,feet:number,reach:number,radius=0){
 let base=-Infinity,ceiling=Infinity
 const gallery=galleries.get(g)
 if(gallery&&x>=11.7&&x<=17.3&&Math.abs(y-gallery.row)<3.3){
  for(const b of gallery.solids){
   if(Math.abs(x-b.x)>b.l/2+radius||Math.abs(y-b.y)>b.w/2+radius)continue
   if(b.z+b.h/2<=feet+reach)base=Math.max(base,b.z+b.h/2)
   else ceiling=Math.min(ceiling,b.z-b.h/2)
  }
 }
 return {base,ceiling}
}
export function galleryContact(g:number[][],x:number,y:number,z:number,dx:number,dy:number,dz:number,dist:number){
 const gallery=galleries.get(g)
 if(!gallery)return Infinity
 let first=Infinity
 for(const b of gallery.solids){
  let lo=0,hi=dist
  for(const [delta,v,r] of [[b.x-x,dx,b.l/2],[b.y-y,dy,b.w/2],[b.z-z,dz,b.h/2]]){
   if(Math.abs(v)<1e-8){
    if(Math.abs(delta)>r){hi=-1;break}
   }else{
    lo=Math.max(lo,delta/v-r/Math.abs(v))
    hi=Math.min(hi,delta/v+r/Math.abs(v))
    if(lo>hi)break
   }
  }
  if(lo<=hi)first=Math.min(first,lo)
 }
 return first
}
