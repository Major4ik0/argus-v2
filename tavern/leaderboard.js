'use strict';
const fs=require('node:fs').promises,path=require('node:path');
const {atomicWrite,readJson}=require('./folder-runtime');
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const DELTAS=[100,70,40,10,-10,-40,-70,-100],START_RATING=1000;
const cleanName=value=>String(value||'').trim().replace(/[\x00-\x1f]/g,'').slice(0,20);
function validate(value){
  if(value?.version!==1||!UUID.test(value.id)||!Number.isSafeInteger(value.endedAt)||value.endedAt<=0||!Number.isInteger(value.rounds)||value.rounds<1||!['anomalies','quests','classic'].includes(value.mode)||typeof value.trinkets!=='boolean'||!Array.isArray(value.entries)||!value.entries.length||value.entries.length>8)throw new Error('Повреждён результат партии.');
  const ids=new Set(),entries=value.entries.map(p=>{
    const id=String(p.id||'').toLowerCase();
    if(!UUID.test(id)||ids.has(id)||!cleanName(p.name)||!Number.isInteger(p.place)||p.place<1||p.place>8)throw new Error('Повреждён список участников.');
    ids.add(id);return {id,name:cleanName(p.name),place:p.place,hero:String(p.hero||'').slice(0,80)};
  }).sort((a,b)=>a.id.localeCompare(b.id));
  return {version:1,id:value.id.toLowerCase(),endedAt:value.endedAt,rounds:value.rounds,mode:value.mode,trinkets:value.trinkets,entries};
}
function resultOf(room){
  if(room.phase!=='finished'||!room.finishedAt)return null;
  const entries=room.players.filter(p=>p.ratingId).map(p=>({id:p.ratingId,name:p.ratingName||p.name,hero:p.hero,place:p.place}));
  if(entries.length<2)return null;
  return validate({version:1,id:room.matchId,endedAt:room.finishedAt,rounds:room.round,mode:room.features?.anomalies?'anomalies':room.features?.quests?'quests':'classic',trinkets:!!room.features?.trinkets,entries});
}
function standings(matches){
  const players=new Map();
  for(const match of [...matches].filter(m=>m.entries.length>=2).sort((a,b)=>a.endedAt-b.endedAt||a.id.localeCompare(b.id)))for(const entry of match.entries){
    let p=players.get(entry.id);
    if(!p){p={id:entry.id,name:entry.name,rating:START_RATING,games:0,wins:0,top4:0,placeTotal:0,lastPlayed:0};players.set(p.id,p);}
    p.name=entry.name;p.rating+=DELTAS[entry.place-1];p.games++;p.wins+=Number(entry.place===1);p.top4+=Number(entry.place<=4);p.placeTotal+=entry.place;p.lastPlayed=match.endedAt;
  }
  return [...players.values()].map(p=>({...p,averagePlace:Math.round(p.placeTotal/p.games*100)/100})).sort((a,b)=>b.rating-a.rating||b.wins-a.wins||a.averagePlace-b.averagePlace||a.id.localeCompare(b.id)).map((p,i)=>({...p,rank:i+1}));
}
class Leaderboard {
  constructor(directory,{sharedRoot=()=>null}={}){
    this.directory=path.resolve(directory);this.sharedRoot=sharedRoot;this.matches=new Map();this.queue=Promise.resolve();
    this.status={localSaved:false,sharedSaved:false,sharedConfigured:false,lastSync:null,localError:'',sharedError:'',invalidFiles:0};
  }
  serial(fn){const job=this.queue.then(fn);this.queue=job.catch(()=>{});return job;}
  async scan(directory){
    let names;try{names=await fs.readdir(path.join(directory,'matches'));}catch(error){if(error.code==='ENOENT')return new Map();throw error;}
    const records=new Map();
    for(const name of names){
      if(!name.endsWith('.json'))continue;
      try{
        const value=validate(await readJson(path.join(directory,'matches',name),64*1024));
        if(value.id+'.json'!==name)throw new Error('Неверное имя результата.');
        const known=this.matches.get(value.id);
        if(known&&JSON.stringify(known)!==JSON.stringify(value)){records.set(value.id,value);records.conflict=true;throw new Error('Конфликт результатов.');}
        records.set(value.id,value);this.matches.set(value.id,value);
      }catch{this.status.invalidFiles++;}
    }
    return records;
  }
  async mirror(directory,records){
    for(const [id,value] of this.matches)if(!records.has(id))await atomicWrite(path.join(directory,'matches',id+'.json'),value);
    await atomicWrite(path.join(directory,'leaderboard.json'),{version:1,startRating:START_RATING,deltas:DELTAS,matches:[...this.matches.values()].filter(m=>m.entries.length>=2).length,players:standings(this.matches.values())});
  }
  async _sync(){
    this.status={...this.status,localSaved:false,sharedSaved:false,localError:'',sharedError:'',invalidFiles:0};
    let local=new Map(),shared=new Map(),sharedDirectory=null;
    try{local=await this.scan(this.directory);}catch(error){this.status.localError=error.message;}
    // Persist pending results locally before touching a potentially unavailable SMB share.
    try{await this.mirror(this.directory,local);this.status.localSaved=true;}catch(error){this.status.localError=error.message;}
    const beforeShared=this.matches.size,root=this.sharedRoot();this.status.sharedConfigured=!!root;
    if(root){
      try{
        const marker=await readJson(path.join(root,'network.json'),8192);
        if(marker.protocol!==1||typeof marker.folderId!=='string')throw new Error('Проверьте выбранную общую папку.');
        sharedDirectory=path.join(root,'leaderboard');shared=await this.scan(sharedDirectory);
      }catch(error){this.status.sharedError=error.message;}
    }
    if(this.matches.size!==beforeShared)try{await this.mirror(this.directory,local);this.status.localSaved=true;}catch(error){this.status.localSaved=false;this.status.localError=error.message;}
    if(local.conflict){this.status.localSaved=false;this.status.localError='Обнаружен конфликт итогов партии. Существующие результаты сохранены.';}
    if(sharedDirectory)try{
      await this.mirror(sharedDirectory,shared);
      if(shared.conflict)this.status.sharedError='Обнаружен конфликт итогов партии. Существующие результаты сохранены.';
      else{this.status.sharedSaved=true;this.status.lastSync=Date.now();}
    }catch(error){this.status.sharedError=error.message;}
    return this.snapshot();
  }
  sync(){return this.serial(()=>this._sync());}
  recordRoom(room){
    let result;try{result=resultOf(room);}catch(error){this.status.localError=error.message;return Promise.reject(error);}
    if(!result)return Promise.resolve();
    return this.serial(async()=>{
      const known=this.matches.get(result.id);
      if(known){if(JSON.stringify(known)!==JSON.stringify(result))throw new Error('Итог партии уже записан с другими данными.');return;}
      this.matches.set(result.id,result);return this._sync();
    });
  }
  snapshot(){return {startRating:START_RATING,deltas:DELTAS,matches:[...this.matches.values()].filter(m=>m.entries.length>=2).length,players:standings(this.matches.values()),status:{...this.status}};}
  async stop(){await this.queue;}
}
module.exports={Leaderboard,DELTAS,START_RATING,resultOf,standings,validate};
