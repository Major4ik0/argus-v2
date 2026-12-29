export const maps=["de_dust2","de_dust","de_inferno","de_nuke","de_train","de_aztec","de_cbble","de_vertigo","de_airstrip","de_chateau","de_piranesi","de_prodigy","de_storm","de_survivor","de_torn","cs_assault","cs_italy","cs_office","cs_747","cs_backalley","cs_estate","cs_havana","cs_militia","cs_siege","as_oilrig"]
declare const __SNOKI__:string
export const snoki=typeof __SNOKI__!=="undefined"?__SNOKI__:typeof process!=="undefined"?process.env.CS_SNOKI_MAP||"":""
if(snoki){
 if(!/^[a-z0-9_]{3,48}$/.test(snoki)||maps.includes(snoki))throw Error("Invalid CS_SNOKI_MAP")
 maps.push(snoki)
}
export const levels=["Лёгкая","Обычная","Сложная","Эксперт"]
export const times=[1,1.5,2,2.5,3,3.5,4,4.5,5,6,7,8,9]
export const funds=[800,1000,1500,2000,3000,4000,5000,6000,8000,10000,12000,16000]
export const defaults={rounds:10,map:"de_dust2",difficulty:1,minutes:5,money:800}
export type Rules=typeof defaults
export function mapTitle(map:string){
 if(snoki&&map===snoki)return "SNoKi"
 if(map==="de_dust2")return "Dust II"
 if(map==="de_cbble")return "Cobblestone"
 return map[3].toUpperCase()+map.slice(4)
}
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
export function gameArgs(r:Rules,bots:number){
 return ["+mp_maxrounds",String(r.rounds),"+mp_timelimit","0","+mp_winlimit","0","+mp_roundtime",String(r.minutes),"+mp_startmoney",String(r.money),"+bot_difficulty",String(r.difficulty),"+bot_quota",String(bots),"+map",r.map]
}
