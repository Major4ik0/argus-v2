'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const engine = require('./engine');
const {SharedFolder}=require('./shared-folder');
const {loadProfile,chooseFolder}=require('./folder-runtime');
const VERSION=require('./package.json').version;
const {Leaderboard}=require('./leaderboard');
let folder,leaderboard,settingsBusy=false,stopping=false;
const ready=loadProfile().then(store=>{
  leaderboard=new Leaderboard(process.env.TAVERN_DATA_DIR||path.join(__dirname,'data','leaderboard'),{sharedRoot:()=>folder?.root||(store.profile.folder?path.join(store.profile.folder,'AmberTavern-network'):null)});
  folder=new SharedFolder(engine,store,leaderboard);return folder;
});
ready.catch(error=>console.error('Ошибка настроек игры: '+error.message));
const rooms = new Map();
const clients = new Set();
const publicDir = path.join(__dirname, 'public');
const port = Number(process.env.PORT || 3210);
const proxyKey = process.env.TAVERN_ARGUS_PROXY_KEY;
const social=proxyKey?require('./social').createSocial({rooms,connected:id=>[...clients].some(c=>!c.res.destroyed&&c.player?.ratingId===id&&!c.player.bot),file:path.join(process.env.TAVERN_DATA_DIR||path.join(__dirname,'data','leaderboard'),'social.json'),policy:()=>({join:true,seats:8})}):null;
const editor = proxyKey && process.env.TAVERN_EDITOR_DIR ? require('./editor').create(process.env.TAVERN_EDITOR_DIR) : null;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp'};
function respond(res,status,value) {res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
function credentials(data,req) {
  const room=rooms.get(String(data.code||'').toUpperCase());
  if(!room)throw new Error('Комната не найдена. Проверьте код или создайте новую.');
  const player=room.players.find(p=>p.token===data.token);
  if(!player||(proxyKey&&player.ratingId!==req.headers['x-argus-player']))throw new Error('Место в комнате не найдено. Войдите заново.');
  room.lastActive=Date.now();return {room,player};
}
function broadcast(room) {
  if(room.phase==='finished')leaderboard.recordRoom(room).catch(error=>console.error('Рейтинг: '+error.message));
  room.revision++;
  for(const c of clients)if(c.room===room&&!c.res.destroyed)c.res.write('data: '+JSON.stringify(engine.view(room,c.player))+'\n\n');
}
function lanAddresses() {
  return Object.values(os.networkInterfaces()).flat().filter(i=>i&&i.family==='IPv4'&&!i.internal).map(i=>'http://'+i.address+':'+port);
}
async function readBody(req,limit=8192) {
  const chunks=[];let length=0;
  for await(const chunk of req){length+=chunk.length;if(length>limit)throw new Error('Слишком большой запрос.');chunks.push(chunk);}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');}catch{throw new Error('Некорректный запрос.');}
}
function validName(name) {const value=String(name||'').trim().replace(/[\x00-\x1f]/g,'').slice(0,20);if(!value)throw new Error('Введите имя игрока.');return value;}
function localRequest(req){
  if(proxyKey)return false;
  const host=new URL('http://'+req.headers.host).hostname.toLowerCase();
  return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&['localhost','127.0.0.1','[::1]'].includes(host);
}
function endFolderSession(data){for(const c of [...clients])if(c.kind==='folder'&&c.data.code===data.code&&c.data.token===data.token){c.res.end();clients.delete(c);}}
function leaveRoom(room,player){
  if(room.phase==='lobby'){
    room.players=room.players.filter(p=>p.id!==player.id);
    if(room.host===player.id)room.host=room.players[0]?.id||null;
    if(!room.players.length)rooms.delete(room.code);
  }else{
    player.bot=true;player.name=player.name.replace(/ · бот$/,'')+' · бот';
    if(room.phase==='recruit'&&player.health>0)engine.botTurn(room,player);
  }
  for(const c of [...clients])if(c.player?.id===player.id){c.res.end();clients.delete(c);}
  if(rooms.has(room.code)){engine.tick(room);broadcast(room);}
}
async function changeSettings(data,browse=false){
  if(settingsBusy)throw new Error('Выбор папки уже выполняется.');if(clients.size)throw new Error('Сначала выйдите из комнаты, чтобы сменить способ подключения.');settingsBusy=true;
  try{
    if(data.mode==='lan')return await folder.useLan();
    const selected=browse?await chooseFolder(folder.info.folder):data.path;if(browse&&!selected)return {...folder.info,cancelled:true};
    if(clients.size)throw new Error('Сначала выйдите из комнаты, чтобы сменить папку.');return await folder.configure(selected);
  }finally{settingsBusy=false;}
}
const server=http.createServer(async(req,res)=>{
  try {
    if(proxyKey&&req.headers['x-tavern-proxy-key']!==proxyKey){respond(res,404,{error:'Not found'});return;}
    const url=new URL(req.url,'http://localhost');
    // Browser requests must come from the same origin. Native LAN clients may omit Origin.
    if(req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`){respond(res,403,{error:'Используйте адрес самой игры.'});return;}
    if(url.pathname.startsWith('/api/'))await ready;
    const local=localRequest(req),isFolder=folder?.info.mode==='folder';
    const managedPath=url.pathname.startsWith('/api/editor/')||['/editor.html','/editor.css'].includes(decodeURIComponent(url.pathname));
    if(managedPath&&(!editor||req.headers['x-tavern-manager']!=='1')){
      respond(res,404,{error:'Страница не найдена.'});return;
    }
    if(url.pathname==='/api/editor/catalog'&&req.method==='POST'){
      const request=await readBody(req, 1410000);
      if(request.save===true&&([...rooms.values()].some(room=>room.phase!=='finished')||isFolder)){
        respond(res,409,{error:'Дождитесь окончания матчей и закройте открытые комнаты перед сохранением.'});return;
      }
      respond(res,200,request.save===true?editor.save(request):editor.read(request.group));return;
    }
    if(url.pathname==='/game-config.js'&&req.method==='GET'){
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end('globalThis.TAVERN_GAME_OVERRIDES='+JSON.stringify(editor?.configuration()||{})+';');return;
    }
    if(url.pathname==='/api/info'){respond(res,200,{addresses:proxyKey?[]:lanAddresses(),version:VERSION,local,canBrowse:local&&process.platform==='win32',...(local?folder.info:{mode:isFolder?'folder':'lan',folderReady:false,folder:''})});return;}
    if(url.pathname.startsWith('/api/folder/')&&req.method==='POST'){
      if(!local){respond(res,403,{error:'Выбирайте папку через Start.cmd на своём компьютере.'});return;}
      if(!['/api/folder/configure','/api/folder/browse'].includes(url.pathname)){respond(res,404,{error:'Нет такого действия.'});return;}
      respond(res,200,await changeSettings(await readBody(req),url.pathname.endsWith('/browse')));return;
    }
    if(isFolder&&url.pathname.startsWith('/api/')&&!local){respond(res,403,{error:'В режиме общей папки каждый открывает Start.cmd на своём компьютере.'});return;}
    if(url.pathname==='/api/leaderboard'&&['GET','POST'].includes(req.method)){
      if(req.method==='POST')await readBody(req);
      respond(res,200,await leaderboard.sync());return;
    }
    if(url.pathname==='/api/events'&&req.method==='GET') {
      if(isFolder){
        const data=Object.fromEntries(url.searchParams),value=await folder.snapshot(data);
        res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('data: '+JSON.stringify(value.state)+'\n\n');
        const c={kind:'folder',data,res,revision:value.revision,offline:false,polling:false};clients.add(c);req.on('close',()=>clients.delete(c));return;
      }
      const {room,player}=credentials(Object.fromEntries(url.searchParams),req);
      res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache','Connection':'keep-alive','X-Accel-Buffering':'no'});
      res.write('data: '+JSON.stringify(engine.view(room,player))+'\n\n');
      const c={room,player,res};clients.add(c);req.on('close',()=>clients.delete(c));return;
    }
    if(url.pathname.startsWith('/api/')&&req.method==='POST') {
      const data=await readBody(req);
      if(proxyKey&&(!data.playerId||data.playerId!==req.headers['x-argus-player']))return respond(res,403,{error:'Профиль недоступен.'});
      if(url.pathname==='/api/social'){
        if(!social)return respond(res,404,{error:'Доступно через АРГУС.'});
        respond(res,200,social.handle(data.playerId,validName(data.name),data));return;
      }
      if(isFolder){
        if(url.pathname==='/api/create'){const seconds=[45,75,120].includes(Number(data.seconds))?Number(data.seconds):75;respond(res,200,await folder.create(validName(data.name),seconds,data.features,data.playerId));return;}
        if(url.pathname==='/api/join'){respond(res,200,await folder.request('join',{code:String(data.code||'').trim().toUpperCase(),name:validName(data.name),playerId:data.playerId}));return;}
        if(url.pathname==='/api/state'){respond(res,200,{state:(await folder.snapshot(data,true)).state});return;}
        if(url.pathname==='/api/action'){const result=await folder.request('action',data);respond(res,200,{...result,state:(await folder.snapshot(data,true)).state});return;}
        if(url.pathname==='/api/leave'){const result=await folder.request('leave',data);endFolderSession(data);respond(res,200,result);return;}
        respond(res,404,{error:'Нет такого действия.'});return;
      }
      if(url.pathname==='/api/create') {
        if(rooms.size>=100)throw new Error('Слишком много комнат. Перезапустите сервер.');
        const name=validName(data.name);const defaultSeconds=engine.rules.seconds;
        const seconds=[45,75,120,defaultSeconds].includes(Number(data.seconds))?Number(data.seconds):defaultSeconds;
        let code;do{code=crypto.randomBytes(3).toString('hex').slice(0,5).toUpperCase();}while(rooms.has(code));
        const room=engine.room(code,seconds,Math.random,data.features);const player=engine.addPlayer(room,name,data.playerId);rooms.set(code,room);
        respond(res,200,{code,token:player.token,state:engine.view(room,player)});return;
      }
      if(url.pathname==='/api/join') {
        const room=rooms.get(String(data.code||'').trim().toUpperCase());if(!room)throw new Error('Комната не найдена. Проверьте код.');
        const previous=data.switchFrom?credentials(data.switchFrom,req):null;
        if(previous?.room===room)throw Error('Вы уже в этой комнате.');
        const player=engine.addPlayer(room,validName(data.name),data.playerId);broadcast(room);
        if(previous)leaveRoom(previous.room,previous.player);
        respond(res,200,{code:room.code,token:player.token,state:engine.view(room,player)});return;
      }
      const {room,player}=credentials(data,req);
      if(url.pathname==='/api/state'){respond(res,200,{state:engine.view(room,player)});return;}
      if(url.pathname==='/api/action') {
        if(!data.action||typeof data.action!=='string')throw new Error('Не указано действие.');
        engine.action(room,player,data.action,data.args||{});engine.tick(room);broadcast(room);respond(res,200,{ok:true});return;
      }
      if(url.pathname==='/api/leave') {
        leaveRoom(room,player);respond(res,200,{ok:true});return;
      }
      respond(res,404,{error:'Нет такого действия.'});return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){respond(res,405,{error:'Метод не поддерживается.'});return;}
    const name=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).replace(/^\//,'');
    const customArt=editor?.artPath(name);
    const target=customArt||path.resolve(publicDir,name);
    if(['editor.html','editor.css'].includes(path.relative(publicDir,target).toLowerCase())&&
       (!editor||req.headers['x-tavern-manager']!=='1')){
      respond(res,404,{error:'Страница не найдена.'});return;
    }
    if((!customArt&&!target.startsWith(publicDir+path.sep))||!mime[path.extname(target)]){respond(res,404,{error:'Страница не найдена.'});return;}
    let stat;try{stat=await fs.promises.stat(target);}catch(error){if(error.code==='ENOENT'){respond(res,404,{error:'Файл не найден.'});return;}throw error;}
    if(!stat.isFile()){respond(res,404,{error:'Файл не найден.'});return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(target)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'"});
    if(req.method==='HEAD')res.end();else fs.createReadStream(target).pipe(res);
  } catch(error){if(!res.headersSent)respond(res,error.status||400,{error:error.message});else res.end();}
});
server.requestTimeout=15000;
let syncingRating=false;
setInterval(async()=>{
  if(stopping||!leaderboard||syncingRating)return;syncingRating=true;
  try{await leaderboard.sync();}catch(error){console.error('Рейтинг: '+error.message);}finally{syncingRating=false;}
},5000).unref();
setInterval(()=>{if(folder?.info.mode!=='lan'||stopping)return;for(const room of rooms.values()){try{if(engine.tick(room))broadcast(room);}catch(e){console.error('Ошибка комнаты '+room.code+': '+e.stack);}}},250).unref();
setInterval(()=>{
  if(stopping||!folder)return;
  for(const c of clients)if(c.kind==='folder'&&!c.polling&&!c.res.destroyed){
    c.polling=true;folder.snapshot(c.data).then(value=>{
      if(c.res.destroyed)return;
      if(c.offline){c.res.write('event: status\ndata: '+JSON.stringify({ok:true,label:'Общая папка подключена'})+'\n\n');c.offline=false;}
      if(c.revision!==value.revision){c.revision=value.revision;c.res.write('data: '+JSON.stringify(value.state)+'\n\n');}
    }).catch(error=>{if(!c.res.destroyed&&!c.offline){c.res.write('event: status\ndata: '+JSON.stringify({ok:false,label:error.message})+'\n\n');c.offline=true;}}).finally(()=>{c.polling=false;});
  }
},300).unref();
setInterval(()=>{for(const c of clients)if(!c.res.destroyed)c.res.write(': ping\n\n');for(const room of rooms.values())if(Date.now()-room.lastActive>6*60*60*1000){for(const c of [...clients])if(c.room===room){c.res.end();clients.delete(c);}rooms.delete(room.code);}},15000).unref();
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'Порт '+port+' уже занят. Закройте другое окно игры или задайте PORT.':error.message);process.exitCode=1;});
server.listen(port,proxyKey?'127.0.0.1':'0.0.0.0',async()=>{
  try{await ready;await folder.start();await leaderboard.sync();}catch(error){console.error(error.message);server.close();process.exitCode=1;return;}
  console.log('\n  ЯНТАРНАЯ ТАВЕРНА · версия '+VERSION+'\n');
  console.log('  Ваш браузер: http://localhost:'+port);
  console.log('  Адреса для друзей в той же сети:');lanAddresses().forEach(a=>console.log('  '+a));
  console.log('\n  Общую папку выберите внутри игры. Каждый участник запускает Start.cmd у себя.');
  console.log('  Не закрывайте это окно во время игры. Остановка: Ctrl+C.\n');
  if(process.env.TAVERN_OPEN_BROWSER==='1'&&process.platform==='win32') {
    require('node:child_process').execFile('cmd.exe',['/c','start','','http://localhost:'+port],{windowsHide:true},()=>{});
  }
});
async function shutdown(){if(stopping)return;stopping=true;for(const c of clients)c.res.end();await ready.catch(()=>{});await folder?.stop();await leaderboard?.sync();await leaderboard?.stop();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),1500).unref();}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
