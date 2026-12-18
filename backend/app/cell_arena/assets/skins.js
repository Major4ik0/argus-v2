"use strict";
const $=id=>document.getElementById(id);
const theme=()=>document.documentElement.classList.toggle("dark",localStorage.getItem("site_theme")==="dark");
theme();
$("theme").onclick=()=>{localStorage.setItem("site_theme",document.documentElement.classList.contains("dark")?"light":"dark");theme()};
let items=[], policy={}, revision=0, queue=[];
function status(text){$("status").textContent=text}
async function request(path,method="GET",body,raw=false){
    const r=await fetch(path,{method,headers:body&&!raw?{"Content-Type":"application/json"}:{},body:raw?body:JSON.stringify(body)});
    if(!r.ok){const err=await r.json().catch(()=>({}));throw Error(typeof err.detail==="string"?err.detail:"Ошибка "+r.status)}
    return r.json()
}
function run(fn){return async e=>{if(e)e.preventDefault();try{await fn();}catch(err){status(err.message)}}}
function button(label,fn){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=run(fn);return b}
function field(name,type,value){
    const label=document.createElement("label"),input=document.createElement("input");label.textContent=name;input.type=type;
    input.value=String(value);if(type==="checkbox")input.checked=Boolean(value);label.append(input);return [label,input]
}
function list(){
    $("catalog").replaceChildren();
    for(const s of items.filter(s=>s.title.toLocaleLowerCase().includes($("search").value.toLocaleLowerCase()))){
        const row=document.createElement("div");row.className="row";const image=new Image();image.className="swatch";image.src="preview/"+s.hash;
        const [title,name]=field("Название","text",s.title),[enabled,on]=field("Доступен","checkbox",s.enabled);
        row.append(image,title,enabled,Math.ceil(s.bytes/1024)+" КиБ",button("Сохранить",async()=>{
            await request("skins/"+s.id,"PUT",{title:name.value,enabled:on.checked});await load()
        }),button("Кадрировать",async()=>{const r=await fetch("source/"+s.hash);if(!r.ok)throw Error("Текстура недоступна");enqueue([new File([await r.blob()],s.title+".png")],s)}),button("Заменить",async()=>{const f=document.createElement("input");f.type="file";f.onchange=()=>enqueue(f.files,s);f.click()}),
        button("Удалить",async()=>{if(confirm("Удалить «"+s.title+"»?")){await request("skins/"+s.id,"DELETE");await load()}}));
        $("catalog").append(row)
    }
}
async function load(){
    const data=await request("skins");items=data.skins;policy=data.policy;revision=data.revision;
    for(const id of ["enabled","force","scheduled","visible"])$(id).checked=policy[id];
    for(const id of ["rooms","seats","players","bots","idle"])$(id).value=policy[id];
    $("windows").value=policy.windows.map(w=>[w.day,w.start,w.end].join(" ")).join("\n");
    $("usage").textContent=(data.bytes/1048576).toFixed(2)+" / "+data.quota/1048576+" МиБ текстур";
    $("choice").replaceChildren(new Option("Стандартный цвет",""),...items.filter(s=>s.enabled).map(s=>new Option(s.title,s.id)));list()
}
$("search").oninput=list;
for(const [id,title] of [["lava","Лава"],["space","Космос"],["earth","Земля"],["carbon","Карбон"],["ice","Лёд"]])$("starter").add(new Option(title,"starter-"+id));
$("restore").onclick=run(async()=>{if(confirm("Восстановить выбранные заводские изображения и названия?")){await request("restore/"+$("starter").value,"POST");await load()}});
$("assign").onsubmit=run(async()=>{await request("accounts/"+$("uid").value,"PUT",{skin:$("choice").value});status("Выбор сохранён")});
$("policy").onsubmit=run(async()=>{
    const p={...policy};for(const id of ["enabled","force","visible","scheduled"])p[id]=$(id).checked;
    for(const id of ["rooms","seats","players","idle","bots"])p[id]=Number($(id).value);
    p.windows=$("windows").value.trim().split(/\n/).filter(Boolean).map(line=>{const [day,start,end]=line.trim().split(/\s+/);return {day:Number(day),start,end}});
    await request("policy?revision="+revision,"PUT",p);await load();status("Параметры сохранены")
});
let previews=Promise.resolve()
function preview(entry,image){
    const params=new URLSearchParams({title:entry.name.value||"Просмотр",preview_only:"true",zoom:entry.zoom.value,cx:entry.cx.value,cy:entry.cy.value});
    previews=previews.then(async()=>{
        if(!queue.includes(entry))return;
        const r=await fetch("upload?"+params,{method:"POST",body:entry.file});
        if(!r.ok){const err=await r.json();throw Error(entry.file.name+" · "+err.detail)}
        const blob=await r.blob();
        if(!queue.includes(entry))return;
        if(entry.url)URL.revokeObjectURL(entry.url);
        entry.url=URL.createObjectURL(blob);image.src=entry.url;
    }).catch(error=>{image.alt="Ошибка обработки";status(error.message)})
}
function enqueue(files,existing){
    if(queue.length+files.length>8){status("Не более восьми файлов в очереди");return}
    for(const file of files){
        if(file.size>10485760){status(file.name+" больше 10 МиБ");continue}
        const row=document.createElement("div");row.className="card row";const image=new Image();image.className="swatch";
        const viewport=document.createElement("div");viewport.className="viewport";viewport.append(image);
        const [title,name]=field("Название","text",existing?.title||file.name);
        const sliders=["Масштаб","По горизонтали","По вертикали"].map((n,i)=>{const [l,v]=field(n,"range",i?.5:1);v.min=i?0:1;v.max=i?1:8;v.step=.01;return [l,v]});
        const [zoom,cx,cy]=sliders.map(v=>v[1]);
        for(const [i,[,v]] of sliders.entries()){v.value=i?"0.5":"1"}
        const entry={file,key:existing?.id||"",name,zoom,cx,cy,url:"",row};
        for(const [,v] of sliders)v.onchange=()=>preview(entry,image);
        row.append(viewport,title,...sliders.map(v=>v[0]),Math.ceil(file.size/1024)+" КиБ",button("Убрать",()=>discard(entry)));
        queue.push(entry);$("queue").append(row);preview(entry,image)
    }
}
function discard(e){URL.revokeObjectURL(e.url);e.row.remove();queue=queue.filter(x=>x!==e)}
$("files").onchange=e=>enqueue(e.target.files);
$("drop").ondragover=e=>e.preventDefault();
$("drop").ondrop=e=>{e.preventDefault();enqueue(e.dataTransfer.files)};
$("upload").onclick=run(async()=>{
    $("upload").disabled=true;
    try{await previews;for(const e of [...queue]){
        const qs=new URLSearchParams({key:e.key,title:e.name.value,zoom:e.zoom.value,cx:e.cx.value,cy:e.cy.value});
        await request("upload?"+qs,"POST",e.file,true);discard(e);await load()
    }status("Очередь обработана")}finally{$("upload").disabled=false}
});
run(load)();
