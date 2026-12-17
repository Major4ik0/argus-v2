import {test,expect} from "bun:test"
import {Lobby} from "./lobby"
function setup(){
 const started:string[]=[]
 const l=new Lobby(code=>{started.push(code);return true})
 expect(l.act("Admin",{action:"create",name:"Проверка",password:"secret",bots:2,rules:{map:"de_train"}})).toBeUndefined()
 const code=l.snapshot("admin").rooms[0].code
 const act=(user:string,action:string,target?:string,password?:string)=>l.act(user,{action,target,code,password})
 return {l,code,act,started}
}
test("private invitations and password",()=>{
 const {l,act,code}=setup()
 act("admin","invite","Guest")
 expect(l.snapshot("GUEST").rooms[0].invited).toBe(true)
 const publicRoom=l.snapshot("other").rooms[0]
 expect(publicRoom.invited).toBe(false)
 expect(publicRoom.sent).toEqual([])
 expect(publicRoom.members).toEqual([])
 expect(JSON.stringify(publicRoom)).not.toContain("secret")
 expect(act("guest","join",undefined,"bad")).toBeTruthy()
 expect(act("guest","join",undefined,"secret")).toBeUndefined()
 expect(l.allowed(code,"guest")).toBe(false)
 for(let i=0;i<4;i++)expect(act("player"+i,"join",undefined,"secret")).toBeUndefined()
 expect(act("other","join",undefined,"secret")).toBeTruthy()
 expect(act("guest","leave")).toBeUndefined()
 expect(l.snapshot("admin").rooms[0].players).toBe(5)
})
test("owner powers, handover, start and seat expiry",()=>{
 const {l,act,code,started}=setup()
 act("guest","join",undefined,"secret")
 for(const action of ["start","close","invite","transfer","kick","revoke"])expect(act("guest",action,"admin")).toBeTruthy()
 expect(started).toEqual([])
 act("admin","transfer","guest")
 expect(act("admin","start")).toBeTruthy()
 expect(act("guest","start")).toBeUndefined()
 expect(act("guest","start")).toBeTruthy()
 expect(started).toEqual([code])
 expect(l.allowed(code,"Admin")).toBe(true)
 expect(l.allowed(code,"other")).toBe(false)
 l.refreshSeats(code,["Guest"],Date.now()+61000)
 expect(l.allowed(code,"admin")).toBe(false)
 expect(l.allowed(code,"guest")).toBe(true)
 expect(act("other","join",undefined,"secret")).toBeUndefined()
})
test("kick requires reinvitation, decline, revoke and close",()=>{
 const {l,act}=setup()
 act("guest","join",undefined,"secret")
 act("admin","kick","guest")
 expect(act("guest","join",undefined,"secret")).toBeTruthy()
 act("admin","invite","guest")
 act("guest","decline")
 expect(l.snapshot("guest").rooms[0].invited).toBe(false)
 act("admin","invite","guest")
 act("admin","revoke","guest")
 expect(l.snapshot("guest").rooms[0].invited).toBe(false)
 act("admin","close")
 expect(l.rooms.size).toBe(0)
})

test("manager admission and drain preserve current members",()=>{
 const {l,act,code}=setup()
 l.policy.rooms=1
 expect(l.act("second",{action:"create",name:"B",bots:0})).toBeTruthy()
 l.policy.seats=3
 expect(act("guest","join",undefined,"secret")).toBeTruthy()
 l.policy.block=true
 expect(act("admin","start")).toBeTruthy()
 expect(l.rooms.get(code)?.members.size).toBe(1)
})
test("short lived rooms report both limits before the next supervisor poll",()=>{
 const events:string[]=[]
 const lobby=new Lobby(()=>true,name=>events.push(name))
 lobby.policy.rooms=1
 lobby.policy.players=2
 lobby.act("owner",{action:"create",name:"Fixture",bots:0})
 const code=lobby.snapshot("owner").rooms[0].code
 lobby.act("member",{action:"join",code})
 lobby.act("member",{action:"join",code})
 lobby.act("owner",{action:"close",code})
 expect(events).toEqual(["Создание комнаты","Лимит комнат","Лимит игроков","Закрытие комнаты"])
})
