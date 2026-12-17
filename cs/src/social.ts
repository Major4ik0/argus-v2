export type ChatLine={nick:string,text:string}
export function nickname(raw:string){
 return raw.normalize("NFC").replace(/[^a-zA-Z0-9а-яА-ЯёЁ_-]/g,"").slice(0,16).replace(/^[-_]+/,"")
}
export function uniqueNick(raw:string,taken:string[]){
 const used=new Set(taken.map(n=>n.toLowerCase()))
 const base=nickname(raw)||"Player"
 let name=base
 for(let i=2;used.has(name.toLowerCase());i++){
  const suffix="_"+i
  name=base.slice(0,16-suffix.length)+suffix
 }
 return name
}
export function chatText(raw:string){
 return Array.from(raw.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").trim()).slice(0,160).join("")
}
export function savedNick(){
 try{return nickname(localStorage.getItem("argus.nick")||"")}catch{return ""}
}
