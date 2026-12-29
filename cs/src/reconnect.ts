import {embedded,zombiePage} from "./base"
import type {Rules} from "./rules"
export type Seat={nick:string,rules:Rules,slot:number,code:string,ticket:string}
export type Connection=Seat & {socket:WebSocket}
export const lastKey=zombiePage?"argus.zombi.lastMatch":embedded?"argus.cs.lastMatch":"argus.lastMatch"
export function remember(s:Seat,team:number){
 try{sessionStorage.setItem(lastKey,JSON.stringify({nick:s.nick,code:s.code,ticket:s.ticket,team,at:Date.now()}))}catch{}
}
export function lastMatch(){
 try{
  const s=JSON.parse(sessionStorage.getItem(lastKey)||"null")
  if(s&&/^\d{6}$/.test(s.code)&&/^[a-f0-9-]{36}$/.test(s.ticket)&&[1,2,5].includes(s.team)&&Date.now()-s.at<86400000)return s as {code:string,nick:string,team:number,ticket:string}
 }catch{}
}
export function forget(){try{sessionStorage.removeItem(lastKey)}catch{}}
export function handshake(url:string,ticket?:string):Promise<Connection>{
 const socket=new WebSocket(url,ticket?[ticket]:[])
 socket.binaryType="arraybuffer"
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{socket.close();reject(Error("Сервер не ответил"))},ticket?2500:45000)
  socket.onmessage=e=>{
   clearTimeout(timer)
   socket.onmessage=null
   resolve({...JSON.parse(e.data),socket})
  }
  socket.onclose=e=>{
   clearTimeout(timer)
   const reason=e.code===4408?"Эта учётная запись уже в матче":e.code===4404?"Матч уже закрыт":e.code===4429?"Мест нет или достигнут лимит комнат":e.code===4409?"Бронь истекла":"Сервер недоступен"
   reject(Object.assign(Error(reason),{code:e.code}))
  }
 })
}
export async function restore(s:Connection,url:string,notify:(v:string)=>void){
 const start=Date.now()
 for(const delay of [250,600,1200,1800,2200]){
  notify("Восстанавливаем связь с комнатой "+s.code+"…")
  await new Promise(resolve=>setTimeout(resolve,delay))
  if(Date.now()-start>9500)break
  try{
   const next=await handshake(url,s.ticket)
   if(next.slot!==s.slot||next.code!==s.code){next.socket.close();break}
   return next
  }catch(e:any){if([4404,4409].includes(e.code))break}
 }
}
