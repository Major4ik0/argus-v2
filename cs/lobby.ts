import {randomInt,randomBytes,createHmac,timingSafeEqual} from "node:crypto"
import {parseRules,type Rules} from "./src/rules"

type Room={created:number,code:string,name:string,owner:string,members:Set<string>,invites:Set<string>,reserved:Map<string,number>,blocked:Set<string>,password?:Buffer,rules:Rules,bots:number,active:boolean,touched:number}
const key=randomBytes(32)
const digest=(code:string,password:string)=>createHmac("sha256",key).update(code+password).digest()
const login=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase():""
export class Lobby {
 notice(name:string,count=1){this.onEvent?.(name,count)}
 remove(code:string){if(this.rooms.delete(code))this.notice("Закрытие комнаты")}
 policy={cleanup:true,empty:180,rooms:30,seats:8,players:240,bots:2,private:true,create:true,join:true,block:false,idle:900}
 rooms=new Map<string,Room>()
 attempts=new Map<string,{until:number,count:number}>()
 constructor(private start:(code:string,bots:number,rules:Rules)=>boolean,private onEvent?:(name:string,count:number)=>void){}
 sweep(){
  for(const r of this.rooms.values())if(this.policy.cleanup&&!r.active&&Date.now()-r.touched>this.policy.idle*1000)this.remove(r.code)
  for(const [id,a] of this.attempts)if(a.until<Date.now())this.attempts.delete(id)
 }
 refreshSeats(code:string,online:string[],now=Date.now()){
  const r=this.rooms.get(code)
  if(!r?.active)return
  for(const name of online)r.reserved.set(login(name),now+60000)
  for(const [name,until] of r.reserved)if(until<=now){
   r.members.delete(name)
   r.reserved.delete(name)
  }
 }
 allowed(code:string,user:string){
  const r=this.rooms.get(code)
  return !!r?.active&&r.members.has(login(user))
 }
 snapshot(account:string){
  const me=login(account)
  return {me,rooms:[...this.rooms.values()].map(r=>{
   const member=r.members.has(me),admin=r.owner===me
   if(admin&&!r.active)r.touched=Date.now()
   return {code:r.code,name:r.name,owner:r.owner,players:r.members.size,bots:r.bots,...r.rules,locked:!!r.password,
    invited:r.invites.has(me),active:r.active,member,admin,members:member?[...r.members]:[],sent:admin?[...r.invites]:[]}
  })}
 }
 act(account:string,b:any){
  const me=login(account),target=login(b?.target),password=b?.password??""
  if(typeof password!=="string"||password.length>64)return "Пароль до 64 символов"
  const waiting=[...this.rooms.values()].find(r=>!r.active&&r.members.has(me))
  const p=this.policy
  const count=[...this.rooms.values()].reduce((n,r)=>n+r.members.size,0)
  const full=!p.join||count>=p.players
  if(b?.action==="create"){
   const waitingRooms=[...this.rooms.values()].filter(r=>!r.active).length
   if(full||!p.create||waitingRooms>=p.rooms)return "Нет свободных комнат"
   if(password&&!p.private)return "Закрытые комнаты запрещены"
   if(b.bots>p.bots||b.bots>=p.seats)return "Недопустимое число ботов"
   if(waiting)return "Сначала выйдите из комнаты"
   if(this.rooms.size>=30)return "Нет свободных комнат"
   const name=typeof b.name==="string"?b.name.trim():""
   if(!name||name.length>48||/\p{Cc}/u.test(name))return "Введите название до 48 символов"
   const rules=parseRules(new URLSearchParams(b.rules))
   if(!rules||!Number.isInteger(b.bots)||b.bots<0||b.bots>2)return "Проверьте параметры матча"
   let code:string
   do code=String(randomInt(100000,1000000));while(this.rooms.has(code))
   this.rooms.set(code,{created:Date.now(),code,name,owner:me,members:new Set([me]),invites:new Set(),reserved:new Map(),blocked:new Set(),password:password?digest(code,password):undefined,rules,bots:b.bots,active:false,touched:Date.now()})
   this.notice("Создание комнаты")
   if(waitingRooms+1===p.rooms)this.notice("Лимит комнат")
   if(count+1===p.players)this.notice("Лимит игроков")
   return
  }
  const r=this.rooms.get(b?.code)
  if(!r)return "Комната закрыта"
  if(b.action==="join"){
   if(r.members.has(me))return
   if(waiting)return "Сначала выйдите из комнаты"
   if(r.blocked.has(me))return "Доступ закрыт администратором"
   if(full||r.members.size>=p.seats-r.bots)return "Нет мест"
   if(r.password){
    const id=r.code+me
    let a=this.attempts.get(id)
    if(!a||a.until<=Date.now())this.attempts.set(id,a={until:Date.now()+60000,count:0})
    if(a.count>=5)return "Повторите через минуту"
    if(!timingSafeEqual(r.password,digest(r.code,password))){a.count++;return "Неверный пароль"}
    this.attempts.delete(id)
   }
   if(r.active)r.reserved.set(me,Date.now()+60000)
   r.members.add(me);r.invites.delete(me)
   if(count+1===p.players)this.notice("Лимит игроков")
   return
  }
  if(b.action==="decline"){r.invites.delete(me);return}
  if(b.action==="leave"&&me!==r.owner&&!r.active){r.members.delete(me);return}
  if(r.owner!==me||r.active)return "Нет прав на это действие"
  switch(b.action){
   case "close":this.remove(r.code);return
   case "start":
    if(p.block||r.bots>p.bots||r.members.size+r.bots>p.seats)return "Запуск временно недоступен"
    if(!this.start(r.code,r.bots,r.rules))return "Уже идёт матч. Дождитесь его завершения."
    this.notice("Начало матча")
    r.active=true;r.invites.clear();this.refreshSeats(r.code,[...r.members]);return
   case "invite":
    if(!target||target.length>128||/\s/.test(target)||r.members.has(target)||r.invites.size>=16)return "Проверьте логин или список приглашений"
    r.blocked.delete(target);r.invites.add(target);return
   case "revoke":r.invites.delete(target);return
   case "kick":case "transfer":
    if(!r.members.has(target)||target===me)return "Выберите участника"
    if(b.action==="kick"){r.members.delete(target);r.blocked.add(target)}
    else r.owner=target
    return
   default:return "Неизвестное действие"
  }
 }
}
