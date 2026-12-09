'use strict';
const {bonusKeywords}=require('./public/season15');
const MinionInfo=require('./public/minion-info');
// Additional Solo cards use the same authority, finite stock and combat hooks.
exports.create=(H,M)=>{
 const {buff,hasTribe,pick,draw,release,fail}=H,n=M.num,id=M.id,S=M.hs;
 const living=team=>team.filter(u=>u.health>0),of=(team,k)=>living(team).filter(u=>id(u)===k);
 const key=(u,k)=>{if(u&&k&&!u.keywords.includes(k)){u.keywords.push(k);recordKeyword(H.ownerOf?.(u),u,k);}};
 const P=(u,k,fallback=0)=>u.params?.[k]??fallback;
 const give=(r,p,u)=>H.give(r,p,u),spell=(r,p,k,count=1)=>{for(let i=0;i<count;i++)give(r,p,H.makeSpell(r,k));};
 const each=p=>[...p.board,...p.hand,...p.shop.filter(Boolean),...p.discoveries.flat()].filter(u=>u.kind!=='spell');
 const attachmentCount=(u,k)=>(id(u)===k?n(u):0)+(u.attachments||[]).filter(a=>a.ruleId===k).reduce((v,a)=>v+(a.golden?2:1),0);
 const permanent=(p,u,a,h)=>{buff(u,a,h);const real=p.board.find(v=>v.uid===u.uid);if(real&&real!==u)buff(real,a,h);};
 const randomMinion=(r,p,tier=p.tier,tribe=null,exact=false)=>draw(r,tier,exact,tribe);
 const combatViews=new WeakMap();
 function openCombat(p,getTeam){combatViews.set(p,getTeam);S(p).combatDeaths=0;for(const u of getTeam()){delete u.poetSavedA;delete u.poetSavedH;delete u.poetKeywords;}}
 function adjacentPoet(p,u){if(!p||!u.inCombat||!hasTribe(u,'dragon'))return 0;const team=combatViews.get(p)?.()||[],at=team.indexOf(u);return Math.max(0,...team.filter(t=>t.health>0&&t.rule==='dragonsKeepCombatStatsAndKeywords').map(t=>t.golden?(t.goldParams?.combatStatsMultiplier||2):1),...[team[at-1],team[at+1]].filter(t=>t?.health>0&&id(t)===108463).map(n));}
 function recordCombatBuff(p,u,a,h){const q=adjacentPoet(p,u);if(q){u.poetSavedA=(u.poetSavedA||0)+Math.max(0,a)*q;u.poetSavedH=(u.poetSavedH||0)+Math.max(0,h)*q;}}
 function recordKeyword(p,u,k){if(adjacentPoet(p,u)){u.poetKeywords||=[];if(!u.poetKeywords.includes(k))u.poetKeywords.push(k);}}
 function captureKeywords(p){for(const u of combatViews.get(p)?.()||[])for(const k of u.keywords)recordKeyword(p,u,k);}
 const statSpell=s=>['buff','armyBuff','shopBuff','fortify','stormwind','chowder','pockets','tauntBuff','dragonBuff','bountyBuff','bountyLeft','naturalBlessing','conflagration','sludge','chamber','elementalInvocation','shieldAttack'].includes(s.spellEffect);
 function randomSpell(r,p,predicate=()=>true){const a=H.spellDefinitions().filter(s=>s.shopEligible!==false&&s.tier<=p.tier&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe))&&predicate(s));return a.length?H.makeSpell(r,pick(r,a).id):null;}
 function castRandom(r,p,u,count){for(let i=0;i<count;i++){const s=randomSpell(r,p);if(!s)continue;const target=s.target?[...p.board,...(s.target==='friendly'?p.shop.filter(Boolean):[])].filter(t=>!s.targetTribe||hasTribe(t,s.targetTribe)):[];const chosen=target.includes(u)?u:pick(r,target);if(s.target&&!chosen)continue;H.applySpell(r,p,s.id,chosen?.uid);}}
 function spellDiscover(r,p,count=1){for(let i=0;i<count;i++){const remaining=H.spellDefinitions().filter(s=>s.shopEligible!==false&&s.tier<=p.tier&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe))),options=[];while(remaining.length&&options.length<3){const s=pick(r,remaining);remaining.splice(remaining.indexOf(s),1);options.push(H.makeSpell(r,s.id));}if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}}}
 function golden(r,p,target){if(!target||target.golden)return;const base=H.catalog[target.id];buff(target,target.creationBaseAttack??base?.attack??0,target.creationBaseHealth??base?.health??0);target.golden=true;target.rewarded=true;M.stateBonus(target,p);}
 function stateBonus(u,p){
  const s=S(p);u.extraScaled||={};
  const scale=(k,a,h)=>{buff(u,a-(u.extraScaled[k+'A']||0),h-(u.extraScaled[k+'H']||0));u.extraScaled[k+'A']=a;u.extraScaled[k+'H']=h;u.passiveScaledA=(u.passiveScaledA||0)+a;u.passiveScaledH=(u.passiveScaledH||0)+h;};
  if(id(u)===132764)scale('gold',P(u,'a',3)*n(u)*(s.goldenPlayed||0),P(u,'h',3)*n(u)*(s.goldenPlayed||0));
  {const count=([126822,126824,126826].includes(id(u))?1:0)+(u.attachments||[]).filter(t=>[126822,126824,126826].includes(t.ruleId)).length;if(count)scale('blueTuner',0,(s.blueTunerH||0)*count);}
  if(u.rule==='relicScaling'){const count=Math.max(0,(p.seasonState?.relicSummons||0)-(u.relicSummoned?1:0));scale('relic',2*n(u)*count,2*n(u)*count);}
  if(hasTribe(u,'beast'))scale('beastBlessing',s.beastBlessingA||0,s.beastBlessingH||0);
  if(id(u)===95271)scale('gnoll',n(u)*(u.inCombat?(s.combatDeaths||0):0),0);
  if(id(u)===129269){if(u.keywords.includes('shield'))key(u,'taunt');else u.keywords=u.keywords.filter(k=>k!=='taunt');}
  if(id(u)===130711){const a=(P(u,'a',3)+(u.leviathanBonus||0))*n(u);u.ruleText='Когда вы призываете зверя, он получает +'+a+' к атаке, а эта карта навсегда улучшается.';}
  if(id(u)===115581){const a=(P(u,'a',3)+(u.ultravioletA||0))*n(u),h=(P(u,'h',3)+(u.ultravioletH||0))*n(u);u.ruleText='Начало боя: другие ваши элементали получают +'+a+'/+'+h+'. Улучшается после розыгрыша элементаля.';}
 }
 function validatePlay(r,p,u,args){
  if(id(u)===97539||id(u)===119986){const target=p.board.find(v=>v.uid===args.target);const tier=id(u)===97539?6:4;if(!target||target.golden||target.tier>tier||(id(u)===119986&&!hasTribe(target,'pirate')))fail('Выберите обычное существо подходящего типа и уровня.');}
  if(id(u)===108909&&![...p.board,u].some(v=>v.uid===args.target&&hasTribe(v,'beast')))fail('Выберите своего зверя.');
 }
 const chooseIds=new Set([132630,132634,108909]);
 function choiceEffects(p,u,args){if(!args.choice)return[];if(S(p).combinedChoiceUid===u.uid)return['first','second'];return[args.choice];}
 function beforeBattlecry(r,p,u,args){if(u.playChoices&&S(p).combinedChoiceUid!==u.uid){const source=p.board.find(v=>id(v)===116190&&(v.combinedLeft??n(v))>0);if(source){source.combinedLeft=(source.combinedLeft??n(source))-1;S(p).combinedChoiceUid=u.uid;}}}
 function battlecry(r,p,u,args){const q=n(u),s=S(p),target=p.board.find(t=>t.uid===args.target);
  switch(id(u)){
   case 95267:s.undeadA=(s.undeadA||0)+q;M.sync(p);break;
   case 115577:M.beetleBonus(p,P(u,'a',1)*q,P(u,'h',1)*q,p.board);break;
   case 60028:if(p.board.some(t=>t!==u&&hasTribe(t,'murloc')))for(let i=0;i<q;i++)M.discover(r,p,'murloc');break;
   case 64042:p.freeRefreshes+=2*q;break;
   case 126175:for(let i=0;i<q;i++)(s.waveEvents||=[]).push({a:P(u,'a',10),h:P(u,'h',10)});break;
   case 130075:for(let i=0;i<q;i++)(s.fodder||=[]).push({rounds:P(u,'threshold',3)});break;
   case 127107:for(let i=0;i<q;i++)give(r,p,draw(r,6,true));break;
   case 103698:M.shopBuff(p,P(u,'a',4)*q,P(u,'h',4)*q);break;
   case 97539:case 119986:{const eligible=t=>t&&!t.golden&&t.tier<=(id(u)===97539?6:4)&&(id(u)!==119986||hasTribe(t,'pirate'));const targets=[...new Set((args.targets||[args.target]).map(uid=>p.board.find(t=>t.uid===uid)).filter(eligible))];for(const t of p.board)if(targets.length<q&&!targets.includes(t)&&eligible(t))targets.push(t);targets.slice(0,q).forEach(t=>golden(r,p,t));break;}
   case 120754:spell(r,p,'spell_105271',q);break;
   case 130294:spell(r,p,'spell_130311',q);break;
   case 126669:spell(r,p,'spell_126676',q);break;
   case 115848:{const count=1+new Set(p.board.flatMap(t=>t.keywords).filter(k=>bonusKeywords.includes(k))).size;for(const t of p.board.filter(t=>t!==u))buff(t,P(u,'a',3)*count*q,P(u,'h',2)*count*q);break;}
   case 132630:for(const c of choiceEffects(p,u,args))if(c==='first')p.freeRefreshes+=P(u,'refreshes',3)*q;else spell(r,p,'blood_gem',P(u,'gems',3)*q);break;
   case 132634:for(const c of choiceEffects(p,u,args))if(c==='first')for(let i=0;i<q;i++)give(r,p,randomMinion(r,p,p.tier,'quilboar'));else p.maxGold+=P(u,'maxGold',1)*q;break;
   case 108909:for(const c of choiceEffects(p,u,args))if(c==='first'){buff(target,P(u,'a',1)*q,P(u,'h',1)*q);key(target,'reborn');}else{buff(target,P(u,'altA',4)*q,0);key(target,'windfury');}break;
  }
 }
 function tuner(r,p,u){if(id(u)!==126824||u.tunerTriggered)return;S(p).blueTunerH=(S(p).blueTunerH||0)+P(u,'h',3)*n(u);u.tunerTriggered=true;M.sync(p);}
 function onPlay(r,p,u){const s=S(p);tuner(r,p,u);if(u.golden)s.goldenPlayed=(s.goldenPlayed||0)+1;
  if(hasTribe(u,'elemental'))for(const t of p.board.filter(t=>id(t)===115581)){t.ultravioletA=(t.ultravioletA||0)+P(t,'improveA',3);t.ultravioletH=(t.ultravioletH||0)+P(t,'improveH',3);}
  for(const t of [...p.board]){const q=n(t);if(id(t)===72060&&hasTribe(u,'demon')&&t!==u)M.consume(r,p,t,1,false,q);
   if(id(t)===115585&&hasTribe(u,'elemental')){const had=u.keywords.includes('shield');key(u,'shield');if(t.golden&&u.spellTemp)u.spellTemp.keywords=u.spellTemp.keywords.filter(k=>k!=='shield');else if(!t.golden&&!had){u.spellTemp||={a:0,h:0,keywords:[]};u.spellTemp.keywords.push('shield');}}
   if(id(t)===115678&&hasTribe(u,'mech'))buff(u,P(t,'a',1)*q,P(t,'h',1)*q);
   if(id(t)===116195&&u.playChoices)p.board.filter(v=>hasTribe(v,'quilboar')).forEach(v=>M.gem(p,v,P(t,'gems',2)*q));
  }if(u.kind!=='spell')onSummon({r,p,team:p.board},u);M.sync(p);
 }
 function onMagnetize(r,p,u,target){if(u.golden)S(p).goldenPlayed=(S(p).goldenPlayed||0)+1;target.extraScaled||={};target.extraScaled.blueTunerH=(target.extraScaled.blueTunerH||0)+(u.extraScaled?.blueTunerH||0);tuner(r,p,u);for(const t of of(p.board,115678))buff(target,P(t,'a',1)*n(t),P(t,'h',1)*n(t));
  for(const t of of(p.board,98713).filter(t=>t!==target)){for(let i=0;i<n(t);i++){buff(t,u.attack,u.health);u.keywords.filter(k=>k!=='magnetic').forEach(k=>key(t,k));t.attachments=(t.attachments||[]).concat(MinionInfo.attachment(u),structuredClone(u.attachments||[]));t.magneticCount=(t.magneticCount||0)+1+(u.magneticCount||0);t.hsScaled||={};t.extraScaled||={};for(const k of ['tunerA','tunerH'])t.hsScaled[k]=(t.hsScaled[k]||0)+(u.hsScaled?.[k]||0);t.extraScaled.blueTunerH=(t.extraScaled.blueTunerH||0)+(u.extraScaled?.blueTunerH||0);}}
  M.sync(p);
 }
 function onBuy(r,p,u){const state=S(p);if(state.slabRound===r.round){for(const factor of state.slabBuffs){buff(u,20,20);buff(u,u.attack*(factor-1),u.health*(factor-1));}state.slabBuffs=[];}
  for(const t of of(p.board,133453))if(t.prisonArmed){buff(t,u.attack*n(t),u.health*n(t));t.prisonArmed=false;}
 }
 function onDiscover(r,p){for(const u of of(p.board,132925)){const v=(P(u,'a',1)+(S(p).goldenPlayed||0))*n(u);p.board.filter(t=>t!==u&&hasTribe(t,'pirate')).forEach(t=>buff(t,v,v));}}
 function onSell(r,p,u){const s=S(p),q=n(u);
  if(id(u)===117667){const a=s.throwerA||0,h=P(u,'h',1)+(s.throwerH||0);p.board.forEach(t=>buff(t,a*q,h*q));s.throwerH=(s.throwerH||0)+P(u,'improveH',1)*q;}
  if(id(u)===132804){H.refresh(r,p);const beast=p.board.find(t=>hasTribe(t,'beast'));if(beast)M.attackBait(r,p,beast,q);}
 }
 function onRoll(r,p){for(const effect of S(p).waveEvents||[])buff(pick(r,p.shop.filter(Boolean)),effect.a,effect.h);}
 function onRound(r,p){for(const u of p.board){if(id(u)===116190)u.combinedLeft=n(u);if(id(u)===115555)u.strategyTier=Math.min(6,(u.strategyTier||0)+1);u.shakerRound=0;u.prisonArmed=false;p.gold+=attachmentCount(u,98576);}delete S(p).combinedChoiceUid;}
 function spellcraft(r,p,u){const q=n(u);let spellId=null;
  switch(id(u)){case 80746:spellId='craft_shield';break;case 103069:spellId='craft_siren';break;case 122221:spellId='craft_rimescale';break;case 115555:spellId='craft_strategy';break;case 115563:spellId='craft_thaumaturgy';break;case 119942:spellId='craft_meditation';break;}
  if(!spellId)return;const count=1;
  for(let i=0;i<count;i++){const s=H.makeSpell(r,spellId);s.expires=r.round;s.sourceUid=u.uid;s.scale=q;if(id(u)===115555)s.level=u.strategyTier||1;if(id(u)===115563)s.a=s.h=(P(u,'a',1)+Math.floor((p.stats.spellsCast||0)/3))*q;if(id(u)===119942)s.a=s.h=P(u,'a',1)*q;give(r,p,s);}
 }
 function onEnd(r,p,only=null){for(const u of only?[only]:[...p.board]){const q=n(u);switch(id(u)){
  case 99228:u.tichondriusGrowth=(u.tichondriusGrowth||0)+1;break;
  case 126924:{const t=[...p.shop].filter(Boolean).sort((a,b)=>b.health-a.health)[0];if(t){buff(u,t.attack*q,t.health*q);release(r,t);p.shop[p.shop.indexOf(t)]=null;}break;}
  case 133283:for(let i=0;i<2*q;i++)give(r,p,randomSpell(r,p,s=>s.cost===1));break;
  case 116434:spell(r,p,'gem_day',q);break;
  case 127494:buff(p.hand.find(t=>t.kind!=='spell'),u.attack*q,u.health*q);break;
  case 87084:{const at=p.board.indexOf(u),neighbors=[p.board[at-1],p.board[at+1]].filter(t=>t?.battlecry);for(const t of neighbors)for(let i=0;i<q;i++)H.battlecry(r,p,t,M.autoPlayArgs(p,t));break;}
  }}
 }
 function onCast(r,p,s,target,team=p.board,fromHand=true){const state=S(p),tavern=!s.subtype||s.subtype==='tavern';
  for(const craft of p.hand.filter(t=>t.id==='craft_thaumaturgy'))craft.a=craft.h=((craft.baseCraftA||1)+Math.floor((p.stats.spellsCast||0)/3))*(craft.scale||1);
  for(const u of [...team]){const q=n(u);
   if(target===u&&id(u)===132901)M.shopBuff(p,q,q);
   if(tavern&&id(u)===103676)team.forEach(t=>buff(t,P(u,'a',1)*q,P(u,'h',0)*q));
   if(tavern&&id(u)===126733)state.undeadA=(state.undeadA||0)+P(u,'a',1)*q;
   if(id(u)===110664){u.felboarSpells=(u.felboarSpells||0)+1;const step=P(u,'threshold',2);while(u.felboarSpells>=step){u.felboarSpells-=step;M.consume(r,p,u,1,false,q);}}
   if(target&&hasTribe(target,'naga')&&id(u)===133707)team.forEach(t=>buff(t,P(u,'a',2)*q,P(u,'h',2)*q));
   if(target===u&&id(u)===132989)buff(p.hand.find(t=>t.kind!=='spell'),P(u,'a',3)*q,P(u,'h',3)*q);
   if(target===u&&id(u)===99054&&s.subtype==='spellcraft'&&fromHand&&u.shakerRound!==r.round){u.shakerRound=r.round;for(let i=0;i<q;i++){const v=H.makeSpell(r,s.id);for(const k of ['a','h','level','scale','expires','sourceUid'])if(s[k]!==undefined)v[k]=s[k];give(r,p,v);}}
   if(target===u&&id(u)===133329)for(let i=0;i<q;i++)H.applySpell(r,p,'spell_105271',null,team);
  }M.sync(p,team);
 }
 function onSpent(r,p,count){for(const u of [...p.board]){const q=n(u),k=id(u);if(![98889,126173,132762].includes(k))continue;u.extraSpent=(u.extraSpent||0)+count;const step=P(u,'threshold',k===98889?5:k===126173?7:8);while(u.extraSpent>=step){u.extraSpent-=step;if(k===98889)p.board.filter(t=>hasTribe(t,'pirate')).forEach(t=>buff(t,P(u,'a',1)*q,P(u,'h',0)*q));if(k===132762)M.lockbox(r,p,q);if(k===126173)for(let i=0;i<q;i++)H.applySpell(r,p,'spell_126909');}}}
 function preventDamage(p,amount){if(amount<=0)return false;let prevented=false;for(const u of of(p.board||[],121687)){prevented=true;M.shopBuff(p,P(u,'a',1)*n(u),P(u,'h',1)*n(u));S(p).temporaryShopA=(S(p).temporaryShopA||0)+P(u,'a',1)*n(u);S(p).temporaryShopH=(S(p).temporaryShopH||0)+P(u,'h',1)*n(u);}return prevented;}
 function onHeroDamage(r,p){for(const u of of(p.board||[],99228))p.board.filter(t=>hasTribe(t,'demon')).forEach(t=>buff(t,(P(u,'a',2)+(u.tichondriusGrowth||0))*n(u),(P(u,'h',2)+(u.tichondriusGrowth||0))*n(u)));}
 const activationIds=new Set([126959,104764,132883,132921,132316,132306,133453,133705,132322]);
 function activate(r,p,u,args){const q=n(u),target=p.board.find(t=>t.uid===args.target);
  if(u.activationRound===r.round)fail('Активация уже использована в этом раунде.');if(p.gold<u.activationCost)fail('Недостаточно золота для активации.');
  if(id(u)===104764&&!p.hand.some(t=>t.uid===args.discard))fail('Выберите карту в руке для сброса.');
  if(id(u)===132883&&(!target||!target.battlecry))fail('Выберите своё существо с боевым кличем.');
  if(id(u)===132322&&(!target||target===u||!hasTribe(target,'undead')))fail('Выберите другую вашу нежить.');
  p.gold-=u.activationCost;p.stats.spent+=u.activationCost;u.activationRound=r.round;
  switch(id(u)){
   case 126959:{const state=S(p);if(state.slabRound!==r.round){state.slabRound=r.round;state.slabBuffs=[];}state.slabBuffs.push(u.golden?3:2);break;}
   case 104764:H.Ab().discard(r,p,args.discard);spell(r,p,'blood_gem',P(u,'count',3)*q);break;
   case 132883:for(let i=0;i<q;i++)H.battlecry(r,p,target,M.autoPlayArgs(p,target));break;
   case 132921:spellDiscover(r,p,q);break;
   case 132316:castRandom(r,p,u,P(u,'count',2)*q);break;
   case 132306:for(const t of p.board.filter(t=>hasTribe(t,'demon')))M.consume(r,p,t,1,false,q);break;
   case 133453:u.prisonArmed=true;break;
   case 133705:for(const t of p.shop.filter(Boolean)){buff(t,P(u,'a',8)*q,P(u,'h',8)*q);key(t,pick(r,['taunt','shield','windfury'].filter(k=>!t.keywords.includes(k))));}break;
   case 132322:{const at=p.board.indexOf(target);key(target,'reborn');p.board=p.board.filter(t=>t!==target);release(r,target);M.recruitDeath(r,p,target);if(p.board.length<7){const reb=target.creationParts?H.creations().fresh(r,target):H.unit(r,target.id,target.golden);reb.health=1;reb.keywords=reb.keywords.filter(k=>k!=='reborn');reb.copies=0;reb.poolCopies={};p.board.splice(Math.min(at,p.board.length),0,reb);H.own(p,reb);M.stateBonus(reb,p);M.reborn({r,p,team:p.board},reb);onSummon({r,p,team:p.board},reb);}buff(u,P(u,'a',4)*q,P(u,'h',4)*q);break;}
  }
 }
 function beginCombat(ctx){const {r,p,team}=ctx;S(p).combatDeaths=0;
  for(const u of [...team]){const q=n(u);u.kodoUses=0;u.combatDeaths=0;switch(id(u)){
   case 134494:u.immediateAttack=true;u.immediateAttackCount=q;break;
   case 126641:{const t=[...p.hand].filter(t=>t.kind!=='spell').sort((a,b)=>b.attack-a.attack)[0];if(t)buff(u,t.attack*q,0);break;}
   case 95006:for(let i=0;i<q;i++){const t=pick(r,team.filter(t=>t!==u&&hasTribe(t,'dragon')&&!t.keywords.includes('shield')));if(t){buff(t,P(u,'a',3),P(u,'h',3));key(t,'shield');}}break;
   case 115581:team.filter(t=>t!==u&&hasTribe(t,'elemental')).forEach(t=>buff(t,(P(u,'a',3)+(u.ultravioletA||0))*q,(P(u,'h',3)+(u.ultravioletH||0))*q));break;
   case 132985:for(let i=0;i<2*q;i++)H.applySpell(r,p,'spell_109230',null,team);break;
   case 119666:{const at=team.indexOf(u),targets=[team[at-1],...(u.golden?[team[at+1]]:[])].filter(t=>t&&id(t)!==119666);u.salvaged=targets.map(t=>H.clone(r,t));targets.forEach(t=>t.health=0);break;}
  }}
 }
 function onSummon(ctx,u){const {p,team}=ctx;if(u.inCombat)for(const t of of(team,127113)){if((t.kodoUses||0)>=3)continue;t.kodoUses=(t.kodoUses||0)+1;buff(u,(t.maxAttack??t.attack)*n(t),(t.peakHealth??t.maxHealth??t.health)*n(t));}
  if(hasTribe(u,'beast')){for(const t of of(team,130711)){buff(u,(P(t,'a',3)+(t.leviathanBonus||0))*n(t),0);t.leviathanBonus=(t.leviathanBonus||0)+P(t,'improveA',3);const real=p.board.find(v=>v.uid===t.uid);if(real&&real!==t)real.leviathanBonus=t.leviathanBonus;}}
 }
 function onAttack(ctx,u){if(hasTribe(u,'beast'))for(const source of of(ctx.team,133041))ctx.team.filter(t=>hasTribe(t,'beast')).forEach(t=>buff(t,P(source,'a',1)*n(source),P(source,'h',1)*n(source)));}
 function rally(ctx,u){const {r,p,team}=ctx,q=n(u);switch(id(u)){
  case 134494:key(u,'shield');break;
  case 122674:M.spellBonus(p,0,P(u,'h',1)*q);break;
  case 132800:for(let i=0;i<q;i++)give(r,p,randomMinion(r,p,p.tier,'beast'));break;
  case 132632:for(let i=0;i<q;i++){const list=H.cards.filter(c=>c.playChoices&&r.pool[c.id]>0&&c.tier<=p.tier);const c=pick(r,list);if(c){r.pool[c.id]--;give(r,p,H.unit(r,c.id));}}break;
  case 70157:spell(r,p,'blood_gem',q);break;
  case 126637:{const v=[...p.hand].filter(t=>hasTribe(t,'murloc')&&!(t.lockedUntil>r.round)).sort((a,b)=>b.attack-a.attack)[0];if(v)for(let i=0;i<q;i++)ctx.summon(H.clone(r,v),team.indexOf(u)+1);break;}
  case 127107:for(let i=0;i<q;i++)give(r,p,draw(r,6,true));break;
  case 127109:{const used=new Set(),chosen=[];for(const t of [...team].sort((a,b)=>(a.tribe==='all')-(b.tribe==='all'))){const tribe=(t.tribe==='all'?Object.keys(H.tribes):(t.tribes||[t.tribe])).find(k=>k!=='neutral'&&!used.has(k));if(tribe){used.add(tribe);chosen.push(t);}}chosen.forEach(t=>permanent(p,t,P(u,'a',15)*q,P(u,'h',15)*q));break;}
  case 103700:if(ctx.target){ctx.hit(ctx.target,u.attack,u);const at=ctx.enemy.indexOf(ctx.target),neighbors=[ctx.enemy[at-1],ctx.enemy[at+1]].filter(Boolean);for(const t of (u.golden?neighbors:[pick(r,neighbors)].filter(Boolean)))ctx.hit(t,u.attack,u);}break;
 }}
 function damageDealt(ctx,u,amount){const {r,p,team}=ctx;if(hasTribe(u,'demon'))for(const t of of(team,122586).filter(t=>t!==u))permanent(p,t,P(t,'a',1)*n(t),P(t,'h',1)*n(t));
  if(id(u)===132987&&!u.parrotClaimed){u.parrotDamage=(u.parrotDamage||0)+amount;if(u.parrotDamage>=P(u,'threshold',35)){u.parrotClaimed=true;spell(r,p,'spell_104448',n(u));}const real=p.board.find(t=>t.uid===u.uid);if(real&&real!==u){real.parrotDamage=u.parrotDamage;real.parrotClaimed=u.parrotClaimed;}}
 }
 function reborn(ctx,u){for(const t of of(ctx.team,133083)){const target=[...ctx.team].reverse().find(t=>hasTribe(t,'undead'));if(target)buff(target,u.attack*n(t),u.attack*n(t));}}
 function death(ctx,u,triggered){const {r,p,team}=ctx,q=n(u);switch(id(u)){
  case 115577:for(let i=0;i<q;i++)ctx.summon(M.beetle(r,p),ctx.index+i);break;
  case 113158:for(let i=0;i<3*q;i++){const token=M.generated(r,'undead','Скелет',1,1);token.image='assets/catalog-related/99629.png';ctx.summon(token,ctx.index+i);}break;
  case 59687:for(let i=0;i<2*q;i++){const list=H.cards.filter(c=>c.deathrattle&&c.tier<=6&&(c.tribes||[]).every(t=>r.activeTribes.includes(t))&&(!c.paradoxVariant||c.ruleId===r.paradoxId));const c=pick(r,list);if(c)ctx.summon(M.create(r,c.ruleId),ctx.index+i);}break;
  case 59955:{const state=S(p);state.beastBlessingA=(state.beastBlessingA||0)+P(u,'a',5)*q;state.beastBlessingH=(state.beastBlessingH||0)+P(u,'h',5)*q;M.sync(p,team);break;}
  case 127107:for(let i=0;i<q;i++)give(r,p,draw(r,6,true));break;
  case 103698:M.shopBuff(p,P(u,'a',4)*q,P(u,'h',4)*q);break;
  case 119666:for(const [i,t] of (u.salvaged||[]).entries())ctx.summon(H.clone(r,t),ctx.index+i);break;
  case 120754:spell(r,p,'spell_105271',q);break;
  case 130294:spell(r,p,'spell_130311',q);break;
  case 126816:for(let i=0;i<q;i++)give(r,p,M.create(r,pick(r,[126822,126824,126826])));break;
  case 126667:spell(r,p,'spell_126676',q);break;
  case 126451:S(p).undeadA=(S(p).undeadA||0)+P(u,ctx.hit?'a':'outsideA',ctx.hit?2:4)*q;break;
  }
  if(!triggered&&ctx.hit){S(p).combatDeaths=(S(p).combatDeaths||0)+1;for(const t of of(team,129269)){t.deflectorDeaths=(t.deflectorDeaths||0)+1;if(t.deflectorDeaths%(t.avenge||3)===0)key(t,'shield');}}
 }
 function finishCombat(p,team,initial){const all=[...team,...(p.lastDeaths||[])];combatViews.delete(p);for(const u of all){const real=p.board.find(t=>t.uid===u.uid),base=initial.find(t=>t.uid===u.uid);if(!real||!base)continue;const savedByTarecgosa=id(real)===72062?[Math.max(0,u.attack-base.attack),Math.max(0,(u.maxHealth||u.health)-base.health)]:[0,0];buff(real,Math.max(0,(u.poetSavedA||0)-savedByTarecgosa[0]),Math.max(0,(u.poetSavedH||0)-savedByTarecgosa[1]));for(const k of u.poetKeywords||[])key(real,k);}
  const s=S(p);if(s.temporaryShopA||s.temporaryShopH){M.shopBuff(p,-(s.temporaryShopA||0),-(s.temporaryShopH||0));s.temporaryShopA=0;s.temporaryShopH=0;}
 }
 return {openCombat,recordCombatBuff,recordKeyword,captureKeywords,randomSpell,statSpell,activationIds,stateBonus,validatePlay,beforeBattlecry,battlecry,onPlay,onMagnetize,onBuy,onDiscover,onSell,onRoll,onRound,spellcraft,onEnd,onCast,onSpent,preventDamage,onHeroDamage,activate,beginCombat,onSummon,onAttack,rally,damageDealt,reborn,death,finishCombat};
};
