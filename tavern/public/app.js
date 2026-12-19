if (location.pathname.startsWith('/tavern/')) void import('/tavern/access-ui/access-watch.js').catch(() => {});
'use strict';
let hiddenFeatureDecision=null;
let combatStyle=loadCombatStyle();document.documentElement.dataset.combatStyle=combatStyle;
let ratingProfileId=loadRatingProfile();let leaderboardRequest=0;
const D=GAME_DATA;
const CardEffects=TAVERN_CARD_EFFECTS.create(D);
const SpellCards=TAVERN_SPELL_CARDS;
let networkInfo={mode:'lan',folder:'',folderReady:false,local:true,canBrowse:false,folderError:'',addresses:[]},networkChoice='folder',folderPathDraft=null;
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const HeroUI=TAVERN_HERO_UI.create({D,esc});
let state=null,session=null,stream=null,entryTab='create',selected=null,busy=false,modalKind=null,collectionTribe='all',collectionTier=0,frameIndex=-1,clockOffset=0,toastTimer=null,hideDiscovery=false,lastFocus=null,targetingPower=null,collectionMode='creatures',collectionAvailability='all';
let pendingPlay=null;let targetingSpell=null;const cardRefs=new Map();
let combatPlan=null,combatSceneKey='';
const CombatFX=TAVERN_COMBAT_VISUALS.create({paint:paintCombatFrame,card,formatNumber:displayStat,getStyle:()=>combatStyle});
let activeCardDrag=null,ignoreCardClickUntil=0,cardDragCandidate=null,cardDragGhost=null,cardDragScrollFrame=0,lastDragPoint=null;
let cardDropMarker=null;const playRequests=new Map();
let lastName='';try{lastName=localStorage.getItem('tavern-name')||'';session=JSON.parse(localStorage.getItem('tavern-session')||'null');}catch{}
const hero=id=>D.heroes.find(h=>h.id===id)||D.heroes[0];
const alive=()=>state.players.filter(p=>p.health>0);
function saveSession(value){session=value;try{if(value)localStorage.setItem('tavern-session',JSON.stringify(value));else localStorage.removeItem('tavern-session');}catch{}}
function toast(message){const box=$('#toast');box.textContent=message;box.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('visible'),4300);}
async function api(endpoint,data={}){
  const response=await fetch('api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();if(!response.ok)throw new Error(result.error||'Не удалось выполнить действие.');return result;
}
function connection(ok,label){$('#connection-dot').classList.toggle('offline',!ok);$('#connection-label').textContent=label;}
function acceptState(value){
  state=value;clockOffset=state.serverNow-Date.now();if(selected&&!state.me.board.some(u=>u.uid===selected))selected=null; if(targetingPower){const power=powerDef(targetingPower.key);if(!power?.canPower||state.me.gold<power.cost||state.phase!=='recruit'||state.me.ready||state.me.health<=0||state.me.timewarp?.active||power.heroId!==targetingPower.hero)targetingPower=null;}
  if(activeCardDrag&&!draggedCard())clearCardDrag();
  for(const uid of playRequests.keys())if(state.phase!=='recruit'||state.me.ready||!state.me.hand.some(u=>u.uid===uid))playRequests.delete(uid);
  if(state.me.hand.length<10)hideDiscovery=false;
  if(targetingSpell&&!state.me.hand.some(u=>u.uid===targetingSpell)||state.phase!=='recruit'||state.me.ready)targetingSpell=null;
  if(pendingPlay&&(state.phase!=='recruit'||state.me.ready||!state.me[pendingPlay.mode.startsWith('activate')?'board':'hand'].some(u=>u.uid===pendingPlay.uid)))pendingPlay=null;
  hideCardPreview();render();refreshSpellDescriptions();
}
function connect(){
  if(stream)stream.close();
  stream=new EventSource('api/events?'+new URLSearchParams(session));
  stream.onmessage=e=>{connection(true,(networkInfo.mode==='folder'?'Папка · ':'')+'В комнате '+session.code);try{acceptState(JSON.parse(e.data));}catch(error){console.error(error);toast('Ошибка отображения. Обновите страницу.');}};
  stream.addEventListener('status',event=>{try{const value=JSON.parse(event.data);connection(value.ok,value.ok?'Папка · В комнате '+session.code:value.label);}catch{}});
  stream.onerror=()=>connection(false,'Восстанавливаем связь…');
}
async function act(type,args={}){
  if(busy)return;
  busy=true;
  try{const result=await api('action',{...session,action:type,args});if(result.state)acceptState(result.state);return true;}catch(error){toast(error.message);return false;}finally{busy=false;}
}
function tribeTags(ids=Object.keys(D.tribes)){return ids.map(id=>D.tribes[id]).map(t=>`<span class="tribe-tag"><span>${t.icon}</span>${t.name}</span>`).join('');}
function heroArt(id,full=false,extra=''){const h=hero(id);if(!h.image)return '<span class="hero-art hero-art-symbol '+(full?'full-card ':'')+extra+'" aria-hidden="true">'+esc(h.icon||'✦')+'</span>';return `<img class="hero-art ${full?'full-card':''} ${extra}" src="${h[full?'cardImage':'image']}" alt="${esc(h.name)}" loading="lazy">`;}

function renderHome(){
  CombatFX.clear();combatSceneKey='';combatPlan=null;
  $('#app').innerHTML=`<section class="landing"><div class="intro"><div class="eyebrow">Ваш столик уже ждёт</div><h1>Восемь героев.<br><em>Одна таверна.</em></h1><p>Набирайте существ, собирайте тройки и находите свою стратегию. Каждый матч — пять случайных типов и личный выбор из четырёх героев. За этим столом останется только один.</p><div class="tribe-tags">${tribeTags()}</div><div class="tavern-art" aria-hidden="true"><div class="showcase-card"><span class="art-icon">🐺</span><strong>Вожак леса</strong><small>ЗВЕРЬ · УРОВЕНЬ II</small></div><div class="showcase-card"><span class="art-icon">🐉</span><strong>Древний чешуекрыл</strong><small>ДРАКОН · УРОВЕНЬ V</small></div><div class="showcase-card"><span class="art-icon">🤖</span><strong>Медный помощник</strong><small>МЕХАНИЗМ · УРОВЕНЬ I</small></div></div><p class="art-caption">${D.cards.length} существа · ${Object.keys(D.tribes).length} типов · ${D.neutralCards.length} нейтральных · ${D.heroes.length} герой</p></div><form class="entry-panel" id="entry-form">${connectionSummary()}<button type="button" class="secondary tutorial-entry" data-cmd="tutorial-open">Учебный ход</button><div class="tabs"><button type="button" class="tab ${entryTab==='create'?'active':''}" data-cmd="tab" data-tab="create">Создать комнату</button><button type="button" class="tab ${entryTab==='join'?'active':''}" data-cmd="tab" data-tab="join">Войти по коду</button></div><h2>${entryTab==='create'?'Вечер начинается здесь':'Присоединиться к друзьям'}</h2><p>${entryTab==='create'?'Пригласите друзей в вашу локальную сеть.<br>Остальные места займут постояльцы-боты.':(networkInfo.mode==='folder'?'У всех должна быть выбрана одна общая папка.<br>Введите код комнаты друга.':'Откройте адрес ведущего и введите код<br>его комнаты. До восьми игроков за столом.')}</p><label class="field"><span>Ваше имя</span><input id="player-name" ${location.pathname.startsWith("/tavern/")?"readonly":""} name="name" autocomplete="nickname" maxlength="20" placeholder="Как вас представить?" required value="${esc(lastName)}"></label>${entryTab==='join'?'<label class="field"><span>Код комнаты</span><input name="code" id="room-input" maxlength="5" minlength="5" autocomplete="off" placeholder="Например, A7F3C" required style="text-transform:uppercase;letter-spacing:3px"></label>':'<label class="field"><span>Время на сбор армии</span><select name="seconds"><option value="45">45 секунд · быстрый стол</option><option value="75" selected>75 секунд · обычный стол</option><option value="120">120 секунд · без спешки</option></select></label>'}${entryTab==='create'?'<fieldset class="feature-settings"><legend>Правила партии</legend><label><input type="radio" name="special-mode" value="anomalies" checked> Аномалия · 10 вариантов</label><label><input type="radio" name="special-mode" value="quests"> Квесты · с 4-го хода</label><small>Аномалии или квесты. Остальные режимы можно сочетать.</small><label><input type="checkbox" name="buddies"> Компаньоны · персональная кнопка</label><label><input type="checkbox" name="timewarp" checked> Хрономалии · 6-й и 9-й ходы</label><label><input type="checkbox" name="trinkets"> Аксессуары · 6-й и 9-й ходы</label></fieldset>':''}<button class="primary" type="submit" ${networkInfo.mode==='folder'&&!networkInfo.folderReady?'disabled':''}>${entryTab==='create'?'Открыть таверну':'Занять место'} <span aria-hidden="true">→</span></button><p class="hint">${entryTab==='create'?'Без регистрации. Только ваша компания.':'Ведущий должен держать игру запущенной.'}</p></form></section><div class="feature-strip"><span><b>◈</b> Автоматические бои</span><span><b>♜</b> Пять случайных типов в матче</span><span><b>✦</b> Золотые тройки</span><span><b>⌂</b> Игра по локальной сети</span></div>`;
  $('#entry-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;busy=true;const form=new FormData(event.currentTarget);const button=event.currentTarget.querySelector('button[type=submit]');button.disabled=true;button.textContent='Открываем дверь…';
    lastName=String(form.get('name')).trim();try{localStorage.setItem('tavern-name',lastName);}catch{}
    try{const result=await api(entryTab==='create'?'create':'join',{name:lastName,playerId:ratingProfileId,code:form.get('code'),seconds:Number(form.get('seconds')),features:{anomalies:form.get('special-mode')==='anomalies',quests:form.get('special-mode')==='quests',trinkets:form.has('trinkets'),buddies:form.has('buddies'),timewarp:form.has('timewarp')}});saveSession({code:result.code,token:result.token,scope:networkScope()});acceptState(result.state);connect();}catch(error){toast(error.message);button.disabled=false;button.textContent=entryTab==='create'?'Открыть таверну →':'Занять место →';}finally{busy=false;}
  });
}
function renderLobby(){
 const p=state.me,isHost=p.id===state.host,allChosen=state.players.every(x=>x.hero);
 $('#app').innerHTML=`<section class="room-wrap"><div class="room-heading"><div><div class="eyebrow">Личный выбор · 4 из ${D.heroes.length} героев</div><h1>Выберите одного из четырёх</h1><p>Ваша четвёрка зарезервирована. Соперникам выпадут другие герои.</p></div><div class="room-code"><div><small>КОД КОМНАТЫ</small><strong>${esc(state.code)}</strong></div><button class="text-button" data-cmd="copy-code">Копировать ⧉</button></div></div><div class="match-tribes"><div class="eyebrow">Типы существ в этом матче · 5 из ${Object.keys(D.tribes).length}</div><div class="tribe-tags">${tribeTags(state.activeTribes)}</div><p>Один набор для всех игроков на весь матч. Нейтральные существа доступны при любом наборе типов. Существа 7-го уровня выдаются особыми эффектами.</p></div>${lobbyFeatures()}<div class="lobby-grid"><div class="hero-grid">${state.heroOptions.map(h=>`<button class="hero-card ${p.hero===h.id?'chosen':''}" data-action="hero" data-hero="${h.id}" aria-pressed="${p.hero===h.id}">${heroArt(h.id,true)}<strong>${esc(h.name)}</strong><span class="hero-title">${esc(h.title)} · ${h.passive?'пассивная':h.cost+' 🪙'}</span><p>${h.text}</p>${h.adapted?'<span class="local-rule">Локальная сила</span>':''}</button>`).join('')}<div class="draft-note"><b>Никаких повторов</b><p>Сервер раздаёт до 32 разных героев: по четыре каждому из восьми участников. Выбранный герой и три оставшихся из вашей четвёрки недоступны соперникам.</p><p>В одиночной игре недоступны герои «Дуэтов». Герои, которым нужен определённый тип существ, появляются только при подходящем наборе типов.</p></div></div><aside class="lobby-aside"><div class="section-label"><span>ЗА СТОЛОМ</span><span>${state.players.length} / 8</span></div>${Array.from({length:8},(_,i)=>{const x=state.players[i];return x?`<div class="member"><span class="avatar">${x.hero?heroArt(x.hero):'?'}</span><span>${esc(x.name)}${x.id===p.id?' · вы':''}<small>${x.hero?hero(x.hero).name:'Выбирает героя…'}${x.id===state.host?' · ведущий':''}</small></span></div>`:`<div class="member empty-seat"><span class="avatar">○</span><span>Свободное место<small>Бот выберет из своей четвёрки</small></span></div>`;}).join('')}<button class="primary" data-action="start" ${isHost&&allChosen?'':'disabled'}>${!isHost?'Ожидаем ведущего…':allChosen?'Начать сражение →':'Ждём выбора героев…'}</button><p class="hint">${state.seconds} секунд на ход. Друзья должны войти до начала матча.</p><p class="hint">${state.ranked?"Рейтинговый матч":"Тренировка с ботами · без рейтинга"}</p><button class="text-button leave-button" data-cmd="leave">Покинуть комнату</button></aside></div></section>`;
}

