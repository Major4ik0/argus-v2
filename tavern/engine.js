'use strict';
const MinionInfo=require('./public/minion-info');
const { randomUUID } = require('node:crypto');
const tokenArt=require('./token-art.json').tokens;
const { cards, heroes, tribes, spells,generatedMinions,rules } = require('./public/data');
const CombatPlayback=require('./public/combat-playback');
const Scouting=require('./scouting').create({shuffle,tribes});
const ownership=new WeakMap();
function own(p,u){if(u&&u.kind!=='spell')ownership.set(u,p);return u;}
function give(r,p,u){if(u?.sourceUid&&p.board.find(t=>t.uid===u.sourceUid)?.permanentSpellcraft)u.permanent=true;if(u?.deity)return null;if(u&&p.hand.length<10){p.hand.push(u);p.stats.cardsAdded=(p.stats.cardsAdded||0)+1;own(p,u);Ab.onAdded(r,p,u);Season.onAdded(r,p,u);return u;}release(r,u);return null;}
const poolCopies=u=>u.copies?(u.poolCopies||{[u.id]:u.copies}):{};
const catalog = Object.fromEntries([...cards,...generatedMinions].map(c => [c.id, c]));
const tavernStock = new Set(cards.map(card=>card.id));
const skeleton = {id:'token_undead',name:'Скелет',attack:1,health:1};
const copy = value => structuredClone(value);
const identityHero = p => heroes.find(h => h.id === p.hero) || {};
const heroOf = p => heroes.find(h => h.id === (p._powerHero || (p.powerOwner===p.hero&&p.heroPowers?.[0]?.heroId) || p.hero)) || {};
const hasTribe = (u,t) => Boolean(u)&&u.tribe!=='neutral'&&(u.tribe===t || u.tribe==='all'||u.tribes?.includes(t));
const pick = (r, list) => list[Math.floor(r.rng() * list.length)];
function shuffle(r, list) { const a = [...list]; for (let i=a.length-1;i>0;i--) { const j=Math.floor(r.rng()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function fail(message) { throw new Error(message); }
function player(name, bot = false) {
  return { id: randomUUID(), token: randomUUID(), name, bot, hero: null, heroOffers:[], health: 30, armor: 0, tier: 1, upgrade: 5, gold: 3, board: [], hand: [], shop: [], shopSpells:[], freeRefreshes:0, shopBuff:0, frozen: false, ready: false, powerUsed: false, powerUses:0, freeRoll: true, discoveries: [], discoveryModes:[], lastOpponent: null, combat: null, place: null, stats:{buys:0,sells:0,spent:0,attacks:0,deaths:0,damage:0,battlecryBuys:0,boughtTiers:0,spellsBought:0,spellsCast:0}, heroState:{}, maxGold:10, extraGold:0, boughtThisRound:0 };
}
function room(code, seconds=rules.seconds, rng=Math.random,features=null) {
  const r={ matchId:randomUUID(), code, rng, seconds, players: [], phase: 'lobby', round: 0, host: null, seq: 0, revision: 0, deadline: null, created: Date.now(), lastActive: Date.now(), eliminated: [], messages: [], winner: null };
  r.activeTribes=shuffle(r,Object.keys(tribes)).slice(0,5);
  r.features=require('./match-modes').normalize(features);Ab.setup(r);
  r.pool=Object.fromEntries(cards.map(c=>[c.id,(c.tribes||[c.tribe]).every(t=>r.activeTribes.includes(t))&&!c.pendingRule&&!c.season15Rotated&&Ab.inPool(r,c)?[0,16,15,13,11,9,7,5][c.tier]:0]));
  return r;
}
function dealHeroes(r,p) {
  const reserved=new Set(r.players.flatMap(x=>x.heroOffers));
  p.heroOffers=shuffle(r,heroes.filter(h=>!h.duosOnly&&!(r.activeTribes.includes('pirate')&&['sindragosa','millhouse-manastorm'].includes(h.id))&&(!h.requiredAnyTribe?.length||h.requiredAnyTribe.some(t=>r.activeTribes.includes(t)))&&!reserved.has(h.id)&&(!r.features.buddies||Buddies.eligible(h.id)))).slice(0,4).map(h=>h.id);
  if(p.heroOffers.length!==4)fail('В пуле не осталось четырёх свободных героев.');
}
function addPlayer(r, name, ratingId=null) {
  if (r.phase !== 'lobby') fail('Игра уже началась. Вернитесь в неё из того же браузера.');
  if (r.players.length >= 8) fail('Все восемь мест заняты.');
  const validId=typeof ratingId==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ratingId)?ratingId.toLowerCase():randomUUID();
  if(r.players.some(p=>p.ratingId===validId))fail('Ваш профиль уже занял место в этой комнате. Вернитесь через тот же браузер.');
  const p = player(name);p.ratingId=validId;p.ratingName=name;
  dealHeroes(r,p);
  r.players.push(p); if (!r.host) r.host=p.id;
  return p;
}
function unit(r, id, golden=false) {
  const c = catalog[id];
  const copies=c.seasonCard&&!tavernStock.has(id)?0:golden?3:1;
  return { ...copy(c), shieldHits:c.ruleId===134706?(golden?4:3):undefined, uid: 'u'+(++r.seq), attack:c.attack*(golden&&c.ruleId!==119996?2:1), health:c.health*(golden&&c.ruleId!==119996?2:1), golden:golden||c.ruleId===119996, copies,poolCopies:copies?{[id]:copies}:{},rewarded:c.ruleId===119996 };
}
function release(r,u){if(u)for(const [id,n] of Object.entries(poolCopies(u)))if(!catalog[id]?.season15Rotated)r.pool[id]=(r.pool[id]||0)+n;}
function releaseShop(r,p) { p.shop.forEach(c=>release(r,c)); p.shop=[];p.shopSpells=[]; }
function draw(r, tier, exact=false, tribe=null,excluded=[],predicate=null) {
  tier=Math.min(7,Math.max(1,tier));
  const options = cards.filter(c=>(exact?c.tier===tier:c.tier<=tier)&&(!tribe||hasTribe(c,tribe))&&r.pool[c.id]>0&&!excluded.includes(c.id)&&(!predicate||predicate(c)));
  const total=options.reduce((n,c)=>n+r.pool[c.id],0); if (!total) return null;
  let n=r.rng()*total;
  let c=options.at(-1); for (const opt of options) { n-=r.pool[opt.id]; if(n<0){c=opt;break;} }
  r.pool[c.id]--; return unit(r,c.id);
}
function discoverOptions(r,tier,exact=true,tribe=null,predicate=null){const options=[];for(let i=0;i<3;i++){const u=draw(r,tier,exact,tribe,options.map(t=>t.id),predicate);if(!u)break;options.push(u);}return options;}
function shopSize(p) {return p.anomaly===102083?7:[0,3,4,4,5,5,6][p.tier]-(Powers.has(p,'sindragosa')?1:0);}
function drawShop(r,p){const u=draw(r,p.tier,false,null,[],c=>c.tier>=Modes.shopMinTier(p));Season.applyLowTierShopBonus(p,u);return u;}
function fillShop(r,p) { p.spellOnlyShop=false;p.shop=Array.from({length:shopSize(p)},()=>drawShop(r,p));if(p.shopBuff)p.shop.filter(Boolean).forEach(u=>buff(u,p.shopBuff,p.shopBuff));Spells.fill(r,p);Powers.onRoll(r,p);Minions.onRoll(r,p);Modes.onShop(r,p); }
function notify(r,msg) { r.messages.push(msg); if(r.messages.length>12)r.messages.shift(); }
function buff(u,a,h) { if(u&&u.kind!=='spell'&&!u.cannotGainStats){if(u.inCombat&&u.ruleId===72062&&u.golden){a*=2;h*=2;}u.attack+=a;u.health+=h;if(Number.isFinite(u.maxHealth))u.maxHealth+=h;if(u.inCombat){u.maxAttack=Math.max(u.maxAttack??u.attack,u.attack);u.peakHealth=Math.max(u.peakHealth??u.health,u.maxHealth??u.health,u.health);}const p=ownership.get(u);if(p&&u.inCombat)Minions.recordCombatBuff(p,u,a,h);if((a>0||h>0)&&p&&(u.inCombat||p.board.includes(u)||p.hand.includes(u))){p.stats.buffEvents=(p.stats.buffEvents||0)+1;Season.onBuff(p,u,a,h);}return [a,h];}return [0,0]; }
function tribeBuff(p,tribe,a,h,except) { p.board.filter(u=>hasTribe(u,tribe)&&u.uid!==except).forEach(u=>buff(u,a,h)); }
function editorEffect(trigger,p,u,team=p.board) {
  const ability=u.editorAbility;
  if(ability?.trigger!==trigger)return;
  const multiplier=u.golden?2:1;
  if(ability.action==='gold'){
    const field=trigger==='end'?'extraGold':'gold';
    p[field]+=ability.amount*multiplier;
    return;
  }
  const targets=ability.action==='self'?[u]:team;
  for(const target of targets)if(target.health>0)buff(target,ability.attack*multiplier,ability.health*multiplier);
}
function mergeTriples(r,p) {
  for (const c of [...cards,...generatedMinions.filter(c=>c.seasonCard),skeleton]) {
    const isSkeleton=c===skeleton;
    let matches=[...p.board,...p.hand].filter(u=>u.id===c.id&&(!isSkeleton||u.name===skeleton.name)&&!u.golden&&!u.cannotTriple&&!(u.lockedUntil>r.round));
    if(c.tribe==='elemental'&&c.ruleId!==101280&&matches.length>=1){const wild=[...p.board,...p.hand].filter(u=>u.ruleId===101280&&!u.golden&&!u.cannotTriple&&!(u.lockedUntil>r.round));if(matches.length+wild.length>=3)matches=matches.concat(wild);}
    const count=Powers.has(p,'pairTriples')?2:3;
    while(matches.length>=count) {
      const three=matches.slice(0,count);
      if(p.hand.length>=10&&!three.some(u=>p.hand.includes(u))){
        const fromHand=matches.find(u=>p.hand.includes(u));
        if(!fromHand)break;
        three[count-1]=fromHand;
      }
      const ids=new Set(three.map(u=>u.uid));
      p.board=p.board.filter(u=>!ids.has(u.uid)); p.hand=p.hand.filter(u=>!ids.has(u.uid));
      const gold=isSkeleton?{...token(r,'undead',c.attack*2,c.health*2),golden:true,image:three[0].image}:unit(r,c.id,true);
      if(c.ruleId===97604)gold.scoutTier=Math.max(...three.map(u=>u.scoutTier||1));
      gold.attack+=three.reduce((n,u)=>n+u.attack-(isSkeleton?c.attack+(u.hsScaled?.undeadA||0):catalog[u.id]?.attack||0)-(u.passiveScaledA||0)-(u.abPassiveA||0),0);
      gold.health+=three.reduce((n,u)=>n+u.health-(isSkeleton?c.health:catalog[u.id]?.health||0)-(u.passiveScaledH||0)-(u.abPassiveH||0),0);
      gold.copies=three.reduce((n,u)=>n+u.copies,0);gold.poolCopies={};for(const u of three)for(const [id,n] of Object.entries(poolCopies(u)))gold.poolCopies[id]=(gold.poolCopies[id]||0)+n;gold.attachments=three.flatMap(u=>u.attachments||[]);gold.magneticCount=three.reduce((n,u)=>n+(u.magneticCount||0),0);
      gold.emberGrowth=three.reduce((sum,u)=>sum+(u.emberGrowth||0),0);
      gold.skeletonRituals=three.reduce((sum,u)=>sum+(u.skeletonRituals||0),0);
      if(gold.skeletonRituals)gold.deathrattle=true;
      if(gold.mission){
        gold.missionDone=three.some(u=>u.missionDone);
        gold.missionProgress=Math.max(...three.map(u=>u.missionProgress||0));
        if(gold.missionDone)gold.ruleText='Задание выполнено.';
      }
      const magneticParts=three.flatMap(u=>u.returningMagneticParts||[]);
      if(magneticParts.length){gold.returningMagneticParts=magneticParts;gold.deathrattle=true;}
      MinionInfo.mergeGems(gold,three);
      gold.darkGifts=three.flatMap(u=>u.darkGifts||[]);gold.giftState={};gold.discardGroups=[...new Set(three.flatMap(u=>u.discardGroups||[]))];gold.aphProgress=Math.max(...three.map(u=>u.aphProgress||0));gold.keywords=[...new Set(three.flatMap(u=>u.keywords))];if(three.some(u=>u.spellTemp)){gold.spellTemp={a:three.reduce((n,u)=>n+(u.spellTemp?.a||0),0),h:three.reduce((n,u)=>n+(u.spellTemp?.h||0),0),keywords:[...new Set(three.flatMap(u=>u.spellTemp?.keywords||[]))].filter(k=>!three.some(u=>u.keywords.includes(k)&&!u.spellTemp?.keywords.includes(k)))};}
      Minions.stateBonus(gold,p);Ab.sync(r,p,[gold]);give(r,p,gold); notify(r,p.name+' собрал золотую карту: '+c.name); matches=matches.filter(u=>!ids.has(u.uid));
    }
  }
}
function discover(r,p,tier,tribe=null,mode={zone:'hand'}) {
  const options=discoverOptions(r,Math.min(6,Math.max(1,tier)),true,tribe);
  if(options.length){p.discoveries.push(options);p.discoveryModes.push(mode);}
}
function consume(r,p,recipient,count=1) {
  for(let i=0;i<count;i++) {
    const u=pick(r,p.shop.filter(Boolean)); if(!u)return;
    buff(recipient,u.attack,u.health); release(r,u); p.shop[p.shop.indexOf(u)]=null;
  }
}
function token(r,tribe,attack=1,health=1) {
  const u={ id:'token_'+tribe, uid:'u'+(++r.seq),name:{beast:'Лесной котёнок',demon:'Бес разлома',mech:'Запасной бот',murloc:'Мурлочонок',dragon:'Искра',elemental:'Искра стихии',pirate:'Матрос',naga:'Морской дух',quilboar:'Колючий дух',undead:skeleton.name,aberration:'Порождение Бездны',all:'Слияние'}[tribe],tribe,tier:1,attack,health,icon:tribes[tribe]?.icon||'💠',image:tribe==='aberration'?null:'assets/cards/'+(tribes[tribe]?tribe:r.activeTribes[0])+'-0.png',keywords:[],effect:'',text:'Призванное существо.',golden:false,copies:0 };
  return tribe==='all'?Object.assign(u,tokenArt.amalgam.art):u;
}
const battlecries=['token','selfDamage','consume','consumeAll','battleTribe','battleTribe2','battleTribeBig','discover','coin',...cards.filter(c=>c.battlecry&&!c.seasonCard).map(c=>c.effect)];
function battlecry(r,p,u,args={}) {
  const repeat=u.battlecry||u.editorAbility?.trigger==='play'||u.learnedSpell||battlecries.includes(u.effect)?Math.max(Minions.strongestRepeat(p.board,96786),1)+(Season.state(p).extraBattlecryRound===r.round?1:0):1;
  for(let i=0;i<repeat;i++){battlecryOnce(r,p,u,args);editorEffect('play',p,u);}
}
function battlecryOnce(r,p,u,args={}) {
  if(u.official||u.learnedSpell||u.seasonCard&&u.battlecry){Minions.battlecry(r,p,u,args);Ab.battlecry(r,p,u);Ab.onBattlecry(r,p,u);return;}
  const n=u.golden?2:1;
  if(u.effect==='token'&&p.board.length<7)p.board.push(token(r,u.tribe,n,n));
  if(u.effect==='selfDamage')damageHero(p,2*n);
  if(u.effect==='consume')consume(r,p,u,n);
  if(u.effect==='consumeAll')consume(r,p,u,2*n);
  const amount={battleTribe:1,battleTribe2:2,battleTribeBig:3}[u.effect];
  if(amount)tribeBuff(p,u.tribe,amount*n,amount*n,u.uid);
  if(u.effect==='discover')discover(r,p,p.tier-1);
  if(u.effect==='coin')p.gold+=n;
  if(battlecries.includes(u.effect)){
    for(const other of [...p.board]) {const k=other.golden?2:1;if(other.effect==='battlecryGrow')buff(other,k,k);if(other.effect==='battlecryTribe')tribeBuff(p,'dragon',2*k,2*k);if(other.effect==='battlecryMurloc')tribeBuff(p,'murloc',2*k,2*k);}
  }
}
function rewardTriple(r,p,u){if(u.golden&&!u.rewarded){u.rewarded=true;if(Powers.has(p,'pairTriples'))give(r,p,Spells.make(r,'spell_104436'));else Spells.tripleReward(r,p);}}
function playUnit(r,p,uid,args={}) {
  const index=p.hand.findIndex(u=>u.uid===uid); if(index<0)fail('Нет такой карты в руке.');
  if(p.hand[index].unlockSpent>p.stats.spent)fail('Для этой карты нужно потратить ещё '+(p.hand[index].unlockSpent-p.stats.spent)+' золота.');
  if(p.hand[index].lockedUntil>r.round)fail('Карта станет доступна в раунде '+p.hand[index].lockedUntil+'.');
  const card=p.hand[index];Minions.validatePlay(r,p,card,args);
  if(args.magnetize){if(!card.keywords.includes('magnetic'))fail('У карты нет магнетизма.');const target=p.board.find(u=>u.uid===args.target&&(hasTribe(u,'mech')||(card.magneticUndead&&hasTribe(u,'undead'))));if(!target)fail('Выберите ваш механизм.');p.hand.splice(index,1);Minions.magnetize(r,p,card,target);rewardTriple(r,p,card);mergeTriples(r,p);return;}
  if(p.board.length>=7)fail('На поле максимум 7 существ. Сначала продайте одно.');
  const position=args.position===undefined?p.board.length:args.position;
  if(!Number.isInteger(position)||position<0||position>p.board.length)fail('Недопустимое место на поле.');
  const [u]=p.hand.splice(index,1); p.board.splice(position,0,u);
  own(p,u);p.stats.summoned=(p.stats.summoned||0)+1;
  battlecry(r,p,u,args);
  for(const other of p.board.filter(x=>x.uid!==u.uid)) {
    const k=other.golden?2:1;
    if((other.effect==='demonPlay'&&u.tribe==='demon')||(other.effect==='murlocPlay'&&u.tribe==='murloc'))buff(other,k,k);
    const t={elementalPlay:'elemental',piratePlay:'pirate',nagaPlay:'naga',quilboarPlay:'quilboar'}[other.effect];
    if(t&&hasTribe(u,t))buff(other,k,k);
    if(other.effect==='elementalPlayAll'&&hasTribe(u,'elemental'))tribeBuff(p,'elemental',k,k,other.uid);
  }
  Powers.onPlay(r,p,u);Minions.onPlay(r,p,u);Ab.onPlay(r,p,u);
  Modes.onPlay(r,p,u);Gifts.played(r,p);Powers.updateProgress(r,p);
  rewardTriple(r,p,u);
  mergeTriples(r,p);
  if(p.health<=0)eliminate(r,p);
}
function eliminate(r,p) {
  if(p.place!==null)return;
  p.health=Math.max(0,p.health);
  p.place=r.players.filter(x=>x.health>0&&x.id!==p.id).length+1;
  r.eliminated.push({ id:p.id, name:p.name, hero:p.hero, tier:p.tier, board:copy(p.board),powerOwner:p.powerOwner,heroPowers:copy(p.heroPowers),heroState:copy(p.heroState),hs:copy(p.hs||{}),quest:copy(p.quest),trinkets:copy(p.trinkets),anomaly:p.anomaly });
  for(const s of Powers.states(p)){release(r,s.thorimMinion);delete s.thorimMinion;for(const locked of s.locked||[])release(r,locked.card);s.locked=[];}releaseShop(r,p); p.board.forEach(u=>release(r,u));p.hand.forEach(u=>release(r,u));
  p.discoveries.flat().forEach(u=>release(r,u));p.discoveries=[];
  p.discoveryModes=[];
  p.decisions=[];
  notify(r,p.name+' занимает '+p.place+' место.');if(r.phase==='recruit')Scouting.plan(r);
}
const buyCost=(r,p)=>Season.buyCost(r,p,Modes.buyCost(r,p,Powers.buyCost(r,p)));
function action(r,p,type,args={}) {
  [...p.board,...p.hand].forEach(u=>own(p,u));
  if(type==='matchSettings'){if(r.phase!=='lobby'||r.host!==p.id)fail('Настройки меняет ведущий до начала партии.');const hadBuddies=r.features.buddies;r.features=require('./match-modes').normalize(args.features);if(r.features.buddies&&!hadBuddies)Buddies.redraft(r);return;}
  if(type==='hero') {
    if(r.phase!=='lobby')fail('Героя можно выбрать до начала матча.');
    if(!p.heroOffers.includes(args.hero))fail('Герой не входит в вашу личную четвёрку.');
    if(r.players.some(x=>x.id!==p.id&&x.hero===args.hero))fail('Этот герой уже выбран.');
    p.hero=args.hero;delete p.heroPowers;p.heroState={};p.powerUses=0;p.armor=identityHero(p).armor;p.health=identityHero(p).health;return;
  }
  if(type==='start') { if(r.host!==p.id)fail('Матч запускает создатель комнаты.'); return start(r); }
    if(r.phase!=='recruit'||p.health<=0)fail('Сейчас нельзя менять армию.');
  if(type==='buyTimewarp'){Timewarp.buy(r,p,args.uid);return;}
  if(type==='closeTimewarp'){Timewarp.close(r,p);return;}
  if(type==='buddy'){if(p.ready||p.timewarp?.active)fail('Сейчас нельзя получить компаньона.');Buddies.buy(r,p);mergeTriples(r,p);return;}
  if((Powers.has(p,'afk')&&r.round<=2||(Powers.has(p,'faelin')||Powers.has(p,'amberEarlyTimewarp'))&&r.round===1)&&!['freeze','ready','chooseFeature','discover'].includes(type))fail('Ваш герой пропускает этот ход.');
  if(p.timewarp?.active&&type!=='chooseFeature')fail('Сначала завершите покупки в хрономалии.');
  if(type==='chooseFeature'){const spent=p.stats.spent;Modes.choose(r,p,args.uid,args.skip===true);Minions.onSpent(r,p,p.stats.spent-spent);Powers.checkThorim(r,p);Minions.sync(p);mergeTriples(r,p);Modes.check(r,p);return;}
  if(type==='ready'){if(r.players.filter(x=>!x.bot&&x.health>0).length>1)fail('В сетевой партии бой начинается по таймеру.');if(p.discoveries.length)fail('Сначала завершите раскопку.');p.ready=!p.ready;return;}
  if(p.ready)fail('Сначала нажмите «Продолжить сбор».');
  if(p.discoveries.length&&type!=='discover'&&!(p.hand.length>=10&&['play','cast','sell'].includes(type)))fail('Сначала выберите карту раскопки.');
  const spentBefore=p.stats.spent;
  if(type==='buy') {
    const index=p.shop.findIndex(u=>u&&u.uid===args.uid);
    const cost=buyCost(r,p);if(index<0)fail('Это существо уже недоступно.');if(p.gold<cost)fail('Недостаточно золота для покупки.');if(p.hand.length>=10)fail('В руке максимум 10 карт.');
    const u=p.shop[index];u.paidCost=cost;p.gold-=cost;p.stats.spent+=cost;give(r,p,u);p.shop[index]=null;p.stats.buys++;p.stats.boughtTiers+=u.tier;p.boughtThisRound++;if(u.battlecry||battlecries.includes(u.effect))p.stats.battlecryBuys++;Minions.stateBonus(u,p);
    Minions.onBuy(r,p,u);Powers.onBuy(r,p,u);Modes.onBuy(r,p,u);mergeTriples(r,p);
  } else if(type==='buySpell')Spells.buy(r,p,args.uid);
  else if(type==='cast')Spells.cast(r,p,args.spell||args.uid,{uid:args.target,choice:args.choice});
  else if(type==='play'){if(p.hand.find(u=>u.uid===args.uid)?.kind==='spell')Spells.cast(r,p,args.uid,{uid:args.target,choice:args.choice});else playUnit(r,p,args.uid,args);}
  else if(type==='sell') {
    const index=p.board.findIndex(u=>u.uid===args.uid);if(index<0)fail('Нет такого существа на поле.');
    const [u]=p.board.splice(index,1);release(r,u);p.gold+=Minions.sellValue(r,p,u);p.stats.sells++;Powers.onSell(r,p,u);Minions.onSell(r,p,u);Ab.onSell(r,p,u);
  } else if(type==='roll') {
    let cost=Powers.rollCost(r,p);const roller=Minions.healthRoller(p);if(cost>0&&roller){roller.malchezaarUses=(roller.malchezaarUses||0)+1;damageHero(p,cost,r);cost=0;}if(p.gold<cost)fail('Недостаточно золота для обновления.');
    p.gold-=cost;p.stats.spent+=cost;if(cost===0)Season.consumeRefresh(r,p);if(p.freeRefreshes>0)p.freeRefreshes--;else p.freeRoll=false;releaseShop(r,p);fillShop(r,p);
  } else if(type==='freeze'){p.frozen=!p.frozen;p.shop.filter(Boolean).forEach(u=>delete u.frozen);}
  else if(type==='upgrade') {
    if(p.tier===6)fail('Таверна уже максимального уровня.');if(p.gold<p.upgrade)fail('Недостаточно золота для улучшения.');
    p.gold-=p.upgrade;p.stats.spent+=p.upgrade;p.tier++;p.upgrade=[0,5,7,8,9,10,0][p.tier]+(Powers.has(p,'millhouse')&&p.tier<6?1:0);Powers.onUpgrade(r,p);
  } else if(type==='activate'){const u=p.board.find(u=>u.uid===args.uid);if(!u)fail('Нет такого существа на поле.');if(u.requiresDiscard&&!u.seasonCard&&u.ruleId!==104764)Ab.activate(r,p,u,args);else Minions.activate(r,p,u,args);mergeTriples(r,p);}
  else if(type==='power'){Powers.apply(r,p,args);mergeTriples(r,p);if(p.health<=0)eliminate(r,p);}
  else if(type==='move') {
    const from=p.board.findIndex(u=>u.uid===args.uid);const to=Number(args.to);
    if(from<0||!Number.isInteger(to)||to<0||to>=p.board.length)fail('Неверная позиция.');
    const [u]=p.board.splice(from,1);p.board.splice(to,0,u);
  } else if(type==='discover') {
    const choices=p.discoveries[0];const u=choices?.find(x=>x.uid===args.uid);if(!u)fail('Неверная карта раскопки.');
    const mode=p.discoveryModes[0]||{zone:'hand'};
    if(!['shop','thorim','heroLocked','transform','crew','magnetic-part'].includes(mode.zone)&&p.hand.length>=10)fail('В руке нет места: раскопка требует свободный слот.');
    p.discoveries.shift();p.discoveryModes.shift();choices.filter(x=>x.uid!==u.uid).forEach(x=>release(r,x));
    if(mode.zone==='heroLocked'){Powers.setLocked(r,p,u,mode);}else if(Season.resolveDiscovery(r,p,u,mode)){}else if(mode.zone==='thorim'){Powers.setThorim(r,p,u,mode.powerId);}else if(mode.zone==='shop')p.shop[mode.index]=u;else{buff(u,mode.buff||0,mode.buff||0);if(mode.golden){u.attack+=catalog[u.id].attack;u.health+=catalog[u.id].health;u.golden=true;u.rewarded=true;}give(r,p,u);Minions.stateBonus(u,p);if(mode.darkGift)Gifts.chosen(r,p,u);if(mode.damageByTier)damageHero(p,u.tier,r);}Minions.onDiscover(r,p,u);Modes.onDiscover(r,p,u);mergeTriples(r,p);
  } else fail('Неизвестное действие.');
  Minions.onSpent(r,p,p.stats.spent-spentBefore);Powers.checkThorim(r,p);Minions.sync(p);Ab.sync(r,p);if(p.health<=0)eliminate(r,p);
  Modes.check(r,p);
}
function start(r) {
  if(r.phase!=='lobby')fail('Игра уже идёт.');
  if(r.players.some(p=>p.hero&&heroes.find(h=>h.id===p.hero)?.duosOnly))fail('Герои Дуэтов не доступны в одиночном режиме.');
  if(r.players.some(p=>!p.bot&&!p.hero))fail('Все игроки должны выбрать одного из четырёх героев.');
  while(r.players.length<8){const p=player('Постоялец '+(r.players.length+1),true);dealHeroes(r,p);p.hero=pick(r,p.heroOffers);p.armor=heroOf(p).armor;p.health=heroOf(p).health;r.players.push(p);}
  Modes.initialize(r);
  r.players.forEach(p=>{p.maxGold=rules.maxGold;Powers.initialize(r,p);});
  r.phase='recruit';nextRecruit(r);
}
function roundGold(r,p) {
  const base=Math.min(rules.maxGold,rules.startingGold+Math.max(0,r.round-1)*rules.goldPerRound);
  return Math.max(0,base+p.maxGold-rules.maxGold);
}
function nextRecruit(r) {
  const alive=r.players.filter(p=>p.health>0);
  if(alive.length<=1){r.phase='finished';r.finishedAt=r.finishedAt||Date.now();r.deadline=null;r.winner=alive[0]?.id||null;if(alive[0])alive[0].place=1;return;}
  r.phase='recruit';r.round++;r.deadline=Date.now()+r.seconds*1000;
  Scouting.plan(r);
  for(const p of alive) {
    p.gold=roundGold(r,p)+p.extraGold;p.extraGold=0;p.ready=false;p.powerUsed=false;p.powerUses=0;p.freeRoll=true;p.boughtThisRound=0;Minions.onRound(r,p);
    [...p.board,...p.hand,...p.shop.filter(Boolean)].forEach(u=>{if(u.invocationKeywords){u.keywords=u.keywords.filter(k=>!u.invocationKeywords.includes(k));delete u.invocationKeywords;}if(u.tempAttack){u.attack-=u.tempAttack;delete u.tempAttack;}if(u.tempReborn){u.keywords=u.keywords.filter(k=>k!=='reborn');delete u.tempReborn;}});
    if(r.round>1&&p.tier<6)p.upgrade=Math.max(0,p.upgrade-1);
    if(p.frozen){p.shop=p.shop.filter(Boolean);if(p.spellOnlyShop){while(p.shopSpells.length<Spells.slots(p))p.shopSpells.push(Spells.drawSpell(r,p));}else{while(p.shop.length<shopSize(p)){const u=drawShop(r,p);if(p.shopBuff)buff(u,p.shopBuff,p.shopBuff);p.shop.push(u);}while(p.shopSpells.length<Spells.slots(p))p.shopSpells.push(Spells.drawSpell(r,p));}p.frozen=false;}
    else {const kept=p.shop.filter(u=>u?.frozen);if(kept.length){p.shop.filter(u=>u&&!u.frozen).forEach(u=>release(r,u));p.shop=kept;kept.forEach(u=>delete u.frozen);p.shopSpells=[];while(p.shop.length<shopSize(p))p.shop.push(drawShop(r,p));Spells.fill(r,p);}else{releaseShop(r,p);fillShop(r,p);}}
    Powers.onRound(r,p);
    Modes.onRound(r,p);Timewarp.onRound(r,p);mergeTriples(r,p);
  }
  alive.filter(p=>p.bot).forEach(p=>botTurn(r,p));
}
function endTurn(r,p) {
  Modes.settle(r,p);
  // Triggers resolve left-to-right on the permanent board.
  const repeats=Minions.strongestRepeat(p.board,101314)+Modes.extraEnd(p)+Season.bonus(p,'extraEndTurnTriggers','extra');
  for(let repeat=0;repeat<repeats;repeat++){
  for(const u of [...p.board]) {
    editorEffect('end',p,u);
    const n=u.golden?2:1;
    if(u.emberGrowth)buff(u,u.emberGrowth,u.emberGrowth);
    if(u.effect==='endAttack')buff(u,n,0);
    if(u.effect==='endSelf')buff(u,2*n,2*n);
    if(u.effect==='endTribe')tribeBuff(p,u.tribe,n,n,u.uid);
    if(u.effect==='endTribeBig')tribeBuff(p,u.tribe,2*n,2*n,u.uid);
    if(u.effect==='endConsume'){for(let i=0;i<n;i++){const t=pick(r,p.board.filter(c=>c.tribe==='demon'));if(t)consume(r,p,t);}}
    if(u.effect==='endCoin')p.extraGold+=n;
  }
  Powers.onEnd(r,p);Minions.onEnd(r,p);Ab.onEnd(r,p);
  Modes.onEnd(r,p);
  }
  // A timed-out discovery chooses the first card. It never stalls a LAN match.
  while(p.discoveries.length){const choices=p.discoveries.shift(),mode=p.discoveryModes.shift()||{zone:'hand'};const u=choices.shift();choices.forEach(x=>release(r,x));if(mode.zone==='heroLocked'){Powers.setLocked(r,p,u,mode);}else if(Season.resolveDiscovery(r,p,u,mode)){}else if(mode.zone==='thorim'){Powers.setThorim(r,p,u,mode.powerId);}else if(mode.zone==='shop')p.shop[mode.index]=u;else if(p.hand.length<10){buff(u,mode.buff||0,mode.buff||0);if(mode.golden){u.attack+=catalog[u.id].attack;u.health+=catalog[u.id].health;u.golden=true;u.rewarded=true;}give(r,p,u);Minions.stateBonus(u,p);if(mode.darkGift)Gifts.chosen(r,p,u);if(mode.damageByTier)damageHero(p,u.tier,r);Minions.onDiscover(r,p,u);Modes.onDiscover(r,p,u);}else release(r,u);}
  mergeTriples(r,p);
}
function botTurn(r,p) {
  if(Powers.has(p,'afk')&&r.round<=2||Powers.has(p,'faelin')&&r.round===1){Modes.settle(r,p);return;}
  for(let i=0;i<6&&(i===0||p.decisions?.length||p.timewarp?.active);i++){Timewarp.auto(r,p);Modes.settle(r,p);}
  if(r.features.buddies&&Buddies.cost(r,p)===0&&p.hand.length<9)Buddies.buy(r,p);
  function castSpells(){for(const s of [...p.hand].filter(u=>u.kind==='spell')){try{action(r,p,'cast',{spell:s.uid,target:Spells.autoArgs(r,p,s).uid,choice:Spells.autoArgs(r,p,s).choice});}catch{}if(p.discoveries.length)break;}}
  const score=u=>(u.attack||0)+(u.health||0)+((u.keywords||[]).includes('shield')?4:0)+u.tier+(p.board.some(x=>x.tribe===u.tribe)?3:0);
  let guard=0;
  function settleDiscoveries(){
    while(p.discoveries.length&&guard++<100){
      if(p.hand.length>=10&&!['shop','thorim','heroLocked','transform','crew'].includes(p.discoveryModes[0]?.zone)){
        castSpells();if(p.hand.length<10)continue;const playable=p.hand.find(u=>u.kind!=='spell'&&!(u.lockedUntil>r.round)&&Minions.canAutoPlay(p,u));if(!playable)return;
        if(p.board.length>=7&&!Minions.autoPlayArgs(p,playable).magnetize){const target=Minions.autoPlayArgs(p,playable).target;const weak=[...p.board].filter(u=>u.uid!==target).sort((a,b)=>score(a)-score(b))[0];action(r,p,'sell',{uid:weak.uid});}
        if(p.board.length>=7&&!Minions.autoPlayArgs(p,playable).magnetize)continue;action(r,p,'play',{uid:playable.uid,...Minions.autoPlayArgs(p,playable)});if(p.health<=0)return;
      }else{const opts=p.discoveries[0];action(r,p,'discover',{uid:[...opts].sort((a,b)=>score(b)-score(a))[0].uid});}
    }
  }
  function settle(){
    for(let i=0;i<6&&(p.decisions?.length||p.timewarp?.active);i++){Timewarp.auto(r,p);Modes.settle(r,p);}
    for(const u of [...p.board].filter(t=>t.requiresDiscard&&t.activationRound!==r.round)){const card=[...p.hand].sort((a,b)=>(a.spellEffect==='sludge'?-100:score(a))-(b.spellEffect==='sludge'?-100:score(b)))[0];if(card){try{action(r,p,'activate',{uid:u.uid,discard:card.uid});}catch{}}}
    castSpells();settleDiscoveries();if(p.discoveries.length||p.health<=0)return;
    while(p.hand.some(u=>u.kind!=='spell'&&!(u.lockedUntil>r.round)&&Minions.canAutoPlay(p,u))&&guard++<100) {
      castSpells();settleDiscoveries();if(p.discoveries.length||p.health<=0)return;
      const playable=p.hand.find(u=>u.kind!=='spell'&&!(u.lockedUntil>r.round)&&Minions.canAutoPlay(p,u));if(!playable)break;
      if(p.board.length>=7){const target=Minions.autoPlayArgs(p,playable).target;const weak=[...p.board].filter(u=>u.uid!==target).sort((a,b)=>score(a)-score(b))[0];if(score(playable)<=score(weak))break;action(r,p,'sell',{uid:weak.uid});}
      settleDiscoveries();if(p.discoveries.length||p.health<=0)return;if(!p.hand.includes(playable))continue;
      if(p.board.length>=7&&!Minions.autoPlayArgs(p,playable).magnetize)continue;action(r,p,'play',{uid:playable.uid,...Minions.autoPlayArgs(p,playable)});castSpells();
      settleDiscoveries();if(p.discoveries.length)return;
      if(p.health<=0)return;
    }
  }
  settle();
  if(p.discoveries.length||p.health<=0){p.ready=true;return;}
  if(p.tier<6&&r.round>1&&p.gold>=p.upgrade&&(p.board.length>=Math.min(5,r.round)||p.upgrade<=1)){action(r,p,'upgrade');}
  let rolls=0;
  while(p.gold>=Math.max(rules.buyCost,buyCost(r,p))&&guard++<100&&p.health>0) {
    if(p.discoveries.length){settle();if(p.discoveries.length)break;}
    const best=[...p.shop].filter(Boolean).sort((a,b)=>score(b)-score(a))[0];
    const rollBudget=rules.buyCost+Powers.rollCost(r,p);
    if(!best){if(p.gold<rollBudget||rolls>=2)break;action(r,p,'roll');rolls++;continue;}
    if(p.hand.length>=9)break;
    if(p.board.length>=7){const weak=[...p.board].sort((a,b)=>score(a)-score(b))[0];if(score(best)<=score(weak)&&rolls<2&&p.gold>=rollBudget){action(r,p,'roll');rolls++;continue;}if(score(best)<=score(weak))break;}
    action(r,p,'buy',{uid:best.uid});settle();
  }
  for(const s of [...p.shopSpells]){if(p.gold>=Spells.price(r,p,s)&&p.hand.length<10&&!p.discoveries.length){try{Spells.validate(r,p,s,Spells.autoArgs(r,p,s));action(r,p,'buySpell',{uid:s.uid});settle();}catch{}}}
  for(const u of [...p.board].filter(u=>u.activationCost!==null&&u.activationCost!==undefined)){if(p.health<=0||p.discoveries.length)break;try{const target=u.ruleId===132794?p.shop.find(Boolean):[132915,133438].includes(u.ruleId)?[...p.board].filter(t=>t!==u&&!t.cannotGainStats).sort((a,b)=>score(b)-score(a))[0]:u.ruleId===132883?p.board.find(t=>t.battlecry):u.ruleId===132322?p.board.find(t=>t!==u&&hasTribe(t,'undead')):u.activationTarget&&u.seasonCard?p.board.find(t=>t!==u&&(!u.activationTribe||hasTribe(t,u.activationTribe))):p.board.find(t=>t.rally);action(r,p,'activate',{uid:u.uid,target:target?.uid,discard:u.requiresDiscard?[...p.hand].sort((a,b)=>(a.spellEffect==='sludge'?-100:score(a))-(b.spellEffect==='sludge'?-100:score(b)))[0]?.uid:undefined});settle();}catch{}}
  if(p.health>0) {
    for(const h of Powers.view(r,p)){try{if(h.canPower&&p.gold>=h.cost){const candidates=h.target==='shop'?p.shop.filter(Boolean):h.target==='shopCard'?[...p.shop.filter(Boolean),...p.shopSpells]:['minion','card'].includes(h.target)?[...p.board,...p.shop.filter(Boolean),...(h.target==='card'?p.shopSpells:[])]:p.board;const target=[...candidates].sort((a,b)=>score(b)-score(a))[0];action(r,p,'power',{powerId:h.key,uid:target?.uid,second:candidates.find(u=>u!==target)?.uid,choice:h.choices?.[0]});settle();}}catch{}}
    p.ready=true;
  }
}

function combat(r, left, right) {
  const initial=[copy(left.board),copy(right.board)];const teams=[copy(left.board),copy(right.board)];teams.flat().forEach(u=>{u.inCombat=true;u.maxHealth=u.health;u.peakHealth=u.health;u.maxAttack=u.attack;});const frames=[];const next=[0,0];
  const people=[left,right],handRecorder=require('./combat-hands').record(people);people.forEach(p=>{p.lastDeaths=[];});
  teams.forEach((team,side)=>team.forEach(u=>own(people[side],u)));
  people.forEach(p=>{p.hand||=[];p.discoveries||=[];p.discoveryModes||=[];p.shop||=[];p.stats||={spellsCast:0,spent:0};p.hs||={};});
  people.forEach((p,side)=>Minions.openCombat(p,()=>teams[side]));
  const contexts=people.map((p,side)=>Powers.beforeCombat(r,p,teams[side]));
  people.forEach((p,side)=>Spells.beforeCombat(r,p,teams[side],teams[1-side]));
  teams.flat().forEach(u=>{u.maxHealth=u.health;});
  people.forEach((p,side)=>{if(Powers.has(p,'deathwing')){teams[1-side].forEach(u=>buff(u,2,0));people[1-side].board.forEach(u=>buff(u,2,0));}});
  let pendingImpacts=[];const immediate=[];
  const push=(text,attack=null)=>{people.forEach(p=>Minions.captureKeywords(p));if(frames.length<240)frames.push({teams:copy(teams),handIndex:handRecorder.capture(),text,attack,impacts:pendingImpacts,deities:r.deityId?people.map(p=>Ab.view(r,p,true)):undefined});pendingImpacts=[];};
  const amount=u=>u.golden?2:1;
  const hit=(target,damage,poison=false,sourceSide=null,sourceUnit=null)=>{
    if(!target||target.health<=0||damage<=0)return false;
    if(target.keywords.includes('shield')){if(target.ruleId===134706)target.shieldHits=(target.shieldHits??(target.golden?4:3))-1;if(target.heroShieldHits)target.heroShieldHits--;if((target.ruleId!==134706||target.shieldHits<=0)&&!target.heroShieldHits){target.keywords=target.keywords.filter(k=>k!=='shield');Season.shieldLost(minionContext(teams[0].includes(target)?0:1),target);}pendingImpacts.push({uid:target.uid,damage:0,shield:true});Minions.stateBonus(target,people[teams[0].includes(target)?0:1]);return false;}
    const dealt=Math.max(0,Math.min(target.health,poison?target.health:damage));
    if(sourceSide!==null&&people[sourceSide].stats){people[sourceSide].stats.damage+=dealt;if(sourceUnit)Powers.damageDealt(r,people[sourceSide],dealt);}
    pendingImpacts.push({uid:target.uid,damage:poison?Math.max(0,target.health):damage,poison});
    target.health=poison?0:target.health-damage;if(sourceUnit&&sourceSide!==null&&dealt>0)Minions.damageDealt(minionContext(sourceSide),sourceUnit,damage);if(target.health<=0){target.lastDamager=sourceUnit?.uid||null;if(sourceUnit&&sourceSide!==null){Powers.onKill(r,people[sourceSide],sourceUnit,target,contexts[sourceSide]);Season.kill(minionContext(sourceSide),sourceUnit,target);}}if(sourceSide!==null&&damage>0)Minions.damaged(minionContext(teams[0].includes(target)?0:1),target);return true;
  };
  function summon(side,unit,index) {
    if(!unit)return;
    if(teams[side].length>=7){Season.summonOverflow(minionContext(side),unit);return;}
    unit.inCombat=true;unit.maxHealth=unit.health;unit.peakHealth=unit.health;unit.maxAttack=unit.attack;own(people[side],unit);Powers.onSummon(r,people[side],unit);Minions.onSummon(minionContext(side),unit);
    own(people[side],unit);people[side].stats.summoned=(people[side].stats.summoned||0)+1;
    for(const u of teams[side]) {
      if(u.effect==='summonBuff'&&unit.tribe==='beast')buff(unit,3*amount(u),3*amount(u));
      if(u.effect==='shieldReset'&&unit.tribe==='mech'){if(!u.keywords.includes('shield'))u.keywords.push('shield');buff(u,amount(u),0);}
    }
    teams[side].splice(Math.min(index,teams[side].length),0,unit);if(unit.immediateAttack)immediate.push({side,uid:unit.uid});
    return true;
  }
  function minionContext(side,index=0){return {r,p:people[side],team:teams[side],enemy:teams[1-side],index,summon:(u,i)=>summon(side,u,i),hit:(target,damage,source)=>hit(target,damage,false,side,source),triggerDeath:u=>{for(let i=0,n=Minions.deathRepeats(teams[side].filter(t=>t.health>0));i<n;i++)deathrattle(side,u,Math.max(0,teams[side].indexOf(u)),true);}};}
  function deathrattle(side,u,index,triggered){
    const n=amount(u),enemy=1-side;
    Minions.death(minionContext(side,index),u,triggered);
    editorEffect('death',people[side],u,teams[side]);
    const val={deathTribe:2,deathTribeBig:5}[u.effect];
    if(val)teams[side].filter(x=>x.tribe===u.tribe).forEach(x=>buff(x,val*n,val*n));
    if(u.effect==='deathBolt')hit(pick(r,teams[enemy]),4*n,false,side,u);
    if(u.effect==='deathBoltBig')teams[enemy].forEach(x=>hit(x,5*n,false,side,u));
    const spawns={spawn1:[1,1,1],spawn2:[2,1,1],spawnBig:[1,6,6],spawnDemon:[2,3,3],spawnMech:[2,4,4]}[u.effect];
    if(spawns)for(let i=0;i<spawns[0]*n;i++)summon(side,token(r,u.tribe,spawns[1],spawns[2]),index+i);
    if(u.effect==='handSummon'){const card=people[side].hand?.find(x=>x.kind!=='spell'&&!(x.lockedUntil>r.round));if(card){const v=Powers.clone(r,card);if(!v.keywords.includes('shield'))v.keywords.push('shield');summon(side,v,index);}}
    
    for(const saved of u.deathEffects||[]){if(saved.ruleId)Minions.death(minionContext(side,index),saved,true);editorEffect('death',people[side],saved,teams[side]);const val={deathTribe:2,deathTribeBig:5}[saved.effect];if(val)teams[side].filter(x=>hasTribe(x,u.tribe)).forEach(x=>buff(x,val*saved.n,val*saved.n));if(saved.effect==='deathBolt')hit(pick(r,teams[enemy]),4*saved.n,false,side,u);if(saved.effect==='deathBoltBig')teams[enemy].forEach(x=>hit(x,5*saved.n,false,side,u));const sp={spawn1:[1,1,1],spawn2:[2,1,1],spawnBig:[1,6,6],spawnDemon:[2,3,3],spawnMech:[2,4,4]}[saved.effect];if(sp)for(let i=0;i<sp[0]*saved.n;i++)summon(side,token(r,u.tribe,sp[1],sp[2]),index+i);}
  }
  function deaths() {
    let cycles=0;
    while(teams.some(t=>t.some(u=>u.health<=0))&&cycles++<100) {
      const dead=[];
      let reappeared=false,deathrattles=false;
      for(let side=0;side<2;side++) {
        teams[side].forEach((u,i)=>{if(u.health<=0)dead.push({u,side,index:i});});
        teams[side]=teams[side].filter(u=>u.health>0);
      }
      for(const {u,side,index} of dead) {
        const n=amount(u),enemy=1-side;
        people[side].lastDeaths.push(copy(u));
        people[side].stats.deaths=(people[side].stats.deaths||0)+1;people[enemy].stats.kills=(people[enemy].stats.kills||0)+1;Season.friendlyDeath(minionContext(side,index),u);
        const repeats=Minions.deathRepeats(teams[side].filter(t=>t.health>0));for(let i=0;i<repeats;i++)deathrattle(side,u,index,i>0);
        if(Minions.hasDeathrattle(u)){
          deathrattles=true;
          teams[side].filter(x=>x.effect==='fish').forEach(x=>{x.deathEffects=(x.deathEffects||[]).concat({...copy(u),copies:0,effect:u.effect,n,attack:u.attack,health:Math.max(1,catalog[u.id]?.health||1)},...(u.deathEffects||[]));});
        }
        if(u.tribe==='beast')teams[side].filter(x=>x.effect==='hyena').forEach(x=>buff(x,2*amount(x),amount(x)));
        if(u.keywords.includes('reborn')){
          const reborn=Minions.rebornCopy(r,u);
          if(summon(side,reborn,index)){Minions.reborn(minionContext(side,index),reborn);reappeared=true;}
        }
        for(const v of Powers.onDeath(r,people[side],u,teams[side],contexts[side],false))summon(side,v,index);
        Ab.onDeath(minionContext(side,index),u);Modes.check(r,people[side],teams[side]);Modes.check(r,people[enemy],teams[enemy]);
      }
      if(startEffectsResolved)for(let side=0;side<2;side++)fillCombatSpace(side);
      const effects=[deathrattles?'Предсмертные хрипы':null,reappeared?'Перерождение':null].filter(Boolean);
      push(effects.join(' · ')||'Существа погибают');
    }
  }
  let startEffectsResolved=false;
  function fillCombatSpace(side){const ctx=minionContext(side);Ab.fillCombatSpace(ctx);Minions.fillCombatSpace(ctx);Season.fillCombatSpace(ctx);fillPowerSpace(side);}
  function fillPowerSpace(side){if(teams[side].length>=7)return;for(const slot of Powers.slots(people[side])){const s=slot.state;if(s.tavishRound===r.round&&s.tavishCard){const victim=pick(r,teams[1-side].filter(u=>u.health>0));if(victim){const projectile=Powers.clone(r,s.tavishCard);projectile.immediateAttack=true;projectile.forcedTarget=victim.uid;summon(side,projectile,teams[side].length);delete s.tavishCard;push('Тавиш выпускает существо в бой');}}}if(teams[side].length<7)for(const v of Powers.onDeath(r,people[side],null,teams[side],contexts[side]))summon(side,v,teams[side].length);}
  for(let side=0;side<2;side++)Ab.beginCombat(r,people[side],()=>teams[side]);
  push('Армии вступают в бой');
  for(let side=0;side<2;side++){
    for(const slot of Powers.slots(people[side])){const s=slot.state;
    if(s.teronRound===r.round){const u=teams[side].find(u=>u.uid===s.teronUid);if(u){contexts[side].powers[slot.key].revive=Powers.clone(r,u);u.health=0;}}
    }
  }
  for(let side=0;side<2;side++)for(const u of [...teams[side]]) {
    if(u.effect==='startTribe')teams[side].filter(x=>x.tribe===u.tribe&&x.uid!==u.uid).forEach(x=>buff(x,3*amount(u),3*amount(u)));
    if(u.effect==='startBolt')hit(pick(r,teams[1-side]),2*amount(u),false,side);
  }
  for(let side=0;side<2;side++)Powers.startCombat(r,people[side],minionContext(side));
  for(let side=0;side<2;side++){Modes.beforeCombat(r,people[side],minionContext(side));Minions.beginCombat(minionContext(side));}
  startEffectsResolved=true;
  push('Эффекты начала боя');deaths();
  for(let side=0;side<2;side++)fillCombatSpace(side);
  let turn=teams[0].length===teams[1].length?(r.rng()<0.5?0:1):(teams[0].length>teams[1].length?0:1);
  let rounds=0;
  for(let side=0;side<2;side++)for(const u of teams[side].filter(u=>u.immediateAttack))if(!immediate.some(t=>t.uid===u.uid))immediate.push({side,uid:u.uid});
  while(teams[0].length&&teams[1].length&&rounds++<200) {
    const forced=immediate.shift();const side=forced?forced.side:turn,enemy=1-side;
    const living=teams[side].filter(u=>u.attack>0);if(!living.length){if(!teams[enemy].some(u=>u.attack>0))break;turn=enemy;continue;}
    let index=next[side]%teams[side].length;
    while(teams[side][index].attack<=0)index=(index+1)%teams[side].length;
    const attacker=forced?teams[side].find(u=>u.uid===forced.uid):teams[side][index];if(!attacker)continue;
    for(let strike=0;strike<(attacker.keywords.includes('windfury')?2:1);strike++) {
      if(!teams[side].some(u=>u.uid===attacker.uid)||!teams[enemy].length)break;
      const visible=teams[enemy].filter(u=>!u.keywords.includes('stealth'));if(!visible.length)break;
      const taunts=visible.filter(u=>u.keywords.includes('taunt'));
      const target=(attacker.forcedTarget?teams[enemy].find(u=>u.uid===attacker.forcedTarget&&u.health>0):null)||pick(r,taunts.length?taunts:visible);delete attacker.forcedTarget;const at=teams[enemy].indexOf(target);
      attacker.keywords=attacker.keywords.filter(k=>k!=='stealth');
      const neighbors=attacker.keywords.includes('cleave')?[teams[enemy][at-1],teams[enemy][at+1]].filter(Boolean):[];
      Season.attacked(minionContext(enemy,at),target);Powers.onDefend(r,people[enemy],target,minionContext(enemy,at));Modes.onAttack(minionContext(side),attacker);Minions.onAttack({...minionContext(side),target},attacker);Minions.rally({...minionContext(side),target},attacker);
      Modes.check(r,people[side],teams[side]);people.forEach(p=>Minions.captureKeywords(p));
      const beforeTargetHealth=target.health;
      const attackPoison=attacker.keywords.some(k=>['venom','poisonous'].includes(k));const targetPoison=target.keywords.some(k=>['venom','poisonous'].includes(k));
      if(people[side].stats)people[side].stats.attacks++;Powers.onAttack(r,people[side]);
      const a=hit(target,target.keywords.includes('resilient')?Math.ceil(attacker.attack/2):attacker.attack,attackPoison,side,attacker), b=attacker.immuneAttack||attacker.immuneWhileAttacking?false:hit(attacker,target.attack,targetPoison,enemy,target);
      if(a&&attackPoison)attacker.keywords=attacker.keywords.filter(k=>k!=='venom');
      if(b&&targetPoison)target.keywords=target.keywords.filter(k=>k!=='venom');
      neighbors.forEach(u=>hit(u,attacker.attack,false,side,attacker));
      if(attacker.ruleId===64189&&target.health<=0){const adjacent=[teams[enemy][at-1],teams[enemy][at+1]].filter(Boolean);if(adjacent.length)hit(pick(r,adjacent),Math.max(0,attacker.attack-beforeTargetHealth),false,side);}Minions.afterAttack(minionContext(side),attacker);
      
      
      push(attacker.name+' атакует '+target.name,{from:attacker.uid,to:target.uid,side});deaths();
    }
    const survivingIndex=teams[side].findIndex(u=>u.uid===attacker.uid);
    next[side]=survivingIndex>=0?survivingIndex+1:Math.min(index,Math.max(0,teams[side].length-1));
    turn=enemy;
  }
  const winner=teams[0].length&&!teams[1].length?0:teams[1].length&&!teams[0].length?1:-1;
  const damage=winner<0?0:Math.min(r.round<=10?15:Infinity,(winner===0?left.tier:right.tier)+teams[winner].reduce((n,u)=>n+u.tier,0));
  push(winner<0?'Ничья':(winner===0?left.name:right.name)+' побеждает · '+damage+' урона');
  const combatDeaths=copy([...left.lastDeaths,...right.lastDeaths]);
  people.forEach((p,side)=>{p.lastCombatBoard=copy(initial[side]);p.lastCombatDeaths=copy(combatDeaths);p.lastCombatOutcome=winner<0?'tie':winner===side?'win':'loss';Powers.afterCombat(r,p);Spells.afterCombat(p,winner,side,teams[side]);Season.afterCombat(r,p,teams[side]);Minions.finishCombat(p,teams[side],initial[side]);Modes.afterCombat(r,p,winner,side);Ab.endCombat(p);Ab.sync(r,p);});
  const finalHandIndex=handRecorder.capture();
  return { frames, handHistorySides:true,handHistory:handRecorder.histories,finalHandIndex, winner, damage, names:[left.name,right.name], heroes:[left.hero,right.hero] };
}
function damageHero(p,n,r=null,fromCombat=false) {
  n=Math.max(0,Number(n)||0);const beforeHealth=p.health,beforeArmor=p.armor||0;const absorbed=Math.min(beforeArmor,n),healthDamage=Math.min(beforeHealth,n-absorbed);
  p.armor=beforeArmor-absorbed;p.health=Math.max(0,beforeHealth-healthDamage);
  let cancelled=0;if(!fromCombat&&Minions.preventDamage(p,n)){p.armor=beforeArmor;p.health=beforeHealth;cancelled=n;}if(r&&!fromCombat)Minions.onHeroDamage(r,p,n);
  return p.lastDamage={amount:n,absorbed:cancelled?0:absorbed,healthDamage:cancelled?0:healthDamage,cancelled,beforeHealth,beforeArmor,at:Date.now()};
}
function beginCombat(r) {
  let alive=r.players.filter(p=>p.health>0);if(alive.length<=1){nextRecruit(r);return;}alive.forEach(p=>{Timewarp.close(r,p);Modes.settle(r,p);endTurn(r,p);});alive.filter(p=>p.health<=0).forEach(p=>eliminate(r,p));alive=alive.filter(p=>p.health>0);if(alive.length<=1){nextRecruit(r);return;}
  const pairs=Scouting.pairs(r);
  let playbackMs=0;const wagerResults=[];
  for(const [a,b] of pairs) {
    Scouting.remember(r,a,b);if(b.id!=='ghost')Scouting.remember(r,b,a);
    a.previousOpponent=copy(b.board);if(b.id!=='ghost')b.previousOpponent=copy(a.board);
    if(b.id==='ghost'){[...(b.board||[]),...(b.hand||[]),...(b.shop||[])].filter(Boolean).forEach(u=>{u.copies=0;});}
    const result=combat(r,a,b);wagerResults.push({a:a.id,b:b.id,winner:result.winner<0?'tie':result.winner===0?a.id:b.id});if(b.id==='ghost'){[...(b.hand||[]),...(b.shop||[]),...(b.discoveries||[]).flat()].filter(Boolean).forEach(u=>release(r,u));}playbackMs=Math.max(playbackMs,CombatPlayback.timeline(result.frames,result).duration);
    result.round=r.round;result.ghost=b.id==='ghost';result.vitalsBefore=[a,b].map(p=>({health:p.health,armor:p.armor||0}));result.heroDamage=[null,null];
    if(result.winner===0&&b.id!=='ghost')result.heroDamage[1]=damageHero(b,result.damage,r,true);
    if(result.winner===1)result.heroDamage[0]=damageHero(a,result.damage,r,true);
    result.vitalsAfter=[a,b].map(p=>({health:p.health,armor:p.armor||0}));
    Buddies.afterCombat(r,a,result.winner===0||result.winner===-1);if(b.id!=='ghost')Buddies.afterCombat(r,b,result.winner===1||result.winner===-1);
    a.combat={...result,side:0};a.lastOpponent=b.id;
    if(b.id!=='ghost'){b.combat={...result,side:1};b.lastOpponent=a.id;}
  }
  Powers.resolveWagers(r,wagerResults);
  if(r.round>=25)alive.forEach(p=>damageHero(p,r.round-24,r,true));
  // Simultaneous knockouts share the placement at the start of that elimination wave.
  const dead=alive.filter(p=>p.health<=0);const placement=r.players.filter(p=>p.health>0).length+1;
  dead.forEach(p=>{r.players.forEach(x=>Powers.onEliminated(r,x,p));eliminate(r,p);p.place=placement;});
  r.phase='combat';r.combatStarted=Date.now();r.deadline=r.combatStarted+Math.max(8000,playbackMs+1800);
}
function tick(r,now=Date.now()) {
  if(r.phase==='recruit') {
    const humans=r.players.filter(p=>!p.bot&&p.health>0);
    if(now>=r.deadline||humans.length<=1&&humans.every(p=>p.ready)) { beginCombat(r);return true; }
  } else if(r.phase==='combat'&&now>=r.deadline){nextRecruit(r);return true;}
  return false;
}
function view(r,p) {
  const visible = { ...copy(p) };delete visible.token;
  visible.combat=require('./combat-hands').privateView(visible.combat);delete visible.opponentHistory;delete visible.heroState?.holmesAnswer;for(const slot of visible.heroPowers||[])delete slot.state.holmesAnswer;
  visible.deity=Ab.view(r,p,r.phase==='combat');delete visible.aberrationState;
  visible.board.forEach(u=>u.sellPrice=Minions.sellValue(r,p,u));
  visible.spellContext={conflagrationPerElemental:require('./RULE_SETTINGS.json').conflagrationPerElemental};
  visible.roundGold=roundGold(r,p);
  visible.rollHealthCost=Minions.healthRoller(p)&&Powers.rollCost(r,p)>0?Powers.rollCost(r,p):0;
  visible.shopSpells=visible.shopSpells.map(s=>({...s,buyPrice:Spells.price(r,p,s)}));
  visible.powers=Powers.view(r,p);visible.buddy=Buddies.view(r,p);visible.powerCost=Powers.cost(r,p);visible.canPower=Powers.available(r,p);visible.buyCost=buyCost(r,p);visible.rollCost=Powers.rollCost(r,p);
  return {code:r.code,ranked:r.players.filter(x=>x.ratingId).length>=2,phase:r.phase,round:r.round,host:r.host,seconds:r.seconds,deadline:r.deadline,serverNow:Date.now(),combatStarted:r.combatStarted,winner:r.winner,messages:r.messages,activeTribes:r.activeTribes,totalHeroes:heroes.length,features:r.features,anomaly:r.anomaly,canReady:r.players.filter(x=>!x.bot&&x.health>0).length<=1,nextOpponent:Scouting.next(r,p),me:visible,players:r.players.map(x=>({id:x.id,name:x.name,hero:x.hero,bot:x.bot,health:x.health,armor:x.armor,tier:x.tier,ready:x.ready,place:x.place,scouting:Scouting.info(p,x)})),heroOptions:p.heroOffers.map(id=>({...heroes.find(h=>h.id===id),taken:false}))};
}
function rehydrate(r){for(const p of r.players){Powers.slots(p);for(const u of [...p.board,...p.hand,...p.shop.filter(Boolean),...(p.discoveries||[]).flat()])own(p,u);}return r;}
module.exports={rules,gifts:()=>Gifts,heroCards:()=>HeroCards,creations:()=>Creations,rehydrate,aberrations:()=>Ab,modes:()=>Modes,season:()=>Season,powers:()=>Powers,timewarp:()=>Timewarp,buddies:()=>Buddies,discoverOptions,room,player,addPlayer,action,start,tick,view,combat,nextRecruit,beginCombat,unit,token,mergeTriples,release,draw,botTurn,catalog,heroOf,hasTribe,damageHero,poolCopies,minionRules:()=>Minions,spellUnit:(r,id)=>Spells.make(r,id)};
const Powers=require('./powers').create({heroes,timewarp:()=>Timewarp,season:()=>Season,give,discoverOptions,heroOf,content:()=>require('./public/hero-content'),powers:()=>Powers,own,cards,nextOpponent:Scouting.next,pairings:Scouting.pairs,spellDefinitions:()=>spells,makeSpell:(r,id)=>Spells.make(r,id),minions:()=>Minions,modes:()=>Modes,gifts:()=>Gifts,creations:()=>Creations,heroCards:()=>HeroCards,onRemoved:()=>{},randomSpell:(r,p)=>Spells.drawSpell(r,p),applySpell:(r,p,id,target)=>Spells.apply(r,p,id,{uid:target}),pick,shuffle,buff,tribeBuff,hasTribe,draw,unit,token,release,releaseShop,fillShop,discover,mergeTriples,battlecry,battlecries,catalog,fail,damageHero,spellGive:(r,p)=>give(r,p,Spells.drawSpell(r,p)),spellCopy:(r,p)=>Spells.make(r,p.lastSpell),spellRefresh:(r,p)=>{releaseShop(r,p);p.spellOnlyShop=true;Spells.fill(r,p);}});
const Spells=require('./spells').create({Powers:()=>Powers,HeroCards:()=>HeroCards,Gifts:()=>Gifts,Season:()=>Season,Ab:()=>Ab,Modes:()=>Modes,give,discoverOptions,tribes,spells,cards,pick,shuffle,draw,buff,hasTribe,catalog,unit,release,releaseShop,shopSize,fail,heroOf,battlecries,mergeTriples,clone:(r,u,...args)=>Powers.clone(r,u,...args),Minions:()=>Minions});
const Minions=require('./minions').create({ownerOf:u=>ownership.get(u),creations:()=>Creations,refresh:(r,p)=>{releaseShop(r,p);fillShop(r,p);},tribes,battlecry,Ab:()=>Ab,own,give,discoverOptions,cards,generatedMinions,catalog,buff,hasTribe,pick,draw,unit,token,release,fail,damageHero,editorEffect,clone:(r,u,...args)=>Powers.clone(r,u,...args),spellDefinitions:()=>spells,makeSpell:(r,id)=>Spells.make(r,id),applySpell:(r,p,id,target,board)=>Spells.apply(r,p,id,{uid:target,board})});

const Modes=require('./match-modes').create({powers:()=>Powers,creations:()=>Creations,season:()=>Season,mergeTriples,onSpent:(r,p,n)=>Minions.onSpent(r,p,n),give,own,fail,tribes,spells,pick,shuffle,buff,hasTribe,catalog,draw,discover,discoverOptions,unit,clone:(r,u,...args)=>Powers.clone(r,u,...args),spellUnit:(r,id)=>Spells.make(r,id),randomSpell:(r,p)=>Spells.drawSpell(r,p),minions:()=>Minions,prepareShop:(p,u)=>Minions.prepareShop(p,u),gem:(p,u,n)=>Minions.gem(p,u,n)});

const Ab=require('./aberrations').create({give,notify,fail,catalog,spells,pick,shuffle,buff,hasTribe,unit,token,draw,release,minions:()=>Minions,makeSpell:(r,id)=>Spells.make(r,id),applySpell:(r,p,id)=>Spells.apply(r,p,id)});

const HeroCards=require('./hero-card-effects').create({make:(r,id,g)=>Powers.make(r,id,g),clone:(r,u,...a)=>Powers.clone(r,u,...a),buff,pick,shuffle,hasTribe,unit,cards,give,own});
const Gifts=require('./dark-gifts').create({draw,release,buff,pick,shuffle,hasTribe,cards,unit,give,token,spell:(r,id)=>Spells.make(r,id),clone:(r,u,...a)=>Powers.clone(r,u,...a),golden:(r,p,u)=>Season.golden(r,p,u),battlecry,autoArgs:(p,u)=>Minions.autoPlayArgs(p,u),magnetize:(r,p,u,t)=>Minions.magnetize(r,p,u,t),minions:()=>Minions,endMinion:(r,p,u)=>{ordinaryMinionEnd(r,p,u);Season.endMinion(r,p,u);},randomSpell:(r,p)=>Spells.drawSpell(r,p)});
const Creations=require('./undead-creations').create({unit,draw,release,buff,pick,shuffle,hasTribe,cards,catalog,token,give,own});
const Buddies=require('./buddies').create({heroes,unit,give,shuffle,fail,spent:(r,p,n)=>Minions.onSpent(r,p,n)});
const Timewarp=require('./timewarp').create({pick,shuffle,unit,give,fail,mergeTriples,powers:()=>Powers,season:()=>Season,spell:(r,id)=>Spells.make(r,id)});
const Season=require('./season-effects').create({buff,hasTribe,pick,shuffle,draw,release,give,own,catalog,cards,generated:generatedMinions,spells,fail,unit,token,battlecry,matchLibrary:require('./public/match-library'),nextOpponent:Scouting.next,heroCards:()=>HeroCards,ownerOf:u=>ownership.get(u),creations:()=>Creations,refresh:(r,p)=>{releaseShop(r,p);fillShop(r,p);},powers:()=>Powers,buddies:()=>Buddies,aberrations:()=>Ab,minions:()=>Minions,damageHero,repeatEnd:(r,p,u)=>{ordinaryMinionEnd(r,p,u);Season.endMinion(r,p,u);},spell:(r,id)=>Spells.make(r,id),recast:(r,p,s,u)=>Spells.recast(r,p,s,u),applySpell:(r,p,id,target,board)=>Spells.apply(r,p,id,{uid:target,board}),triple:(r,p)=>{const u=Spells.make(r,'triple_reward');u.level=Math.min(6,p.tier+1);return u;},discoverOptions});
const baseMinionEnd=Minions.onEnd;
for(const name of ['validatePlay','battlecry','onPlay','onSell','onBuy','onBuySpell','onCast','onRoll','onRound','onEnd','onSpent','onDiscover','beginCombat','death','rally','onSummon','onAttack','afterAttack','damaged','reborn','finishCombat']){const original=Minions[name];Minions[name]=(...args)=>{if(name==='validatePlay')Season.validatePlay(...args);const result=original?.(...args);if(name!=='validatePlay')Season[name](...args);return result;};}
const seasonMagnet=Minions.magnetize;Minions.magnetize=(...args)=>{seasonMagnet(...args);Season.onMagnetize(...args);};
const seasonPrevent=Minions.preventDamage;Minions.preventDamage=(p,n)=>Season.preventDamage(p,n)||seasonPrevent(p,n);
const seasonActivate=Minions.activate;Minions.activate=(r,p,u,args)=>Season.activate(r,p,u,args)||seasonActivate(r,p,u,args);
const seasonAuto=Minions.autoPlayArgs;Minions.autoPlayArgs=(p,u)=>{const args=seasonAuto(p,u);if(u.seasonCard){if(u.rule==='discoverMagneticPart')args.target=p.board.find(t=>hasTribe(t,'mech'))?.uid;if(u.rule==='makeBuddyGolden')args.target=p.board.find(t=>t!==u&&t.buddy&&!t.golden)?.uid;if(u.rule==='makeDeathrattleFriendlyGolden')args.target=p.board.find(t=>t!==u&&t.deathrattle&&!t.golden)?.uid;if(u.rule==='transformIntoShopTargetCopy')args.target=p.shop.find(Boolean)?.uid;if(u.rule==='sellTargetSplitStatsToNeighbors')args.target=p.board.find(t=>t!==u)?.uid;}return args;};

const giftRound=Minions.onRound;Minions.onRound=(r,p)=>{giftRound(r,p);Gifts.onRound(r,p);};
const ordinaryMinionEnd=baseMinionEnd;
const giftEnd=Minions.onEnd;Minions.onEnd=(r,p)=>{giftEnd(r,p);HeroCards.onEnd(r,p);Gifts.onEnd(r,p);};
const giftStart=Minions.beginCombat;Minions.beginCombat=ctx=>{giftStart(ctx);HeroCards.beginCombat(ctx);Gifts.beginCombat(ctx);};
const giftRally=Minions.rally;Minions.rally=(ctx,u)=>{giftRally(ctx,u);HeroCards.rally(ctx,u);Gifts.rally(ctx,u);};
const giftDeath=Minions.death;Minions.death=(ctx,u,...args)=>{giftDeath(ctx,u,...args);HeroCards.death(ctx,u);Gifts.death(ctx,u);};
const giftFinish=Minions.finishCombat;Minions.finishCombat=(...args)=>{giftFinish(...args);Gifts.finishCombat(...args);};
const powerSpent=Minions.onSpent;Minions.onSpent=(r,p,n)=>{powerSpent(r,p,n);Powers.onSpent(r,p,n);for(const card of p.hand)if(card.unlockSpent&&card.unlockSpent<=p.stats.spent){delete card.unlockSpent;delete card.lockedUntil;}};

for(const name of ['battlecry','death','rally','onAttack','afterAttack','damaged','reborn']){const original=Minions[name];Minions[name]=(...args)=>{const u=name==='battlecry'?args[2]:args[1];const result=original(...args);Creations.extra(u,()=>original(...args));return result;};}

const destroyRecruitMinion=Minions.destroyRecruitMinion;Minions.destroyRecruitMinion=(r,p,u)=>{
  if(destroyRecruitMinion(r,p,u))Powers.recruitDeath(r,p);
};

const giftSync=Minions.sync;Minions.sync=(p,...args)=>{giftSync(p,...args);for(const u of [...p.board,...p.hand.filter(u=>u.kind!=='spell')])Gifts.sync(p,u);};

const creationValidate=Minions.validatePlay;Minions.validatePlay=(r,p,u,args)=>{creationValidate(r,p,u,args);Creations.extra(u,()=>creationValidate(r,p,u,args));};
const creationActivate=Minions.activate;Minions.activate=(r,p,u,args)=>Creations.activate(r,p,u,args,creationActivate);
