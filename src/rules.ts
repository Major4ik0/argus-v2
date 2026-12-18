import {maps,names} from "./assets"
export {maps}
export const levels=["Лёгкая","Обычная","Сложная","Эксперт"]
export const times=[1,1.5,2,2.5,3,3.5,4,4.5,5,6,7,8,9]
export const funds=[800,1000,1500,2000,3000,4000,5000,6000,8000,10000,12000,16000]
export const defaults={rounds:10,map:"relay1",difficulty:1,minutes:5,money:800}
export type Rules=typeof defaults
export function mapTitle(map:string){return names[maps.indexOf(map)]||map}
export const clock=(minutes:number)=>Math.floor(minutes)+(minutes%1?":30":":00")
export function parseRules(params:URLSearchParams):Rules|null{
 const rounds=Number(params.get("rounds")??defaults.rounds)
 if(!Number.isInteger(rounds)||rounds<1||rounds>100)return null
 const map=params.get("map")??defaults.map
 const difficulty=Number(params.get("difficulty")??defaults.difficulty)
 const minutes=Number(params.get("minutes")??defaults.minutes)
 const money=Number(params.get("money")??defaults.money)
 if(!maps.includes(map)||!Number.isInteger(difficulty)||difficulty<0||difficulty>=levels.length||!times.includes(minutes)||!funds.includes(money))return null
 return {rounds,map,difficulty,minutes,money}
}
