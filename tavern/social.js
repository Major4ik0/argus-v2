'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id);

function createSocial({rooms,file,policy,connected=()=>false}){
  const online=new Map();
  let saved={friends:{},requests:{},messages:{}};
  if(file&&fs.existsSync(file))saved=JSON.parse(fs.readFileSync(file,'utf8'));
  function persist(next){
    if(file){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600});fs.renameSync(file+'.tmp',file);}
    saved=next;
  }
  const currentRoom=id=>[...rooms.values()].find(r=>r.phase!=='finished'&&r.players.some(p=>!p.bot&&p.ratingId===id));
  const live=id=>connected(id)||(online.has(id)&&Date.now()-online.get(id).seen<25000);
  function status(id){
    const r=currentRoom(id);
    if(!live(id))return 'offline';
    if(!r)return 'available';
    if(r.phase==='lobby')return 'waiting';
    return r.players.filter(p=>!p.bot).length>1?'multiplayer':'bots';
  }
  function describe(id){return {id,name:online.get(id)?.name||currentRoom(id)?.players.find(p=>p.ratingId===id)?.name||saved.friends[id]?.name||'Игрок',status:status(id)};}
  function view(id){
    const friends=saved.friends[id]?.ids||[];
    const requests=Object.entries(saved.requests).filter(([,ids])=>ids.includes(id)).map(([from])=>describe(from));
    const present=[...rooms.values()].flatMap(r=>r.players).filter(p=>!p.bot&&p.ratingId&&live(p.ratingId)).map(p=>p.ratingId);
    const players=[...new Set([...online.keys()].filter(live).concat(friends,present))].filter(key=>key!==id).map(key=>({...describe(key),friend:friends.includes(key),requested:(saved.requests[id]||[]).includes(key)}));
    const lobbies=[...rooms.values()].filter(r=>r.phase==='lobby').map(r=>({code:r.code,host:r.players.find(p=>p.id===r.host)?.name||'Игрок',players:r.players.length,seats:policy().seats,joinable:policy().join&&r.players.length<policy().seats}));
    return {me:id,players,lobbies,requests,messages:saved.messages[id]||[]};
  }
  function handle(id,name,data){
    if(!validId(id))throw Error('Профиль недоступен.');
    online.set(id,{name,seen:Date.now()});
    for(const [key,value] of online)if(Date.now()-value.seen>86400000)online.delete(key);
    if(data.action==='list')return view(id);
    const target=data.target;
    if(!validId(target)||target===id||(!live(target)&&!saved.friends[id]?.ids?.includes(target)&&!(saved.requests[target]||[]).includes(id)))throw Error('Игрок недоступен.');
    const next=structuredClone(saved);
    const friend=(key)=>next.friends[key]||=( {name:online.get(key)?.name||'Игрок',ids:[]} );
    friend(id).name=name;friend(target);
    const pending=key=>next.requests[key]||=[];
    function message(type,text,code){
      if((next.messages[id]||[]).filter(m=>m.from===id&&Date.now()-m.at<10000).length>=8)throw Error('Слишком много сообщений. Подождите.');
      const event={id:randomUUID(),type,from:id,to:target,name,text,code,at:Date.now()};
      for(const key of [id,target])next.messages[key]=[...(next.messages[key]||[]),event].slice(-100);
    }
    if(data.action==='friend'){
      if(!friend(id).ids.includes(target)&&!pending(id).includes(target)){
        pending(id).push(target);message('friend','Предложение дружбы');
      }
    }else if(data.action==='accept'){
      if(!pending(target).includes(id))throw Error('Запрос дружбы отсутствует.');
      next.requests[target]=pending(target).filter(key=>key!==id);
      next.requests[id]=pending(id).filter(key=>key!==target);
      if(!friend(id).ids.includes(target))friend(id).ids.push(target);
      if(!friend(target).ids.includes(id))friend(target).ids.push(id);
    }else if(data.action==='decline'){
      next.requests[target]=pending(target).filter(key=>key!==id);
    }else if(data.action==='remove'){
      friend(id).ids=friend(id).ids.filter(key=>key!==target);
      friend(target).ids=friend(target).ids.filter(key=>key!==id);
      next.requests[id]=pending(id).filter(key=>key!==target);
      next.requests[target]=pending(target).filter(key=>key!==id);
    }else if(data.action==='message'){
      const text=typeof data.text==='string'?data.text.trim():'';
      if(!text||text.length>500)throw Error('Введите сообщение до 500 символов.');
      message('chat',text);
    }else if(data.action==='invite'){
      const room=currentRoom(id);
      if(!room||room.phase!=='lobby'||!policy().join||room.players.length>=policy().seats)throw Error('Сначала создайте открытую комнату.');
      message('invite','Приглашение в комнату '+room.code,room.code);
    }else throw Error('Неизвестное действие.');
    persist(next);return view(id);
  }
  return {handle};
}
module.exports={createSocial};
