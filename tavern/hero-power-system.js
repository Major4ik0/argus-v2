'use strict';
const {rules}=require('./public/data');
// A hero portrait is permanent. Each acquired power has independent state and
// usage limits, including passive hooks and a temporary Nguyen replacement.
exports.create=({H,raw})=>{
 const copy=structuredClone,heroes=H.heroes;
 function slots(p){
  if(!p.hero)return [];
  if(p.powerOwner!==p.hero||!p.heroPowers?.length){p.powerOwner=p.hero;p.heroPowers=[{key:'primary',heroId:p.hero,state:p.heroState||{},uses:p.powerUses||0,used:!!p.powerUsed}];}
  if(!p._activePower){p.heroPowers[0].state=p.heroState||p.heroPowers[0].state;p.heroPowers[0].uses=p.powerUses||0;p.heroPowers[0].used=!!p.powerUsed;}
  return p.heroPowers;
 }
 function sync(p){const first=p.heroPowers?.[0];if(first){p.heroState=first.state;p.powerUses=first.uses||0;p.powerUsed=!!first.used;}}
 function within(p,slot,fn){
  const old={id:p._powerHero,active:p._activePower,state:p.heroState,uses:p.powerUses,used:p.powerUsed};
  p._powerHero=slot.heroId;p._activePower=slot.key;p.heroState=slot.state;p.powerUses=slot.uses||0;p.powerUsed=!!slot.used;
  try{return fn();}finally{
   slot.state=p.heroState;slot.uses=p.powerUses;slot.used=p.powerUsed;
   if(old.active){p._powerHero=old.id;p._activePower=old.active;p.heroState=old.state;p.powerUses=old.uses;p.powerUsed=old.used;}
   else{delete p._powerHero;delete p._activePower;sync(p);}
  }
 }
 function selected(p,key){const list=slots(p),slot=key?list.find(s=>s.key===key):list[0];if(!slot)H.fail('Эта способность больше недоступна.');return slot;}
 const one=(name,r,p,args=[],key)=>within(p,selected(p,key),()=>raw[name](r,p,...args));
 const pending=(p,slot)=>p.decisions?.some(d=>d.kind==='heroPower'&&d.slotKey===slot.key&&d.purpose==='nguyen');
 const each=(name,r,p,...args)=>{for(const slot of [...slots(p)])if(!pending(p,slot))within(p,slot,()=>raw[name](r,p,...args));};
 const has=(p,e)=>slots(p).some(s=>!pending(p,s)&&heroes.find(h=>h.id===s.heroId)?.effect===e);
 const states=(p,e)=>slots(p).filter(s=>!e||heroes.find(h=>h.id===s.heroId)?.effect===e).map(s=>s.state);
 function offers(r,p,purpose,key,extra={}){
  p.decisions||=[];
  if(p.decisions.some(d=>d.kind==='heroPower'&&d.slotKey===key&&d.purpose===purpose))return;
  const used=new Set([p.hero,...slots(p).flatMap(s=>[s.heroId,s.controller?.heroId]),...(extra.exclude||[])]);
  const bans=purpose==='nguyen'?['fungalmancer-flurgl','edwin-vancleef','cariel-roame']:[];
  const list=heroes.filter(h=>!h.duosOnly&&!bans.includes(h.id)&&(h.effect!=='amberEarlyTimewarp'||r.round===1)&&(!h.requiredAnyTribe?.length||h.requiredAnyTribe.some(t=>r.activeTribes.includes(t)))&&!used.has(h.id)&&!(h.effect==='genn'&&(purpose==='extra'||slots(p).length>=2)));
  const options=H.shuffle(r,list).slice(0,purpose==='nguyen'?2:3).map(h=>({...copy(h),heroId:h.id,uid:'hp'+(++r.seq)}));
  if(options.length)p.decisions.push({kind:'heroPower',purpose,slotKey:key,round:r.round,title:purpose==='nguyen'?'Нгуен: способность на этот ход':purpose==='gennSecond'?'Генн: выберите вторую способность':purpose==='extra'?'Выберите дополнительную способность':'Раскопайте силу героя',...extra,options});
 }
 function special(r,p,slot){
  const h=heroes.find(h=>h.id===slot.heroId),s=slot.state;
  if(slot.controller?.heroId==='master-nguyen'||h.effect==='nguyen'){
   slot.controller||={heroId:'master-nguyen'};
   if(slot.controller.offeredRound!==r.round){slot.controller.offeredRound=r.round;offers(r,p,'nguyen',slot.key);}
  }
  if(h.effect==='finley'&&!s.offered){s.offered=true;offers(r,p,'finley',slot.key);}
  if(h.effect==='genn'&&r.round>=4&&!s.offered){s.offered=true;offers(r,p,'gennFirst',slot.key);}
  if(h.effect==='minorTimewarp'&&r.round>=5&&!s.claimed){s.claimed=true;H.timewarp().open(r,p,'lesser','morchie');}
  if(h.effect==='amberEarlyTimewarp'&&r.round===1&&!s.claimed){s.claimed=true;H.timewarp().open(r,p,'greater','amber-oracle');}
  if(h.effect==='majorTimewarp'&&r.round>=8&&!s.claimed){s.claimed=true;H.timewarp().open(r,p,'greater','murozond');}
 }
 function acquire(r,p,slot,heroId,{temporary=false}={}){
  H.release(r,slot.state?.thorimMinion);for(const locked of slot.state?.locked||[])H.release(r,locked.card);
  slot.heroId=heroId;slot.state={};slot.uses=0;slot.used=false;
  sync(p);
  const vitals={health:p.health,armor:p.armor,maxHealth:p.heroMaxHealth};
  within(p,slot,()=>raw.initialize(r,p));
  p.health=vitals.health;p.armor=vitals.armor;p.heroMaxHealth=vitals.maxHealth;
  // Patchwerk's extra health belongs to his acquired power, not the portrait.
  if(heroes.find(h=>h.id===heroId)?.effect==='patchwerk'){p.health+=30;p.heroMaxHealth+=30;}
  if(temporary)slot.temporaryRound=r.round;
  special(r,p,slot);if(!pending(p,slot))within(p,slot,()=>raw.onRound(r,p));sync(p);
 }
 function choose(r,p,d,option){
  if(d.purpose==='extra'||d.purpose==='gennSecond'){
   if(slots(p).length>=2)H.fail('У вас уже две способности.');
   const slot={key:'power'+(++r.seq),heroId:option.heroId,state:{},uses:0};p.heroPowers.push(slot);acquire(r,p,slot,option.heroId);
  }else{
   const slot=selected(p,d.slotKey);
   if(d.purpose==='nguyen')slot.controller||={heroId:'master-nguyen',offeredRound:r.round};
   acquire(r,p,slot,option.heroId,{temporary:d.purpose==='nguyen'||!!slot.controller});
   if(d.purpose==='gennFirst'&&slots(p).length<2)offers(r,p,'gennSecond',null,{exclude:[option.heroId]});
  }
 }
 function extra(r,p){if(slots(p).length>=2)H.fail('У вас уже две способности.');offers(r,p,'extra',null);}
 function onRound(r,p){
  const list=slots(p);
  for(const slot of list){slot.uses=0;slot.used=false;}sync(p);
  for(const slot of [...list]){
   special(r,p,slot);
   // A Nguyen choice is replaced before its new turn's passive triggers.
   if(slot.controller?.heroId==='master-nguyen'&&slot.controller.offeredRound===r.round)continue;
   within(p,slot,()=>raw.onRound(r,p));
  }
 }
 function view(r,p){return slots(p).map(slot=>within(p,slot,()=>({...copy(heroes.find(h=>h.id===slot.heroId)),key:slot.key,heroId:slot.heroId,...raw.definition(r,p),cost:raw.cost(r,p),canPower:!pending(p,slot)&&raw.available(r,p),powerUses:slot.uses||0,temporary:!!slot.controller})));}
 function beforeCombat(r,p,team){const powers={};for(const slot of slots(p))powers[slot.key]=within(p,slot,()=>raw.beforeCombat(r,p,team));return {powers};}
 function onDeath(r,p,dead,team,ctx,space=true){
  ctx.powers||={};
  return slots(p).flatMap(slot=>within(p,slot,()=>raw.onDeath(r,p,dead,team,ctx.powers?.[slot.key]||(ctx.powers[slot.key]={tentacle:false,copy:false,revive:null,rafaam:false,avenge:0}),space)));
 }
 function onKill(r,p,attacker,victim,ctx){for(const slot of slots(p))within(p,slot,()=>raw.onKill(r,p,attacker,victim,ctx.powers?.[slot.key]||ctx));}
 const api={slots,has,states,choose,extra,view,acquire,discover:offers,onRound,beforeCombat,onDeath,onKill,clone:raw.clone,
  chooseHero:(r,p,d,o)=>d.purpose==='zergMorph'?H.heroCards().chooseMorph(r,p,d,o):within(p,selected(p,d.slotKey),()=>raw.choose(r,p,d,o)),
  resolveWagers:raw.resolveWagers,
  make:raw.make,
  setLocked:(r,p,u,mode)=>within(p,selected(p,mode.powerId),()=>{const s=p.heroState;(s.locked||=[]).push({card:u,unlockTier:mode.unlockTier});raw.onUpgrade(r,p);}),
  add:(r,p,heroId)=>{if(slots(p).length>=2)H.fail('У вас уже две способности.');if(slots(p).some(s=>s.heroId===heroId))H.fail('У вас уже есть эта способность.');const slot={key:'power'+(++r.seq),heroId,state:{},uses:0};p.heroPowers.push(slot);acquire(r,p,slot,heroId);},
  initialize:(r,p)=>{slots(p);each('initialize',r,p);},
  cost:(r,p,key)=>slots(p).length?one('cost',r,p,[],key):0,
  setThorim:(r,p,u,key)=>{const slot=selected(p,key);slot.state.thorimMinion=u;within(p,slot,()=>raw.checkThorim(r,p));},
  available:(r,p,key)=>slots(p).length&&!pending(p,selected(p,key))?one('available',r,p,[],key):false,
  apply:(r,p,args={})=>{if(pending(p,selected(p,args.powerId)))H.fail('Сначала выберите способность на этот ход.');const slot=selected(p,args.powerId),hero=heroes.find(h=>h.id===slot.heroId),target=[...p.board,...p.shop.filter(Boolean)].find(u=>u.uid===args.uid);const result=one('apply',r,p,[args],args.powerId);H.season().onPower(r,p,hero,args,target);return result;},
  buyCost:(r,p)=>has(p,'attackFreeBuy')&&states(p,'attackFreeBuy').some(s=>s.attacks>=14)&&!p.boughtThisRound?0:Math.max(0,rules.buyCost-(has(p,'millhouse')||has(p,'sindragosa')?1:0)),
  rollCost:(r,p)=>H.season().rollCost(r,p,p.freeRefreshes>0?0:rules.rollCost+(has(p,'millhouse')?1:0))};
 for(const name of ['onRoll','onBuy','onBuySpell','onPlay','onSell','onUpgrade','onEnd','onSummon','afterCombat','onEliminated','checkThorim','startCombat','onDefend','onAttack','damageDealt','onSpent','updateProgress','recruitDeath'])api[name]=(r,p,...args)=>each(name,r,p,...args);
 return api;
};