function conciseRules(u){const short={95261:'Везде: +4/+2 за каждого вашего Вечного рыцаря, погибшего в этом матче.',130798:'Божественный щит. Везде: +4/+2 за каждый ваш сработавший предсмертный хрип.',122277:'Раз за ход: купив заклинание таверны, получите мурлока 1/1 с этим заклинанием в боевом кличе.',108922:'Начало боя: на свободное место призывает мурлока с наибольшей атакой из вашей руки.',98509:'В руке: после розыгрыша мурлока получает +6/+6.',133026:'Заклинание на мурлока: другим вашим мурлокам в руке и на поле +3/+3.',115610:'Месть (4): получите нежить. Хрип: призовите полученную нежить из руки до конца боя.',132929:'Выберите: по 3 самоцвета всей армии или Кровавый обстрел 3 раза.'};return short[u.ruleId]||u.text;}
function rulesText(u){
  if(u.creationParts?.length)return u.creationParts.map(part=>rulesText({...part,golden:u.golden,creationParts:undefined})).join(' ');
  if(u.ruleId===134706)return u.keywords?.includes('shield')?'Божественный щит. Осталось попаданий до разрушения: '+(u.shieldHits??(u.golden?4:3))+'.':'Божественный щит разрушен.';
  if(u.kind==='spell')return TAVERN_SPELL_VALUES.description(SpellCards.localize(u),state?.me);
  if(u.ruleText)return u.ruleText;
  if(u.golden&&u.goldenText)return u.goldenText;
  if(u.official){if(!u.golden)return conciseRules(u);const cases={59670:'Когда вы разыгрываете демона, наносит 1 урон вашему герою и получает +4/+4.',72062:'Удваивает и навсегда сохраняет свойства и усиления, полученные в бою.',119996:u.text,129749:u.text,110101:'Божественный щит. Предсмертный хрип: призывает микробота 2/2.',95263:'Перерождение. Предсмертный хрип: призывает золотого вечного рыцаря.',93321:'Боевой клич: выбранный демон поглощает существо таверны и получает его удвоенные характеристики.',132893:'Заклинание на механизм: дважды примагничивает к нему спутник 4/4.',99199:'Четыре обновления на каждом ходу расходуют здоровье вместо золота.'};const text=cases[u.ruleId]||conciseRules(u).replace(/\d+/g,n=>String(Number(n)*2));return u.activationCost!==null&&u.activationCost!==undefined?text.replace(/Активация \(\d+\)/,'Активация ('+u.activationCost+')'):text;}
  if(!u.golden)return u.text;
  const spawn={spawn1:[2,1,1],spawn2:[4,1,1],spawnBig:[2,6,6],spawnDemon:[4,3,3],spawnMech:[4,4,4]}[u.effect];
  if(spawn)return 'Предсмертный хрип: призовите '+spawn[0]+' существ '+spawn[1]+'/'+spawn[2]+'.';
  if(u.effect==='consume')return 'Боевой клич: поглотите 2 существа таверны и получите их характеристики.';
  if(u.effect==='consumeAll')return 'Боевой клич: поглотите 4 существа таверны и получите их характеристики.';
  if(u.effect==='endConsume')return 'В конце хода дважды поглотите существо таверны и дайте его характеристики случайному вашему демону.';
  if(u.effect==='discover'||!u.effect)return u.text;
  return u.text.replace(/\d+/g,n=>String(Number(n)*2));
}
function fitCardRules(){
  document.querySelectorAll('.card-description').forEach(el=>{
    const card=el.closest('.card');let size=Math.max(8,Math.min(19,(card.offsetWidth||card.getBoundingClientRect().width)*.063));
    el.style.fontSize=size+'px';
    while(el.scrollHeight>el.clientHeight+1&&size>7.5){size-=.5;el.style.fontSize=size+'px';}
  });
  document.querySelectorAll('.spell-live-title').forEach(el=>{const card=el.closest('.card');let size=Math.min(25,(card.offsetWidth||card.getBoundingClientRect().width)*.065);el.style.fontSize=size+'px';while((el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1)&&size>6){size-=.5;el.style.fontSize=size+'px';}});
}
function displayStat(n){if(n<1000)return String(n);for(const [limit,suffix] of [[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']])if(n>=limit)return (Math.round(n/limit*10)/10)+suffix;return String(n);}
const creatureTypeNames = {
  beast: 'Зверь', demon: 'Демон', dragon: 'Дракон', mech: 'Механизм',
  murloc: 'Мурлок', elemental: 'Элементаль', pirate: 'Пират', naga: 'Нага',
  quilboar: 'Свинобраз', undead: 'Нежить', aberration: 'Аберрация'
};
function creatureTypeLabel(u){
  const types = [...new Set([u.tribe, ...(u.tribes || [])])];
  if(types.includes('all'))return 'Все типы';
  return types.map(type=>creatureTypeNames[type]).filter(Boolean).join(' · ') || 'Нейтральное';
}
function card(u,zone='',index=0,extra=''){
  const spell=u.kind==='spell';if(spell)u=SpellCards.localize(u);const spellView=spell?SpellCards.presentation(u):null;cardRefs.set(u.uid||u.id,u);
  const text=rulesText(u),keys=(u.keywords||[]).map(k=>D.keywords[k]).filter(k=>!text?.toLowerCase().includes(k.toLowerCase()));
  const description=[text,...keys,u.discardGroups?.length?'Связанная карта: после розыгрыша части набора остальные карты будут сброшены.':'',u.unlockSpent?'Откроется после траты '+u.unlockSpent+' золота за матч.':u.lockedUntil>state?.round?'Доступно с раунда '+u.lockedUntil:''].filter(Boolean).join(' ');
  const typeLabel=spell?'':creatureTypeLabel(u);
  const portrait=spell?(D.spellArt[u.id]||spellView.art):(D.creatureArt[u.id]||u.portraitImage);
  const legacyImage=spell?'':(u.golden?u.goldenImage||u.image:u.image);
  const compactCombat=zone==='combat'&&!spell;
  const frameColors=spell?[]:[...new Set([u.tribe,...(u.tribes||[])])]
    .map(type=>D.tribes[type]?.color).filter(Boolean);
  const frameAccent=frameColors[0]||(spell?'#a78dcb':'#bba275');
  const portraitImage=portrait||legacyImage;
  const art=portraitImage
    ? '<span class="amber-art-window'+(portrait?'':' legacy-art-window')+'"><img src="'+esc(portraitImage)+'" alt="" loading="lazy" draggable="false"></span>'
    : '<span class="generated-card-art">'+esc(u.icon||'✦')+'</span>';
  const artwork=compactCombat&&portraitImage
    ? '<span class="combat-portrait-window'+(portrait?' original-portrait':'')+'"><img src="'+esc(portraitImage)+'" alt="" draggable="false"></span>'
    : '<span class="generated-card-shell">'+art+'<span class="generated-card-name">'+esc(u.name)+'</span></span>';
  const spellCategory=spell?'<span class="card-type">'+esc(spellView.category)+'</span>':'';
  const effects=spell?'':CardEffects.render(u)+(extra.includes('shield-broken')?'<span class="divine-shield-break" aria-hidden="true"></span>':'');
  return `<button type="button" class="card hs-card ${compactCombat?'':'amber-portrait-card'} ${u.tokenArt?'token-art-'+esc(u.tokenArt):''} ${spell?'spell-card spell-hs '+(spellView.showTier?'':'spell-no-tier ')+(spellView.currency?'spell-cost-'+spellView.currency:'spell-no-cost'):''} ${u.golden?'golden':''} ${u.keywords?.includes('taunt')?'taunt':''} ${u.keywords?.includes('shield')?'shield':''} ${selected===u.uid&&zone==='board'?'selected':''} ${powerTargetClass(u,zone)} ${extra}" style="--frame-left:${esc(frameAccent)};--frame-right:${esc(frameColors.at(-1)||frameAccent)}" data-zone="${zone}" data-uid="${esc(u.uid||u.id)}" data-slot="${index}" ${canDragCard(u,zone)?'data-card-draggable="true" draggable="false"':'draggable="false"'} aria-label="${esc(u.name+(spell?', заклинание, цена '+spellView.cost:', '+u.attack+' атаки, '+u.health+' здоровья')+'. '+description+(typeLabel?' '+typeLabel:''))}">${artwork}${spellCategory}<span class="hs-tier" aria-label="Уровень ${u.tier}">★<b>${u.tier}</b></span><span class="card-name sr-only">${esc(u.name)}</span><span class="card-description">${esc(description)}</span>${typeLabel?'<span class="card-type">'+esc(typeLabel)+'</span>':''}${spell?'<span class="spell-cost">'+spellView.cost+'</span>':'<span class="live-stat live-attack">'+displayStat(u.attack)+'</span><span class="live-stat live-health">'+displayStat(u.health)+'</span>'}${u.pendingRule?'<span class="pending-card">Вне пула · правила уточняются</span>':''}${u.unlockSpent?'<span class="dormant">⌛ '+u.unlockSpent+' 🪙</span>':u.lockedUntil>state?.round?'<span class="dormant">⌛ '+u.lockedUntil+'</span>':''}${spell&&zone==='shopSpell'?'<span class="purchase-label">Купить · '+(u.buyPrice??u.cost)+' 🪙</span>':''}${effects}</button>`;
}
function minionInfoHtml(u,compact=false){
  const info=TAVERN_MINION_INFO.describe(u,D);if(!info)return '';
  const rows=compact?info.rows.slice(0,8):info.rows;
  return '<section class="minion-info" aria-label="Усиления и свойства существа"><h3>Усиления и свойства</h3><div class="minion-info-total"><span>Сейчас</span><strong>'+info.attack+' / '+info.health+'</strong></div>'+rows.map(row=>'<div class="minion-info-row" data-info="'+row.key+'"><div><span>'+esc(row.label)+'</span>'+(row.note?'<small>'+esc(row.note)+'</small>':'')+'</div><strong>'+esc(row.value)+'</strong></div>').join('')+(!info.rows.length?'<p class="minion-info-empty">Накопленных усилений нет.</p>':'')+(compact&&info.rows.length>rows.length?'<p class="minion-info-note">Все эффекты — в подробной справке.</p>':'')+(info.attachments.length?'<div class="minion-info-list"><h4>Примагничено</h4>'+info.attachments.slice(0,compact?3:info.attachments.length).map(part=>'<div>'+part.count+' × '+esc(part.name)+(part.golden?' <b>золотой</b>':'')+'</div>').join('')+(compact&&info.attachments.length>3?'<small>И ещё '+(info.attachments.length-3)+' видов</small>':'')+'</div>':'')+(info.keywords.length?'<div class="minion-info-keywords">'+info.keywords.map(k=>'<span>'+esc(k.label)+'</span>').join('')+'</div>':'')+(info.gifts.length?'<div class="minion-info-list"><h4>Тёмные дары</h4>'+info.gifts.map(name=>'<div>'+esc(name)+'</div>').join('')+'</div>':'')+(info.combat?'<p class="minion-info-note">Текущее здоровье учитывает урон в бою.</p>':'')+'<p class="minion-info-note">Показаны наложенные бонусы. Удвоение и замена характеристик меняют итог.</p></section>';
}

function hideCardPreview(){document.querySelector('#card-preview')?.remove();}
function showCardPreview(button){
  const u=cardRefs.get(button.dataset.uid);if(!u||activeCardDrag||targetingPower||button.dataset.zone==='inspect'&&modalKind!=='opponent')return;hideCardPreview();
  const el=document.createElement('aside');el.id='card-preview';el.classList.toggle('with-minion-info',u.kind!=='spell');el.innerHTML='<div class="preview-card-column">'+card(u,'inspect')+'<div class="preview-hint">'+esc(u.name)+' · уровень '+u.tier+'</div></div>'+minionInfoHtml(u,true);document.body.appendChild(el);
  const box=button.getBoundingClientRect(),size=el.getBoundingClientRect();let left=box.right+12;if(left+size.width>window.innerWidth-8)left=box.left-size.width-12;el.style.left=Math.max(8,Math.min(window.innerWidth-size.width-8,left))+'px';el.style.top=Math.max(8,Math.min(window.innerHeight-size.height-8,box.top-70))+'px';fitCardRules();
}
function spellPurchaseInfo(u){const p=SpellCards.presentation(u);return '<p>'+(p.currency==='gold'?'Покупка: '+p.cost+' золота. ':p.currency==='chronum'?'Цена в сокровищнице: '+p.cost+' хронума. ':'')+'Применение из руки бесплатно.</p>';}
function inspectCard(button){const u=cardRefs.get(button.dataset.uid);if(!u)return;hideCardPreview();openModal('inspect',`<div class="modal-head"><h2>${esc(u.name)}</h2>${closeButton()}</div><div class="inspect-layout ${u.kind!=='spell'?'with-minion-info':''}"><div class="inspect-card">${card(u,'inspect')}</div>${minionInfoHtml(u)}</div><p>${esc(rulesText(u))} ${(u.keywords||[]).map(k=>D.keywords[k]).join(' · ')}</p>${u.kind==='spell'?spellPurchaseInfo(u):'<p>Атака '+u.attack+' · здоровье '+u.health+' · '+(D.tribes[u.tribe]?.name||(u.tribe==='neutral'?'Нейтральное':'Призыв'))+'</p>'}${u.pendingRule?'<p class="pending-note">'+esc(u.pendingRule)+' Карта временно исключена из таверны.</p>':''}`,true);}

function emptyCard(){return '<div class="card-empty" aria-hidden="true">✦</div>';}
function scoutingSummary(x){
 const info=x.scouting;if(!info)return 'Сведения появятся после начала партии';if(info.own)return 'Ваш стол · '+info.board.length+' существ';if(info.seen)return 'Последний стол · раунд '+info.round;
 const c=info.composition;if(!c.total)return 'На поле нет существ';return c.mixed?'Смешанные существа · '+c.total:(D.tribes[c.tribe]?.name||'Без типа')+' · '+c.count+' из '+c.total;
}
function standings(){
 const players=[...state.players].sort((a,b)=>(b.health>0)-(a.health>0)||(b.health+b.armor)-(a.health+a.armor)||(a.place||1)-(b.place||1)),next=state.nextOpponent;
 return `<aside class="standings"><div class="section-label"><span>ЗА СТОЛОМ</span><span>${alive().length} / 8</span></div>${next?'<div class="next-opponent"><small>СЛЕДУЮЩИЙ БОЙ</small><strong>'+esc(next.name)+'</strong><span>'+esc(hero(next.hero).name||'Герой')+'</span></div>':''}${players.map(x=>`<button type="button" data-cmd="inspect-opponent" data-player="${x.id}" class="opponent ${x.id===state.me.id?'me':''} ${x.health<=0?'dead':''} ${next?.id===x.id?'next-fight':''}" aria-label="${esc(x.name+'. '+scoutingSummary(x))}"><span class="avatar">${heroArt(x.hero)}</span><span class="name"><strong>${esc(x.name)}${x.id===state.me.id?' · вы':''}</strong><small>${x.bot?'Бот · ':''}Таверна ${x.tier}</small><small class="scouting-summary">${esc(scoutingSummary(x))}</small></span>${x.health>0?`<span class="opponent-vitals"><span class="steel-shield small" title="Броня поглощает урон первой">${x.armor}</span><span class="hp">♥ ${x.health}</span></span>`:`<span class="place">#${x.place}</span>`}${next?.id===x.id?'<span class="fight-mark" title="Ваш следующий соперник">⚔</span>':''}</button>`).join('')}<div class="side-notes"><p>Нажмите на игрока, чтобы посмотреть известный состав его армии.</p>${state.messages.slice(-2).map(m=>`<p>${esc(m)}</p>`).join('')}</div><button class="text-button leave-button" data-cmd="leave">Выйти из матча</button></aside>`;
}
function inspectOpponent(id){
 const x=state.players.find(x=>x.id===id);if(!x)return;const info=x.scouting,board=info?.board||[];
 openModal('opponent',`<div class="modal-head"><h2>${esc(x.name)}${state.nextOpponent?.id===id?' · следующий соперник':''}</h2>${closeButton()}</div><p>${esc(hero(x.hero).name||'Герой')} · Таверна ${x.tier} · ♥ ${x.health} · Броня ${x.armor}</p><p>${info?.seen?(info.own?'Ваш текущий стол.':'Состав на момент вашей последней встречи, раунд '+info.round+'. Последующие изменения скрыты.'):scoutingSummary(x)+'. Вы ещё не встречались в бою; карты противника пока скрыты.'}</p>${info?.seen?'<div class="scouted-army">'+board.map(u=>card(u,'inspect')).join('')+'</div>':''}`);
}
function roundBar(title){return `<div class="round-bar"><div><h1>${title}</h1><small>Раунд ${state.round} · ${alive().length} игроков · Комната ${esc(state.code)}</small></div><div class="timer"><span>◷</span><strong id="countdown">—</strong></div></div>${matchFeaturesBar()}<div class="in-game-tribes">${tribeTags(state.activeTribes)}<span class="tribe-tag neutral-always" title="Нейтральные существа доступны независимо от типов">✦ Нейтральные — всегда</span></div>`;}

function heroBar(){
 const p=state.me,h=hero(p.hero),locked=p.ready||p.health<=0||p.timewarp?.active;
 return HeroUI.render({p:{...p,powers:playerPowers()},h,state,locked,targetingPower,portrait:heroArt(h.id,true),modifiers:modifierSummary(p)});
}
function showHeroInfo(key){
 const p=state.me,h=hero(p.hero),list=key?playerPowers().filter(h=>h.key===key):playerPowers();
 openModal("hero-info",'<div class="modal-head"><h2>'+esc(key?list[0]?.title:h.name)+'</h2>'+closeButton()+'</div>'+HeroUI.details(p,h,list),true);
}
function positionHeroHint(wrapper){
 if(!wrapper)return;
 const tip=wrapper.querySelector(".hero-tooltip");if(!tip)return;
 const box=wrapper.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;
 let left=box.left-width-12,top=box.top;
 if(left<12){left=box.right+12;if(left+width>innerWidth-12){left=box.left;top=box.bottom+10;}}
 left=Math.max(12,Math.min(left,innerWidth-width-12));
 top=Math.max(12,Math.min(top,innerHeight-height-12));
 tip.style.setProperty("--hero-hint-left",left+"px");tip.style.setProperty("--hero-hint-top",top+"px");
}
function revealHeroHint(wrapper){if(!wrapper)return;wrapper.classList.remove("hint-suppressed");positionHeroHint(wrapper);}
function repositionHeroHint(){positionHeroHint(document.activeElement?.closest(".hero-hint")||document.querySelector(".hero-hint:hover"));}

function modifierSummary(p){
  const b=TAVERN_SPELL_VALUES.bonuses(p),pair=TAVERN_SPELL_VALUES.pair;
  return `<div class="hero-modifiers" role="group" aria-label="Усиления заклинаний и самоцветов"><div title="Дополнительные характеристики, которые дают усиливающие заклинания таверны"><span>✦ Заклинания</span><strong>${pair(b.spellAttack,b.spellHealth)}</strong></div><div title="Эффект одного кровавого самоцвета: базовые +1/+1 и ваши постоянные усиления"><span>◆ Самоцвет даёт</span><strong>${pair(b.gemAttack,b.gemHealth)}</strong></div></div>`;
}

function refreshSpellDescriptions(){
  document.querySelectorAll('.spell-card[data-uid]').forEach(button=>{
    const u=cardRefs.get(button.dataset.uid);if(!u)return;
    const text=rulesText(u);button.querySelector('.card-description').textContent=text;
    button.setAttribute('aria-label',u.name+', заклинание, цена '+(u.buyPrice??u.cost)+'. '+text);
  });
  fitCardRules();
}

function selectionBar(){
  const p=state.me,u=p.board.find(u=>u.uid===selected),locked=p.ready||p.health<=0;
  if(!u)return '<div class="selection-bar">Нажмите на своё существо, чтобы продать его или изменить порядок.</div>';
  const index=p.board.indexOf(u);
  return `<div class="selection-bar"><span>${esc(u.name)}</span><button class="tool" data-cmd="inspect-selected" data-uid="${u.uid}">Справка и усиления</button><button class="tool" data-action="move" data-to="${index-1}" ${locked||index===0?'disabled':''} aria-label="Переместить влево">←</button><button class="tool" data-action="move" data-to="${index+1}" ${locked||index===p.board.length-1?'disabled':''} aria-label="Переместить вправо">→</button><button class="tool danger" data-action="sell" ${locked?'disabled':''}>Продать <em>+${u.sellPrice??1} 🪙</em></button>${u.activationCost!==null&&u.activationCost!==undefined?`<button class="tool" data-cmd="activate" data-uid="${u.uid}" ${locked||u.activationRound===state.round||p.gold<u.activationCost||(u.requiresDiscard&&!p.hand.length)?'disabled':''}>Активация<em>${u.activationCost} 🪙</em></button>`:''}</div>`;
}
function renderHand(p,locked,options={}){
  const count=p.hand.length;
  const cards=p.hand.map((u,i)=>{const distance=i-(count-1)/2;return '<div class="hand-card-slot" style="--hand-angle:'+distance*2+'deg;--hand-rise:'+Math.abs(distance)*1.5+'px;--hand-order:'+(i+1)+'">'+card(u,options.combat?'combatHand':locked?'locked':'hand',i)+'</div>';}).join('');
  return '<div class="hand-dock'+(options.combat?' combat-hand-dock':'')+'"><div class="hand-panel'+(options.combat?'':' card-drop-zone')+'" id="hand-drop" '+(options.combat?'':'data-drop-zone="hand" data-drop-hint="Купить карту в руку"')+' role="region" aria-label="Ваша рука"><div class="row-heading"><span>Рука · '+count+' / 10</span><span class="right-note">'+(options.combat?'Во время боя · нажмите на карту для чтения':'Наведите для чтения · перетащите для розыгрыша')+'</span></div><div class="card-row '+(count?'hand-fan':'hand-empty')+'" style="--hand-count:'+Math.max(1,count)+'">'+(count?cards:'<div class="empty-hand">'+(options.combat?'В руке нет карт.':'Перетащите карту из таверны сюда, чтобы купить её.')+'</div>')+'</div></div></div>';
}
function renderRecruit(){
  const p=state.me,locked=p.ready||p.health<=0||p.timewarp?.active;
  $('#app').innerHTML=`<div class="game-layout recruit-layout">${standings()}<section class="arena">${roundBar('Соберите свою армию')}${p.health<=0?`<div class="dead-banner">Вы заняли <b>${p.place}-е место</b>. Остались за столом как зритель.<br>Игра продолжится автоматически — можно дождаться победителя.</div>`:''}${p.ready?'<div class="phase-banner">Вы готовы. Ждём остальных игроков — или конца таймера.</div>':''}${pendingPlay?'<div class="phase-banner spell-target-banner">'+(pendingPlay.mode==='activate-discard'?'Нажмите на карту в руке, которую нужно сбросить.':pendingPlay.mode==='magnetic'?'Выберите механизм для магнетизма.':['activate-shop','battlecry-shop'].includes(pendingPlay.mode)?'Выберите существо в таверне.':pendingPlay.mode==='activate'?'Выберите существо для активации.':'Выберите цель боевого клича на вашем поле.')+' <button class="text-button" data-cmd="cancel-play">Отмена</button></div>':''}${targetingSpell?'<div class="phase-banner spell-target-banner">Выберите цель заклинания на своём поле'+(cardRefs.get(targetingSpell)?.target==='friendly'?' или в таверне':'')+'. <button class="text-button" data-cmd="cancel-spell">Отмена</button></div>':''}${heroPowerPrompt()}<div class="shop-panel card-drop-zone" style="--shop-count:${Math.max(1,p.shop.length+p.shopSpells.length)}" id="shop-drop" data-drop-zone="shop" data-drop-hint="Продать существо"><div class="row-heading"><span>🍺 Таверна · уровень ${p.tier}</span><span class="right-note">${p.frozen?'❄ Заморожена на следующий раунд':'Покупка — '+p.buyCost+' золота'}</span></div><div class="card-row">${p.shop.map((u,i)=>u?card(u,locked?'locked':'shop',i):emptyCard()).join('')}${p.shopSpells.map((u,i)=>card(u,locked?'locked':'shopSpell',i)).join('')}</div><div class="shop-tools"><button class="tool upgrade" data-action="upgrade" ${locked||p.tier>=6||p.gold<p.upgrade?'disabled':''}>♜ ${p.tier===6?'Максимальный уровень':'Улучшить до '+(p.tier+1)}<em>${p.tier===6?'VI':p.upgrade+' 🪙'}</em></button><button class="tool" data-action="roll" ${locked||p.gold<p.rollCost?'disabled':''}>↻ Обновить<em>${p.rollHealthCost?p.rollHealthCost+' здоровья':p.rollCost+' 🪙'}</em></button><button class="tool ${p.frozen?'frozen':''}" data-action="freeze" ${locked?'disabled':''}>❄ ${p.frozen?'Разморозить':'Заморозить'}<em>0 🪙</em></button></div></div><div class="battlefield card-drop-zone" id="board-drop" data-drop-zone="board" data-drop-hint="Переместить на поле"><div class="row-heading"><span>Ваша армия · ${p.board.length} / 7</span><span class="right-note">Атаки слева направо · перетащите для перестановки</span></div><div class="card-row">${p.board.map((u,i)=>card(u,'board',i)).join('')}${Array.from({length:Math.max(0,7-p.board.length)},emptyCard).join('')}</div>${selectionBar()}</div>${renderHand(p,locked)}${p.discoveries.length?'<button class="secondary" data-cmd="discover-open" style="margin-top:14px">Открыть раскопку ✦</button>':''}</section>${heroBar()}</div>`;
  if(p.timewarp?.active){renderTimewarp();}else if(modalKind==='timewarp'){modalKind=null;$('#modal-root').innerHTML='';}
  if(!p.timewarp?.active&&p.discoveries.length&&!hideDiscovery)renderDiscovery();else if(modalKind==='discover')closeModal();
  updateTimer();
}
function renderCombat(){
  const p=state.me,result=p.combat;
  const key=state.code+':'+state.round+':'+p.id;
  if(result&&combatSceneKey===key&&$('#my-combat')){animateCombat();updateTimer();return;}
  CombatFX.clear();combatSceneKey=key;combatPlan=result?TAVERN_COMBAT_PLAYBACK.timeline(result.frames,result):null;
  if(!result){$('#app').innerHTML=`<div class="game-layout combat-layout">${standings()}<section class="arena">${roundBar('За соседними столами идёт бой')}<div class="dead-banner">Вы заняли ${p.place}-е место. Ждём следующего раунда.</div>${renderHand(p,true,{combat:true})}</section></div>`;updateTimer();return;}
  $('#app').innerHTML=`<div class="game-layout combat-layout">${standings()}<section class="arena">${roundBar('Время сражения')}<div class="combat-toolbar"><span>${result.round&&result.round!==state.round?'Ваш последний бой · раунд '+result.round:'Эффекты боя'}</span>${combatStyleControls()}</div><div id="combat-deity-info">${deityPanel(result.frames[0]?.deities?.[result.side]||state.me.deity)}</div><div class="combat-zone">${combatHero(result,1-result.side)}<div class="card-row" id="enemy-combat"></div><div class="combat-divider">⚔</div><div class="card-row" id="my-combat"></div>${combatHero(result,result.side)}<div class="combat-log" id="combat-log" role="status"></div><div class="combat-progress"><div id="combat-progress"></div></div></div><p class="hint" style="text-align:center">Боевые усиления исчезнут после боя. Состав вашей армии сохранится.</p><div id="combat-hand">${renderHand({...p,hand:result.handHistory?.[result.frames[0]?.handIndex]||p.hand||[]},true,{combat:true})}</div></section></div>`;

  frameIndex=-1;animateCombat();updateTimer();
  if(modalKind==='discover')closeModal();
}
function paintCombatHand(frame){
  const host=$('#combat-hand');if(!host)return;const p=state.me,hand=p.combat?.handHistory?.[frame?.handIndex]||p.hand||[],key=JSON.stringify(hand);if(host.dataset.handKey===key)return;const old=new Set([...host.querySelectorAll('[data-zone="combatHand"]')].map(el=>el.dataset.uid));host.innerHTML=renderHand({...p,hand},true,{combat:true});host.dataset.handKey=key;for(const slot of host.querySelectorAll('.hand-card-slot'))if(!old.has(slot.querySelector('[data-uid]').dataset.uid))slot.classList.add('hand-card-arrived');
}
function paintCombatFrame(frame,previous){
  paintCombatHand(frame);
  const result=state.me.combat;
  if($('#combat-deity-info')&&frame.deities?.[result.side])$('#combat-deity-info').innerHTML=deityPanel(frame.deities[result.side]);
  const shields=new Set(previous?.teams.flat().filter(u=>u.keywords?.includes('shield')).map(u=>u.uid)||[]);
  const decorated=u=>shields.has(u.uid)&&!u.keywords?.includes('shield')?'shield-broken':'';
  $('#my-combat').innerHTML=frame.teams[result.side].map((u,i)=>card(u,'combat',i,decorated(u))).join('')||'<div class="hint">Ваша армия пала</div>';
  $('#enemy-combat').innerHTML=frame.teams[1-result.side].map((u,i)=>card(u,'combat',i,decorated(u))).join('')||'<div class="hint">Армия соперника пала</div>';
  fitCardRules();
}
function animateCombat(){
  if(!state||state.phase!=='combat'||!state.me.combat||!$('#my-combat'))return;
  const result=state.me.combat;
  if(!combatPlan||!result.frames.length)return;
  const elapsed=result.round&&result.round!==state.round?combatPlan.duration:Math.max(0,Date.now()+clockOffset-state.combatStarted);
  if(elapsed>=combatPlan.heroStart){
    if(frameIndex===result.frames.length)return;frameIndex=result.frames.length;hideCardPreview();paintCombatFrame(result.frames.at(-1));
    CombatFX.finish(result,{offset:elapsed-combatPlan.heroStart,onImpact:()=>{paintCombatVitals(result,true);paintCombatHand({handIndex:result.finalHandIndex});}});
    const outcome=TAVERN_COMBAT_PLAYBACK.outcome(result);$('#combat-log').textContent=(outcome.kind==='draw'?'Ничья':outcome.kind==='victory'?'Вы победили в этом бою':'Противник выиграл этот бой')+(outcome.canStrike?' · Урон '+outcome.damage+': броня −'+outcome.absorbed+', здоровье −'+outcome.healthDamage:'');$('#combat-progress').style.width='100%';return;
  }
  const index=TAVERN_COMBAT_PLAYBACK.indexAt(combatPlan,elapsed);
  if(index===frameIndex)return;const previous=result.frames[index-1];frameIndex=index;const frame=result.frames[index];
  hideCardPreview();CombatFX.play(previous,frame,{offset:Math.max(0,elapsed-combatPlan.steps[index].start),duration:combatPlan.steps[index].duration});
  $('#combat-log').textContent=frame.text;$('#combat-progress').style.width=((index+1)/(result.frames.length+1)*100)+'%';fitCardRules();
}
function renderFinished(){
  const winner=state.players.find(p=>p.id===state.winner),players=[...state.players].sort((a,b)=>(a.place||1)-(b.place||1));
  $('#app').innerHTML=`<section class="finished"><div class="eyebrow">Стол закрыт · ${state.round} раундов</div><div class="winner-icon">${winner?hero(winner.hero).icon:'✦'}</div><h1>${winner?esc(winner.name)+' побеждает':'Ничья за последним столом'}</h1><p>${winner?hero(winner.hero).name+' · чемпион янтарной таверны':'Все герои пали в одном раунде.'}</p><div class="finish-list">${players.map(p=>`<div class="finish-row"><span class="rank">${p.place||'—'}.</span><span class="avatar">${heroArt(p.hero)}</span><span class="name">${esc(p.name)}${p.id===state.me.id?' · вы':''}</span><small>${p.bot?'Бот':hero(p.hero).name}</small></div>`).join('')}</div><p class="rating-finish-note">${state.ranked?'Ваш результат: <b>'+ratingDelta(state.me.place)+'</b> к рейтингу. Итоги учитываются после завершения всей партии.':'Тренировочный матч с ботами · без рейтинга.'}</p><button class="secondary" data-cmd="leaderboard">🏆 Открыть рейтинг компании</button><button class="primary" data-cmd="new-match">Ещё один вечер в таверне →</button></section>`;
  if(modalKind==='discover')closeModal();
}
function render(){if(state?.phase!=='combat'){CombatFX.clear();combatSceneKey='';combatPlan=null;}if(!state)renderHome();else if(state.phase==='lobby')renderLobby();else if(state.phase==='recruit')renderRecruit();else if(state.phase==='combat')renderCombat();else renderFinished();if(state?.phase==='recruit'&&!state.me.timewarp?.active&&!state.me.discoveries.length&&state.me.decisions?.length&&hiddenFeatureDecision!==state.me.decisions[0].options[0]?.uid&&(!modalKind||modalKind==='feature'))renderFeatureChoice();if(modalKind==='feature'&&!state?.me.decisions?.length)closeModal();fitCardRules();}
function updateTimer(){if(!state||!$('#countdown'))return;const seconds=Math.max(0,Math.ceil((state.deadline-Date.now()-clockOffset)/1000));$('#countdown').textContent=seconds+' сек';$('#countdown').parentElement.classList.toggle('urgent',seconds<=10&&state.phase==='recruit');}
function openModal(kind,content,narrow=false){
  if(!modalKind)lastFocus=document.activeElement;
  modalKind=kind;$('#modal-root').innerHTML=`<div class="modal-overlay"><section class="modal ${kind==='leaderboard'?'rating-modal ':''}${narrow?'narrow':''}" role="dialog" aria-modal="true" aria-label="${{leaderboard:'Рейтинг таверны',help:'Как играть',tutorial:'Учебный ход',network:'Подключение друзей',collection:'Альманах существ',discover:'Раскопка',leave:'Выход из комнаты'}[kind]||'Окно'}">${content}</section></div>`;
  $('#modal-root').querySelector('button')?.focus({preventScroll:true});fitCardRules();
}
function closeButton(){return '<button class="close" data-cmd="close-modal" aria-label="Закрыть">×</button>';}
function closeModal(){if(modalKind==='timewarp'&&state?.me.timewarp?.active){toast('Завершите покупки кнопкой «Вернуться в таверну».');return;}if(modalKind==='feature')hiddenFeatureDecision=state?.me.decisions?.[0]?.options?.[0]?.uid;if(modalKind==='discover'&&state?.me.discoveries.length&&state.me.hand.length<10){toast('Выберите одну из карт, чтобы продолжить.');return;}modalKind=null;$('#modal-root').innerHTML='';lastFocus?.focus({preventScroll:true});}
function renderDiscovery(){
  const choices=state.me.discoveries[0];if(!choices)return;
  const full=state.me.hand.length>=10&&!['shop','transform','crew','magnetic-part'].includes(state.me.discoveryModes[0]?.zone);
  openModal('discover',`<div class="modal-head"><h2>✦ Выберите карту</h2>${full?'<button class="close" data-cmd="hide-discover" aria-label="Закрыть и освободить руку">×</button>':''}</div><p>${full?'Рука заполнена. Закройте это окно и разыграйте карту, затем вернитесь к раскопке.':state.me.discoveryModes[0]?.zone==='thorim'?'Торим сохранит ваш выбор. Вы получите это существо после 60 потраченных золотых.':state.me.discoveryModes[0]?.zone==='shop'?'Выберите карту, которая заменит предложение таверны.':state.me.discoveryModes[0]?.zone==='magnetic-part'?'Выберите деталь для магнетизма.':'Выберите одну карту — она попадёт в вашу руку.'}</p><div class="discovery-options">${choices.map(u=>card(u,full?'locked':'discover')).join('')}</div><p class="hint">Осталось раскопок: ${state.me.discoveries.length}. По окончании таймера выбор будет сделан автоматически.</p>`,true);
}
function catalogUnavailable(card, activeTribes){
  if(card.pendingRule||card.season15Rotated)return true;
  if(!activeTribes)return false;
  const types=card.kind==='spell'?[card.requiresTribe,...(card.tribes||[])]:card.tribes||[card.tribe];
  return types.some(type=>type&&type!=='neutral'&&type!=='all'&&!activeTribes.includes(type));
}
function filterCatalogAvailability(cards){
  if(collectionAvailability==='all')return cards;
  const activeTribes=state?.activeTribes;
  return cards.filter(card=>catalogUnavailable(card,activeTribes)===(collectionAvailability==='unused'));
}
function catalogAvailabilityButtons(){
  const tabs=[['all','Все карты'],['active',state?'Используются в этом матче':'В текущей ротации'],
    ['unused',state?'Не используются в этом матче':'Вне текущей ротации']];
  return '<div class="catalog-filters">'+tabs.map(([value,label])=>
    '<button data-cmd="catalog-availability" data-availability="'+value+'" aria-pressed="'+(collectionAvailability===value)+
    '" class="'+(collectionAvailability===value?'active':'')+'">'+label+'</button>').join('')+'</div>';
}
function catalogCards(cards){
  return cards.length?cards.map(u=>card(u,'catalog')).join(''):'<p class="hint">По этим фильтрам карт нет.</p>';
}
function renderCollection(){
 if(['buddies','timewarp'].includes(collectionMode)){const list=collectionMode==='buddies'?D.season.minions.filter(c=>c.buddy):filterCatalogAvailability(D.season.timewarps);openModal('collection',`<div class="modal-head"><h2>${collectionMode==='buddies'?'Компаньоны':'Хрономалии'} · ${list.length}</h2>${closeButton()}</div>${seasonCatalogTabs()}${collectionMode==='timewarp'?catalogAvailabilityButtons():''}<p>Карты этих режимов выдаются отдельно от обычной таверны. Пометка «Локальное правило» описывает адаптации этой версии.</p><div class="catalog-grid">${catalogCards(list)}</div>`);return;}

 const list=filterCatalogAvailability(D.cards).filter(c=>(collectionTribe==='all'||c.tribe===collectionTribe||(c.tribes||[c.tribe]).includes(collectionTribe))&&(!collectionTier||c.tier===collectionTier));
 if(collectionMode==='spells'){const spells=filterCatalogAvailability(D.spells);openModal('collection',`<div class="modal-head"><h2>Заклинания таверны · ${spells.length}</h2>${closeButton()}</div><div class="catalog-filters"><button data-cmd="catalog-mode" data-mode="creatures">Существа · ${D.cards.length}</button><button data-cmd="catalog-mode" data-mode="heroes">Герои · ${D.heroes.length}</button><button class="active" data-cmd="catalog-mode" data-mode="spells">Заклинания · ${D.spells.length}</button>${seasonCatalogButtons()}</div>${catalogAvailabilityButtons()}<p>Одно заклинание в каждом обычном обновлении. Цена покупки указана на карте. Применение из руки бесплатно; выбранная цель должна быть вашим существом или предложением таверны, как указано в описании.</p><div class="catalog-grid">${catalogCards(spells)}</div>`);return;}
 const heroMode=collectionMode==='heroes';
 openModal('collection',`<div class="modal-head"><div class="eyebrow">АЛЬМАНАХ · ${heroMode?D.heroes.length+' ГЕРОЙ':list.length+' СУЩЕСТВ'}</div>${closeButton()}</div><p class="hint">Каталог карт «Янтарной таверны». Существа 7-го уровня доступны через Торима; таверна — до 6-го.</p><p class="hint"><a href="https://hearthstone.blizzard.com/ru-ru/battlegrounds" target="_blank" rel="noopener noreferrer">Официальный каталог Blizzard ↗</a> · <a href="https://hearthstone.blizzard.com/en-us/news/24316976/" target="_blank" rel="noopener noreferrer">Изменения 15-го сезона (37.2) ↗</a></p><h2 style="margin-bottom:20px">${heroMode?'Полный пул героев':'Найдите свою синергию'}</h2><div class="catalog-filters"><button data-cmd="catalog-mode" data-mode="creatures" class="${!heroMode?'active':''}">Существа · ${D.cards.length}</button><button data-cmd="catalog-mode" data-mode="heroes" class="${heroMode?'active':''}">Герои · ${D.heroes.length}</button><button data-cmd="catalog-mode" data-mode="spells">Заклинания · ${D.spells.length}</button>${seasonCatalogButtons()}</div>${heroMode?`<p>Каждый игрок получает личную случайную четвёрку. В этом альманахе можно изучить весь пул, но выбирать в комнате можно только из выданных героев.</p><div class="hero-catalog">${D.heroes.map(h=>`<article>${heroArt(h.id,true)}<h3>${esc(h.name)}</h3><strong>${esc(h.title)}</strong><p>${h.text}</p>${h.adapted?'<span class="local-rule">Локальная сила</span>':''}${h.source?'<a href="'+esc(h.source)+'" target="_blank" rel="noopener">Карточка Blizzard ↗</a>':''}</article>`).join('')}</div>`:`<div class="catalog-filters"><button data-cmd="filter-tribe" data-tribe="all" class="${collectionTribe==='all'?'active':''}">Все типы</button>${Object.entries({...D.tribes,neutral:D.neutral}).map(([id,t])=>`<button data-cmd="filter-tribe" data-tribe="${id}" class="${collectionTribe===id?'active':''}">${t.icon} ${t.name}</button>`).join('')}</div>${catalogAvailabilityButtons()}<div class="catalog-filters"><button data-cmd="filter-tier" data-tier="0" class="${!collectionTier?'active':''}">Все уровни</button>${[1,2,3,4,5,6,7].map(t=>`<button data-cmd="filter-tier" data-tier="${t}" class="${collectionTier===t?'active':''}">Уровень ${t}</button>`).join('')}</div><div class="catalog-grid">${catalogCards(list)}</div><p class="hint">Обычная таверна и раскопки: пять выбранных типов и нейтральные существа уровней 1–6. Существа 7-го уровня доступны через Торима.</p>`}`);
}

const tutorialSteps=[
  {title:'Купите существо', description:'Вы начинаете с 3 золотых. Купите существо в таверне, чтобы переместить его в руку.', gold:3, zone:'Таверна', action:'Купить за 3 золота'},
  {title:'Выставьте существо', description:'В матче можно нажать на карту в руке или перетащить её на поле.', gold:0, zone:'Рука', action:'Разыграть существо'},
  {title:'Начните бой', description:'Существа атакуют автоматически. В одиночной игре кнопка «Готов к бою» начинает бой. В сетевой игре бой начинается по таймеру.', gold:0, zone:'Ваше поле', action:'Готов к бою'},
  {title:'Начните следующий раунд', description:'После боя армия возвращается на поле. С новым золотом можно покупать карты, обновлять или улучшать таверну. Три одинаковых обычных существа собираются в одну золотую карту.', gold:4, zone:'Ваше поле', action:'Завершить обучение'}
];
let tutorialStep=0;
function showTutorial(){
  const step=tutorialSteps[tutorialStep];
  const sample=D.cards.find(c=>c.id==='amber_alley_mouser');
  const portrait=sample&&(D.creatureArt[sample.id]||sample.image);
  openModal('tutorial',
    '<div class="modal-head"><h2>Учебный ход</h2>'+closeButton()+'</div>'+
    '<p class="tutorial-progress">Шаг '+(tutorialStep+1)+' из '+tutorialSteps.length+' · Золото: '+step.gold+'</p>'+
    '<h3>'+step.title+'</h3><p>'+step.description+'</p>'+
    '<div class="tutorial-stage"><span class="tutorial-zone">'+step.zone+'</span>'+
    (portrait?'<img src="'+esc(portrait)+'" alt="">':'')+
    '<strong>'+esc(sample?.name||'Учебное существо')+'</strong>'+
    '<span>'+(sample?sample.attack+' атака · '+sample.health+' здоровья':'')+'</span></div>'+
    '<div class="tutorial-actions"><button class="primary" data-cmd="tutorial-next">'+step.action+'</button>'+
    (tutorialStep?'<button class="secondary" data-cmd="tutorial-back">Назад</button>':'')+
    '<button class="text-button" data-cmd="close-modal">Выйти из обучения</button></div>',true);
  $('#modal-root [data-cmd="tutorial-next"]')?.focus({preventScroll:true});
}

function showHelp(){openModal('help',`<div class="modal-head"><h2>Первый вечер в таверне</h2>${closeButton()}</div><button class="primary" data-cmd="tutorial-open">Пройти учебный ход</button><p>Из полного пула 121 героя сервер выдаёт каждому четыре разных варианта. Четвёрки не пересекаются. В комнате заранее выбираются пять случайных типов из 11, одинаковых для всех игроков и неизменных до конца матча. Цель — остаться последним из восьми героев. Матч чередует сбор армии и автоматические бои.</p><h3>1. Подготовьте армию</h3><ul><li>Существо стоит <b>3 золота</b>. Перетащите его из таверны в руку для покупки, затем из руки на поле для розыгрыша. Можно также покупать и разыгрывать нажатием.</li><li>На поле помещается <b>7 существ</b>, в руке — <b>10 карт</b>. Перетащите существо с поля в таверну для продажи за <b>1 золото</b> или выберите его и нажмите «Продать».</li><li>Обновление стоит <b>1 золото</b>. Заморозка бесплатна и сохраняет оставшиеся предложения до следующего раунда.</li><li>Улучшайте таверну до уровня 6. Цена улучшения уменьшается на 1 каждый новый раунд.</li><li>Золото за раунд: 3, 4, 5… до 10. Неиспользованное золото сгорает.</li></ul><h3>2. Собирайте тройки и синергии</h3><p>Три одинаковых обычных существа в руке и на поле автоматически превращаются в золотую карту в руке. Она сохраняет суммарные усиления. Разыграйте её, чтобы получить в руку бесплатное заклинание «Награда за триплет». Примените заклинание для раскопки существа на уровень выше таверны (максимум 6). Уровень награды фиксируется при получении заклинания.</p><p>Все игроки покупают из общего конечного запаса. Проданные и поглощённые карты возвращаются в запас. У каждого типа свои усиления; полный список — в альманахе.</p><h3>3. Вступите в бой</h3><p>В сетевой партии бой начинается по таймеру. При одном живом игроке-человеке доступна кнопка «Готов к бою». Атаки идут по очереди, слева направо. Цель случайная, но провокацию атакуют первой. Перетаскивайте ваших существ для изменения порядка или используйте стрелки. После боя победивший герой наносит отдельный удар: сначала уменьшается броня, затем здоровье. Оформление эффектов выбирается кнопкой «Эффекты» или прямо над полем боя.</p><p>Божественный щит блокирует одно попадание. Перерождение возвращает существо с 1 здоровьем без перерождения. Токсичность уничтожает первое существо, которому нанесён урон в этом бою. Неистовство ветра даёт две атаки. Характеристики, полученные в бою, не сохраняются.</p><p>Урон герою: уровень таверны победителя + уровни его выживших существ. До 10-го раунда максимум 15 урона. Сначала расходуется броня, затем здоровье. С 25-го раунда все получают возрастающий урон усталости — стол не останется открытым навечно.</p><h3>Значки существ</h3>${CardEffects.legend()}<p>Сияющая оболочка обозначает действующий божественный щит. После первого полученного урона она разбивается. Череп с костями — предсмертный хрип, рог — боевой раж, молния — эффект конца хода. Зелёная капля с черепом — активная токсичность, бирюзовые круговые стрелки — перерождение. Эти значки исчезают после расходования эффекта в бою. Значки под картой учитывают полученные эффекты магнетизма.</p><h3>Аберрации</h3><p>Один из 11 типов. Сброс карт усиливает армию и выбранное в начале партии божество. После четырёх смертей союзных аберраций за бой оно пробуждается: К’Тун распределяет характеристики, И’Шарадж возвращает погибших. Для активации со сбросом нажмите «Активация», затем карту в руке. Связанные карты отмечены: после розыгрыша указанного количества остальные сбрасываются автоматически.</p><h3>Способности с целью</h3><p>Нажмите на способность героя, затем на подсвеченное существо на своём поле или в таверне — как указано в описании. Золото тратится только при успешном применении. Повторное нажатие на способность или Escape отменяет выбор цели.</p><h3>Свои правила</h3><p>Это локальная версия с 121 героем из каталога Blizzard и ${D.cards.length} существами из официального каталога. Доступны 11 типов и ${D.neutralCards.length} нейтральных существа. Нейтральные участвуют в каждом матче независимо от пяти выбранных типов. Часть сил адаптирована и отмечена на карточках как «Локальная сила». Добавлены заклинания таверны, кровавые самоцветы и чародейство. При каждом обычном обновлении появляется одно заклинание вашего уровня или ниже; заморозка сохраняет его. Купите его за указанную цену и примените из руки бесплатно. Заклинание не занимает место в армии. Перетаскивайте заклинание из руки на подходящее существо. Заклинание без цели можно бросить на своё поле. Магнитную карту кладите на левую половину механизма или непосредственно слева от него — она примагнитится. Справа карта выходит отдельным существом в выбранном месте. Активация доступна по кнопке выбранного существа раз в раунд. Чародейство дает временные заклинания. Реализованы эффекты ${D.cards.length} существ, включая сейфы, наживку, туши и хроматических драконов. Числовые шаги отдельных усилений задаются в RULE_SETTINGS.json. Перед началом ведущий выбирает аномалии или квесты. Аксессуары включаются отдельно: малый на 6-м ходу, большой на 9-м. Рейтинг компании хранит результаты завершённых партий рядом с игрой и в выбранной общей папке. Дуэты пока отсутствуют. Золотые нейтральные карты используют собственные описания эффектов; призванные жетоны не образуют тройки.</p>`,true);}
function networkScope(){return networkInfo.mode==='folder'?'folder:'+networkInfo.folderId:'lan';}
async function refreshNetworkInfo(){
  try{const response=await fetch('api/info');if(!response.ok)throw new Error('Не удалось получить настройки подключения.');const value=await response.json();networkInfo={...networkInfo,...value,upgradeRequired:value.version!==D.version};}
  catch(error){networkInfo.folderError=error.message;}
  if(!session)connection(true,networkInfo.mode==='folder'?'Общая папка':'Локальная сеть');
}
function connectionSummary(){
  return '<div class="connection-summary"><div><small>Сервер АРГУСа</small><strong>Создайте комнату или войдите по коду</strong></div></div>';
}
async function showNetwork(){
  await refreshNetworkInfo();
  const locked=!!session||!networkInfo.local||networkInfo.upgradeRequired;
  const notice=session?'Папку и способ подключения можно менять после выхода из комнаты.':!networkInfo.local?'Чтобы выбрать папку, откройте Start.cmd на своём компьютере.':networkInfo.upgradeRequired?'Перезапустите Start.cmd после обновления игры.':'';
  const folderTab=networkChoice==='folder';
  const content=folderTab?`<p>Каждый запускает <b>Start.cmd у себя</b> и выбирает одну и ту же общую папку. Создайте комнату и передайте друзьям её код. Компьютер, создавший комнату, рассчитывает матч; его окно игры должно оставаться открытым.</p><div class="folder-config"><label class="field"><span>Путь к общей папке</span><input id="shared-folder-path" value="${esc(folderPathDraft??networkInfo.folder)}" placeholder="&#92;&#92;Сервер&#92;Игры" autocomplete="off" ${locked?'disabled':''}></label><div class="folder-actions"><button class="primary" data-cmd="folder-browse" ${locked||!networkInfo.canBrowse?'disabled':''}>Выбрать папку…</button><button class="secondary" data-cmd="folder-set" ${locked?'disabled':''}>Использовать папку</button></div><p id="folder-status" class="folder-status ${networkInfo.folderError?'error':''}" role="status">${esc(networkInfo.folderReady?'Папка подключена: '+networkInfo.folder:networkInfo.folderError||'Выберите папку кнопкой или вставьте её сетевой путь.')}</p></div><p class="hint">У всех участников нужен доступ к этой папке на чтение и запись. Внутри неё игра создаёт свою папку AmberTavern-network. Адрес компьютера ведущего вводить не требуется.</p>`:
    `<p>Ведущий запускает <b>Start.cmd</b>, а друзья открывают его сетевой адрес в браузере и вводят код комнаты.</p>${networkInfo.mode!=='lan'?`<button class="primary" data-cmd="network-lan" ${locked?'disabled':''}>Включить подключение по адресу</button>`:'<p class="folder-status">Подключение по адресу включено.</p>'}${networkInfo.addresses?.length?networkInfo.addresses.map(a=>`<div class="link-box"><code>${esc(a)}</code><button class="text-button" data-cmd="copy-address" data-address="${esc(a)}">Копировать ⧉</button></div>`).join(''):'<p>Подключите компьютер ведущего к общей локальной сети.</p>'}<p class="hint">Все участники должны быть в одной сети. localhost открывает игру только на вашем компьютере.</p>`;
  openModal('network',`<div class="modal-head"><h2>Подключение друзей</h2>${closeButton()}</div><div class="connection-tabs"><button class="${folderTab?'active':''}" data-cmd="network-tab" data-mode="folder" aria-pressed="${folderTab}">Через общую папку</button><button class="${!folderTab?'active':''}" data-cmd="network-tab" data-mode="lan" aria-pressed="${!folderTab}">По сетевому адресу</button></div>${notice?'<p class="folder-status error">'+esc(notice)+'</p>':''}${content}`,true);
}
async function setConnection(command){
  if(busy)return;if(session){toast('Сначала выйдите из комнаты.');return;}
  folderPathDraft=$('#shared-folder-path')?.value??folderPathDraft;
  busy=true;let message='',error=false;
  $('#modal-root').querySelectorAll('button,input').forEach(el=>el.disabled=true);
  const status=$('#folder-status');if(status)status.textContent=command==='folder-browse'?'Выберите папку в открывшемся окне Windows…':'Проверяем папку и подключение…';
  try{
    const result=await api(command==='folder-browse'?'folder/browse':'folder/configure',command==='network-lan'?{mode:'lan'}:{path:folderPathDraft});
    if(result.cancelled)message='Выбор папки отменён.';
    else{
      networkInfo={...networkInfo,...result};networkChoice=result.mode;folderPathDraft=result.folder;
      stream?.close();stream=null;saveSession(null);state=null;selected=null;pendingPlay=null;targetingSpell=null;playRequests.clear();renderHome();
      message=result.mode==='folder'?'Общая папка подключена. Теперь создайте комнату или войдите по коду друга.':'Подключение по сетевому адресу включено.';
    }
  }catch(problem){message=problem.message;error=true;}
  finally{busy=false;await showNetwork();const target=$('#folder-status');if(target){target.textContent=message;target.classList.toggle('error',error);}else if(message)toast(message);}
}

async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Скопировано');}catch{const box=document.createElement('textarea');box.value=text;box.style.position='fixed';box.style.opacity='0';document.body.appendChild(box);box.select();const ok=document.execCommand('copy');box.remove();toast(ok?'Скопировано':'Выделите и скопируйте адрес вручную: '+text);}}
function askLeave(){openModal('leave',`<div class="modal-head"><h2>Покинуть ${state.phase==='lobby'?'комнату':'матч'}?</h2>${closeButton()}</div><p>${state.phase==='lobby'?'Ваше место освободится. Если вы ведущий, управление перейдёт следующему игроку.':'Вашим героем будет управлять бот до конца матча.'}</p><button class="primary" data-cmd="confirm-leave">Покинуть</button> <button class="secondary" data-cmd="close-modal">Остаться</button>`,true);}
async function leave(){
  if(busy)return;busy=true;
  try{await api('leave',session);}catch(error){toast(error.message);}finally{stream?.close();stream=null;saveSession(null);state=null;selected=null;targetingPower=null;modalKind=null;$('#modal-root').innerHTML='';connection(true,networkInfo.mode==='folder'?'Общая папка':'Локальная сеть');busy=false;render();}
}
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button||button.disabled)return;
  if(button.matches('.hs-card')&&performance.now()<ignoreCardClickUntil)return;
  const command=button.dataset.cmd;
  if(command==='tutorial-open'){tutorialStep=0;showTutorial();return;}
  if(command==='tutorial-back'&&modalKind==='tutorial'){tutorialStep=Math.max(0,tutorialStep-1);showTutorial();return;}
  if(command==='tutorial-next'&&modalKind==='tutorial'){
    if(tutorialStep<tutorialSteps.length-1){tutorialStep++;showTutorial();}
    else{closeModal();toast('Учебный ход завершён');}
    return;
  }
  if(command==='hero-info'||command==='power-info'){showHeroInfo(command==='power-info'?button.dataset.power:undefined);return;}
  if(command==='deity-info'){showDeityInfo();return;}
  if(command==='combat-style'){setCombatStyle(button.dataset.combatStyleOption);return;}
  if(command==='leaderboard'){showLeaderboard();return;}
  if(command==='rating-network'){closeModal();showNetwork();return;}
  if(command==='toggle-feature'){await act('matchSettings',{features:featureSelection(button.dataset.feature)});return;}
  if(command==='timewarp-buy'){await act('buyTimewarp',{uid:button.dataset.uid});return;}
  if(command==='timewarp-close'){await act('closeTimewarp');return;}
  if(command==='open-feature'){hiddenFeatureDecision=null;renderFeatureChoice();return;}
  if(command==='feature-choice'){await act('chooseFeature',{uid:button.dataset.uid});return;}
  if(command==='feature-skip'){await act('chooseFeature',{skip:true});return;}
  if(command==='match-info'){showMatchInfo();return;}
  if(command==='all-opponents'){openModal('players','<div class="modal-head"><h2>Игроки и разведка</h2>'+closeButton()+'</div><div class="player-scout-list">'+state.players.map(x=>'<button class="secondary" data-cmd="inspect-opponent" data-player="'+x.id+'">'+esc(x.name)+' · '+esc(scoutingSummary(x))+'</button>').join('')+'</div>');return;}
  if(command==='inspect-opponent'){inspectOpponent(button.dataset.player);return;}
  if(command==='choose-folder'){networkChoice='folder';await showNetwork();return;}
  if(command==='network-tab'){networkChoice=button.dataset.mode;await showNetwork();return;}
  if(['folder-browse','folder-set','network-lan'].includes(command)){await setConnection(command);return;}
  if(command==='inspect-selected'){inspectCard(button);return;}
  if(command==='catalog-mode'){collectionMode=button.dataset.mode;renderCollection();}
  if(command==='catalog-availability'){collectionAvailability=button.dataset.availability;renderCollection();}
  if(command==='cancel-play'){if(pendingPlay)playRequests.delete(pendingPlay.uid);pendingPlay=null;renderRecruit();}
  if(command==='play-choice'){const u=state.me.hand.find(u=>u.uid===button.dataset.uid);modalKind=null;$('#modal-root').innerHTML='';await requestPlay(u,{choice:button.dataset.choice});return;}
  if(command==='play-self'){modalKind=null;$('#modal-root').innerHTML='';await act('play',{...playRequests.get(button.dataset.uid),uid:button.dataset.uid,target:button.dataset.uid});return;}
  if(command==='play-target'){modalKind=null;$('#modal-root').innerHTML='';pendingPlay={...playRequests.get(button.dataset.uid),uid:button.dataset.uid,mode:'battlecry'};renderRecruit();return;}
  if(command==='play-normal'){const u=state.me.hand.find(u=>u.uid===button.dataset.uid);modalKind=null;$('#modal-root').innerHTML='';await act('play',{...playRequests.get(u.uid),uid:u.uid,magnetize:false});return;}
  if(command==='play-magnetic'){modalKind=null;$('#modal-root').innerHTML='';pendingPlay={...playRequests.get(button.dataset.uid),uid:button.dataset.uid,mode:'magnetic'};renderRecruit();return;}
  if(command==='activate'){const u=state.me.board.find(u=>u.uid===button.dataset.uid);if(u.requiresDiscard){targetingPower=null;targetingSpell=null;pendingPlay={uid:u.uid,mode:'activate-discard'};renderRecruit();return;}if(u.activationTarget||[132957,132794,132915,133438].includes(u.ruleId)){pendingPlay={uid:u.uid,mode:u.ruleId===132794?'activate-shop':'activate'};renderRecruit();}else await act('activate',{uid:u.uid});return;}
  if(command==='cancel-spell'){targetingSpell=null;renderRecruit();}
  if(command==='cancel-target'){targetingPower=null;renderRecruit();return;}
  if(command==='power-choice'){const choice=button.dataset.choice;modalKind=null;$('#modal-root').innerHTML='';await act('power',{uid:selected,choice,powerId:button.dataset.power});}
  if(command==='tab'){lastName=$('#player-name').value;entryTab=button.dataset.tab;renderHome();}
  if(command==='copy-code')copyText(state.code);
  if(command==='copy-address')copyText(button.dataset.address);
  if(command==='close-modal')closeModal();
  if(command==='hide-discover'){hideDiscovery=true;modalKind=null;$('#modal-root').innerHTML='';}
  if(command==='discover-open'){hideDiscovery=false;renderDiscovery();}
  if(command==='filter-tribe'){collectionTribe=button.dataset.tribe;renderCollection();}
  if(command==='filter-tier'){collectionTier=Number(button.dataset.tier);renderCollection();}
  if(command==='leave')askLeave();
  if(command==='confirm-leave')await leave();
  if(command==='new-match')await leave();
  if(button.dataset.action){
    const type=button.dataset.action;
    if(type==='power'&&powerDef(button.dataset.power)?.target){
      if(busy)return;const h=powerDef(button.dataset.power);if(pendingPlay)playRequests.delete(pendingPlay.uid);pendingPlay=null;targetingSpell=null;selected=null;
      targetingPower=targetingPower?.key===h.key?null:{key:h.key,hero:h.heroId,zone:h.target};renderRecruit();return;
    }
    if(false&&type==='power'&&powerDef(button.dataset.power)?.choices){const labels={fire:'Огонь · удвоить атаку слева',water:'Вода · +3 здоровья армии',earth:'Земля · +5 здоровья и провокация слева',shield:'Божественный щит',reborn:'Возрождение',strength:'+3/+3 армии'};openModal('power-choice',`<div class="modal-head"><h2>Выберите вариант</h2>${closeButton()}</div>${powerDef(button.dataset.power).choices.map(id=>`<button class="secondary" data-cmd="power-choice" data-power="${button.dataset.power}" data-choice="${id}" style="display:block;width:100%;margin:12px 0">${labels[id]}</button>`).join('')}`,true);return;}
    await act(type,{powerId:button.dataset.power,uid:selected,to:Number(button.dataset.to),hero:button.dataset.hero});
  }
  const zone=button.dataset.zone;
  if(targetingPower&&['board','shop','shopSpell','hand'].includes(zone)){const u=state.me[zone==='shopSpell'?'shopSpells':zone].find(u=>u?.uid===button.dataset.uid),reason=heroTargetReason(u,zone);if(reason){toast(reason);return;}const h=powerDef(targetingPower.key);if(h.targetCount===2&&!targetingPower.first){targetingPower.first=u.uid;renderRecruit();return;}if(await act('power',{powerId:targetingPower.key,uid:targetingPower.first||u.uid,second:targetingPower.first?u.uid:undefined})){targetingPower=null;if(state?.phase==='recruit')renderRecruit();}return;}
  if(pendingPlay?.mode==='activate-discard'&&zone==='hand'){const pending=pendingPlay;if(await act('activate',{uid:pending.uid,discard:button.dataset.uid})){pendingPlay=null;if(state?.phase==='recruit')renderRecruit();}return;}
  if(pendingPlay?.mode==='activate-discard'&&['board','shop','shopSpell'].includes(zone)){toast('Выберите карту в руке для сброса или отмените активацию.');return;}
  if(pendingPlay&&(['activate-shop','battlecry-shop'].includes(pendingPlay.mode)?zone==='shop':zone==='board')){const pending=pendingPlay,u=state.me.hand.find(t=>t.uid===pending.uid),targets=[...new Set([...(pending.targets||[]),button.dataset.uid])];if(pending.mode==='battlecry'&&u?.golden&&u.goldenTargetCount){const legal=state.me.board.filter(t=>!t.golden&&t.tier<=(u.ruleId===97539?6:4)&&(u.ruleId!==119986||hasCardTribe(t,'pirate')));if(!legal.some(t=>t.uid===button.dataset.uid)){toast('Выберите обычное существо подходящего типа и уровня.');return;}if(targets.length<Math.min(u.goldenTargetCount,legal.length)){pendingPlay={...pending,targets};toast('Выберите второе существо.');renderRecruit();return;}}if(await act(pending.mode.startsWith('activate')?'activate':'play',{...playRequests.get(pending.uid),uid:pending.uid,target:targets[0],targets,choice:pending.choice,position:pending.position,magnetize:pending.mode==='magnetic'})){pendingPlay=null;renderRecruit();}return;}
  if(targetingSpell&&['board','shop'].includes(zone)){const spell=targetingSpell,s=state.me.hand.find(t=>t.uid===spell),u=state.me[zone].find(t=>t?.uid===button.dataset.uid);if(!spellAcceptsTarget(s,u,zone)){toast(s?.target==='shop'?'Выберите подходящее существо таверны.':'Выберите подходящую цель заклинания.');return;}if(await act('cast',{spell,target:button.dataset.uid})){targetingSpell=null;renderRecruit();}return;}
  if(zone==='combatHand'||zone==='combat'||zone==='catalog'||zone==='inspect'&&modalKind==='opponent'){inspectCard(button);return;}
  if(zone==='shopSpell'){await act('buySpell',{uid:button.dataset.uid});return;}
  if(zone==='board'){selected=selected===button.dataset.uid?null:button.dataset.uid;renderRecruit();}
  else if(zone==='shop'){await act('buy',{uid:button.dataset.uid});}
  else if(zone==='hand'){targetingPower=null;const u=state.me.hand.find(u=>u.uid===button.dataset.uid);playRequests.delete(button.dataset.uid);if(u?.kind==='spell'&&u.target){targetingPower=null;targetingSpell=targetingSpell===u.uid?null:u.uid;renderRecruit();}else await requestPlay(u);}
  else if(zone==='discover')await act('discover',{uid:button.dataset.uid});
});
function canDragCard(u,zone){
  return !!(u&&state?.phase==='recruit'&&state.me.health>0&&!state.me.ready&&
    ['shop','shopSpell','board','hand'].includes(zone));
}
function draggedCard(){
  if(!activeCardDrag)return null;
  const {uid,zone}=activeCardDrag;
  const list=state?.me[zone==='shopSpell'?'shopSpells':zone];
  const u=list?.find(u=>u?.uid===uid);
  return u&&canDragCard(u,zone)?u:null;
}
function cardDropAction(zone){
  const u=draggedCard();if(!u||busy||modalKind)return null;
  const from=activeCardDrag.zone;
  if(zone==='hand'&&['shop','shopSpell'].includes(from))return from==='shop'?'buy':'buySpell';
  if(from==='hand'&&u.kind==='spell'){
    if(zone==='board'&&(!u.target||state.me.board.some(t=>spellAcceptsTarget(u,t,'board'))))return 'cast';
    if(zone==='shop'&&(!u.target||['friendly','shop'].includes(u.target))&&state.me.shop.some(t=>t&&(!u.target||spellAcceptsTarget(u,t,'shop'))))return 'cast';
    return null;
  }
  if(zone==='shop'&&from==='board')return 'sell';
  if(zone==='board'&&from==='hand')return 'play';
  if(zone==='board'&&from==='board')return 'move';
  return null;
}
function hasCardTribe(u,tribe){return !!u&&(u.tribe===tribe||u.tribe==='all'||u.tribes?.includes(tribe));}
function magneticAccepts(u,target){return hasCardTribe(target,'mech')||u?.magneticUndead&&hasCardTribe(target,'undead');}
function spellAcceptsTarget(s,u,zone){
  return !!(s&&u&&(!u.cannotGainStats||s.spellEffect==='sirenCopy')&&(zone==='board'&&s.target!=='shop'||zone==='shop'&&['friendly','shop'].includes(s.target))&&(!s.targetTribe||hasCardTribe(u,s.targetTribe))&&!(s.spellEffect==='sirenCopy'&&u.ruleId===103069)&&(!['tribeRecruit','naturalBlessing'].includes(s.spellEffect)||u.tribe!=='neutral'));
}
function boardCardPlacement(point,under){
  const row=$('#board-drop .card-row'),rect=row.getBoundingClientRect();
  const elements=[...row.querySelectorAll('.hs-card[data-zone=board]')];
  if(point.clientY<rect.top||point.clientY>rect.bottom)return {position:state.me.board.length};
  const boxes=elements.map(el=>el.getBoundingClientRect());
  let position=boxes.findIndex(b=>point.clientX<b.left+b.width/2);if(position<0)position=elements.length;
  const hovered=under?.closest('.hs-card[data-zone=board]');
  const hoveredIndex=elements.indexOf(hovered);
  const leftOfHovered=hoveredIndex>=0&&point.clientX<boxes[hoveredIndex].left+boxes[hoveredIndex].width/2;
  const magneticTarget=hoveredIndex>=0?(leftOfHovered?state.me.board[hoveredIndex]:null):state.me.board[position];
  const x=boxes[position]?.left??boxes.at(-1)?.right??rect.left+12;
  return {position,magneticTarget,x,y:rect.top,height:rect.height};
}
function cardDropPlan(under,point){
  const zone=under?.closest('[data-drop-zone]');
  const type=zone&&cardDropAction(zone.dataset.dropZone),u=draggedCard();if(!type||!u)return null;
  if(type==='cast'){
    const card=under?.closest('.hs-card'),targetZone=card?.dataset.zone;
    const target=(targetZone==='board'?state.me.board:targetZone==='shop'?state.me.shop:[]).find(t=>t?.uid===card?.dataset.uid);
    if(u.target&&!spellAcceptsTarget(u,target,targetZone))return null;
    if(!u.target&&zone.dataset.dropZone==='shop'&&!target)return null;
    return {type,args:{target:u.target?target.uid:undefined},targetUid:target?.uid,hint:u.target?'Применить к '+target.name:'Применить заклинание'};
  }
  if(type==='play'||type==='move'){
    const placement=boardCardPlacement(point,under);
    if(type==='play'&&u.keywords?.includes('magnetic')&&magneticAccepts(u,placement.magneticTarget))return {type:'magnetize',args:{target:placement.magneticTarget.uid,magnetize:true},placement,targetUid:placement.magneticTarget.uid,hint:'Примагнитить к '+placement.magneticTarget.name};
    if(type==='play'&&state.me.board.length>=7)return null;
    if(type==='play')return {type,args:{position:placement.position,magnetize:false},placement,hint:u.keywords?.includes('magnetic')?'Отдельное существо':'Поставить существо'};
    const from=state.me.board.findIndex(t=>t.uid===u.uid);
    return {type,args:{to:Math.max(0,Math.min(state.me.board.length-1,placement.position-(from<placement.position?1:0)))},placement,hint:'Переставить существо'};
  }
  return {type,args:{},hint:type==='sell'?'Продать · +'+(u.sellPrice??1)+' 🪙':'Купить карту в руку'};
}
function clearCardDrag(){
  if(cardDragCandidate&&document.documentElement.hasPointerCapture(cardDragCandidate.pointerId))document.documentElement.releasePointerCapture(cardDragCandidate.pointerId);
  activeCardDrag=null;
  cardDragCandidate=null;lastDragPoint=null;
  cardDragGhost?.remove();cardDragGhost=null;
  cardDropMarker?.remove();cardDropMarker=null;
  cancelAnimationFrame(cardDragScrollFrame);cardDragScrollFrame=0;
  document.body.classList.remove('card-drag-active');delete document.body.dataset.cardDragFrom;
  document.querySelectorAll('.dragging,.drop-allowed,.drag-over,.spell-drop-target,.spell-drop-hover,.magnetic-drop-eligible,.magnetic-drop-target').forEach(el=>el.classList.remove('dragging','drop-allowed','drag-over','spell-drop-target','spell-drop-hover','magnetic-drop-eligible','magnetic-drop-target'));
  document.querySelectorAll('[data-original-drop-hint]').forEach(el=>{el.dataset.dropHint=el.dataset.originalDropHint;delete el.dataset.originalDropHint;});
  ignoreCardClickUntil=performance.now()+200;
}
function updateCardDrag(point){
  if(!activeCardDrag)return;
  if(!draggedCard()){clearCardDrag();return;}
  lastDragPoint={x:point.clientX,y:point.clientY};
  cardDragGhost.style.transform=`translate(${point.clientX-cardDragCandidate.offsetX}px,${point.clientY-cardDragCandidate.offsetY}px)`;
  const under=document.elementFromPoint(point.clientX,point.clientY);
  const zone=under?.closest('[data-drop-zone]'),plan=cardDropPlan(under,point),u=draggedCard();
  document.querySelectorAll('[data-drop-zone]').forEach(el=>{
    const allowed=!!cardDropAction(el.dataset.dropZone);
    el.dataset.originalDropHint??=el.dataset.dropHint;
    el.dataset.dropHint=el.dataset.originalDropHint;
    if(activeCardDrag.zone==='hand'&&u.kind==='spell'&&allowed)el.dataset.dropHint=u.target?'Выберите существо для заклинания':'Применить заклинание';
    if(el.dataset.dropZone==='board'&&activeCardDrag.zone==='hand'&&u.keywords?.includes('magnetic'))el.dataset.dropHint='Слева — магнит · справа — отдельно';
    if(plan&&el===zone)el.dataset.dropHint=plan.hint;
    el.classList.toggle('drop-allowed',allowed);
    el.classList.toggle('drag-over',!!plan&&el===zone);
  });
  document.querySelectorAll('.hs-card[data-zone=board],.hs-card[data-zone=shop]').forEach(el=>{
    const target=cardRefs.get(el.dataset.uid),isSpell=activeCardDrag.zone==='hand'&&u.kind==='spell'&&!!u.target;
    el.classList.toggle('spell-drop-target',isSpell&&spellAcceptsTarget(u,target,el.dataset.zone));
    el.classList.toggle('spell-drop-hover',isSpell&&plan?.targetUid===el.dataset.uid);
    el.classList.toggle('magnetic-drop-eligible',activeCardDrag.zone==='hand'&&u.keywords?.includes('magnetic')&&el.dataset.zone==='board'&&magneticAccepts(u,target));
    el.classList.toggle('magnetic-drop-target',plan?.type==='magnetize'&&plan.targetUid===el.dataset.uid);
  });
  if(plan?.placement?.y!==undefined){
    if(!cardDropMarker){cardDropMarker=document.createElement('div');cardDropMarker.className='card-slot-marker';cardDropMarker.setAttribute('aria-hidden','true');document.body.appendChild(cardDropMarker);}
    const pos=plan.placement;cardDropMarker.style.cssText=`left:${pos.x-3}px;top:${pos.y+6}px;height:${Math.max(30,pos.height-12)}px`;
    cardDropMarker.dataset.label=plan.type==='magnetize'?'Примагнитить':u.keywords?.includes('magnetic')?'Отдельно':'Поставить сюда';
    cardDropMarker.classList.toggle('magnetic',plan.type==='magnetize');
    cardDropMarker.classList.toggle('flip',pos.x>window.innerWidth-180);
  }else{cardDropMarker?.remove();cardDropMarker=null;}
}
function scrollCardDrag(){
  if(!activeCardDrag||!lastDragPoint)return;
  const y=lastDragPoint.y,step=y<45?-14:y>window.innerHeight-45?14:0;
  if(step){window.scrollBy(0,step);updateCardDrag({clientX:lastDragPoint.x,clientY:y});}
  if(activeCardDrag)cardDragScrollFrame=requestAnimationFrame(scrollCardDrag);
}
document.addEventListener('pointerdown',event=>{
  if(event.button!==0||event.pointerType==='touch')return;
  const target=event.target.closest('.hs-card');
  if(!target||busy||modalKind||targetingPower||targetingSpell||pendingPlay||!canDragCard(cardRefs.get(target.dataset.uid),target.dataset.zone))return;
  const rect=target.getBoundingClientRect();
  cardDragCandidate={uid:target.dataset.uid,zone:target.dataset.zone,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,offsetX:event.clientX-rect.x,offsetY:event.clientY-rect.y,width:rect.width,height:rect.height};
});
document.addEventListener('pointermove',event=>{
  if(!cardDragCandidate||event.pointerId!==cardDragCandidate.pointerId)return;
  if(!activeCardDrag){
    if(Math.hypot(event.clientX-cardDragCandidate.startX,event.clientY-cardDragCandidate.startY)<6)return;
    activeCardDrag={uid:cardDragCandidate.uid,zone:cardDragCandidate.zone};
    if(!draggedCard()||busy||modalKind){clearCardDrag();return;}
    const target=document.querySelector(`.hs-card[data-zone="${activeCardDrag.zone}"][data-uid="${activeCardDrag.uid}"]`);
    if(!target){clearCardDrag();return;}
    hideCardPreview();ignoreCardClickUntil=Infinity;
    cardDragGhost=target.cloneNode(true);cardDragGhost.id='drag-card-ghost';
    cardDragGhost.removeAttribute('data-zone');cardDragGhost.removeAttribute('data-uid');
    cardDragGhost.setAttribute('aria-hidden','true');cardDragGhost.tabIndex=-1;
    cardDragGhost.style.width=cardDragCandidate.width+'px';cardDragGhost.style.height=cardDragCandidate.height+'px';
    document.body.appendChild(cardDragGhost);target.classList.add('dragging');document.body.classList.add('card-drag-active');document.body.dataset.cardDragFrom=activeCardDrag.zone;
    document.documentElement.setPointerCapture(event.pointerId);
    cardDragScrollFrame=requestAnimationFrame(scrollCardDrag);
  }
  event.preventDefault();updateCardDrag(event);
});
document.addEventListener('pointerup',async event=>{
  if(!cardDragCandidate||event.pointerId!==cardDragCandidate.pointerId)return;
  if(!activeCardDrag){cardDragCandidate=null;return;}
  event.preventDefault();
  const under=document.elementFromPoint(event.clientX,event.clientY);
  const plan=cardDropPlan(under,event),data=activeCardDrag,u=draggedCard();
  clearCardDrag();
  if(!plan||!u)return;
  const wasTargeting=pendingPlay||targetingSpell||targetingPower;
  pendingPlay=null;targetingSpell=null;targetingPower=null;
  if(wasTargeting)renderRecruit();
  if(plan.type==='play'||plan.type==='cast')await requestPlay(u,plan.args);
  else await act(plan.type==='magnetize'?'play':plan.type,{uid:data.uid,...plan.args});
});
document.addEventListener('pointercancel',()=>{if(cardDragCandidate)clearCardDrag();});
document.addEventListener('dragstart',event=>{if(event.target.closest('.hs-card'))event.preventDefault();});
window.addEventListener('blur',()=>{if(cardDragCandidate)clearCardDrag();});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){if(activeCardDrag)clearCardDrag();hideCardPreview();if(targetingPower){targetingPower=null;renderRecruit();return;}if(pendingPlay){pendingPlay=null;renderRecruit();return;}if(targetingSpell){targetingSpell=null;renderRecruit();return;}if(modalKind)closeModal();else if(selected){selected=null;render();}}
  if(event.key==='Tab'&&modalKind){const items=[...$('#modal-root').querySelectorAll('button:not(:disabled),input,select,a[href]')];const first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
});
$('#effects-button').addEventListener('click',showCombatStyles);$('#leaderboard-button').addEventListener('click',showLeaderboard);$('#collection-button').addEventListener('click',renderCollection);$('#help-button').addEventListener('click',showHelp);$('#network-button').addEventListener('click',showNetwork);
if (window.location.pathname === '/tavern/') {
  $('#hub-back').hidden = false;
  $('.topbar .brand').href = './?play=1';
}
setInterval(updateTimer,250);
setInterval(animateCombat,40);
setInterval(async()=>{if(session&&$('#connection-dot').classList.contains('offline')){try{const result=await api('state',session);acceptState(result.state);}catch(error){toast(error.message+' Можно выйти из комнаты и войти заново.');}}},15000);
window.addEventListener('beforeunload',()=>stream?.close());
(async()=>{
 if(location.pathname.startsWith('/tavern/')){
  const profile=await (await fetch('/tavern/hub/profile',{cache:'no-store'})).json()
  if(!profile.nick){location.replace('/tavern/hub/');return}
  lastName=profile.nick;ratingProfileId="me"
 }
 await refreshNetworkInfo();if(session&&(session.scope?session.scope!==networkScope():networkInfo.mode==='folder'))saveSession(null);renderHome();if(session){connection(false,'Возвращаемся за стол…');try{const result=await api('state',session);acceptState(result.state);connect();}catch(error){saveSession(null);connection(true,'Локальная сеть');toast(error.message);}}})();

