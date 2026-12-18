import {maps,layout,plan,atlas,names} from "./src/assets"
// Record the renderer's vector operations as portable SVG files.
function surface(w:number,h:number):any{
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'
 let path=''
 return {
  get canvas(){return svg+'</svg>'},
  fillStyle:'black',
  fillRect(x:number,y:number,width:number,height:number){svg+='<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+this.fillStyle+'"/>'},
  save(){},translate(){},scale(){svg+='<g transform="translate(96 0) scale(-1 1)">'},restore(){if(svg.endsWith('</g>'))return;if(svg.includes('<g '))svg+='</g>'},
  beginPath(){path=''},lineTo(x:number,y:number){path+=x+','+y+' '},closePath(){},
  ellipse(x:number,y:number,rx:number,ry:number){svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+this.fillStyle+'"/>'},
  fill(){if(path)svg+='<polygon points="'+path+'" fill="'+this.fillStyle+'"/>'}
 }
}
for(const id of maps){
 await Bun.write("assets/"+id+".svg",plan(id))
}
await Bun.write("assets/levels.json",JSON.stringify(maps.map((id,i)=>({id,name:names[i],...layout(id)}))))
const {walls,fighters}=atlas(189,surface)
for(let i=1;i<=3;i++)await Bun.write("assets/panel"+i+".svg",String(walls[i]))
for(let i=0;i<2;i++)await Bun.write("assets/fighter"+i+".svg",String(fighters[i]))
