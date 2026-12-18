import {galleries} from "./gallery"
import {districts,district,type Site} from "./districts"
// ARGUS Tactical. All coordinates, palettes and shapes are generated locally.
export const names="Причал|Базальт|Меридиан|Отлив|Полярис|Риф|Вираж|Шлюз|Лазурь|Нимб|Маяк|Лагуна|Гелиос|Барьер|Корона|Сдвиг|Каскад|Дельта|Соты|Портал|Плато|Турбина|Зенит|Пульс|Орбита".split("|")
names.push(...districts.map(d=>d[0]))
export const maps=names.map((_,i)=>"relay"+(i+1))
export function layout(id:string){
 const n=maps.indexOf(id)
 if(n<0)throw Error("Неизвестная арена")
 if(n>=25)return district(n-25)
 let seed=127+n*2797
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const grid=Array.from({length:19},(_,y)=>Array.from({length:19},(_,x)=>x*y===0||x===18||y===18?1:0))
 // paired islands with continuous passages, rotationally symmetric
 for(let y=3;y<=15;y+=3)for(let x=3;x<=15;x+=3){
  if(y*19+x>180||rand()<.16)continue
  const t=2+Math.floor(rand()*2),horizontal=rand()<.5
  for(let k=0;k<2;k++){
   let i=x+(horizontal?k:0),j=y+(horizontal?0:k)
   grid[j][i]=grid[18-j][18-i]=t
  }
 }
 // Perimeter corridors and staggered central gates.
 for(let y=2;y<=7;y++){
  if(y!==4+n%3)grid[y][5]=grid[18-y][13]=1
  if(y>3&&y!==5+n%2)grid[y][12]=grid[18-y][6]=1
 }
 for(let x=6;x<13;x++)if(x!==8+n%3)grid[8][x]=grid[10][18-x]=x%3?1:2
 // Fill sealed cells so every remaining passage is reachable.
 const open=[[1,1]],seen=new Set([20])
 for(const [x,y] of open)for(const [i,j] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
  if(!grid[j][i]&&!seen.has(j*19+i)){seen.add(j*19+i);open.push([i,j])}
 }
 grid.forEach((row,y)=>row.forEach((v,x)=>{if(!v&&!seen.has(y*19+x))row[x]=1}))
 return {grid,sites:[] as Site[],hue:(189+n*137)%360}
}
export function plan(id:string){
 const {grid,hue,sites}=layout(id)
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+grid[0].length*20+' '+grid.length*20+'"><rect width="100%" height="100%" fill="#10212a"/>'
 grid.forEach((row,y)=>row.forEach((v,x)=>{
  const color=v===1?'#688190':v===2?'#ffbf6a':v===3?'hsl('+hue+',65%,62%)':'#193341'
  svg+='<rect x="'+(x*20+1)+'" y="'+(y*20+1)+'" width="18" height="18" rx="2" fill="'+color+'"/>'
 }))
 const gallery=galleries.get(grid)
 if(gallery){
  const y=gallery.row*20
  svg+='<rect x="240" y="'+(y-20)+'" width="100" height="40" fill="#68c7d7" opacity=".58"/>'
  for(const x of [240,320])for(let i=0;i<6;i++)svg+='<rect x="'+x+'" y="'+(y+20+i*6)+'" width="20" height="4" fill="#ffcf78"/>'
 }
 for(const site of sites)svg+='<g transform="translate('+(site.x*20+10)+' '+(site.y*20+10)+')"><circle r="19" fill="#ffc16a"/><text text-anchor="middle" y="8" font-size="24" font-weight="bold">'+site.label+'</text></g>'
 for(const x of [30,grid[0].length*20-30])svg+='<circle cx="'+x+'" cy="'+grid.length*10+'" r="9" fill="'+(x===30?'#ffa652':'#48e9ef')+'"/>'
 return svg+'</svg>'
}
export function art(w:number,h:number){
 const c=document.createElement("canvas");c.width=w;c.height=h
 return c.getContext("2d")!
}
export function atlas(hue:number, surface=art){
 const walls=[0,1,2,3].map(i=>{
  const c=surface(64,64)
  const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  const sand=i===1,wood=i===2
  box(0,0,64,64,sand?'#948365':wood?'#533d2c':'#353f41')
  for(let y=0;y<64;y+=sand?12:64)for(let x=sand&&y%24?-12:0;x<64;x+=sand?24:8){
   box(x+1,y+1,sand?23:7,sand?11:62,sand?'hsl('+hue+',24%,68%)':wood?'#a8784b':'hsl('+hue+',18%,38%)')
   box(x+1,y+1,wood?6:1,sand?1:62,'#ffffff28')
  }
  for(let k=0;k<700;k++)box((k*89+k*k*7)%64,(k*53+Math.floor(k/7))%64,1+k%3,1,k%2?'#ffffff0d':'#29190813')
  if(!sand){
   for(const y of [0,57]){
    box(0,y,64,7,wood?'#72502e':'#334549');box(0,y,64,1,'#ffffff55')
    for(let x=3;x<64;x+=14)box(x,y+3,2,2,'#191914')
   }
   if(wood)for(let k=0;k<50;k++)box(k+2,k+7,10,1,'#704f32')
   else{box(21,27,22,10,'#eee0bc');box(24,30,16,3,'#454132')}
  }else{box(0,52,64,12,'#64513a88');box(0,50,64,2,'#695137')}
  return c.canvas
 })
 const fighters=['#965338','#415d76'].map(color=>{
  const c=surface(96,96)
  const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function poly(fill:string,...p:number[]){
   c.fillStyle=fill;c.beginPath();for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fill()
  }
  const dark='#1b2022',fabric='#464941'
  c.fillStyle='#06112366';c.beginPath();c.ellipse(48,92,25,3,0,0,7);c.fill()
  for(let i=0;i<2;i++){
   c.save();if(i){c.translate(96,0);c.scale(-1,1)}
   poly(dark,32,89,35,63,38,47,49,47,48,66,41,90)
   poly(fabric,33,83,36,64,38,52,46,54,41,83)
   box(33,67,10,9,'#292e2b');box(34,68,7,2,'#72725c')
   poly(dark,32,83,41,84,41,93,26,93,26,89)
   poly(color,28,25,37,20,47,22,48,52,35,51,34,38,29,44,22,39)
   box(26,29,7,3,'#e1c98b')
   c.restore()
  }
  poly(dark,36,20,60,20,62,54,35,54)
  box(38,25,20,18,'#393e36')
  for(let i=0;i<4;i++){box(36+i*6,42,5,10,'#5c604d');box(36+i*6,43,5,2,'#888469')}
  poly(dark,38,8,42,3,54,3,59,9,55,23,42,23)
  box(39,10,18,6,'#a67955');box(40,11,16,4,'#21282a')
  poly(color,37,10,40,4,46,1,54,2,58,5,60,10)
  box(38,9,20,2,dark)
  poly(color,23,37,30,32,46,39,41,45,24,43)
  poly(color,69,34,72,41,56,46,50,40)
  box(38,31,20,9,'#101418');box(47,37,6,8,'#383828')
  box(40,26,11,10,'#444948');box(42,27,7,7,'#0c0e0e')
  return c.canvas
 })
 return {walls,fighters}
}