document.addEventListener('contextmenu',e=>{const b=e.target.closest('.hs-card');if(b){e.preventDefault();inspectCard(b);}});
document.addEventListener('pointerover',e=>{const b=e.target.closest('.hs-card');if(b&&!b.contains(e.relatedTarget)&&['board','combat','shop','shopSpell','hand','combatHand','locked','inspect'].includes(b.dataset.zone)&&e.pointerType!=='touch')showCardPreview(b);});
document.addEventListener('pointerout',e=>{const b=e.target.closest('.hs-card');if(b&&!b.contains(e.relatedTarget))hideCardPreview();});
document.addEventListener('focusin',e=>{if(e.target.matches('.hs-card[data-zone=board],.hs-card[data-zone=combat],.hs-card[data-zone=shop],.hs-card[data-zone=shopSpell],.hs-card[data-zone=hand],.hs-card[data-zone=combatHand],.hs-card[data-zone=locked],.hs-card[data-zone=inspect]'))showCardPreview(e.target);});
document.addEventListener('focusout',hideCardPreview);

// Tooltips stay within the viewport, including disabled powers and keyboard focus.
document.addEventListener("pointerover",e=>{const w=e.target.closest(".hero-hint");if(w&&!w.contains(e.relatedTarget))revealHeroHint(w);});
document.addEventListener("focusin",e=>revealHeroHint(e.target.closest(".hero-hint")));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".hero-hint").forEach(w=>w.classList.add("hint-suppressed"));});
window.addEventListener("resize",repositionHeroHint);
window.addEventListener("scroll",repositionHeroHint,{passive:true,capture:true});

