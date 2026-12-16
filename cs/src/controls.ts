import {loadKeys,keyboard,type Keys} from "./keys"
import {useEffect,useState} from "react"

export function useControls(canvas:HTMLCanvasElement,playing:boolean,resume?:{current:boolean}){
 const [hint,show]=useState("")
 useEffect(()=>{
  if(!playing)return
  const prompt="Щёлкните по карте для управления · Esc — меню"
  let active=false, pending=false, disposed=false
  let timer=0
  let dx=0,dy=0,frame=0,skipWarp=true
  const held=new Map<string,string>(),releases=new Map<string,number>()
  function press(key:string){
   const cmd=Object.keys(keys).find(c=>keys[c]===key)
   if(!cmd)return
   if(cmd==="messagemode"){window.dispatchEvent(new Event("argus-chat"));return}
   if(releases.has(key)){cancelAnimationFrame(releases.get(key)!);releases.delete(key)}
   if(!held.has(key))run(cmd)
   if(cmd.startsWith("+"))held.set(key,cmd)
  }
  function release(key:string){
   if(!held.has(key)||releases.has(key))return
   releases.set(key,requestAnimationFrame(()=>{
    run("-"+held.get(key)!.slice(1))
    held.delete(key);releases.delete(key)
   }))
  }
  function reset(){
   cancelAnimationFrame(frame)
   releases.forEach(id=>cancelAnimationFrame(id))
   held.forEach(cmd=>run("-"+cmd.slice(1)))
   held.clear();releases.clear()
   dx=dy=frame=0
   skipWarp=true
  }
  function sync(){
   reset()
   pending=false
   active=false
   clearTimeout(timer)
   const locked=document.pointerLockElement===canvas
   if(locked)canvas.focus({preventScroll:true})
   show(locked?"":prompt)
  }
  function denied(){
   pending=false
   if(disposed||document.pointerLockElement||document.activeElement!==canvas)return
   active=true
   show("Мышь без захвата · Alt — отпустить курсор · затем клик для захвата")
   clearTimeout(timer)
   timer=window.setTimeout(()=>show(""),4500)
  }
  function key(e:KeyboardEvent){
   if(active&&(e.key==="Alt"||e.key==="Escape"))sync()
  }
  function flush(){
   frame=0
   const x=Math.trunc(dx),y=Math.trunc(dy)
   dx-=x;dy-=y
   if(x||y){mouseDistance+=x;relativeMotion?.(x,y)}
  }
  function motion(e:MouseEvent){
   const locked=document.pointerLockElement===canvas
   if(!locked&&e.target!==canvas)return
   // One source of relative motion for both modes. Never use screen coordinates.
   e.stopImmediatePropagation()
   if(document.hidden||(!locked&&(!active||document.activeElement!==canvas)))return
   const x=e.movementX,y=e.movementY
   if(!Number.isFinite(x+y))return
   if(locked&&skipWarp){
    skipWarp=false
    if(Math.abs(x)>innerWidth/3||Math.abs(y)>innerHeight/3)return
   }
   if(locked&&(Math.abs(x)>innerWidth*.8||Math.abs(y)>innerHeight*.8))return
   dx+=x;dy+=y
   if(!frame)frame=requestAnimationFrame(flush)
  }
  function up(e:MouseEvent){
   if(e.target!==canvas&&!held.has("Mouse"+e.button)&&document.pointerLockElement!==canvas)return
   e.stopImmediatePropagation()
   release("Mouse"+e.button)
  }
  function wheel(e:WheelEvent){
   if(e.target!==canvas&&document.pointerLockElement!==canvas)return
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.deltaY||(!active&&document.pointerLockElement!==canvas))return
   const key=e.deltaY<0?"WheelUp":"WheelDown"
   press(key);release(key)
  }
  function captureOnCanvas(e:MouseEvent){
   if(e.target!==canvas&&document.pointerLockElement!==canvas)return
   e.preventDefault();e.stopImmediatePropagation()
   if(active||document.pointerLockElement===canvas){
    press("Mouse"+e.button)
    return
   }
   if(e.button!==0||pending)return
   canvas.focus({preventScroll:true})
   if(!canvas.requestPointerLock)return denied()
   requestLock()
  }
  function requestLock(){
   pending=true
   async function acquire(){
    try{
     await canvas.requestPointerLock({unadjustedMovement:true})
    }catch(error){
     if(disposed||document.activeElement!==canvas)return
     if(error instanceof DOMException&&error.name==="NotSupportedError"){
      pending=true
      active=false
      try{await canvas.requestPointerLock();return}catch{}
     }
     denied()
    }
   }
   void acquire()
  }
  function block(e:Event){e.preventDefault()}
  canvas.focus({preventScroll:true})
  sync()
  window.addEventListener("wheel",wheel,{capture:true,passive:false})
  window.addEventListener("mousemove",motion,true)
  window.addEventListener("blur",sync)
  window.addEventListener("keydown",key,true)
  window.addEventListener("mousedown",captureOnCanvas,true)
  window.addEventListener("mouseup",up,true)
  canvas.addEventListener("contextmenu",block)
  document.addEventListener("pointerlockchange",sync)
  document.addEventListener("pointerlockerror",denied)
  if(resume?.current){resume.current=false;if(canvas.requestPointerLock&&!document.pointerLockElement)requestLock();else if(!canvas.requestPointerLock)denied()}
  return ()=>{
   disposed=true
   reset()
   window.removeEventListener("wheel",wheel,true)
   window.removeEventListener("mouseup",up,true)
   clearTimeout(timer)
   window.removeEventListener("mousemove",motion,true)
   window.removeEventListener("blur",sync)
   window.removeEventListener("keydown",key,true)
   window.removeEventListener("mousedown",captureOnCanvas,true)
   canvas.removeEventListener("contextmenu",block)
   document.removeEventListener("pointerlockchange",sync)
   document.removeEventListener("pointerlockerror",denied)
  }
 },[playing,canvas])
 return hint
}

export let mouseDistance=0
let relativeMotion:((x:number,y:number)=>void)|undefined
let keys=loadKeys()
export let run:(cmd:string)=>void=()=>{}
export function updateKeys(next:Keys){
 for(const line of keyboard(next,keys))run(line)
 keys=next
}
export function attachMouse(exports:WebAssembly.Exports,command:(cmd:string)=>void){
 run=command
 const getWindow=exports.SDL_GetWindowFromID as (id:number)=>number
 const send=exports.SDL_SendMouseMotion as (win:number,id:number,relative:number,x:number,y:number)=>void
 relativeMotion=(x,y)=>{
  const win=getWindow(1)
  if(win&&(x||y))send(win,0,1,x,y)
 }
}
