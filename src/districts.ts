import {addGallery} from "./gallery"
// Coordinates of the upper approach, lower approach and centre alley.
// Keys are stable so recorded results keep their map names.
export const districts=[
 ["Караванный двор",34, 3,6,3, 19,16,19, 10,13,11, 9,19],
 ["Сухой док",202, 6,3,5, 16,19,17, 13,10,12, 12,22],
 ["Медный рынок",18, 4,6,2, 17,15,20, 9,12,9, 6,17],
 ["Северный склад",215, 2,4,6, 20,17,15, 11,9,13, 11,20],
 ["Крепостные ворота",44, 5,2,5, 18,20,16, 10,13,10, 7,22],
 ["Литейная",7, 6,5,2, 16,18,20, 13,11,9, 9,16],
 ["Горная почта",166, 3,2,6, 17,20,18, 9,12,13, 12,18],
 ["Песчаный терминал",29, 2,6,4, 20,15,18, 12,9,12, 6,20],
 ["Виноградники",93, 5,3,6, 19,20,15, 11,13,9, 10,21],
 ["Портовый квартал",193, 6,2,4, 15,19,16, 13,9,11, 8,17]
] as const
export type Site={x:number,y:number,label:string}
export function district(n:number){
 const [,hue,a,b,c,d,e,f,m,k,l,u,v]=districts[n]
 const grid:number[][]=Array.from({length:23},()=>Array(29).fill(1))
 function room(x:number,y:number,w:number,h:number){
  for(let j=Math.max(1,y);j<=Math.min(21,y+h-1);j++)
   for(let i=Math.max(1,x);i<=Math.min(27,x+w-1);i++)grid[j][i]=0
 }
 const link=(x:number,y:number,end:number)=>room(x,Math.min(y,end),2,Math.abs(y-end)+2)
 room(1,1,2,21);room(26,1,2,21)
 room(1,8,5,7);room(23,8,5,7)
 for(const [left,y,right] of [[a,b,c],[d,e,f],[m,k,l]]){
  room(2,left,u,2);link(u,left,y);room(u,y,v-u+2,2);link(v,y,right);room(v,right,27-v,2)
 }
 room(11,k-1,7,5)
 const sites=[{x:20,y:b,label:"A"},{x:19,y:e,label:"B"}]
 for(const site of sites){
  const {x,y}=site
  room(x-3,y-2,7,6)
  room(Math.min(v,x),y,Math.abs(v-x)+2,2)
  grid[y-1][x-2]=2;grid[y+1][x+2]=3
 }
 link(5,a,m);link(6,m,d);link(23,c,l);link(24,l,f)
 if(n%3!==0)link(14,b,k)
 if(n%3!==1)link(12,k,e)
 if(n%2===0)room(8,d-2,5,4)
 else room(7,a-1,6,4)
 room(11,k-3,7,8)
 addGallery(grid,k,hue>130&&hue<285)
 grid[k][13]=2;grid[k][15]=3;grid[11][4]=3;grid[11][24]=2
 // Leave clear spawn strips and keep the two objectives open.
 for(const s of sites)grid[s.y][s.x]=0
 return {grid,hue,sites}
}