async function requestPlay(u,args={}){
 if(!u)return;args={...playRequests.get(u.uid),...args};playRequests.set(u.uid,args);if(u.playChoices&&!args.choice){openModal('play-choice',`<div class="modal-head"><h2>${esc(u.name)}</h2>${closeButton()}</div>${u.playChoices.map((text,i)=>`<button class="secondary" data-cmd="play-choice" data-uid="${u.uid}" data-choice="${i===0?'first':'second'}" style="display:block;margin:12px 0;width:100%">${esc(text)}</button>`).join('')}`,true);return;}
 const hasTarget=u.rule!=='discoverMagneticPart'||state.me.board.some(t=>hasCardTribe(t,'mech'));
 if(hasTarget&&u.playTarget&&!args.target&&!(u.golden&&u.goldParams?.targets==='all')){if(u.playSelf!==false&&(u.tribes||[u.tribe]).includes(u.playTarget)){openModal('battlecry-target',`<div class="modal-head"><h2>Цель боевого клича</h2>${closeButton()}</div><p>${esc(u.name)}</p><button class="primary" data-cmd="play-self" data-uid="${u.uid}">На себя</button> <button class="secondary" data-cmd="play-target" data-uid="${u.uid}">Выбрать на поле</button>`,true);}else{pendingPlay={uid:u.uid,mode:u.playZone==='shop'?'battlecry-shop':'battlecry',...args};renderRecruit();}return;}
 if(args.magnetize!==false&&u.keywords?.includes('magnetic')&&state.me.board.some(t=>magneticAccepts(u,t))){openModal('magnetic',`<div class="modal-head"><h2>Магнетизм</h2>${closeButton()}</div><p>${esc(u.name)}: разыграть отдельно или примагнитить к подходящему существу?</p><button class="secondary" data-cmd="play-normal" data-uid="${u.uid}">Отдельное существо</button> <button class="primary" data-cmd="play-magnetic" data-uid="${u.uid}">Примагнитить</button>`,true);return;}
 if(await act('play',{uid:u.uid,...args}))playRequests.delete(u.uid);
}
window.addEventListener('resize',fitCardRules);




