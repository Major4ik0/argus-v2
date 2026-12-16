import {mock,expect,test} from "bun:test"
let cleanup
mock.module("react",()=>({useState:()=>["",()=>{}],useEffect:fn=>cleanup=fn()}))
const {attachMouse,useControls}=await import("./src/controls")
test("locked relative motion and click",()=>{
 const listeners={},frames=new Map(),commands=[]
 let total=0,id=0
 const surface={addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener:()=>{}}
 const canvas={...surface,focus(){document.activeElement=this},requestPointerLock(){document.pointerLockElement=this;listeners.pointerlockchange()}}
 Object.assign(globalThis,{window:surface,document:{...surface},innerWidth:1000,innerHeight:700,requestAnimationFrame:fn=>{frames.set(++id,fn);return id},cancelAnimationFrame:n=>frames.delete(n)})
 function tick(){for(const fn of frames.values())fn();frames.clear()}
 const event={target:canvas,button:0,preventDefault(){},stopImmediatePropagation(){}}
 attachMouse({SDL_GetWindowFromID:()=>1,SDL_SendMouseMotion:(w,i,r,x,y)=>{expect(r).toBe(1);total+=x}},cmd=>commands.push(cmd))
 useControls(canvas,true)
 listeners.mousedown(event)
 expect(commands).toEqual([])
 listeners.mousemove({...event,movementX:500,movementY:350})
 for(let i=0;i<1100;i++){
 listeners.mousemove({...event,clientX:500,clientY:350,movementX:5,movementY:0})
 if(i%4===3)tick()
 }
 expect(total).toBe(5500)
 listeners.mousedown(event);listeners.mouseup(event);tick()
 expect(commands).toEqual(["+attack","-attack"])
 listeners.mousedown(event);listeners.blur()
 expect(commands.at(-1)).toBe("-attack")
 const right={...event,button:2}
 listeners.mousedown(right);listeners.mouseup(right);tick()
 listeners.wheel({...event,deltaY:-100});listeners.wheel({...event,deltaY:100})
 expect(commands.slice(-4)).toEqual(["+attack2","-attack2","invprev","invnext"])
 cleanup()
})
