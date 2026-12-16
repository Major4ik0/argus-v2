import {test,expect} from "bun:test"
import {maps,parseRules,gameArgs,defaults} from "./src/rules"
test.skipIf(!await Bun.file("public/game.dat").exists())("each selectable map has a level, navigation and preview",async()=>{
 for(const map of maps)for(const ext of ["bsp","nav","bmp"]){
  const file=Bun.file("public/maps/"+map+"."+ext)
  expect(file.size).toBeGreaterThan(100)
 }
})
test("room rules validate options and build engine arguments",()=>{
 const read=(s:string)=>parseRules(new URLSearchParams(s))
 expect(read("")).toEqual(defaults)
 for(const s of ["rounds=0","rounds=101","rounds=1.5","map=unknown","money=17000","minutes=0","difficulty=4"])expect(read(s)).toBeNull()
 expect(gameArgs(read("map=cs_office&money=16000&difficulty=3&minutes=1.5")!,2)).toEqual(["+mp_maxrounds","10","+mp_timelimit","0","+mp_winlimit","0","+mp_roundtime","1.5","+mp_startmoney","16000","+bot_difficulty","3","+bot_quota","2","+map","cs_office"])
})