function featureSelection(id){const next={...state.features};if(['trinkets','buddies','timewarp'].includes(id))next[id]=!next[id];else{next.anomalies=id==='anomalies';next.quests=id==='quests';}return next;}
function lobbyFeatures(){return '<div class="lobby-features"><strong>Режим партии</strong>'+[['anomalies','Аномалии'],['quests','Квесты'],['trinkets','Аксессуары'],['buddies','Компаньоны'],['timewarp','Хрономалии']].map(([id,label])=>'<button class="tool '+(state.features?.[id]?'active':'')+'" aria-pressed="'+!!state.features?.[id]+'" data-cmd="toggle-feature" data-feature="'+id+'" '+(state.host!==state.me.id?'disabled':'')+'>'+label+': '+(state.features?.[id]?'включены':'выключены')+'</button>').join('')+'<small>Аномалии или квесты — один режим на матч. Компаньоны, хрономалии и аксессуары включаются независимо.</small></div>';}
function matchFeaturesBar(){const next=state.nextOpponent;return '<div class="match-feature-strip">'+(next?'<button class="text-button" data-cmd="inspect-opponent" data-player="'+next.id+'">⚔ '+esc(next.name)+'</button>':'')+'<button class="text-button" data-cmd="all-opponents">Игроки и разведка</button>'+((state.anomaly||Object.values(state.features||{}).some(Boolean))?'<button class="text-button" data-cmd="match-info">✦ '+esc(state.anomaly?.name||'Правила партии')+'</button>':'')+'</div>';}
function featureSummary(){const p=state.me,q=p.quest;return '<div class="feature-summary">'+(q?'<button class="quest-progress" data-cmd="match-info"><small>'+(q.completed?'КВЕСТ ВЫПОЛНЕН':'КВЕСТ · '+q.progress+' / '+q.target)+'</small><strong>'+esc(q.name)+'</strong><span>'+esc(q.completed?q.reward.name:q.text)+'</span><progress max="'+q.target+'" value="'+q.progress+'"></progress></button>':state.features?.quests&&state.round<4?'<p class="hint">Квест появится на 4-м ходу.</p>':'')+(p.trinkets?.length?'<div class="owned-trinkets">'+p.trinkets.map(t=>'<button data-cmd="match-info" title="'+esc(t.name+': '+t.text)+'"><img src="'+t.image+'" alt="'+esc(t.name)+'"><span>'+esc(t.name)+'</span></button>').join('')+'</div>':'')+(p.heroQuests||[]).map(q=>'<button class="quest-progress" data-cmd="match-info"><small>КВЕСТ ГЕРОЯ · '+(q.completed?'ВЫПОЛНЕН':q.progress+' / '+q.target)+'</small><strong>'+esc(q.name)+'</strong><span>'+esc(q.completed?q.reward.text:q.text)+'</span><progress max="'+q.target+'" value="'+q.progress+'"></progress></button>').join('')+(p.buddyQuests||[]).map(q=>'<p class="hint">Задание компаньона: '+esc(q.text)+' · '+(q.completed?'выполнено':q.progress+' / '+q.target)+'</p>').join('')+(p.decisions?.length?'<button class="secondary" data-cmd="open-feature">'+esc(p.decisions[0].title)+'</button>':'')+'</div>';}
function renderFeatureChoice(){
 const d=state.me.decisions?.[0];if(!d)return;
 if(d.kind==='heroPower'||d.kind==='buddyQuest'){renderPowerDiscovery(d);return;}
 const quest=['quest','heroQuest'].includes(d.kind),trinket=d.kind==='trinket';
 openModal('feature','<div class="modal-head"><h2>'+esc(d.title)+'</h2>'+closeButton()+'</div><p>'+(quest?'Выберите условие и связанную с ним награду.':trinket?'Приобретите аксессуар. Можно отложить выбор до конца хода.':'Выберите один из предложенных вариантов.')+'</p><div class="feature-options '+(quest?'quest-options':'')+'">'+d.options.map(c=>'<button class="feature-option" data-cmd="feature-choice" data-uid="'+c.uid+'" '+(trinket&&state.me.gold<c.cost?'disabled':'')+'>'+(c.image?'<img src="'+c.image+'" alt="'+esc(c.name)+'">':'')+'<strong>'+esc(c.name)+'</strong><p>'+esc(c.text)+'</p>'+(c.attack!==undefined?'<b>'+c.attack+' / '+c.health+' · ★ '+c.tier+'</b>':'')+(c.reward?'<div class="quest-reward-option"><img src="'+c.reward.image+'" alt="'+esc(c.reward.name)+'"><strong>Награда: '+esc(c.reward.name)+'</strong><p>'+esc(c.reward.text)+'</p></div>':trinket?'<b class="feature-price">'+c.cost+' золота</b>':'')+'</button>').join('')+'</div>'+(trinket?'<button class="text-button" data-cmd="feature-skip">Пропустить покупку</button>':'')+'<p class="hint">Предложения сохраняются при переподключении. По окончании таймера выбирается доступный вариант.</p>');
}
function showMatchInfo(){const p=state.me,q=p.quest;openModal('match-info','<div class="modal-head"><h2>Правила и награды</h2>'+closeButton()+'</div>'+(state.anomaly?'<article class="mode-detail"><img src="'+state.anomaly.image+'" alt="'+esc(state.anomaly.name)+'"><div><h3>Аномалия: '+esc(state.anomaly.name)+'</h3><p>'+esc(state.anomaly.text)+'</p></div></article>':'')+(q?'<h3>'+esc(q.name)+' · '+q.progress+' / '+q.target+'</h3><p>'+esc(q.text)+'</p><h3>'+esc(q.reward.name)+(q.completed?' · действует':' · награда')+'</h3><p>'+esc(q.reward.text)+'</p>':state.features?.quests?'<p>На 4-м ходу каждый игрок выбирает один из трёх квестов с наградами.</p>':'')+(p.trinkets||[]).map(t=>'<article class="mode-detail"><img src="'+t.image+'" alt="'+esc(t.name)+'"><div><h3>'+esc(t.name)+' · '+(t.stage==='lesser'?'малый':'большой')+'</h3><p>'+esc(t.text)+'</p></div></article>').join('')+(state.features?.trinkets?'<p>Малый аксессуар предлагается на 6-м ходу, большой — на 9-м. На каждом этапе четыре разных предложения.</p>':'')+(state.features?.buddies?'<p><b>Компаньоны:</b> первая покупка — одна копия, вторая — две. После победы или ничьей цена уменьшается на 3, после поражения — на 2. У семи героев без опубликованного компаньона нет предложений в этом режиме.</p>':'')+(state.features?.timewarp?'<p><b>Хрономалии:</b> малая на 6-м ходу, большая на 9-м. В каждой пять предложений и 2 хронума. Неиспользованный хронум исчезает. Во время выбора обычные покупки и способности приостановлены.</p>':'')+'<p class="hint">В этой версии доступны 10 аномалий, 10 квестов с 10 наградами и 16 аксессуаров. Квесты используют базовые требования; некоторые правила адаптированы для локальной игры.</p>');}

