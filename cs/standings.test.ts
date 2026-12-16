import {test,expect} from "bun:test"
import {leaderboard} from "./standings"
import {MatchLog} from "./match-log"
test("server slots, bot exclusion and reconnect",()=>{
 const log=new MatchLog()
 for(const line of ['"X<4><3><>" connected, address "192.168.77.2:27005"','"X<4><ID_LAN><>" joined team "CT"','"bot<3><ID_BOT><>" joined team "TERRORIST"','World triggered "Round_Start"','"X<4><ID_LAN><CT>" killed "bot<3><ID_BOT><TERRORIST>" with "x"','World triggered "Round_End"','"X<4><ID_LAN><CT>" disconnected','"X<6><3><>" connected, address "192.168.77.2:27005"','"X<6><ID_LAN><>" joined team "CT"','World triggered "Round_Start"','"bot<3><ID_BOT><TERRORIST>" killed "X<6><ID_LAN><CT>" with "x"','World triggered "Round_End"'])log.read(line)
 expect(log.results()).toEqual([{slot:2,team:"CT",kills:1,deaths:1,rounds:2}])
})
test("rating, duplicates and account history",()=>{
 const db=leaderboard(":memory:")
 const player={account:"Alpha",team:"CT" as const,slot:2,rounds:1,kills:2,deaths:0}
 const game={id:"one",map:"de_dust2",ct:1,t:0,started:1,players:[player]}
 db.save(game);db.save(game)
 expect(db.report("alpha").board[0].points).toBe(1000)
 expect(db.report("alpha").history.length).toBe(1)
 db.save({...game,id:"two",players:[player,{...player,account:"Beta",team:"TERRORIST",slot:3}]})
 expect(db.report("ALPHA").board.map(p=>p.points)).toEqual([1016,984])
 expect(db.report("beta").history).toHaveLength(1)
 db.close()
})
test("discard pre-match round and its events",()=>{
 const log=new MatchLog()
 for(const line of ['"X<1><0><>" connected, address "192.168.77.2:27005"','"X<1><ID_LAN><>" joined team "CT"','World triggered "Round_Start"','"X<1><ID_LAN><CT>" killed "bot<3><ID_BOT><TERRORIST>" with "x"','World triggered "Round_End"','World triggered "Round_Start"','World triggered "Round_End"','World triggered "Round_End"'])log.read(line)
 expect(log.results(1)).toEqual([{slot:2,team:"CT",kills:0,deaths:0,rounds:1}])
})
