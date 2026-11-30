'use strict';
const fs=require('node:fs').promises,path=require('node:path'),crypto=require('node:crypto');
const {atomicWrite,readJson,seal,open,fingerprint,wait}=require('./folder-runtime');
const PROTOCOL=1,VERSION='0.29.0',UUID=/^[a-f0-9-]{36}\.json$/i;
const tokenHash=token=>crypto.createHash('sha256').update(String(token)).digest('hex');
const cleanName=name=>{name=String(name||'').trim().replace(/[\x00-\x1f]/g,'').slice(0,20);if(!name)throw new Error('Введите имя игрока.');return name;};
const codeOf=code=>{code=String(code||'').trim().toUpperCase();if(!/^[A-F0-9]{5}$/.test(code))throw new Error('Введите пятизначный код комнаты.');return code;};
class SharedFolder {
  constructor(engine,profileStore,leaderboard=null){
    this.leaderboard=leaderboard;
    this.engine=engine;this.store=profileStore;this.identity=profileStore.profile;this.instance=crypto.randomUUID();
    this.owned=new Map();this.cache=new Map();this.battleCache=new Map();this.clocks=new Map();this.hostKeys=new Map();this.queue=Promise.resolve();this.running=false;this.pumping=false;this.lastRecover=0;this.lastCleanup=0;this.lastError='';
  }
  serial(fn){const result=this.queue.then(fn);this.queue=result.catch(()=>{});return result;}
  get hasActiveRooms(){return [...this.owned.values()].some(x=>!x.closed&&x.room.phase!=='finished'&&x.room.players.some(p=>!p.bot));}
  get info(){return {mode:this.identity.mode,folder:this.identity.folder||'',folderReady:!!this.root,folderId:this.folderId||'',folderError:this.lastError};}
  roomPath(code){if(!this.root)throw new Error('Сначала выберите общую папку.');return path.join(this.root,'rooms',codeOf(code));}
  async configure(folder){
    if(typeof folder!=='string'||!folder.trim())throw new Error('Выберите папку или введите её сетевой путь.');
    const chosen=await fs.realpath(folder.trim().replace(/^"|"$/g,''));if(!(await fs.stat(chosen)).isDirectory())throw new Error('Выберите папку, а не файл.');
    const root=path.join(chosen,'AmberTavern-network');await fs.mkdir(root,{recursive:true});
    const marker=path.join(root,'network.json');
    try{await fs.writeFile(marker,JSON.stringify({protocol:PROTOCOL,folderId:crypto.randomUUID()}),{flag:'wx'});}catch(error){if(error.code!=='EEXIST')throw error;}
    const network=await readJson(marker,8192);if(network.protocol!==PROTOCOL||typeof network.folderId!=='string')throw new Error('Эта папка использует другую версию обмена.');
    if(this.hasActiveRooms&&this.folderId&&this.folderId!==network.folderId)throw new Error('В этой папке ещё идёт ваша партия. Завершите её перед сменой папки.');
    const probe=path.join(root,'.access-'+crypto.randomUUID()+'.tmp');
    try{await atomicWrite(probe,{check:true});if(!(await readJson(probe)).check)throw new Error('Ошибка проверки папки.');}finally{await fs.unlink(probe).catch(()=>{});}
    await fs.mkdir(path.join(root,'rooms'),{recursive:true});
    if(this.folderId!==network.folderId){this.cache.clear();this.battleCache.clear();this.clocks.clear();this.hostKeys.clear();this.owned.clear();}
    this.root=root;this.folderId=network.folderId;this.identity.mode='folder';this.identity.folder=chosen;this.lastError='';await this.store.save();
    if(this.running)await this.serial(()=>this.recover());return this.info;
  }
  async useLan(){if(this.hasActiveRooms)throw new Error('В общей папке ещё идёт ваша партия. Сначала завершите её.');this.identity.mode='lan';await this.store.save();return this.info;}
  async start(){
    this.running=true;
    if(this.identity.mode==='folder'&&this.identity.folder){try{await this.configure(this.identity.folder);}catch(error){this.lastError='Папка недоступна: '+error.message;}}
    this.timer=setInterval(()=>this.pump().catch(error=>{this.lastError=error.message;}),200);this.timer.unref();
  }
  async heartbeat(record,online=true){
    const value={instance:this.instance,now:Date.now(),revision:record.room.revision,online};
    const signature=crypto.sign('sha256',Buffer.from(JSON.stringify(value)),this.identity.privateKey).toString('base64');
    await atomicWrite(path.join(record.directory,'presence.json'),{value,signature});record.beat=Date.now();
  }
  async meta(code){
    const value=await readJson(path.join(this.roomPath(code),'room.json'),32768).catch(error=>{if(error.code==='ENOENT')throw new Error('Комната не найдена в выбранной папке.');throw error;});
    if(value.protocol!==PROTOCOL||value.version!==VERSION)throw new Error('Установите одинаковую версию игры на всех компьютерах.');
    if(value.code!==codeOf(code)||value.closed)throw new Error('Эта комната уже закрыта.');
    crypto.createPublicKey(value.publicKey);
    const key=this.hostKeys.get(value.code);if(key&&key!==value.publicKey)throw new Error('Компьютер ведущего этой комнаты изменился. Войдите в новую комнату.');
    this.hostKeys.set(value.code,value.publicKey);return value;
  }
  async presence(code,meta){
    const packet=await readJson(path.join(this.roomPath(code),'presence.json'),8192);
    if(!crypto.verify('sha256',Buffer.from(JSON.stringify(packet.value)),meta.publicKey,Buffer.from(packet.signature,'base64')))throw new Error('Повреждён файл связи с ведущим.');
    const now=Date.now();let clock=this.clocks.get(code);
    if(!clock||clock.instance!==packet.value.instance)clock={hostNow:0,lastSeen:now,offset:packet.value.now-now,instance:packet.value.instance};
    if(clock.hostNow!==packet.value.now){const offset=packet.value.now-now;clock.offset=Math.abs(offset-clock.offset)>10000?offset:Math.max(clock.offset,offset);clock.hostNow=packet.value.now;clock.lastSeen=now;}
    this.clocks.set(code,clock);
    if(!packet.value.online||now-clock.lastSeen>12000)throw new Error('Ожидаем компьютер, создавший комнату. Его окно игры должно быть открыто.');
    return {now:now+clock.offset,revision:packet.value.revision};
  }
  async create(name,seconds,features=null,ratingId=null){return this.serial(async()=>{
    if(!this.root)throw new Error('Сначала выберите общую папку.');if(this.owned.size>=100)throw new Error('Слишком много комнат.');
    let code,directory;
    for(let attempt=0;attempt<20;attempt++){code=crypto.randomBytes(3).toString('hex').slice(0,5).toUpperCase();directory=this.roomPath(code);try{await fs.mkdir(directory);break;}catch(error){if(error.code!=='EEXIST')throw error;directory=null;}}
    if(!directory)throw new Error('Не удалось создать комнату.');
    const room=this.engine.room(code,seconds,Math.random,features),player=this.engine.addPlayer(room,cleanName(name),ratingId);
    const meta={protocol:PROTOCOL,version:VERSION,code,owner:this.identity.nodeId,publicKey:this.identity.publicKey,creator:player.name,createdAt:Date.now(),closed:false};
    const record={room,meta,directory,members:{[player.id]:this.identity.publicKey},processed:{},publishedBattles:new Set(),beat:0,closed:false};
    for(const sub of ['requests','responses','views','battles'])await fs.mkdir(path.join(directory,sub));
    await atomicWrite(path.join(directory,'room.json'),meta);this.owned.set(code,record);
    await this.commit(record);return {code,token:player.token,state:this.engine.view(room,player)};
  });}
  async recover(){
    if(!this.root)return;this.lastRecover=Date.now();
    for(const code of await fs.readdir(path.join(this.root,'rooms'))){
      if(!/^[A-F0-9]{5}$/.test(code)||this.owned.has(code))continue;
      const directory=this.roomPath(code);let meta;
      try{meta=await readJson(path.join(directory,'room.json'),32768);}catch{continue;}
      if(meta.closed||meta.owner!==this.identity.nodeId||meta.publicKey!==this.identity.publicKey||meta.version!==VERSION)continue;
      try{
        const beat=await readJson(path.join(directory,'presence.json'),8192).catch(()=>null);
        if(beat?.value.online&&beat.value.instance!==this.instance&&Date.now()-beat.value.now<6000)continue;
        const saved=open(await readJson(path.join(directory,'checkpoint.json')),this.identity,this.identity.publicKey),room=saved.room;room.rng=Math.random;this.engine.rehydrate?.(room);
        if(room.phase==='combat')this.engine.nextRecruit(room);
        else if(room.phase==='recruit')room.deadline=Date.now()+Math.max(1000,room.deadline-saved.savedAt);
        room.lastActive=Date.now();
        const record={room,meta,directory,members:saved.members||{},processed:saved.processed||{},publishedBattles:new Set(),beat:0,closed:false};
        this.owned.set(code,record);await this.commit(record);
      }catch(error){this.lastError='Не удалось восстановить комнату '+code+': '+error.message;}
    }
  }
  async checkpoint(record){
    const data=JSON.parse(JSON.stringify({room:record.room,members:record.members,processed:record.processed,savedAt:Date.now()},(key,value)=>key==='frames'?undefined:value));
    await atomicWrite(path.join(record.directory,'checkpoint.json'),seal(data,this.identity.publicKey,this.identity));
  }
  async writeViews(record){
    const {room}=record,battles=new Map(),files=new Map();
    for(const p of room.players){
      if(!record.members[p.id]||!p.combat?.frames?.length)continue;
      const frames=p.combat.frames;let battle=battles.get(frames);
      if(!battle){const hash=fingerprint(JSON.stringify(frames[0].teams.map(team=>team.map(u=>u.uid)))).slice(0,16);battle={frames,file:room.round+'-'+hash+'.json',keys:[]};battles.set(frames,battle);}
      battle.keys.push(record.members[p.id]);files.set(p.id,battle.file);
    }
    for(const battle of battles.values())if(!record.publishedBattles.has(battle.file)){
      await atomicWrite(path.join(record.directory,'battles',battle.file),seal({frames:battle.frames.map(({handIndex,...frame})=>frame)},battle.keys,this.identity));record.publishedBattles.add(battle.file);
    }
    for(const p of room.players){
      const publicKey=record.members[p.id];if(!publicKey)continue;
      const thin={...p,combat:p.combat?{...p.combat,frameHandIndices:p.combat.frames?.map(frame=>Array.isArray(frame.handIndex)?frame.handIndex[p.combat.side===1?1:0]:frame.handIndex),frames:undefined}:null},state=this.engine.view(room,thin);
      if(files.has(p.id))state.me.combat.sharedFile=files.get(p.id);
      const digest=tokenHash(p.token);await atomicWrite(path.join(record.directory,'views',digest+'.json'),seal({revision:room.revision,tokenHash:digest,state},publicKey,this.identity));
    }
  }
  async commit(record){
    record.room.revision++;record.room.lastActive=Date.now();record.meta.closed=record.closed;
    await this.checkpoint(record);await atomicWrite(path.join(record.directory,'room.json'),record.meta);
    await this.writeViews(record);await this.heartbeat(record,!record.closed);
    if(record.room.phase==='finished')await this.leaderboard?.recordRoom(record.room).catch(()=>{});
  }
  authenticate(record,data,publicKey){
    const player=record.room.players.find(p=>p.token===data.token);
    if(!player||record.members[player.id]!==publicKey)throw new Error('Место в комнате не найдено. Войдите заново.');return player;
  }
  perform(record,payload){
    const {room}=record,{data,publicKey,command}=payload;
    if(command==='join'){
      const player=this.engine.addPlayer(room,cleanName(data.name),data.playerId);record.members[player.id]=publicKey;return {code:room.code,token:player.token};
    }
    const player=this.authenticate(record,data,publicKey);
    if(command==='action'){
      if(typeof data.action!=='string')throw new Error('Не указано действие.');this.engine.action(room,player,data.action,data.args||{});this.engine.tick(room);return {ok:true};
    }
    if(command==='leave'){
      if(room.phase==='lobby'){room.players=room.players.filter(p=>p!==player);if(room.host===player.id)room.host=room.players[0]?.id||null;if(!room.players.length)record.closed=true;}
      else{player.bot=true;player.name=player.name.replace(/ · бот$/,'')+' · бот';if(room.phase==='recruit'&&player.health>0)this.engine.botTurn(room,player);}
      delete record.members[player.id];this.engine.tick(room);return {ok:true};
    }
    throw new Error('Нет такого действия.');
  }
  async processRequests(record){
    const requestDir=path.join(record.directory,'requests');
    const names=(await fs.readdir(requestDir)).filter(name=>UUID.test(name)).sort().slice(0,128);
    for(const file of names){
      let payload,envelope;
      try{envelope=await readJson(path.join(requestDir,file),128*1024);payload=open(envelope,this.identity);if(payload.requestId+'.json'!==file||payload.publicKey!==envelope.sender)throw new Error('Некорректная команда.');}catch{await fs.rename(path.join(requestDir,file),path.join(requestDir,file+'.invalid')).catch(()=>{});continue;}
      let response=record.processed[payload.requestId];
      if(!response){
        try{if(payload.expiresAt<Date.now())throw new Error('Ход не был доставлен вовремя. Повторите действие.');response={ok:true,result:this.perform(record,payload)};}catch(error){response={ok:false,error:error.message};}
        record.processed[payload.requestId]=response;await this.commit(record);
      }
      const result=structuredClone(response);
      if(result.ok&&payload.command==='join'){const p=record.room.players.find(p=>p.token===result.result.token);if(p)result.result.state=this.engine.view(record.room,p);}
      await atomicWrite(path.join(record.directory,'responses',file),seal({requestId:payload.requestId,...result},payload.publicKey,this.identity));
      await fs.unlink(path.join(requestDir,file)).catch(()=>{});
    }
  }
  async pump(){
    if(!this.running||this.identity.mode!=='folder'||!this.root||this.pumping)return;this.pumping=true;
    try{await this.serial(async()=>{
      if(Date.now()-this.lastRecover>2000)await this.recover();
      for(const record of this.owned.values()){
        if(record.closed)continue;await this.processRequests(record);
        if(this.engine.tick(record.room))await this.commit(record);
        if(Date.now()-record.beat>2000)await this.heartbeat(record);
      }
      if(Date.now()-this.lastCleanup>60000){this.lastCleanup=Date.now();for(const record of this.owned.values())for(const sub of ['responses','requests'])for(const file of await fs.readdir(path.join(record.directory,sub))){if(!UUID.test(file))continue;const target=path.join(record.directory,sub,file);const stat=await fs.stat(target).catch(()=>null);if(stat&&Date.now()-stat.mtimeMs>600000)await fs.unlink(target).catch(()=>{});}}
    });this.lastError='';}finally{this.pumping=false;}
  }
  async request(command,data){
    const code=codeOf(data.code),meta=await this.meta(code),presence=await this.presence(code,meta),requestId=crypto.randomUUID();
    const payload={requestId,command,data,publicKey:this.identity.publicKey,expiresAt:presence.now+16000};
    await atomicWrite(path.join(this.roomPath(code),'requests',requestId+'.json'),seal(payload,meta.publicKey,this.identity));
    const reply=path.join(this.roomPath(code),'responses',requestId+'.json'),until=Date.now()+20000;
    while(Date.now()<until){
      try{
        const result=open(await readJson(reply),this.identity,meta.publicKey);if(result.requestId!==requestId)throw new Error('Некорректный ответ.');
        await fs.unlink(reply).catch(()=>{});if(!result.ok)throw new Error(result.error);return result.result;
      }catch(error){if(error.code!=='ENOENT')throw error;}
      await wait(80);
    }
    throw new Error('Нет ответа из общей папки. Проверьте доступ к папке и окно создавшего комнату компьютера.');
  }
  async snapshot(data,force=false){
    const code=codeOf(data.code),meta=await this.meta(code),presence=await this.presence(code,meta),digest=tokenHash(data.token),file=path.join(this.roomPath(code),'views',digest+'.json');
    let stat;try{stat=await fs.stat(file);}catch(error){if(error.code==='ENOENT')throw new Error('Место в комнате не найдено. Войдите заново.');throw error;}
    let cached=this.cache.get(file);
    if(force||!cached||cached.stamp!==stat.mtimeMs||cached.size!==stat.size||Date.now()-cached.checked>2000){
      const value=open(await readJson(file),this.identity,meta.publicKey);if(value.tokenHash!==digest)throw new Error('Нет доступа к этому месту в комнате.');
      const combat=value.state.me.combat;
      if(combat?.sharedFile){
        if(!/^\d+-[a-f0-9]{16}\.json$/.test(combat.sharedFile))throw new Error('Некорректный файл боя.');
        const key=code+'/'+combat.sharedFile;let frames=this.battleCache.get(key);
        if(!frames){frames=open(await readJson(path.join(this.roomPath(code),'battles',combat.sharedFile)),this.identity,meta.publicKey).frames;this.battleCache.set(key,frames);if(this.battleCache.size>32)this.battleCache.delete(this.battleCache.keys().next().value);}
        combat.frames=frames.map((frame,index)=>({...frame,handIndex:combat.frameHandIndices?.[index]??frame.handIndex}));delete combat.sharedFile;delete combat.frameHandIndices;
      }
      cached={value,stamp:stat.mtimeMs,size:stat.size,checked:Date.now()};this.cache.set(file,cached);
    }
    return {revision:cached.value.revision,state:{...cached.value.state,serverNow:presence.now}};
  }
  async stop(){
    this.running=false;clearInterval(this.timer);
    await this.serial(async()=>{for(const record of this.owned.values()){await this.checkpoint(record).catch(()=>{});await this.heartbeat(record,false).catch(()=>{});}});
  }
}
module.exports={SharedFolder,VERSION,PROTOCOL};



