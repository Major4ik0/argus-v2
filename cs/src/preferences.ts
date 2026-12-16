export const standard={sensitivity:3,volume:5,brightness:100,contrast:100,resolution:100}
export type Preferences=typeof standard
export const ranges=[
 ["sensitivity","Чувствительность мыши",0.1,10,0.1],
 ["volume","Громкость игры",0,100,1],
 ["brightness","Яркость",60,160,1],
 ["contrast","Контраст",70,140,1],
 ["resolution","Масштаб рендера",50,100,5]
] as const
export function loadPreferences(){
 const result={...standard}
 try{
  const saved=JSON.parse(localStorage.getItem("argus.options")||"{}")
  for(const [key,,min,max] of ranges){
   const value=saved[key]
   if(Number.isFinite(value)&&value>=min&&value<=max)result[key]=value
  }
 }catch{}
 return result
}
export function picture(canvas:HTMLCanvasElement,p:Preferences){
 canvas.style.filter=p.brightness===100&&p.contrast===100?"none":"brightness("+p.brightness+"%) contrast("+p.contrast+"%)"
}