function loadRatingProfile(){
  const key='tavern-rating-profile',valid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
  try{const saved=localStorage.getItem(key);if(valid.test(saved))return saved.toLowerCase();}catch{}
  const bytes=new Uint8Array(16);
  if(globalThis.crypto?.getRandomValues)globalThis.crypto.getRandomValues(bytes);else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=[...bytes].map(n=>n.toString(16).padStart(2,'0')).join(''),id=hex.slice(0,8)+'-'+hex.slice(8,12)+'-'+hex.slice(12,16)+'-'+hex.slice(16,20)+'-'+hex.slice(20);
  try{localStorage.setItem(key,id);}catch{}return id;
}
function ratingDelta(place){const value=[100,70,40,10,-10,-40,-70,-100][place-1];return Number.isFinite(value)?(value>0?'+':'')+value+' очков':'место не определено';}
async function showLeaderboard(){
  const request=++leaderboardRequest;
  openModal('leaderboard','<div class="modal-head"><h2>Рейтинг компании</h2>'+closeButton()+'</div><p role="status">Собираем результаты партий…</p>',true);
  try{const value=await api('leaderboard');if(request===leaderboardRequest&&modalKind==='leaderboard')renderLeaderboard(value);}
  catch(error){if(request===leaderboardRequest&&modalKind==='leaderboard')openModal('leaderboard','<div class="modal-head"><h2>Рейтинг компании</h2>'+closeButton()+'</div><p role="alert">'+esc(error.message)+'</p><button class="secondary" data-cmd="leaderboard">Повторить</button>',true);}
}
function renderLeaderboard(value){
  const status=value.status,me=value.players.find(p=>p.id===ratingProfileId),date=ms=>new Date(ms).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const localTitle=networkInfo.local?'Папка этой игры':'Папка игры ведущего';
  const sharedText=!status.sharedConfigured?'Папка ещё не выбрана':status.sharedSaved?'Синхронизировано':'Нет доступа · повторим автоматически';
  const storage='<div class="rating-storage" aria-label="Сохранение рейтинга"><div class="'+(status.localSaved?'saved':'pending')+'"><b>'+(status.localSaved?'✓':'!')+' '+localTitle+'</b><span>'+(status.localSaved?'Локальная копия сохранена':'Не удалось записать локальную копию')+'</span></div><div class="'+(status.sharedSaved?'saved':'pending')+'"><b>'+(status.sharedSaved?'✓':'↻')+' Общая папка</b><span>'+sharedText+'</span></div></div>';
  const warning=(status.localError?'<p class="rating-warning" role="alert">Локальное сохранение: '+esc(status.localError)+'</p>':'')+(status.sharedError?'<p class="rating-warning">Общая папка: '+esc(status.sharedError)+'. Результаты остаются в локальной копии; передадим их при восстановлении доступа.</p>':'')+(status.invalidFiles?'<p class="rating-warning">Не удалось прочитать файлов результатов: '+status.invalidFiles+'. Остальные результаты доступны.</p>':'');
  const rows=value.players.map(p=>'<tr class="'+(p.id===ratingProfileId?'rating-me':'')+'"><td class="rating-position">'+(p.rank===1?'♛ ':p.rank===2?'♜ ':p.rank===3?'♞ ':'')+p.rank+'</td><th scope="row">'+esc(p.name)+(p.id===ratingProfileId?' <span class="rating-you">вы</span>':'')+(ratingProfileId==='me'?'':'<small>Профиль '+esc(p.id.slice(0,8))+'</small>')+'</th><td class="rating-points">'+p.rating+'</td><td>'+p.games+'</td><td>'+p.wins+'</td><td>'+p.top4+'</td><td>'+p.averagePlace.toLocaleString('ru-RU',{maximumFractionDigits:2})+'</td></tr>').join('');
  openModal('leaderboard','<div class="modal-head"><div><div class="eyebrow">Ваша компания · общая история</div><h2>Рейтинг таверны</h2></div>'+closeButton()+'</div><div class="rating-overview"><div><strong>'+value.players.length+'</strong><span>игроков</span></div><div><strong>'+value.matches+'</strong><span>партий</span></div><div><strong>'+(me?me.rating:value.startRating)+'</strong><span>'+(me?'ваш рейтинг':'стартовый рейтинг')+'</span></div></div>'+storage+warning+(!status.sharedConfigured?'<p class="hint">Выберите общую папку в настройках подключения. Сохранённые партии автоматически попадут в обе копии.</p><button class="text-button" data-cmd="rating-network">Выбрать общую папку ↗</button>':'')+(rows?'<div class="rating-table-wrap"><table class="rating-table"><caption class="sr-only">Рейтинг игроков по завершённым партиям</caption><thead><tr><th>№</th><th>Игрок</th><th>Рейтинг</th><th>Игр</th><th>Побед</th><th>Топ-4</th><th>Ср. место</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<div class="rating-empty"><span aria-hidden="true">🏆</span><h3>Первый чемпион ещё впереди</h3><p>Завершите рейтинговую партию — здесь появятся результаты игроков.</p></div>')+'<div class="rating-rules"><b>Старт — '+value.startRating+' очков.</b><p>Изменение за места с 1-го по 8-е: '+value.deltas.map(n=>(n>0?'+':'')+n).join(' / ')+'. Боты не входят в таблицу; рейтинг начисляется при участии хотя бы двух реальных игроков. При одинаковом месте начисляется одинаковое число очков.</p><p>Результат появляется, когда закончится весь матч. Повторная загрузка и синхронизация не добавляют очки повторно. Имя можно менять: история привязана к профилю этого браузера.</p></div><div class="rating-actions"><small>'+(status.lastSync?'Последняя синхронизация: '+date(status.lastSync):'Копии синхронизируются каждые 5 секунд, пока игра запущена.')+'</small><button class="secondary" data-cmd="leaderboard">Обновить</button></div>',true);
}

