'use strict';
// One handler per published Solo hero. Hero identity and acquired-power state
// are kept separate by hero-power-system; no unrelated fallback rewards.
exports.create=(H,clone)=>{
 const {heroOf,pick,shuffle,buff,hasTribe,draw,unit,token,release,releaseShop,fillShop,fail}=H,copy=structuredClone;
 const id=p=>heroOf(p).id,S=p=>p.heroState||(p.heroState={}),key=(u,k)=>{if(u&&!u.keywords.includes(k))u.keywords.push(k);};
 const give=(r,p,u)=>H.give(r,p,u),card=rId=>Object.values(H.catalog).find(c=>c.ruleId===rId),content=()=>H.content();
 function make(r,rId,golden=false){const def=card(rId);if(!def)fail('В каталоге отсутствует связанная карта '+rId);const u=unit(r,def.id,golden);u.copies=0;u.poolCopies={};return u;}
 function spell(r,rId){const def=H.spellDefinitions().find(c=>c.ruleId===rId||c.officialId===rId);if(!def)fail('В каталоге отсутствует связанное заклинание '+rId);return H.makeSpell(r,def.id);}
 const coin=(r,p,count=1)=>{for(let i=0;i<count;i++)give(r,p,spell(r,104436));};
 function reward(r,p){const u=H.makeSpell(r,'triple_reward');u.level=Math.min(6,p.tier+1);u.tier=u.level;give(r,p,u);}
 function ordinary(r,p,tribe=null){return draw(r,p.tier,false,tribe);}
 function options(r,p,tier,tribe=null,count=3,predicate=null,mode={zone:'hand'}){const a=H.discoverOptions(r,tier,true,tribe,predicate);while(a.length>count)release(r,a.pop());if(a.length){p.discoveries.push(a);p.discoveryModes.push(mode);}return a;}
 function copies(r,p,list,{plain=true,preserve=false,count=3,mode={zone:'hand'}}={}){const a=shuffle(r,[...new Map(list.filter(u=>u&&!u.deity&&H.catalog[u.id]).map(u=>[u.id,u])).values()]).slice(0,count).map(u=>clone(r,u,plain,preserve));if(a.length){p.discoveries.push(a);p.discoveryModes.push(mode);}return a;}
 function decision(r,p,purpose,choices,extra={}){if(!choices.length)return;p.decisions||=[];p.decisions.push({kind:'heroChoice',purpose,slotKey:p._activePower,round:r.round,title:extra.title||heroOf(p).title,options:choices.map(c=>({...copy(c),uid:'hc'+(++r.seq)})),...extra});}
 const harborTier=p=>Math.min(6,p.tier+1,1+Math.floor(p.boughtThisRound/2));
 function definition(r,p){const h=heroOf(p),s=S(p),v={...h};
  if(h.id==='queen-azshara'&&(s.conquest||p.board.reduce((n,u)=>n+u.attack,0)>=30)){s.conquest=true;Object.assign(v,{title:'Наступление наг',text:'Раскопайте нагу.',passive:false,cost:1});}
  if(h.id==='ragnaros-the-firelord'&&s.unlocked)Object.assign(v,{title:'Сульфурас',text:'В конце вашего хода крайние левое и правое существа получают +8/+8.',passive:true});
  if(h.id==='lord-jaraxxus'&&s.portal)Object.assign(v,{title:'Портал в Круговерть Пустоты',text:'В начале вашего хода вы получаете 2 случайных демона.',passive:true});
  if(h.id==='kerrigan-queen-of-blades'){const stage=s.zergTier||1;v.cost=stage===1?6:8;v.passive=stage>=3;v.title=stage===1?'Омут рождения':stage===2?'Логово':'Улей';v.text=stage>=3?'Ваши зерги могут превращаться в зергов 2-го и 3-го уровня.':'Открывает зергов '+(stage+1)+'-го уровня. Каждый ход стоит на (1) меньше.';}
  if(h.id==='cariel-roame')v.text='Даёт '+(s.targets||1)+' случайным вашим существам +'+(s.attack||1)+' / +'+(s.health||1)+'. После каждого боя выберите улучшение.';
  if(h.effect==='amberEarlyTimewarp')v.text=p.stats.spent<36?'Карты из первого визита откроются после траты ещё '+(36-p.stats.spent)+' золота.':'Карты из первого визита открыты.';
  if(h.effect==='amberHarborSearch')v.text='Раскопайте существо уровня '+harborTier(p)+'. Каждые две покупки существ в этот ход повышают уровень раскопки.';
  if(h.id==='galewing'&&s.flight)v.text='Маршрут: '+s.flight.name+'. Прибытие на '+s.flight.due+'-м ходу.';
  return v;
 }
 function cost(r,p){const h=definition(r,p),s=S(p);let value=h.cost||0;if(h.id==='elise-starseeker')value+=s.totalUses||0;if(h.id==='patches-the-pirate')value=Math.max(0,value-(s.piratesDiscount||0));if(['farseer-nobundo','heistbaron-togwaggle','kerrigan-queen-of-blades'].includes(h.id))value=Math.max(0,value-(s.discount||0));return H.season().powerCost(r,p,value,h.effect);}
 function available(r,p){const h=definition(r,p),s=S(p);return !(h.id==='the-great-akazamzarak'&&(H.season().bonus(p,'betterSecrets','discoverCount')>0?content().pools.betterSecrets:content().pools.secrets).every(n=>(s.secrets||[]).includes(n)))&&!h.duosOnly&&!h.passive&&!(h.minTier&&p.tier<h.minTier)&&!(h.minRound&&r.round<h.minRound)&&!(s.nextPowerRound>r.round)&&!(h.once&&s.totalUses)&&!(h.maxTotal&&s.totalUses>=h.maxTotal)&&(p.powerUses||0)<((h.uses||1)+H.season().bonus(p,'extraPowerUsesPerTurn','extra'))&&!(h.id==='galewing'&&s.flight)&&!(p.decisions||[]).some(d=>d.kind==='heroChoice'&&d.slotKey===p._activePower);}
 function initialize(r,p){const h=heroOf(p),s=S(p);p.health=h.id==='patchwerk'?60:h.health||30;p.heroMaxHealth=p.health;p.armor=h.armor||0;s.acquiredRound=r.round||1;
  if(h.id==='millhouse-manastorm')p.upgrade++;
  const starter={ 'the-curator':59202,'nzoth':67213,'sneed':123014,'jim-raynor':118684,'kerrigan-queen-of-blades':120359 }[h.id];
  if(starter){const u=make(r,starter);if(p.board.length<7)p.board.push(u);else give(r,p,u);H.own(p,u);if(h.id==='jim-raynor')s.shipUid=u.uid;}
  if(h.id==='thorim-stormlord')options(r,p,7,null,3,null,{zone:'thorim',powerId:p._activePower});
  if(h.id==='ambassador-faelin')for(const tier of [6,4,2])options(r,p,tier,null,3,null,{zone:'heroLocked',powerId:p._activePower,unlockTier:tier});
  if(h.id==='artanis')decision(r,p,'protoss',shuffle(r,content().pools.protossInitial).slice(0,2).map(n=>make(r,n)),{title:'Артанис: выберите протосса'});
  if(h.id==='trastath-soul-parasite')H.gifts().discover(r,p,5,{unlockRound:7,powerId:p._activePower,hero:'trastath'});
  if(h.id==='sire-denathrius')H.modes().questOffers(r,p,2,'heroQuest',p._activePower);
 }
 function updateProgress(r,p){const s=S(p);if(id(p)==='queen-azshara'&&p.board.reduce((n,u)=>n+u.attack,0)>=30)s.conquest=true;checkThorim(r,p);}
 function onRound(r,p){const h=heroOf(p),s=S(p);if(s.round===r.round)return;s.round=r.round;s.bought=[];s.turnCards=0;s.copiedThisTurn=false;
  if(['farseer-nobundo','heistbaron-togwaggle','kerrigan-queen-of-blades'].includes(h.id)&&r.round>(s.acquiredRound||1))s.discount=(s.discount||0)+1;
  if(h.id==='a-f-kay'&&r.round<=2||(h.id==='ambassador-faelin'||h.effect==='amberEarlyTimewarp')&&r.round===1)p.gold=0;
  if(h.id==='a-f-kay'&&r.round===3){options(r,p,3);options(r,p,4);}
  if(h.id==='nozdormu'){p.freeRefreshes++;p.freeRoll=false;}
  if(h.id==='tickatus'&&r.round%4===0)H.season().prize(r,p,1,Math.min(4,r.round/4));
  if(h.id==='nightmare-lord-xavius'&&r.round%4===0)H.gifts().discover(r,p,null,{hero:'xavius'});
  if(h.id==='buttons'&&r.round===8)H.modes().trinketOffers(r,p,'greater');
  if(h.id==='marin-the-manager'&&r.round===5)H.modes().trinketOffers(r,p,'lesser');
  if(h.id==='king-mukla')for(const player of r.players.filter(t=>t.health>0))for(let i=0;i<(player===p?2:1);i++)give(r,player,H.makeSpell(r,'spell_105752'));
  if(h.id==='the-rat-king')s.ratTribe=pick(r,r.activeTribes.filter(t=>t!==s.ratTribe));
  if(h.id==='lady-vashj'){const defs=H.spellDefinitions().filter(t=>t.subtype==='spellcraft'&&!t.timewarpRelated&&!t.goldenOnly);const def=pick(r,defs);if(def){const u=H.makeSpell(r,def.id);u.expires=r.round;give(r,p,u);}}
  if(h.id==='yogg-saron-hopes-end'&&r.round>=3)randomSpell(r,p);
  if(h.id==='rakanishu'){s.spellBonusApplied||=1;if(r.round%3===0)s.spellBonusApplied++;}
  if(h.id==='lord-jaraxxus'&&s.portal)for(let i=0;i<2;i++)give(r,p,ordinary(r,p,'demon'));
  if(s.flight&&r.round>=s.flight.due){const flight=s.flight;delete s.flight;const repeats=Math.max(1,...p.board.filter(u=>u.rule==='repeatFlightRewards').map(u=>u.golden?3:2));for(let i=0;i<repeats;i++){if(flight.route===75704){const defs=H.spellDefinitions().filter(t=>t.shopEligible!==false&&t.cost===1),def=pick(r,defs);if(def)give(r,p,H.makeSpell(r,def.id));}if(flight.route===75705)p.gold+=2;if(flight.route===75706)options(r,p,p.tier);}flightChoices(r,p);}
  for(const u of s.locked||[])if(p.tier>=u.unlockTier){give(r,p,u.card);u.claimed=true;}s.locked=(s.locked||[]).filter(u=>!u.claimed);
  if(h.id==='kerrigan-queen-of-blades')H.heroCards().morphChoices(r,p,s.zergTier||1);
  updateProgress(r,p);
 }
 function onRoll(r,p){const h=heroOf(p),s=S(p);
  if(h.id==='ysera'){const u=ordinary(r,p,'dragon');if(u)p.shop.push(u);}
  if(h.id==='varden-dawngrasp'){const u=[...p.shop].filter(Boolean).sort((a,b)=>b.tier-a.tier)[0];if(u){const v=clone(r,u,false,true),n=H.season().bonus(p,'buffVardenBothShopCopies','multiplier')*p.tier;buff(u,n,n);buff(v,n,n);u.frozen=v.frozen=true;p.shop.push(v);}}
  if(h.id==='overlord-saurfang'){const n=1+Math.floor((s.buys||0)/3);p.shop.filter(Boolean).forEach(u=>buff(u,n,n));}
  if(h.id==='enhance-o-mechano')for(let i=0;i<2;i++){const u=pick(r,p.shop.filter(Boolean)),keywords=['shield','taunt','reborn','windfury'].filter(k=>!u?.keywords.includes(k));if(u)key(u,pick(r,keywords));}
  if(h.id==='silas-darkmoon')for(const u of [...p.shop.filter(Boolean),...p.shopSpells])u.darkmoonTicket=r.rng()<1/3;
  if(h.id==='jim-raynor'&&[...p.board,...p.hand].some(u=>u.battlecruiser)){const def=pick(r,H.heroCards().upgradeOffers(r,p));if(def)p.shopSpells.push(H.makeSpell(r,def.id));}
 }
 function boughtCard(r,p,u){const h=heroOf(p),s=S(p);s.cards=(s.cards||0)+1;s.tiers=(s.tiers||0)+(u.tier||0);s.turnCards=(s.turnCards||0)+1;
  if(h.id==='artanis'&&s.cards>=14&&!s.claimed&&s.protoss){s.claimed=true;give(r,p,make(r,s.protoss));}
  if(h.id==='ragnaros-the-firelord'&&s.cards>=12)s.unlocked=true;
  if(h.id==='guff-runetotem')while(s.tiers>=20){s.tiers-=20;reward(r,p);}
  if(h.id==='edwin-vancleef'&&s.cards%4===0)s.edwinBonus=(s.edwinBonus||0)+2;
  if(h.id==='silas-darkmoon'&&u.darkmoonTicket){s.tickets=(s.tickets||0)+1;if(s.tickets>=3){s.tickets-=3;options(r,p,p.tier);}}
 }
 function onBuy(r,p,u){const h=heroOf(p),s=S(p);boughtCard(r,p,u);s.buys=(s.buys||0)+1;(s.bought||=[]).push(copy(u));
  if(h.id==='capn-hoggarr'&&hasTribe(u,'pirate'))p.gold++;
  if(h.id==='patches-the-pirate'&&hasTribe(u,'pirate'))s.piratesDiscount=(s.piratesDiscount||0)+1;
  if(h.id==='kaelthas-sunstrider'&&s.buys%3===0)coin(r,p);
  if(h.id==='kurtrus-ashfallen'&&s.bought.length>=3&&!s.copiedThisTurn){s.copiedThisTurn=true;give(r,p,clone(r,pick(r,s.bought),true,false));}
  if(h.id==='dinotamer-brann'&&u.battlecry&&!s.claimed){s.battlecries=(s.battlecries||0)+1;if(s.battlecries>=4){s.claimed=true;give(r,p,make(r,96786));}}
  if(h.id==='overlord-saurfang'&&s.buys%3===0)p.shop.filter(Boolean).forEach(t=>buff(t,1,1));
  updateProgress(r,p);
 }
 function onBuySpell(r,p,u){boughtCard(r,p,u);if(id(p)==='taethelan-bloodwatcher'&&(!u.subtype||u.subtype==='tavern'))S(p).spells=(S(p).spells||0)+1;}
 function onPlay(r,p,u){const s=S(p);if(id(p)==='chenvaala'&&hasTribe(u,'elemental')){s.elements=(s.elements||0)+1;if(s.elements%3===0)p.upgrade=Math.max(0,p.upgrade-3);}if(id(p)==='dancin-deryl'){buff(u,1,1);u.heroHats=(u.heroHats||0)+1;}updateProgress(r,p);}
 function onSell(r,p,u){const s=S(p);if(id(p)==='fungalmancer-flurgl'){s.sells=(s.sells||0)+1;if(s.sells%5===0)give(r,p,ordinary(r,p,'murloc'));}if(id(p)==='trade-prince-gallywix')p.extraGold++;if(id(p)==='ozumat')s.sells=(s.sells||0)+1;if(id(p)==='dancin-deryl'&&u.heroHats){const t=pick(r,p.board);if(t){buff(t,u.heroHats,u.heroHats);t.heroHats=(t.heroHats||0)+u.heroHats;}}}
 function onUpgrade(r,p){if(id(p)==='forest-warden-omu')p.gold+=2;const s=S(p);for(const u of s.locked||[])if(p.tier>=u.unlockTier){give(r,p,u.card);u.claimed=true;}s.locked=(s.locked||[]).filter(u=>!u.claimed);}
 function onEnd(r,p){const s=S(p);if(s.cthunRound===r.round)for(let i=0;i<r.round;i++)buff(pick(r,p.board),1,1);if(id(p)==='ragnaros-the-firelord'&&s.unlocked)for(const u of [...new Set([p.board[0],p.board.at(-1)].filter(Boolean))])buff(u,8,8);if(id(p)==='rock-master-voone'&&r.round%3===0&&p.hand[0])give(r,p,clone(r,p.hand[0],true,false));if(id(p)==='sindragosa')p.frozen=true;}
 function targets(p,h){if(h.target==='shop')return p.shop.filter(Boolean);if(h.target==='shopCard')return [...p.shop.filter(Boolean),...p.shopSpells];if(h.target==='minion')return [...p.board,...p.shop.filter(Boolean)];if(h.target==='card')return [...p.board,...p.shop.filter(Boolean),...p.shopSpells];return p.board;}
 function take(r,p,u){const list=p.shop.includes(u)?p.shop:p.shopSpells;if(list===p.shop)list[list.indexOf(u)]=null;else list.splice(list.indexOf(u),1);give(r,p,u);}
 function apply(r,p,args={}){const h=definition(r,p),s=S(p),price=cost(r,p),target=targets(p,h).find(u=>u.uid===args.uid),other=targets(p,h).find(u=>u.uid===args.second);
  if(!available(r,p))fail('Способность ещё закрыта или уже использована.');if(p.gold<price)fail('Недостаточно золота.');if(h.target&&!target)fail('Выберите подходящую цель способности.');
  if(h.targetCount===2&&(!other||other===target||other.kind==='spell'))fail('Выберите двух разных существ.');
  if(h.id==='george-the-fallen'&&target.keywords.includes('shield')||h.id==='the-lich-king'&&target.keywords.includes('reborn'))fail('У существа уже есть это свойство.');
  if(['reno-jackson','jandice-barov'].includes(h.id)&&target.golden)fail('Выберите незолотое существо.');
  if(h.id==='zerek-master-cloner'&&p.board.length>=7)fail('Для копии нужно место на поле.');
  if(h.id==='the-jailer'&&!hasTribe(target,'undead'))fail('Выберите вашу нежить.');
  if(h.id==='shudderwock'&&!target.battlecry)fail('У существа нет боевого клича.');
  if(h.id==='mutanus-the-devourer'&&p.board.length<2)fail('Нужно другое ваше существо.');
  if(['pyramad','jandice-barov'].includes(h.id)&&!p.shop.some(Boolean))fail('В таверне нет существ.');
  if(h.id==='heistbaron-togwaggle'&&!p.shop.some(Boolean)&&!p.shopSpells.length)fail('В таверне нет карт.');
  if(['cariel-roame','cthun'].includes(h.id)&&!p.board.length)fail('На поле нет существ.');
  if(h.id==='farseer-nobundo'&&!p.lastSpell)fail('Сначала разыграйте заклинание таверны.');
  if(h.id==='sylvanas-windrunner'&&!(p.lastCombatDeaths||p.lastDeaths||[]).some(u=>!u.deity&&H.catalog[u.id]))fail('В прошлом бою не погибало существ.');
  let pair;if(h.id==='zephrys-the-great'){const list=[...p.board,...p.hand].filter(u=>!u.golden&&H.catalog[u.id]);pair=list.find(u=>list.filter(t=>t.id===u.id).length===2);if(!pair)fail('Нужны две одинаковые обычные карты.');}
  if(h.id==='lord-barov'&&!H.pairings(r).some(([a,b])=>a.id!==p.id&&b.id!==p.id&&b.id!=='ghost'))fail('Нет доступного боя для ставки.');
  p.gold-=price;p.stats.spent+=price;p.powerUses++;s.totalUses=(s.totalUses||0)+1;p.powerUsed=p.powerUses>=((h.uses||1)+H.season().bonus(p,'extraPowerUsesPerTurn','extra'));
  const remove=(destroy=false)=>{const at=p.board.indexOf(target);p.board.splice(at,1);release(r,target);if(destroy)H.minions().recruitDeath(r,p,target);};
  switch(h.id){
   case 'george-the-fallen':key(target,'shield');break;
   case 'the-lich-king':key(target,'reborn');target.tempReborn=true;break;
   case 'reno-jackson':H.season().golden(r,p,target);target.rewarded=true;break;
   case 'zerek-master-cloner':{const u=clone(r,target,false,true);p.board.push(u);H.own(p,u);break;}
   case 'mutanus-the-devourer':remove();p.gold+=H.minions().sellValue(r,p,target);p.stats.sells++;onSell(r,p,target);H.minions().onSell(r,p,target);buff(pick(r,p.board),target.attack,target.health);break;
   case 'xyrella':target.attack=2;target.health=2;take(r,p,target);break;
   case 'lich-bazhial':take(r,p,target);H.damageHero(p,2,r);break;
   case 'pyramad':{const u=pick(r,p.shop.filter(Boolean));buff(u,0,u.health);take(r,p,u);break;}
   case 'galakrond':{const index=p.shop.indexOf(target);release(r,target);p.shop[index]=null;options(r,p,Math.min(6,target.tier+1),null,3,null,{zone:'shop',index});break;}
   case 'captain-hooktusk':remove();options(r,p,Math.max(1,target.tier-1),null,2);break;
   case 'cookie-the-cook':{if(p.board.includes(target))remove();else{p.shop[p.shop.indexOf(target)]=null;release(r,target);}const types=target.tribes?.length?target.tribes:[target.tribe];(s.cauldron||=[]).push(types);if(s.cauldron.length>=3){const tribes=[...new Set(s.cauldron.flat())],opts=H.discoverOptions(r,p.tier,false,null,c=>tribes.includes('all')||tribes.includes('neutral')&&c.tribe==='neutral'||tribes.some(t=>hasTribe(c,t)));if(opts.length){p.discoveries.push(opts);p.discoveryModes.push({zone:'hand'});}s.cauldron=[];}break;}
   case 'malygos':{const list=p.board.includes(target)?p.board:p.shop.includes(target)?p.shop:p.shopSpells,at=list.indexOf(target),tier=Math.min(6,target.tier+H.season().bonus(p,'malygosHigherTier','tierOffset'));if(target.kind==='spell'){const def=pick(r,H.spellDefinitions().filter(t=>t.shopEligible!==false&&t.tier===tier));if(def)list[at]=H.makeSpell(r,def.id);}else{release(r,target);list[at]=draw(r,tier,true);if(list[at])H.own(p,list[at]);}break;}
   case 'jandice-barov':{const u=pick(r,p.shop.filter(Boolean));if(!u)fail('Нет существ в таверне.');const at=p.board.indexOf(target),slot=p.shop.indexOf(u);p.board[at]=u;p.shop[slot]=target;break;}
   case 'infinite-toki':releaseShop(r,p);fillShop(r,p);for(let i=0;i<Math.min(2,p.shop.length);i++){release(r,p.shop[i]);p.shop[i]=draw(r,Math.min(6,p.tier+1),true);}break;
   case 'elise-starseeker':options(r,p,p.tier);break;
   case 'patches-the-pirate':give(r,p,ordinary(r,p,'pirate'));s.piratesDiscount=0;break;
   case 'captain-eudora':s.digs=(s.digs||0)+1;if(s.digs===4){const u=ordinary(r,p);if(u){H.season().golden(r,p,u);u.rewarded=false;give(r,p,u);}s.digs=0;}break;
   case 'forest-lord-cenarius':p.maxGold++;break;
   case 'zephrys-the-great':give(r,p,clone(r,pair,true,false));break;
   case 'maiev-shadowsong':target.lockedUntil=r.round+2;take(r,p,target);break;
   case 'cthun':s.cthunRound=r.round;break;
   case 'inge-the-iron-hymn':buff(target,r.round%2?p.tier:0,r.round%2?0:p.tier);break;
   case 'edwin-vancleef':buff(target,2+(s.edwinBonus||0),2+(s.edwinBonus||0));break;
   case 'death-speaker-blackthorn':give(r,p,H.makeSpell(r,'blood_gem'));give(r,p,H.makeSpell(r,'blood_gem'));break;
   case 'cariel-roame':shuffle(r,p.board).slice(0,s.targets||1).forEach(u=>buff(u,(s.attack||1)+(s.convictionBonus||0),(s.health||1)+(s.convictionBonus||0)));break;
   case 'skycapn-kragg':p.gold+=r.round+1;break;
   case 'tess-greymane':releaseShop(r,p);p.shop=(p.previousOpponent||[]).filter(u=>H.catalog[u.id]&&!u.deity).map(u=>clone(r,u,true,false));break;
   case 'scabbs-cutterbutter':{const next=H.nextOpponent(r,p),opponent=r.players.find(u=>u.id===next?.id);copies(r,p,opponent?.board||[]);break;}
   case 'sylvanas-windrunner':copies(r,p,p.lastCombatDeaths||p.lastDeaths||[]);break;
   case 'arch-villain-rafaam':s.rafaamRound=r.round;break;
   case 'teron-gorefiend':s.teronUid=target.uid;s.teronRound=r.round;break;
   case 'tavish-stormpike':s.tavishCard=copy(target);s.tavishRound=r.round;p.shop[p.shop.indexOf(target)]=null;release(r,target);break;
   case 'yshaarj':s.yshaarjRound=r.round;break;
   case 'the-jailer':remove(true);give(r,p,ordinary(r,p,'undead'));break;
   case 'millificent-manastorm':{const a=H.discoverOptions(r,p.tier,false,'mech',c=>c.keywords.includes('magnetic'));if(a.length){p.discoveries.push(a);p.discoveryModes.push({zone:'hand'});}break;}
   case 'alexstrasza':{const opts=H.discoverOptions(r,p.tier,false,'dragon');if(opts.length){p.discoveries.push(opts);p.discoveryModes.push({zone:'hand'});}break;}
   case 'queen-azshara':{const opts=H.discoverOptions(r,p.tier,false,'naga');if(opts.length){p.discoveries.push(opts);p.discoveryModes.push({zone:'hand'});}break;}
   case 'amber-harbor-guide':options(r,p,harborTier(p));break;
   case 'the-rat-king':{const tribe=s.ratTribe||r.activeTribes[0],opts=H.discoverOptions(r,p.tier,false,tribe);if(opts.length){p.discoveries.push(opts);p.discoveryModes.push({zone:'hand'});}break;}
   case 'professor-putricide':H.creations().begin(r,p,p._activePower);break;
   case 'etc-band-manager':{const pool=content().buddyPool.filter(n=>{const c=card(n);return c&&c.tier<=p.tier;}),a=shuffle(r,pool).slice(0,3).map(n=>make(r,n));if(a.length){p.discoveries.push(a);p.discoveryModes.push({zone:'hand'});}break;}
   case 'doctor-hollidae':{const def=H.randomSpell(r,p);give(r,p,def);break;}
   case 'farseer-nobundo':give(r,p,H.makeSpell(r,p.lastSpell));s.discount=0;break;
   case 'murloc-holmes':holmes(r,p);break;
   case 'lord-barov':{const pair=pick(r,H.pairings(r).filter(([a,b])=>a.id!==p.id&&b.id!==p.id&&b.id!=='ghost'));decision(r,p,'wager',pair.map(x=>({id:x.id,name:x.name,text:H.heroes.find(h=>h.id===x.hero)?.name||'',image:H.heroes.find(h=>h.id===x.hero)?.image})),{title:'Кто победит в этом бою?',pair:pair.map(x=>x.id)});break;}
   case 'snake-eyes':{const n=1+Math.floor(r.rng()*6);p.gold+=n;s.nextPowerRound=r.round+n;break;}
   case 'shudderwock':battlecryChoice(r,p,target);break;
   case 'voljin':{const a=target.attack,b=other.attack;buff(target,b,0);buff(other,a,0);target.tempAttack=(target.tempAttack||0)+b;other.tempAttack=(other.tempAttack||0)+a;if(p.board.some(u=>u.rule==='gainSameStats')){}break;}
   case 'brukan':decision(r,p,'element',content().elements,{title:'Выберите стихию'});break;
   case 'the-great-akazamzarak':{const better=H.season().bonus(p,'betterSecrets','discoverCount')>0,pool=better?content().pools.betterSecrets:content().pools.secrets;decision(r,p,'secret',shuffle(r,pool.filter(n=>!(s.secrets||[]).includes(n))).slice(0,3).map(n=>content().definitions[n]),{title:'Выберите секрет'});break;}
   case 'galewing':flightChoices(r,p);break;
   case 'time-twister-chromie':H.spellRefresh(r,p);break;
   case 'kerrigan-queen-of-blades':s.zergTier=(s.zergTier||1)+1;s.discount=0;break;
   case 'heistbaron-togwaggle':for(const u of [...p.shop.filter(Boolean),...p.shopSpells])give(r,p,u);p.shop=[];p.shopSpells=[];s.discount=0;break;
   case 'exarch-othaar':p.spellDiscount=(p.spellDiscount||0)+1;break;
   default:fail('Нет обработчика официальной силы '+h.id);
  }
  updateProgress(r,p);
 }
 function flightChoices(r,p){decision(r,p,'flight',content().flights,{title:'Выберите маршрут'});}
 function battlecryChoice(r,p,u,args={}){
  if(u.playChoices&&!args.choice){decision(r,p,'battlecryMode',u.playChoices.map((text,i)=>({id:i===0?'first':'second',name:text,text})),{targetUid:u.uid,title:'Выберите эффект боевого клича'});return;}
  const tribe=u.playTarget||H.minions().bcTarget.get(u.ruleId);
  if(tribe&&!args.target){const candidates=(u.playZone==='shop'?p.shop.filter(Boolean):p.board).filter(t=>tribe==='any'||tribe==='friendly'||hasTribe(t,tribe));if(candidates.length){decision(r,p,'battlecryTarget',candidates.map(t=>({...copy(t),copies:0,poolCopies:{},targetUid:t.uid})),{targetUid:u.uid,choice:args.choice,title:'Выберите цель боевого клича'});return;}}
  H.battlecry(r,p,u,args);
 }
 function holmes(r,p){const next=H.nextOpponent(r,p),opponent=r.players.find(t=>t.id===next?.id),history=opponent?.lastCombatBoard||[],correct=pick(r,history.filter(u=>!u.deity)),wrong=pick(r,H.cards.filter(u=>!history.some(t=>t.id===u.id)&&r.pool[u.id]>0));const choices=[];if(correct)choices.push(clone(r,correct,true,false));else choices.push({id:'none',name:'Существ не было',text:'В прошлом бою у соперника не было существ.'});S(p).holmesAnswer=choices[0].id;if(wrong){const u=unit(r,wrong.id);u.copies=0;u.poolCopies={};choices.push(u);}decision(r,p,'holmes',shuffle(r,choices),{title:'Что было у следующего соперника?'});}
 function choose(r,p,d,o){const s=S(p);
  if(d.purpose==='protoss')s.protoss=o.ruleId;
  if(d.purpose==='flight')s.flight={route:o.id,name:o.name,due:r.round+o.delay};
  if(d.purpose==='secret')(s.secrets||=[]).push(o.id);
  if(d.purpose==='element'){s.element=o.id;s.elementRound=r.round;}
  if(d.purpose==='conviction')s[o.stat]=(s[o.stat]||1)+1;
  if(d.purpose==='wager')(s.wagers||=[]).push({pair:d.pair,chosen:o.id,round:r.round});
  if(d.purpose==='holmes'){if(o.id===s.holmesAnswer){coin(r,p);H.season().holmesCorrect(r,p);}delete s.holmesAnswer;}
  if(d.purpose==='battlecryMode'){const u=p.board.find(u=>u.uid===d.targetUid);if(u)battlecryChoice(r,p,u,{choice:o.id});}
  if(d.purpose==='battlecryTarget'){const u=p.board.find(u=>u.uid===d.targetUid),t=[...p.board,...p.shop.filter(Boolean)].find(t=>t.uid===o.targetUid);if(u&&t)H.battlecry(r,p,u,{choice:d.choice,target:t.uid});}
 }
 function beforeCombat(r,p,team){const h=heroOf(p),s=S(p),ctx={tentacle:false,copy:false,revive:null,rafaam:false,avenge:0};
  if(h.id==='deathwing'){team.forEach(u=>buff(u,2,0));p.board.forEach(u=>buff(u,2,0));}
  if(h.id==='alakir'&&team[0])['shield','taunt','windfury'].forEach(k=>key(team[0],k));
  if(h.id==='illidan-stormrage')for(const u of [...new Set([team[0],team.at(-1)].filter(Boolean))]){buff(u,2,1);u.immediateAttack=true;}
  if(h.id==='tamsin-roame'&&team.length){const lowest=Math.min(...team.map(u=>u.attack)),u=pick(r,team.filter(u=>u.attack===lowest));u.deathShare=true;u.deathrattle=true;}
  if(h.id==='queen-wagtoggle'){const seen=new Set(),n=1+Math.floor((s.spent||0)/10);for(const u of shuffle(r,team)){const race=(u.tribes?.length?u.tribes:[u.tribe]).find(t=>t!=='neutral'&&!seen.has(t));if(race){buff(u,n,n);seen.add(race);}}}
  if(h.id==='brukan'&&s.elementRound===r.round)ctx.element=s.element;
  if(s.yshaarjRound===r.round){const u=draw(r,p.tier,true);if(u){give(r,p,u);if(team.length<7)team.push(clone(r,u,true,false));}}
  return ctx;
 }
 function startCombat(r,p,ctx){const s=S(p);if(id(p)==='brukan'&&s.elementRound===r.round){if(s.element===79722&&ctx.team[0])buff(ctx.team[0],ctx.team[0].attack,0);if(s.element===79723){key(ctx.team.at(-1),'shield');key(ctx.team.at(-1),'taunt');}if(s.element===79721)shuffle(r,ctx.team).slice(0,4).forEach(u=>{u.heroEarthDeath=true;u.deathrattle=true;});if(s.element===79724)for(const u of shuffle(r,ctx.enemy).slice(0,5))ctx.hit(u,1);}}
 function onDefend(r,p,target,ctx){if(id(p)!=='the-great-akazamzarak')return;const s=S(p);for(const n of [...(s.secrets||[])]){let used=false;if([58505,123357].includes(n)&&!target.keywords.includes('shield')){key(target,'shield');target.heroShieldHits=n===123357?2:1;used=true;}if([58499,123353].includes(n)&&ctx.team.length<7){const u=make(r,98686);u.keywords=u.keywords.filter(k=>k!=='venom');key(u,'poisonous');if(n===123353)key(u,'reborn');ctx.summon(u,ctx.team.indexOf(target)+1);used=true;}if([113420,123361].includes(n)&&ctx.team.length<7){const u=clone(r,target,false,true);if(n===113420){u.attack=3;u.health=3;}ctx.summon(u,ctx.team.indexOf(target)+1);used=true;}if(used)s.secrets.splice(s.secrets.indexOf(n),1);}}
 function onSummon(r,p,u){if(id(p)==='greybough'){buff(u,1,2);key(u,'taunt');}}
 function onDeath(r,p,dead,team,ctx,space=true){const s=S(p),h=heroOf(p),summons=[];
  if(dead){if(h.id==='ini-stormcoil'){s.deaths=(s.deaths||0)+1;if(s.deaths%9===0)give(r,p,ordinary(r,p,'mech'));}if(h.id==='onyxia'&&++ctx.avenge%4===0){const n=1+(s.whelps||0),u=make(r,82117);u.attack=n;u.health=n;u.immediateAttack=true;s.whelps=(s.whelps||0)+1;summons.push(u);}if(h.id==='the-great-akazamzarak'){const secret=(s.secrets||[]).find(n=>[58509,123359].includes(n));if(secret){s.secrets.splice(s.secrets.indexOf(secret),1);const u=clone(r,dead,false,secret===123359);if(secret===58509)u.health=1;summons.push(u);}}}
  if(!space)return summons;
  if(h.id==='ozumat'&&!ctx.tentacle&&team.length+summons.length<7){ctx.tentacle=true;const n=2+(s.sells||0),u=make(r,86227);u.attack=n;u.health=n;summons.push(u);}
  if(['vanndar-stormpike','drekthar'].includes(h.id)&&r.round>=7&&!ctx.copy&&p.board.length&&team.length+summons.length<7){const field=h.id==='vanndar-stormpike'?'health':'attack',u=[...p.board].sort((a,b)=>b[field]-a[field])[0];ctx.copy=true;summons.push(clone(r,u,false,true));}
  if(ctx.revive&&team.length+summons.length<7){summons.push(ctx.revive);ctx.revive=null;}
  return summons;
 }
 function onAttack(r,p){const s=S(p);s.attacks=(s.attacks||0)+1;if(id(p)==='loh-the-living-legend'&&s.attacks%15===0)reward(r,p);}
 function recruitDeath(r,p){const s=S(p);if(id(p)==='ini-stormcoil'){s.deaths=(s.deaths||0)+1;if(s.deaths%9===0)give(r,p,ordinary(r,p,'mech'));}}
 function damageDealt(r,p,n){const s=S(p);if(id(p)==='lord-jaraxxus'){s.damage=(s.damage||0)+n;if(s.damage>=150)s.portal=true;}}
 function onKill(r,p,attacker,victim,ctx){if(id(p)==='rokara'){buff(attacker,1,0);const original=p.board.find(u=>u.uid===attacker.uid);if(original&&original!==attacker)buff(original,1,0);}if(S(p).rafaamRound===r.round&&!ctx.rafaam&&H.catalog[victim.id]&&!victim.deity){give(r,p,clone(r,victim,true,false));ctx.rafaam=true;}}
 function afterCombat(r,p){if(id(p)==='cariel-roame')decision(r,p,'conviction',content().conviction,{title:'Улучшите «Убеждённость»'});checkThorim(r,p);}
 function checkThorim(r,p){const s=S(p);if(id(p)==='thorim-stormlord'&&p.stats.spent>=60&&!s.claimed&&s.thorimMinion){s.claimed=true;const u=s.thorimMinion;delete s.thorimMinion;give(r,p,u);}}
 function onEliminated(r,p,dead){if(id(p)==='mr-bigglesworth'&&p.health>0&&p!==dead)copies(r,p,dead.board,{plain:false,preserve:true});}
 function onSpent(r,p,n){if(id(p)==='queen-wagtoggle')S(p).spent=(S(p).spent||0)+n;updateProgress(r,p);}
 function resolveWagers(r,results){for(const p of r.players)for(const slot of H.powers().slots(p)){const s=slot.state;for(const wager of s.wagers||[]){const result=results.find(t=>wager.pair.includes(t.a)&&wager.pair.includes(t.b));if(result)coin(r,p,result.winner==='tie'?1:result.winner===wager.chosen?3:0);}s.wagers=[];}}
 function randomSpell(r,p){const u=H.randomSpell(r,p);if(!u)return;const targets=(u.target==='shop'?p.shop.filter(Boolean):[...p.board,...(u.target==='friendly'?p.shop.filter(Boolean):[])]).filter(t=>!u.targetTribe||hasTribe(t,u.targetTribe)),target=pick(r,targets);if(!u.target||target)H.applySpell(r,p,u.id,target?.uid);}
 return {clone,definition,cost,available,initialize,onRound,onRoll,onBuy,onBuySpell,onPlay,onSell,onUpgrade,onEnd,apply,choose,beforeCombat,startCombat,onDefend,onSummon,onDeath,onAttack,damageDealt,onKill,afterCombat,onEliminated,checkThorim,onSpent,resolveWagers,make,reward,coin,decision,updateProgress,recruitDeath};
};

