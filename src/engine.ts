import {start} from "./client"
import {wsBase} from "./base"
import {handshake,type Connection} from "./reconnect"
import {nickname} from "./social"
import {type Rules} from "./rules"
export type Options=Rules & {ticket?:string,nick:string,mode:"solo"|"host"|"join", team:number,bots:number,code:string}
async function room(code:string,opt:Options):Promise<Connection>{
 const url=wsBase()+"/room?code="+encodeURIComponent(code)+"&bots="+opt.bots+"&map="+opt.map+"&difficulty="+opt.difficulty+"&minutes="+opt.minutes+"&money="+opt.money+"&rounds="+opt.rounds+"&nick="+encodeURIComponent(nickname(opt.nick))
 if(code&&opt.ticket){
  try{return await handshake(url,opt.ticket)}
  catch(e:any){if(e.code!==4409)throw e}
 }
 return handshake(url)
}

export async function play(canvas:HTMLCanvasElement,opt:Options,progress:any,notify:any,receive:any,ready:any){
 const conn=opt.mode==="solo"?null:await room(opt.code,opt)
 progress(100)
 start(canvas,conn?{...opt,...conn.rules}:opt,conn,notify,receive,ready)
}