function heroTargetReason(u,zone){
  const p=state?.me,h=powerDef(targetingPower?.key);if(!targetingPower||!u)return 'Выберите карту.';
  const zones={board:['board'],shop:['shop'],minion:['board','shop'],shopCard:['shop','shopSpell'],card:['board','shop','shopSpell']};
  if(!zones[h.target]?.includes(zone))return 'Эта способность не применяется к картам в этой зоне.';
  if(u.kind==='spell'&&!['card','shopCard'].includes(h.target))return 'Выберите существо.';
  if(targetingPower.first===u.uid)return 'Выберите второе, другое существо.';
  if(h.effect==='shield'&&u.keywords?.includes('shield'))return 'У этого существа уже есть божественный щит.';
  if(h.effect==='reborn'&&u.keywords?.includes('reborn'))return 'У этого существа уже есть перерождение.';
  if(['golden','jandice','goya'].includes(h.effect)&&u.golden)return 'Выберите незолотое существо.';
  if(h.effect==='jailer'&&!hasCardTribe(u,'undead'))return 'Выберите своё существо-нежить.';
  if(h.effect==='shudderwock'&&!u.battlecry)return 'У этого существа нет боевого клича.';
  if(h.effect==='clone'&&p.board.length>=7)return 'Освободите место на поле для копии.';
  if(h.effect==='mutanus'&&p.board.length<2)return 'На поле нужно ещё одно ваше существо.';
  return '';
}
function powerTargetClass(u,zone){if(!targetingPower||!['board','shop','hand','shopSpell'].includes(zone))return '';return targetingPower.first===u.uid?'power-target-selected':heroTargetReason(u,zone)?'power-target-invalid':'power-target-valid';}
function heroPowerPrompt(){return targetingPower?'<div class="phase-banner power-target-banner" role="status">✦ '+esc(powerDef(targetingPower.key)?.title)+': '+(targetingPower.first?'выберите второе существо.':powerDef(targetingPower.key)?.targetCount===2?'выберите первое существо на поле или в таверне.':['shop','shopCard'].includes(targetingPower.zone)?'выберите карту в таверне.':targetingPower.zone==='board'?'выберите своё существо на поле.':'выберите подсвеченную карту на поле или в таверне.')+' <button class="text-button" data-cmd="cancel-target">Отмена · Esc</button></div>':'';}
function combatHero(result,side){
  const h=hero(result.heroes[side]),v=result.vitalsBefore?.[side]||{health:30,armor:0};
  return '<div class="combat-hero '+(side===result.side?'your-combat-hero':'enemy-combat-hero')+'" data-combat-hero-side="'+side+'"><div class="combat-hero-portrait">'+heroArt(h.id,true)+'</div><div class="combat-hero-name"><small>'+(side===result.side?'ВАШ ГЕРОЙ':'СОПЕРНИК')+'</small><strong>'+esc(result.names[side])+'</strong><span>'+esc(h.name)+'</span></div><div class="combat-hero-vitals" aria-live="polite"><span class="combat-armor" title="Броня"><i aria-hidden="true">◆</i> <b data-combat-armor="'+side+'">'+v.armor+'</b></span><span class="combat-health" title="Здоровье"><i aria-hidden="true">♥</i> <b data-combat-health="'+side+'">'+v.health+'</b></span></div></div>';
}
function paintCombatVitals(result,after=false){
  const vitals=(after?result.vitalsAfter:result.vitalsBefore)||[];
  vitals.forEach((v,side)=>{const health=$('[data-combat-health="'+side+'"]'),armor=$('[data-combat-armor="'+side+'"]');if(health)health.textContent=v.health;if(armor)armor.textContent=v.armor;});
}
function loadCombatStyle(){try{const value=localStorage.getItem('tavern-combat-style');if(['classic','arcane','inferno'].includes(value))return value;}catch{}return 'classic';}
function combatStyleControls(){return '<div class="combat-style-controls" role="group" aria-label="Стиль боя">'+[['classic','Классика'],['arcane','Аркана'],['inferno','Пламя']].map(([id,name])=>'<button class="combat-style-option '+(combatStyle===id?'active':'')+'" data-cmd="combat-style" data-combat-style-option="'+id+'" aria-pressed="'+(combatStyle===id)+'"><i class="style-swatch '+id+'" aria-hidden="true"></i>'+name+'</button>').join('')+'</div>';}
function setCombatStyle(value){
  if(!['classic','arcane','inferno'].includes(value))return;combatStyle=value;document.documentElement.dataset.combatStyle=value;try{localStorage.setItem('tavern-combat-style',value);}catch{}
  document.querySelectorAll('[data-combat-style-option]').forEach(button=>{const active=button.dataset.combatStyleOption===value;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
}
function showCombatStyles(){openModal('combat-styles','<div class="modal-head"><h2>Эффекты сражения</h2>'+closeButton()+'</div><p>Выберите оформление боя. Настройка сохранится в этом браузере и доступна также во время сражения.</p>'+combatStyleControls()+'<div class="combat-style-previews"><article><i class="style-swatch classic"></i><h3>Классика</h3><p>Золотые следы, прямой выпад и искры при попадании.</p></article><article><i class="style-swatch arcane"></i><h3>Аркана</h3><p>Фиолетовое свечение, дуга атаки и магические вспышки.</p></article><article><i class="style-swatch inferno"></i><h3>Пламя</h3><p>Огненные следы, боковой рывок и разлетающиеся угли.</p></article></div><p class="hint">Все стили используют одинаковое время атак и показывают те же результаты. Если в системе включено уменьшение движения, рывки и встряски отключаются; числа урона остаются.</p>',true);}

function deityPortrait(d){const image=D.deityArt[d.id]||d.image;return image ? '<img src="'+esc(image)+'" alt="'+esc(d.name)+'">' : '<i class="deity-placeholder" aria-hidden="true">✦</i>'; }
function deityPanel(d){if(!d)return '';return '<div class="deity-panel"><button class="deity-head" data-cmd="deity-info">'+deityPortrait(d)+'<span><small>ВАШЕ БОЖЕСТВО</small><strong>'+esc(d.name)+'</strong><b>'+d.attack+' / '+d.health+'</b></span></button><progress value="'+d.progress+'" max="'+d.threshold+'" aria-label="Пробуждение божества: '+d.progress+' из '+d.threshold+'"></progress><small>'+(d.awakened?'Пробудилось в этом бою':d.progress+' / '+d.threshold+' смертей аберраций за бой')+'</small><span class="discard-counter">Сброшено за матч: '+d.discarded+'</span></div>';}
function showDeityInfo(){const d=state?.me.deity;if(!d)return;openModal('deity','<div class="modal-head"><h2>'+esc(d.name)+'</h2>'+closeButton()+'</div><div class="deity-inspect">'+deityPortrait(d)+'<div><h3>'+d.attack+' атаки / '+d.health+' здоровья</h3><p>'+esc(d.text)+'</p><p>Для всех игроков выбрано одно божество. Оно пробуждается один раз за бой после гибели '+d.threshold+' союзных аберраций, когда на поле есть место.</p><p>Божество не покупается в таверне. Его усиления сохраняются между боями; обычные усиления армии в бою исчезают. Счётчик жертв начинается заново в каждом бою.</p><p class="hint">Названия новых карт переведены локально. Цифры и текст поверх английских иллюстраций соответствуют правилам этой версии.</p></div></div>',true);}

function playerPowers(){return state?.me.powers||[{...hero(state?.me.hero),heroId:state?.me.hero,key:'primary',cost:state?.me.powerCost,canPower:state?.me.canPower,powerUses:state?.me.powerUses}];}
function powerDef(key='primary'){return playerPowers().find(h=>h.key===key)||null;}
function heroPowersPanel(p,locked){return HeroUI.powers(p,playerPowers(),locked,targetingPower);}

function buddyPanel(p,locked){return HeroUI.buddy(p,locked);}

function renderPowerDiscovery(d){const power=d.kind==='heroPower';openModal('feature','<div class="modal-head"><h2>'+esc(d.title)+'</h2>'+closeButton()+'</div><p>'+(power?d.purpose==='nguyen'?'Выбранная сила действует до начала следующего хода.':d.purpose.startsWith('genn')?'Две способности работают независимо. Каждая сохраняет свою стоимость и ограничения.':'Выберите новую силу героя из общего пула. Портрет, здоровье и броня вашего героя сохраняются.':'Выполните задание, чтобы получить кошель с золотом. Этот квест учитывается отдельно от основного.')+'</p><div class="feature-options power-offers">'+d.options.map(c=>'<button class="feature-option" data-cmd="feature-choice" data-uid="'+c.uid+'">'+(c.cardImage||c.image?'<img src="'+(c.cardImage||c.image)+'" alt="'+esc(c.name)+'">':'')+'<strong>'+esc(c.title||c.name)+'</strong>'+(power?'<small>'+esc(c.name)+' · '+(c.passive?'пассивная':c.cost+' золота')+'</small>':'')+'<p>'+esc(c.text)+'</p>'+(!power?'<b>Награда: '+c.gold+' золота</b>':'')+'</button>').join('')+'</div><p class="hint">Выбор сохранится при переподключении. В конце таймера он будет сделан автоматически.</p>');}
function renderTimewarp(){const t=state.me.timewarp;if(!t?.active)return;openModal('timewarp','<div class="timewarp-heading"><div><div class="eyebrow">ХРОНОМАЛЬНАЯ СОКРОВИЩНИЦА</div><h2>'+(t.stage==='lesser'?'Малая хрономалия':'Большая хрономалия')+'</h2><p>Выберите покупки. У каждой карты своя цена в хронуме.</p></div><div class="chronum-counter" aria-label="Осталось хронума">⧖ <strong>'+t.chronum+'</strong><span>ХРОНУМ</span></div></div><div class="timewarp-offers">'+t.offers.map(u=>'<article class="timewarp-offer '+(u.bought?'purchased':'')+'"><img src="'+esc(D.creatureArt[u.id]||D.spellArt[u.id]||u.cardImage||u.image||'assets/spells/hs-spell-frame.svg')+'" alt="'+esc(u.name)+'"><strong>'+esc(u.name)+'</strong><p>'+esc(u.text)+'</p><button class="primary" data-cmd="timewarp-buy" data-uid="'+u.uid+'" '+(u.bought||t.chronum<u.chronumCost?'disabled':'')+'>'+(u.bought?'Куплено':'Купить · '+u.chronumCost+' ⧖')+'</button></article>').join('')+'</div><div class="timewarp-footer"><p>Золото сохраняется. Неиспользованный хронум исчезнет при выходе. Во время выбора обычный стол и способности приостановлены.</p><button class="secondary" data-cmd="timewarp-close">Вернуться в таверну →</button></div>');}

function seasonCatalogButtons(){return `<button data-cmd="catalog-mode" data-mode="buddies" class="${collectionMode==='buddies'?'active':''}">Компаньоны · 114</button><button data-cmd="catalog-mode" data-mode="timewarp" class="${collectionMode==='timewarp'?'active':''}">Хрономалии · 156</button>`;}
function seasonCatalogTabs(){return `<div class="catalog-filters"><button data-cmd="catalog-mode" data-mode="creatures">Существа</button><button data-cmd="catalog-mode" data-mode="heroes">Герои</button><button data-cmd="catalog-mode" data-mode="spells">Заклинания</button>${seasonCatalogButtons()}</div>`;}

if (window.location.pathname === "/tavern" || window.location.pathname.startsWith("/tavern/")) {
  import("/tavern/access-ui/access-watch.js").catch(() => {})
}
