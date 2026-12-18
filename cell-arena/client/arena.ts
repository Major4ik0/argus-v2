(() => {
type Skin={id:string,title:string,hash:string}
type Cell={id:number,owner:number,x:number,y:number,mass:number}
type Sprite=Cell & {fromX:number,fromY:number}
type Frame={me:number,tick:number,end:number,delta:Cell[],gone:number[],scores:[number,string,number][],skins:Record<number,string>}
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const input=(id:string)=>el<HTMLInputElement>(id)
const note=(s:string)=>{el("status").textContent=s}
const theme=()=>document.documentElement.classList.toggle("dark",localStorage.getItem("site_theme")==="dark")
theme();el("theme").onclick=()=>{localStorage.setItem("site_theme",document.documentElement.classList.contains("dark")?"light":"dark");theme()}
async function api(url:string,method="GET",body?:unknown){
    const r=await fetch(url,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})
    if(!r.ok)throw Error("Запрос отклонён ("+r.status+")")
    return r.json()
}
const guard=(fn:()=>Promise<void>)=>()=>fn().catch(e=>note(e.message))
function button(text:string,click:()=>void){const b=document.createElement("button");b.textContent=text;b.onclick=click;return b}
async function gallery(){
    const data=await api("skins");const box=el("gallery");box.replaceChildren()
    for(const s of [{id:"",title:"Стандартный",hash:""},...data.skins] as Skin[]){
        const b=button(s.title,guard(async()=>{await api("skin","PUT",{skin:s.id});await gallery()}))
        b.setAttribute("aria-pressed",String((data.selected?.id||"")===s.id))
        if(s.hash){const img=new Image();img.className="swatch";img.src="texture/"+s.hash+"/thumb";img.alt="";b.prepend(img)}
        else{const span=document.createElement("span");span.className="plain";b.prepend(span)}
        box.append(b)
    }
}
const codes=new Map<string,string>()
async function rooms(){
    const list=await api("rooms");el("rooms").replaceChildren()
    if(!list.length)el("rooms").textContent="Открытых комнат пока нет."
    for(const r of list){const row=document.createElement("p");row.textContent=r.name+" · "+r.players+"/20 ";
        row.append(button(r.private?"Войти по коду":"Войти",()=>{const code=codes.get(r.id)??(r.private?prompt("Код комнаты"):"");if(code!==null)join(r.id,code)}));el("rooms").append(row)}
}
el("create").onsubmit=e=>{e.preventDefault();guard(async()=>{
    const r=await api("rooms","POST",{name:input("name").value,private:input("private").checked})
    codes.set(r.id,r.code);el("invitation").textContent=r.code?"Код комнаты: "+r.code:"";await rooms()
})()}
el("reload").onclick=guard(rooms)
const canvas=el<HTMLCanvasElement>("field"),ctx=canvas.getContext("2d")
let ws:WebSocket|null=null,frame:Frame|null=null,received=0,lastPaint=0,x=0,y=0,split=false,eject=false
const cells=new Map<number,Sprite>(),textures=new Map<string,HTMLImageElement>()
function join(id:string,code:string){
    const sock=new WebSocket((location.protocol==="https:"?"wss://":"ws://")+location.host+"/tavern/cell-arena/play/"+encodeURIComponent(id))
    ws=sock;cells.clear();frame=null
    sock.onopen=()=>sock.send(code)
    sock.onmessage=e=>{
        const f:Frame=JSON.parse(e.data);frame=f;received=performance.now()
        for(const id of f.gone)cells.delete(id)
        for(const c of cells.values()){c.fromX=c.x;c.fromY=c.y}
        for(const c of f.delta){const old=cells.get(c.id);cells.set(c.id,{...c,fromX:old?.x??c.x,fromY:old?.y??c.y})}
        for(const h of Object.values(f.skins))if(!textures.has(h)){const img=new Image();img.src="texture/"+h+"/texture";textures.set(h,img)}
        el("lobby").hidden=true;el("match").hidden=false;note("")
        el("clock").textContent=f.tick>=f.end?"Матч завершён":"До конца · "+Math.ceil((f.end-f.tick)/20)+" с"
        el("scores").replaceChildren(...f.scores.slice(0,8).map(s=>{const li=document.createElement("li");li.textContent=s[1]+" · "+s[2];return li}))
        sock.send(JSON.stringify({x,y,split,eject}));split=eject=false
    }
    sock.onclose=()=>{ws=null;el("match").hidden=true;el("lobby").hidden=false;note(frame?.tick===frame?.end && frame?"Матч завершён":"Соединение закрыто. Для возврата выберите комнату.");guard(rooms)()}
}
canvas.onpointermove=e=>{const r=canvas.getBoundingClientRect();x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/110));y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/110))}
document.onkeydown=e=>{if(!ws||e.repeat)return;if(e.code==="Space"){e.preventDefault();split=true}if(e.code==="KeyW")eject=true}
el("leave").onclick=()=>ws?.close()
function draw(now:number){
    requestAnimationFrame(draw);if(!ctx||!frame||!ws||now-lastPaint<1000/30)return;lastPaint=now
    const me=Array.from(cells.values()).find(c=>c.owner===frame!.me);if(!me)return
    const t=Math.min(1,(now-received)/100),pos=(a:number,b:number)=>a+(b-a)*t
    const mx=pos(me.fromX,me.x),my=pos(me.fromY,me.y)
    ctx.clearRect(0,0,1000,620)
    ctx.strokeStyle="#274353";ctx.beginPath()
    for(let i=500-mx%100-500;i<1000;i+=100){ctx.moveTo(i,0);ctx.lineTo(i,620)}
    for(let j=310-my%100-400;j<620;j+=100){ctx.moveTo(0,j);ctx.lineTo(1000,j)}ctx.stroke()
    for(const c of cells.values()){
        const px=500+pos(c.fromX,c.x)-mx,py=310+pos(c.fromY,c.y)-my,r=3*Math.sqrt(c.mass)
        ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fillStyle=c.owner?"hsl("+(c.owner*71%360)+",52%,48%)":"#b3daca";ctx.fill()
        const img=textures.get(frame.skins[c.owner]);if(img?.naturalWidth){ctx.save();ctx.clip();ctx.drawImage(img,px-r,py-r,2*r,2*r);ctx.restore()}
        if(c.owner){ctx.font="bold 14px sans-serif";ctx.textAlign="center";const nick=frame.scores.find(s=>s[0]===c.owner)?.[1]||"";ctx.strokeStyle="#132837";ctx.lineWidth=3;ctx.strokeText(nick,px,py+5);ctx.fillStyle="white";ctx.fillText(nick,px,py+5)}
    }
    ctx.fillStyle="#294152";ctx.fillRect(882,12,100,100);ctx.fillStyle="#8ce2eb";ctx.fillRect(882+mx/36,12+my/36,4,4)
}
if(ctx && window.WebSocket){note("");guard(rooms)();guard(gallery)();requestAnimationFrame(draw)}
})()
