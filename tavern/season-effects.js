'use strict';
const library=require('./public/season-library'),{invocationIds,bonusKeywords}=require('./public/season15'),copy=structuredClone;
exports.create=H=>{
 const {buff,hasTribe,pick,shuffle,draw,release}=H;
 function randomBonus(r,u,count){
  for(const keyword of shuffle(r,bonusKeywords.filter(k=>!u.keywords.includes(k))).slice(0,count))key(u,keyword);
 }
 function typedCount(r,team){return r.activeTribes.filter(type=>team.some(t=>hasTribe(t,type))).length;}
 function applyLowTierShopBonus(p,u){
  if(!u||u.tier>3)return;
  const st=state(p),a=st.lowShopAttack||0,h=st.lowShopHealth||0;
  buff(u,a-(u.lowShopAttack||0),h-(u.lowShopHealth||0));
  u.lowShopAttack=a;u.lowShopHealth=h;
 }
 function countRelicSummon(p,u,team){
  if(u.rule!=='relicScaling')return;
  const st=state(p);st.relicSummons=(st.relicSummons||0)+1;u.relicSummoned=true;
  H.minions().sync(p,[...team,u]);
 }
 const params=u=>u.golden?(u.goldParams||u.normalParams||{}):(u.normalParams||{}),N=u=>u.golden?2:1;
 const S=u=>u.seasonState||(u.seasonState={}),state=p=>p.seasonState||(p.seasonState={});
 const alive=list=>list.filter(u=>u&&u.health>0),units=(p,team=p.board)=>alive(team).filter(u=>u.seasonCard);
 const key=(u,k)=>{if(u&&!u.keywords.includes(k)){u.keywords.push(k);H.minions().recordKeyword(pFor(u),u,k);}};
 const pFor=u=>H.ownerOf(u);
 const give=(r,p,u)=>H.give(r,p,u);
 const clone=(r,u,plain=false)=>H.powers().clone(r,u,plain,!plain);
 const perm=(p,u,a,h)=>{buff(u,a,h);const original=p.board.find(t=>t.uid===u.uid);if(u.inCombat&&original&&original!==u){buff(original,a,h);}};
 function golden(r,p,u,{rewarded=!p.shop.includes(u)}={}){if(!u||u.golden)return;const c=H.catalog[u.id];buff(u,u.creationBaseAttack??c?.attack??0,u.creationBaseHealth??c?.health??0);u.golden=true;u.rewarded=rewarded;H.minions().stateBonus(u,p);}
 function spell(r,p,predicate=()=>true){const list=H.spells.filter(s=>s.shopEligible!==false&&s.tier<=p.tier&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe))&&predicate(s));const s=pick(r,list);return s?H.spell(r,s.id):null;}
 const spellcraft=(r,p)=>{const a=H.spells.filter(s=>s.subtype==='spellcraft');const c=pick(r,a);return c?H.spell(r,c.id):null;};
 function giveSpells(r,p,count=1,predicate=()=>true){for(let i=0;i<count;i++)give(r,p,spell(r,p,predicate));}
 function randomMinion(r,p,tier=p.tier,tribe=null,predicate=null){return draw(r,tier,true,tribe,[],predicate);}
 function giveMinions(r,p,count=1,tier=p.tier,tribe=null,predicate=null){for(let i=0;i<count;i++)give(r,p,randomMinion(r,p,tier,tribe,predicate));}
 function choices(r,p,list,mode={zone:'hand'},count=3){const options=shuffle(r,[...new Map(list.filter(Boolean).map(u=>[u.id,u])).values()]).slice(0,count);if(options.length){p.discoveries.push(options);p.discoveryModes.push(mode);}}
 function discover(r,p,tier=p.tier,predicate=null,mode={zone:'hand'}){const options=H.discoverOptions(r,tier,!predicate,null,predicate);if(options.length){p.discoveries.push(options);p.discoveryModes.push(mode);}}
 function discoverSpells(r,p,count=1,predicate=()=>true){for(let i=0;i<count;i++)choices(r,p,shuffle(r,H.spells.filter(s=>s.shopEligible!==false&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe))&&predicate(s))).slice(0,3).map(s=>H.spell(r,s.id)));}
 function typed(team){const used=new Set();return alive(team).filter(t=>{const types=(t.tribes?.length?t.tribes:[t.tribe]).filter(t=>t!=='neutral');const free=types.find(t=>!used.has(t));if(!free)return false;used.add(free);return true;});}
 function gems(p,team,count,permanent=false){for(const t of alive(team))for(let i=0;i<count;i++){const before=[t.attack,t.health];H.minions().gem(p,t,1);if(permanent&&t.inCombat){const original=p.board.find(u=>u.uid===t.uid);if(original)buff(original,t.attack-before[0],t.health-before[1]);}}}
 function gemBonus(p,a,h){H.minions().gemBonus(p,a,h);}
 function improveShop(p,a,h){const s=state(p);s.shopA=(s.shopA||0)+a;s.shopH=(s.shopH||0)+h;p.shop.filter(Boolean).forEach(t=>buff(t,a,h));}
 function improveSpells(p,a,h){p.hs||={};p.hs.spellA=(p.hs.spellA||0)+a;p.hs.spellH=(p.hs.spellH||0)+h;}
 function counter(u,key,threshold,amount=1){const s=S(u);s[key]=(s[key]||0)+amount;if(s[key]<threshold)return false;s[key]-=threshold;return true;}
 function limit(r,u,key,maximum=1){const s=S(u);if(s[key+'Round']!==r.round){s[key+'Round']=r.round;s[key]=0;}if(s[key]>=maximum)return false;s[key]++;return true;}
 const forCount=(n,fn)=>{for(let i=0;i<Math.min(40,n||0);i++)fn(i);};
 function craft(r,u){const s=H.spell(r,u.golden&&u.goldSpellcraftId?u.goldSpellcraftId:u.spellcraftId);s.expires=r.round;s.sourceUid=u.uid;s.permanent=!!u.permanentSpellcraft;return s;}
 function useful(r,p,count=1){giveSpells(r,p,count,s=>['coin','buff','discover','lasso','recruit','armyBuff'].includes(s.spellEffect));}
 function wheel(r,p,multiplier=1){
  const roll=Math.floor(r.rng()*6);state(p).lastWheel=roll;
  if(roll===0)for(const t of shuffle(r,p.shop.filter(t=>t&&!t.golden)).slice(0,multiplier))golden(r,p,t);
  if(roll===1){const list=H.spells.filter(s=>s.darkmoonPrize&&s.prizeTier<=Math.min(4,1+Math.floor(r.round/4)));forCount(2*multiplier,()=>{const s=pick(r,list);if(s)give(r,p,H.spell(r,s.id));});}
  if(roll===2)forCount(multiplier,()=>{const list=shuffle(r,p.board);if(list.length>1)buff(list[0],list[1].attack,list[1].health);});
  if(roll===3){for(const t of p.shop.filter(Boolean)){buff(pick(r,p.board),t.attack*multiplier,t.health*multiplier);release(r,t);}p.shop=[];H.refresh(r,p);}
  if(roll===4){const targets=[...p.board,...p.shop.filter(Boolean),null,null];for(let guard=0;guard<80;guard++){const target=pick(r,targets);if(!target)break;buff(target,10*multiplier,10*multiplier);}}
  if(roll===5)forCount(4*multiplier,()=>{const s=spell(r,p);if(!s)return;const targets=(s.target==='shop'?p.shop.filter(Boolean):[...p.board,...(s.target==='friendly'?p.shop.filter(Boolean):[])]).filter(t=>!s.targetTribe||hasTribe(t,s.targetTribe)),target=pick(r,targets);if(!s.target||target){try{H.applySpell(r,p,s.id,target?.uid);}catch{}}});
 }
 function run(r,p,u,event,data={},ctx={}){
  const q=params(u),n=N(u),s=S(u),team=ctx.team||p.board,other=data.unit,spellCard=data.spell,at=team.indexOf(u),neighbors=[team[at-1],team[at+1]].filter(Boolean),amount=q.count??q.countEach??1;
  const boost=(t,a=q.attack||0,h=q.health||0,permanent=q.permanent)=>permanent?perm(p,t,a,h):buff(t,a,h),selected=()=>pick(r,alive(team));
  switch(u.rule){
   case 'keywords':break;
   case 'giveSelfStatsToRandomTier3':{const t=pick(r,alive(team).filter(t=>t.tier===3));forCount(q.repeats,()=>buff(t,u.attack,u.health));break;}
   case 'grantKeywordsRandomFriendly':for(const t of shuffle(r,alive(team)).slice(0,q.targets))q.keywords.forEach(k=>key(t,k));break;
   case 'getRandomMinion':case 'getRandomMinionAtOwnTier':giveMinions(r,p,amount,p.tier,q.tribe);break;
   case 'getRandomDragon':giveMinions(r,p,amount,p.tier,'dragon');break;
   case 'getRandomDemon':giveMinions(r,p,amount,p.tier,'demon');break;
   case 'getRandomMech':giveMinions(r,p,amount,p.tier,'mech');break;
   case 'getRandomElemental':giveMinions(r,p,amount,p.tier,'elemental');break;
   case 'getRandomProtoss':forCount(amount,()=>{const c=pick(r,H.generated.filter(t=>[119758,119760,119768,119770].includes(t.ruleId)));if(c){const t=H.unit(r,c.id);t.copies=0;give(r,p,t);}});break;
   case 'getRandomMinorTimewarpCard':{const c=pick(r,library.timewarps.filter(t=>t.stage==='lesser'&&!t.season15Rotated&&t.chronumCost===q.cost&&!t.powerHero&&(t.tribes||[]).every(k=>k==='all'||r.activeTribes.includes(k))));if(c){const t=c.kind==='spell'?H.spell(r,c.id):H.unit(r,c.id);t.copies=0;give(r,p,t);}break;}
   case 'giveSeasonSpell':forCount(amount,()=>give(r,p,H.spell(r,q.id)));break;
   case 'castSeasonSpell':forCount(amount,()=>H.applySpell(r,p,q.id,null,team));break;
   case 'castResonancePerShield':forCount(n*team.filter(t=>t.keywords.includes('shield')).length,()=>H.applySpell(r,p,'amber_shield_resonance'));break;
   case 'getElementalInvocation':forCount(n,()=>give(r,p,H.spell(r,pick(r,invocationIds))));break;
   case 'discoverByTier':forCount(amount,()=>discover(r,p,q.tier));break;
   case 'getMagneticMechs':forCount(amount,()=>{const t=draw(r,p.tier,false,'mech',[],card=>card.keywords.includes('magnetic'));if(t)give(r,p,t);});break;
   case 'getGoldenByTribe':forCount(amount,()=>{const t=draw(r,p.tier,false,q.tribe);if(t){golden(r,p,t);give(r,p,t);}});break;
   case 'improveDeity':H.aberrations().deityBuff(r,p,q.attack,q.health);break;
   case 'doubleLowestAttack':for(const t of [...team].filter(t=>t!==u).sort((a,b)=>a.attack-b.attack).slice(0,2))buff(t,t.attack*n,t.health*n);break;
   case 'shareCurrentStats':buff(team.find(t=>t.uid===data.args.target),u.attack,u.health);break;
   case 'buffHandForSpells':buff(p.hand.find(t=>t.kind!=='spell'),q.attack+n*(state(p).tavernSpellsThisTurn||0),q.health+n*(state(p).tavernSpellsThisTurn||0));break;
   case 'castLeftmostTavernSpell':{const s=p.hand.find(t=>t.kind==='spell'&&(!t.subtype||t.subtype==='tavern'));if(s)forCount(n,()=>H.recast(r,p,s,u));break;}
   case 'buffEachTypeAndGrow':{const growth=s.growth||0;for(const t of typed(shuffle(r,team)))boost(t,q.attack+growth,q.health+growth);s.growth=growth+n;break;}
   case 'shieldAnotherWhenAttacked':if(other===u)for(const t of shuffle(r,alive(team).filter(t=>t!==u&&!t.keywords.includes('shield'))).slice(0,n))key(t,'shield');break;
   case 'buffCheapBuyPirates':if((other?.paidCost??spellCard?.paidCost??Infinity)<=2)for(const t of team.filter(t=>hasTribe(t,'pirate')))boost(t);break;
   case 'buffElementalsByKeywords':{
    const count=new Set(team.flatMap(t=>t.keywords).filter(k=>bonusKeywords.includes(k))).size;
    for(const t of team.filter(t=>hasTribe(t,'elemental')))boost(t,count*q.attack,count*q.health);
    break;
   }
   case 'destroyUndeadForGold':{
    const t=team.find(c=>c.uid===data.args.target);
    H.minions().destroyRecruitMinion(r,p,t);p.gold+=q.gold;break;
   }
   case 'strikeHealthiestEnemy':forCount(amount,()=>{const t=alive(ctx.enemy||[]).sort((a,b)=>b.health-a.health)[0];if(t)ctx.hit?.(t,u.attack,u);});break;
   case 'recruitCat':{
    forCount(n,()=>{if(team.length<7){const kitten=H.token(r,'beast',1,1);team.push(kitten);H.own(p,kitten);}});
    break;
   }
   case 'growAndKeywords':boost(u);randomBonus(r,u,q.keywords);break;
   case 'summonRelic':forCount(amount,()=>{const t=H.unit(r,'amber_clockwork_relic');t.copies=0;t.poolCopies={};ctx.summon?.(t,ctx.index);});break;
   case 'feedOtherDemon':forCount(n,()=>{const demon=pick(r,team.filter(t=>t!==u&&hasTribe(t,'demon')));if(demon)H.minions().consume(r,p,demon,1);});break;
   case 'giveKeywordGem':forCount(amount,()=>{
    const gem=H.spell(r,'blood_gem');
    gem.gemKeyword=q.keyword;
    gem.text='Усиливает существо. Если цель — свинобраз, также даёт «'+
      ({taunt:'Провокация',shield:'Божественный щит',reborn:'Перерождение'}[q.keyword])+ '».';
    give(r,p,gem);
   });break;
   case 'discoverMagneticPart':{
    const target=p.board.find(t=>t.uid===data.args.target&&t!==u&&hasTribe(t,'mech'));
    if(target)forCount(n,()=>discover(r,p,p.tier,c=>hasTribe(c,'mech')&&c.keywords.includes('magnetic'),{zone:'magnetic-part',targetUid:target.uid}));
    break;
   }
   case 'renewShieldOnMech':if(other!==u&&hasTribe(other,'mech')){boost(u);key(u,'shield');}break;
   case 'gemBoardByKeywords':gems(p,team,q.gems*u.keywords.filter(k=>bonusKeywords.includes(k)).length);break;
   case 'growDragonsFromSpells':for(const t of team.filter(t=>hasTribe(t,'dragon')))boost(t,q.attack+Math.floor((p.stats.tavernSpellsCast||0)/2)*n,q.health);break;
   case 'restoreEarlyMechs':for(const saved of (p.lastDeaths||[]).filter(t=>t.uid!==u.uid&&hasTribe(t,'mech')).slice(0,amount))ctx.summon?.(clone(r,saved,true),ctx.index);break;
   case 'discoverMissingType':{
    const missing=r.activeTribes.filter(type=>!p.board.some(t=>hasTribe(t,type)));
    if(missing.length)forCount(n,()=>discover(r,p,p.tier,c=>missing.some(type=>hasTribe(c,type))));
    break;
   }
   case 'emberOtherDragon':forCount(n,()=>{const t=pick(r,team.filter(t=>t!==u&&hasTribe(t,'dragon')));if(t)H.applySpell(r,p,'amber_slow_ember',t.uid);});break;
   case 'summonAmberBeast':forCount(amount,()=>{const t=H.token(r,'beast',q.tokenAttack,q.tokenHealth);t.name=q.name;t.keywords.push('taunt');ctx.summon?.(t,ctx.index);});break;
   case 'improveLowTierTavern':{
    const st=state(p);st.lowShopAttack=(st.lowShopAttack||0)+q.attack;st.lowShopHealth=(st.lowShopHealth||0)+q.health;
    for(const t of p.shop)applyLowTierShopBonus(p,t);
    break;
   }
   case 'growByTypes':{
    const count=typedCount(r,team);boost(u,q.attack*count,q.health*count);randomBonus(r,u,count);break;
   }
   case 'triggerLeftDeathrattle':{
    const t=team.find(t=>t!==u&&t.health>0&&t.deathrattle);
    if(t)forCount(n,()=>ctx.triggerDeath?.(t));break;
   }
   case 'demonSpellSacrifice':
    H.damageHero(p,1,r);for(const t of team.filter(t=>hasTribe(t,'demon')))boost(t);break;
   case 'repeatFriendlyEnd':{
    const t=p.board.find(t=>t.uid===data.args.target&&t!==u);
    if(t)forCount(n,()=>H.repeatEnd(r,p,t));break;
   }
   case 'growDragonsEachTurn':{
    for(const t of team.filter(t=>hasTribe(t,'dragon')))boost(t,q.attack+(s.growth||0),q.health+(s.growth||0));
    s.growth=(s.growth||0)+n;break;
   }
   case 'giveRandomReturningElemental':forCount(amount,()=>give(r,p,draw(r,p.tier,false,'elemental')));break;
   case 'boostReturningMurlocs':for(const t of team.filter(t=>hasTribe(t,'murloc')))boost(t);break;
   case 'buffOtherPirate':boost(pick(r,team.filter(t=>t!==u&&hasTribe(t,'pirate'))));break;
   case 'gemBoardOnRallyAttack':if(other?.rally)gems(p,team,q.gems);break;
   case 'growFromUndeadSummons':if(hasTribe(other,'undead'))perm(p,u,q.attack*(event==='summonOverflow'?2:1),q.health*(event==='summonOverflow'?2:1));break;
   case 'getGoldenBeast':forCount(amount,()=>{const t=randomMinion(r,p,p.tier,'beast');if(t){golden(r,p,t);give(r,p,t);}});break;
   case 'undeadAttackAura':p.hs||={};p.hs.undeadA=(p.hs.undeadA||0)+q.attack;H.minions().sync(p,team);break;
   case 'getRandomTier1Minion':giveMinions(r,p,amount,1);break;
   case 'getRandomBattlecryMinion':giveMinions(r,p,amount,p.tier,null,t=>t.battlecry);break;
   case 'getMinionsAtFixedTiers':for(const tier of q.tiers)giveMinions(r,p,q.perTier,tier);break;
   case 'getHelpfulCard':useful(r,p,amount);break;
   case 'getRandomBounty':giveSpells(r,p,amount,t=>t.subtype==='bounty');break;
   case 'getRandomStatsTavernSpell':giveSpells(r,p,amount,H.minions().statSpell);break;
   case 'getRandomTavernSpell':case 'getRandomTavernSpellSameTier':if(q.limitGame&&(s.charges??q.limitGame)<=0)break;giveSpells(r,p,amount,t=>(!q.minGoldCost||t.cost>=q.minGoldCost)&&(!other||t.tier===other.tier));if(q.limitGame)s.charges=(s.charges??q.limitGame)-1;break;
   case 'getTavernSpellOfBoughtTier':if((s.charges??q.charges)>0){giveSpells(r,p,amount,t=>t.tier===other.tier);s.charges=(s.charges??q.charges)-1;}break;
   case 'getTavernCoin':give(r,p,H.spell(r,'spell_104436'));break;
   case 'getLastCastTavernSpellCopy':if(p.lastSpell)give(r,p,H.spell(r,p.lastSpell));break;
   case 'getCastSpellCopy':case 'copyEventSpellToHand':if(limit(r,u,'copySpell',q.perTurn||q.limitPerTurn||1))forCount(amount,()=>give(r,p,H.spell(r,spellCard.id)));break;
   case 'getBoughtSpellCopy':forCount(amount,()=>give(r,p,H.spell(r,spellCard.id)));break;
   case 'getRandomSpellcraft':forCount(amount,()=>give(r,p,spellcraft(r,p)));break;
   case 'getSpellcraftCopy':forCount(amount,()=>{if(other.spellcraftId)give(r,p,craft(r,other));else H.minions().spellcraft(r,p,other);});break;
   case 'getSpellcraftAndTavernSpell':forCount(q.countEach||1,()=>{give(r,p,spellcraft(r,p));give(r,p,spell(r,p));});break;
   case 'getRandomMinions':for(const tier of q.tiers)giveMinions(r,p,q.countEach,tier);break;
   case 'discoverHigherTierMinion':forCount(amount,()=>discover(r,p,Math.min(7,p.tier+q.tierOffset)));break;
   case 'discoverMinionOwnTier':forCount(amount,()=>discover(r,p,p.tier));break;
   case 'discoverTavernSpellAtOwnTier':discoverSpells(r,p,amount,t=>t.tier===p.tier);break;
   case 'discoverTavernSpellMinCost':discoverSpells(r,p,amount,t=>t.cost>=q.minCost);break;
   case 'rollAndDiscoverTavernSpell':forCount(q.dice,()=>discoverSpells(r,p,1,t=>t.tier===1+Math.floor(r.rng()*q.faces)));break;
   case 'gainStats':case 'buffSelf':boost(u);break;
   case 'gainTemporaryStats':boost(u);s.tempA=(s.tempA||0)+(q.attack||0);s.tempH=(s.tempH||0)+(q.health||0);break;
   case 'gainStatsPermanently':boost(u,q.attack,q.health,true);break;
   case 'gainBoughtMinionStats':buff(u,Math.floor(other.attack*q.fraction),Math.floor(other.health*q.fraction));break;
   case 'gainEventMinionStats':buff(u,other.attack,other.health);break;
   case 'gainPerBoughtBonusKeyword':{const count=other.keywords.filter(k=>!['magnetic'].includes(k)).length;buff(u,q.attack*count,q.health*count);break;}
   case 'gainLastBoughtStats':if(p.boughtThisRound%3===0)buff(u,other.attack*q.multiplier,other.health*q.multiplier);break;
   case 'buffRightmost':boost(team.at(-1));break;
   case 'buffLeftmost':boost(team[0]);break;
   case 'buffRandomGoldenFriendly':boost(pick(r,alive(team).filter(t=>t.golden)));break;
   case 'buffFriendlyBoard':forCount(q.repeats||1,()=>{for(const t of alive(team))boost(t);});break;
   case 'buffBoardPermanently':for(const t of alive(team))perm(p,t,q.attack,q.health);break;
   case 'buffFriendlyPirates':forCount(q.repeats||1,()=>{for(const t of team.filter(t=>hasTribe(t,'pirate')))boost(t);});break;
   case 'buffFriendlyDemons':for(const t of team.filter(t=>hasTribe(t,'demon')))boost(t);break;
   case 'buffFriendlyDragons':for(const t of team.filter(t=>hasTribe(t,'dragon')))boost(t);break;
   case 'buffFriendlyMechs':for(const t of team.filter(t=>hasTribe(t,'mech')))boost(t);break;
   case 'buffFriendlyNaga':for(const t of team.filter(t=>hasTribe(t,'naga')))boost(t);break;
   case 'buffOneFriendlyEachType':for(const t of typed(shuffle(r,team)))boost(t);break;
   case 'buffBoardAndHandMinions':for(const t of [...team,...p.hand].filter(t=>t.kind!=='spell'))boost(t);break;
   case 'repairAdjacentMechs':for(const t of neighbors.filter(t=>hasTribe(t,'mech')))forCount(n,()=>H.applySpell(r,p,'spell_133711',t.uid));break;
   case 'castAzerite':forCount(2*n,()=>H.applySpell(r,p,'spell_109232'));break;
   case 'buffEachTypeForSpells':for(const t of typed(shuffle(r,team)))boost(t,q.attack+(state(p).tavernSpellsThisTurn||0)*n,q.health+(state(p).tavernSpellsThisTurn||0)*n);break;
   case 'buffAdjacentMechs':for(const t of neighbors.filter(t=>hasTribe(t,'mech')))boost(t);break;
   case 'buffSelfAndNeighbors':for(const t of [u,...neighbors])buff(t,p.tier*n,p.tier*n);break;
   case 'buffAdjacentHealthByOwnAttack':for(const t of q.side==='both'?neighbors:[team[at-1]].filter(Boolean))buff(t,0,t.attack*q.multiplier);break;
   case 'buffBoardAfterRepeatPlayedId':if((state(p).playedIds?.[other.id]||0)>0)team.forEach(t=>buff(t,q.statMultiplier*p.tier,q.statMultiplier*p.tier));break;
   case 'buffLowerAttackPlayedMinionAndImprove':if(other!==u&&other.attack<u.attack){buff(other,q.attack+(s.growth||0),q.health+(s.growth||0));s.growth=(s.growth||0)+(q.improve||1);}break;
   case 'buffDiscoveredAndImprove':if(other.kind!=='spell'){buff(other,q.attack+(s.growth||0),q.health+(s.growth||0));s.growth=(s.growth||0)+(q.improve||1);}break;
   case 'buffShopUntilEndTurn':for(const t of p.shop.filter(Boolean)){boost(t);t.seasonTempA=(t.seasonTempA||0)+q.attack;t.seasonTempH=(t.seasonTempH||0)+q.health;}break;
   case 'increaseMaxGold':if(!u.condition?.unspentGoldAtLeast||p.gold>=u.condition.unspentGoldAtLeast)p.maxGold+=q.amount;break;
   case 'gainGoldNextTurn':p.extraGold+=q.gold;break;
   case 'improveTavernMinions':improveShop(p,q.attack,q.health);break;
   case 'improveTavernSpells':improveSpells(p,q.attack,q.health);break;
   case 'improveBloodGems':gemBonus(p,q.attack,q.health);break;
   case 'getAndImproveBloodGems':forCount(q.count,()=>give(r,p,H.spell(r,'blood_gem')));gemBonus(p,q.attack,q.health);break;
   case 'buffNeighborMissingHeroHealth':{const missing=Math.max(0,(p.heroMaxHealth||30)-p.health),targets=q.side==='both'?neighbors:[team[at-1]].filter(Boolean);targets.forEach(t=>buff(t,0,(q.base+missing)*q.perMissingHealth));break;}
   case 'goldenRightmostFriendly':for(const t of team.slice(-q.targets))golden(r,p,t);break;
   case 'goldenRandomFrozenShopMinion':if(p.frozen)for(const t of shuffle(r,p.shop.filter(t=>t&&!t.golden)).slice(0,q.count))golden(r,p,t);break;
   case 'makeHighestTierTavernMinionGolden':golden(r,p,[...p.shop].filter(t=>t&&!t.golden).sort((a,b)=>b.tier-a.tier)[0]);break;
   case 'makeBuddyGolden':{const targets=p.board.filter(t=>t!==u&&t.buddy&&!t.golden);const chosen=(data.args?.targets||[data.args?.target]).map(uid=>targets.find(t=>t.uid===uid)).filter(Boolean);for(const t of [...chosen,...targets.filter(t=>!chosen.includes(t))].slice(0,q.targets))golden(r,p,t);break;}
   case 'makeDeathrattleFriendlyGolden':{const list=p.board.filter(t=>t!==u&&t.deathrattle&&!t.golden),target=list.find(t=>t.uid===data.args?.target);for(const t of q.targets==='all'?list:target?[target]:[])golden(r,p,t);break;}
   case 'transformIntoShopTargetCopy':{const t=p.shop.find(t=>t?.uid===data.args?.target);if(t){const uid=u.uid,v=clone(r,t);if(q.golden)golden(r,p,v);Object.assign(u,v,{uid});}break;}
   case 'replaceShopAtHigherTier':for(let i=0;i<p.shop.length;i++){const t=p.shop[i];if(t){release(r,t);p.shop[i]=draw(r,Math.min(6,t.tier+q.tierOffset),true);}}break;
   case 'replaceShopWithMurlocs':for(let i=0;i<p.shop.length;i++){const t=p.shop[i];if(t){release(r,t);p.shop[i]=draw(r,Math.min(6,t.tier+q.tierOffset),true,'murloc');}}break;
   case 'refreshOneOfEachTier':H.refresh(r,p);p.shop.forEach(t=>release(r,t));p.shop=[];for(let tier=1;tier<=6;tier++){const t=draw(r,tier,true);if(t)p.shop.push(t);}break;
   case 'refreshHighestTierOfEachOpponent':p.shop.forEach(t=>release(r,t));p.shop=r.players.filter(t=>t.id!==p.id&&t.health>0).map(t=>[...t.board].sort((a,b)=>b.tier-a.tier)[0]).filter(Boolean).map(t=>clone(r,t,true));break;
   case 'getBuddyOfCurrentPower':{const slot=H.powers().slots(p).find(t=>t.heroId!==u.buddyHero)||H.powers().slots(p)[0];forCount(amount,()=>give(r,p,H.buddies().get(r,slot?.heroId)));break;}
   case 'getBuddyOfHeroPower':forCount(amount,()=>give(r,p,H.buddies().get(r,H.powers().slots(p)[0]?.heroId)));break;
   case 'getNextOpponentBuddy':case 'getLastOpponentBuddy':{const id=u.rule==='getNextOpponentBuddy'?H.nextOpponent(r,p)?.id:p.lastOpponent,target=r.players.find(t=>t.id===id);forCount(amount,()=>give(r,p,H.buddies().get(r,target?.hero)));break;}
   case 'getPlainMinionFromLowestHealthOpponent':{const player=[...r.players].filter(t=>t.id!==p.id&&t.health>0&&t.board.length).sort((a,b)=>a.health-b.health)[0];forCount(amount,()=>give(r,p,clone(r,pick(r,player?.board||[]),true)));break;}
   case 'plainCopyLeftmostHandCard':if(r.round%(q.everyTurns||1)===0)forCount(amount,()=>give(r,p,clone(r,p.hand[0],true)));break;
   case 'getKilledMinionPlainCopy':case 'getPlainCopyEventVictim':forCount(amount,()=>give(r,p,clone(r,data.victim||other,true)));break;
   case 'buffKillerHealthPermanently':perm(p,other,0,q.health);break;
   case 'buffLeftmostHandMinion':buff(p.hand.find(t=>t.kind!=='spell'),q.attack,q.health);break;
   case 'getTripleReward':if((!u.condition?.survivedLastCombat||s.survived)&&(!q.limitPerCombat||(s.tripleCombat||0)<q.limitPerCombat)){s.tripleCombat=(s.tripleCombat||0)+1;forCount(q.count||1,()=>give(r,p,H.triple(r,p)));}break;
   case 'getRandomTier7OnSaleAndImprove':giveMinions(r,p,amount+(s.growth||0),7);break;
   case 'transformLeftNeighborHigherTier':{const t=team[at-1];if(t&&t.tier<q.maxTier){const v=draw(r,Math.min(q.maxTier,t.tier+q.tierOffset),true);if(v){release(r,t);team[at-1]=v;H.own(p,v);}}break;}
   case 'resetOncePerGameHeroPower':for(const slot of H.powers().slots(p)){slot.state.totalUses=0;slot.uses=0;slot.used=false;}p.powerUses=0;p.powerUsed=false;break;
   case 'discountElisePower':for(const st of H.powers().states(p,'elise'))st.costDiscount=(st.costDiscount||0)+q.goldDiscount;break;
   case 'nextMaievPowerGolden':state(p).maievGolden=(state(p).maievGolden||0)+q.charges;break;
   case 'spinYoggWheel':wheel(r,p,q.multiplier||n);break;
   case 'getTavernBloodGems':forCount(q.count,()=>{const gem=H.spell(r,'blood_gem');gem.subtype='tavern';give(r,p,gem);});break;
   case 'discardCardAndGemBoard':H.aberrations().discard(r,p,data.args.discard);gems(p,team,q.gems);break;
   case 'consumeFriendlyForGold':{const t=team.find(c=>c.uid===data.args.target);team.splice(team.indexOf(t),1);release(r,t);buff(u,t.attack*(q.statsMultiplier||1),t.health*(q.statsMultiplier||1));p.gold+=q.gold;onConsumed(r,p,t);break;}
   case 'discardSpellAndGemBoard':{const at=p.hand.findIndex(c=>c.kind==='spell');if(at>=0){p.hand.splice(at,1);gems(p,team,q.gems);}break;}
   case 'consumeDemonRightAndGainGold':{const t=team[at+1];if(t&&hasTribe(t,'demon')){team.splice(at+1,1);release(r,t);buff(u,t.attack,t.health);p.gold+=q.gold;onConsumed(r,p,t);}break;}
   case 'gemOtherFriendlyMinions':gems(p,team.filter(t=>t!==u),q.gems,true);break;
   case 'gemFriendlyQuilboar':gems(p,team.filter(t=>hasTribe(t,'quilboar')),q.gems);break;
   case 'doubleSelfStats':{const used=s.combatUses||0;if(used<(q.limitPerCombat||Infinity)){s.combatUses=used+1;buff(u,u.attack*((q.statsMultiplier||q.multiplier||2)-1),u.health*((q.statsMultiplier||q.multiplier||2)-1));}break;}
   case 'gainShield':if(u.condition?.anotherGolden?team.some(t=>t!==u&&t.health>0&&t.golden):team.filter(t=>t.golden).length>=(u.condition?.friendlyGoldenCountAtLeast||0))key(u,'shield');break;
   case 'buffSelfAndImprove':buff(u,q.attack+(s.growth||0),q.health+(s.growth||0));s.growth=(s.growth||0)+1;break;
   case 'buffSelfByBattlecriesThisGame':buff(u,q.attack*(1+(p.stats.battlecries||0)),q.health*(1+(p.stats.battlecries||0)));break;
   case 'buffAdjacentAndImproveOnLowTierCard':for(const t of q.allFriendly?alive(team):neighbors)buff(t,q.attack+(s.growth||0),q.health+(s.growth||0));break;
   case 'buffFriendlyBoardAndImproveEndTurn':if(event==='turnEnd'){s.growth=(s.growth||0)+1;}else for(const t of team)buff(t,q.attack+(s.growth||0),q.health+(s.growth||0));break;
   case 'summonStatsToken':if(team.length<7){const t=H.token(r,'beast',u.attack,u.health);t.name='Полосатый кот';team.push(t);H.own(p,t);}break;
   case 'getSellemental':{const card=H.cards.find(c=>c.ruleId===64038)||H.cards.find(c=>/продаж.*элементал|продаете.*элементал/i.test(c.text)&&c.tribe==='elemental');if(card)forCount(amount,()=>{const t=H.unit(r,card.id);t.copies=0;t.poolCopies={};give(r,p,t);});break;}
   case 'getBloodGemBarrage':case 'getTavernTempest':case 'getAzeriteEmpowerment':case 'getSpitescaleSpecial':case 'getTemperatureShift':giveNamed(r,p,u.rule,amount);break;
   case 'discoverSingleOwnedPlainCopy':{const all=[...p.board,...p.hand].filter(t=>t!==u&&t.kind!=='spell'),single=all.filter(t=>all.filter(v=>v.id===t.id).length===1);forCount(amount,()=>choices(r,p,single.map(t=>clone(r,t,true))));break;}
   case 'discoverZergFixedStats':forCount(amount,()=>discover(r,p,p.tier,t=>t.zerg||t.tribe==='demon',{zone:'hand',setStats:{attack:q.attack,health:q.health},disableMorph:true}));break;
   case 'sellTargetSplitStatsToNeighbors':{const t=p.board.find(t=>t!==u&&t.uid===data.args?.target);if(t){const i=p.board.indexOf(t),near=[p.board[i-1],p.board[i+1]].filter(Boolean);p.board.splice(i,1);release(r,t);p.gold++;p.stats.sells++;if(near.length)near.forEach(v=>buff(v,Math.floor(t.attack*q.statsMultiplier/near.length),Math.floor(t.health*q.statsMultiplier/near.length)));}break;}
   case 'collectAndTransferHats':if(event==='onSellSelf'){const t=pick(r,p.board);if(t){buff(t,(s.hats||0),(s.hats||0));S(t).hats=(S(t).hats||0)+(s.hats||0);}}else{buff(u,q.hats,q.hats);s.hats=(s.hats||0)+q.hats;}break;
   case 'improveBananasThenFeedBoard':if(event==='onSellSelf'){const count=q.startBananas+Math.floor((s.spells||0)/q.spellsPerImprove);p.board.forEach(t=>buff(t,count,count));}else s.spells=(s.spells||0)+1;break;
   case 'getBuddyOfTeammatePower':{const target=r.players.find(t=>t.id===H.nextOpponent(r,p)?.id);forCount(amount,()=>give(r,p,H.buddies().get(r,target?.hero)));break;}
   case 'getPlainHighestTierTeammateMinion':{const target=r.players.find(t=>t.id===H.nextOpponent(r,p)?.id);if(r.round%(q.everyTurns||1)===0)forCount(amount,()=>give(r,p,clone(r,[...(target?.board||[])].sort((a,b)=>b.tier-a.tier)[0],true)));break;}
   case 'passHighestTierShopMinion':for(const t of [...p.shop].filter(Boolean).sort((a,b)=>b.tier-a.tier).slice(0,amount)){p.shop[p.shop.indexOf(t)]=null;give(r,p,t);}break;
   case 'discoverDarkmoonPrize':prize(r,p,amount,q.tier||Math.min(4,1+Math.floor(r.round/4)));break;
   case 'discoverQuestForGoldPouch':{const opts=shuffle(r,H.matchLibrary.quests).slice(0,3).map(c=>({...copy(c),uid:'bq'+(++r.seq),gold:q.rewardGold}));p.decisions.push({kind:'buddyQuest',title:'Квест компаньона',options:opts});break;}
   case 'improveConvictionRandomly':for(const st of H.powers().states(p,'cariel'))st.convictionBonus=(st.convictionBonus||0)+q.times;break;
   case 'rememberAndReplayInvocations':if(event==='heroPowerUsed'){s.elements||=[];if(data.args?.choice&&!s.elements.includes(data.args.choice))s.elements.push(data.args.choice);}else forCount(q.repeats,()=>{for(const element of s.elements||[]){if(element==='fire'&&team[0])buff(team[0],team[0].attack,0);if(element==='water')team.forEach(t=>buff(t,0,3));if(element==='earth'&&team[0]){buff(team[0],0,5);key(team[0],'taunt');}}});break;
   case 'buffShieldMinionAttack':team.filter(t=>t.keywords.includes('shield')).forEach(t=>buff(t,q.attack,0));break;
   case 'buffPowerTargetByBuddyStats':if(other)buff(other,r.round%2?Math.floor(u.attack*q.fraction):0,r.round%2?0:Math.floor(u.health*q.fraction));break;
   case 'getRemovedMinionPlainCopy':case 'getGuessedPlainMinion':forCount(amount,()=>give(r,p,clone(r,other,true)));break;
   case 'getBattlecruiserUpgrade':forCount(amount,()=>{const c=pick(r,H.heroCards().upgradeOffers(r,p));if(c)give(r,p,H.spell(r,c.id));});break;
   case 'gainDeadMinionAttack':buff(u,other.attack*q.multiplier,0);break;
   case 'gainDeadMaximumStats':if((s.deathTriggers||0)<q.perCombat){s.deathTriggers=(s.deathTriggers||0)+1;buff(u,other.maxAttack||other.attack,other.peakHealth||other.maxHealth||1);}break;
   case 'gainBoardMaximumStatsIfMenagerie':if(typed(team).length>=q.differentTypes){const a=Math.max(...team.map(t=>t.attack))*q.multiplier,h=Math.max(...team.map(t=>t.health))*q.multiplier;u.attack=a;u.health=h;}break;
   case 'gainAdjacentMinionsStats':neighbors.forEach(t=>buff(u,t.attack*(q.statsMultiplier||q.multiplier||1),t.health*(q.statsMultiplier||q.multiplier||1)));break;
   case 'gainStatsDifferentTypedMinions':for(const t of typed(shuffle(r,team.filter(t=>t!==u&&t.ruleId!==u.ruleId))).slice(0,q.count))buff(u,t.attack*(q.multiplier||1),t.health*(q.multiplier||1));break;
   case 'gainSoldMinionsStatsThisTurn':{const sold=state(p).sold||[];for(const t of sold)buff(u,t.attack*(q.multiplier||1),t.health*(q.multiplier||1));break;}
   case 'giveAdjacentMurlocsHandMinionStats':for(const t of neighbors.filter(t=>hasTribe(t,'murloc')))for(const c of p.hand.filter(t=>t.kind!=='spell'))buff(t,c.attack*(q.multiplier||1),c.health*(q.multiplier||1));break;
   case 'transformCopyLeftNeighbor':if(team[at-1]){const t=clone(r,team[at-1]),uid=u.uid;if(q.golden)golden(r,p,t);Object.assign(u,t,{uid});}break;
   case 'grantFullHealthEnchantedRebornToUndeadRight':for(const t of (q.bothNeighbors?neighbors:[team[at+1]].filter(Boolean)).filter(t=>hasTribe(t,'undead'))){key(t,'reborn');t.fullReborn=true;}break;
   case 'copyLeftmostDeathrattles':case 'copyTwoLeftmostDeathrattles':{const candidates=team.filter(t=>t!==u&&t.deathrattle&&![77874,127778].includes(t.ruleId)).slice(0,q.sources||q.count||2);u.deathrattle=true;u.seasonDeathCopies=candidates.flatMap(t=>Array.from({length:q.repeats||1},()=>copy(t)));break;}
   case 'triggerAllFriendlyDeathrattles':forCount(q.repeats||1,()=>{for(const t of [...team].filter(t=>t!==u&&t.deathrattle))ctx.triggerDeath?.(t);});break;
   case 'triggerAllFriendlyBattlecries':forCount(q.repeats||1,()=>{for(const t of [...team].filter(t=>t!==u&&t.battlecry))H.battlecry(r,p,t,H.minions().autoPlayArgs(p,t));});break;
   case 'triggerRightmostBattlecryAndDeathrattle':forCount(q.repeats||1,()=>{const b=[...team].reverse().find(t=>t!==u&&t.battlecry),d=[...team].reverse().find(t=>t!==u&&t.deathrattle);if(b)H.battlecry(r,p,b,H.minions().autoPlayArgs(p,b));if(d)ctx.triggerDeath?.(d);});break;
   case 'triggerAdjacentDeathrattle':forCount(q.repeats||1,()=>{for(const t of neighbors.filter(t=>t.deathrattle&&t.ruleId!==u.ruleId))ctx.triggerDeath?.(t);});break;
   case 'damageHighestHealthEnemy':ctx.hit?.([...(ctx.enemy||[])].sort((a,b)=>b.health-a.health)[0],u.attack,u);break;
   case 'damageRandomEnemiesAndImproveOnDragon':for(const t of shuffle(r,alive(ctx.enemy||[])).slice(0,q.count))ctx.hit?.(t,q.damage+(s.growth||0),u);break;
   case 'damageRandomEnemyPerFriendlyMechDeath':ctx.hit?.(pick(r,alive(ctx.enemy||[])),q.damagePerMech*(state(p).combatMechDeaths||0),u);break;
   case 'getExactKillerCopyFullHealth':{const t=ctx.enemy?.find(t=>t.uid===u.lastDamager);if(t)give(r,p,clone(r,t));break;}
   case 'summonHighestHealthHandMinion':{const t=[...p.hand].filter(t=>t.kind!=='spell').sort((a,b)=>b.health-a.health)[0];if(t)forCount(amount,()=>{const v=clone(r,t);if(q.shield)key(v,'shield');ctx.summon?.(v,ctx.index);});break;}
   case 'buffAndSummonRandomHandMinion':{const t=pick(r,p.hand.filter(t=>t.kind!=='spell'));if(t){buff(t,q.attack,q.health);ctx.summon?.(clone(r,t),ctx.index);}break;}
   case 'summonImpStatsTokens':forCount(q.count,()=>ctx.summon?.(H.token(r,'demon',u.maxAttack||u.attack,u.peakHealth||u.maxHealth||1),ctx.index));break;
   case 'summonSkeletonsAndOverflowUndeadAttack':{let overflow=0;forCount(q.count,()=>{if(team.length>=7)overflow++;else ctx.summon?.(H.token(r,'undead',q.attack,q.health),ctx.index);});if(overflow){p.hs||={};p.hs.undeadA=(p.hs.undeadA||0)+overflow*q.overflowAttack;H.minions().sync(p,team);}break;}
   case 'summonAndGetRandomPirates':case 'summonRandomUndead':case 'summonAndGetRandomBattlecry':{const tribe=u.rule==='summonAndGetRandomPirates'?'pirate':u.rule==='summonRandomUndead'?'undead':null;forCount(amount,()=>{const t=randomMinion(r,p,p.tier,tribe,u.rule==='summonAndGetRandomBattlecry'?t=>t.battlecry:null);if(t){ctx.summon?.(clone(r,t),ctx.index);if(u.rule!=='summonRandomUndead')give(r,p,t);else release(r,t);}});break;}
   case 'summonAndGetUndeadCreation':case 'summonAndGetRandomUndeadCreation':forCount(amount,()=>{const t=creation(r,p);ctx.summon?.(clone(r,t),ctx.index);give(r,p,t);});break;
   case 'improveAndSummonBeetle':H.minions().beetleBonus(p,q.auraAttack,q.auraHealth,team);ctx.summon?.(H.minions().beetle(r,p),ctx.index);break;
   case 'discoverPirateThenSummonAndGetCrew':if(event==='turnStart')discover(r,p,p.tier,t=>hasTribe(t,'pirate'),{zone:'crew',targetUid:u.uid});else if(s.crew){forCount(q.count||1,()=>{ctx.summon?.(clone(r,s.crew),ctx.index);give(r,p,clone(r,s.crew));});}break;
   case 'chooseGoldenTier7Transformation':if((s.createdRound??r.round)+q.turns<=r.round)discover(r,p,7,null,{zone:'transform',targetUid:u.uid,golden:true});break;
   case 'chooseMinorTimewarpTransformation':break; // Exposed as a zero-cost activation below.
   case 'buffSummonedBeastAndImproveOnSpell':boost(other,q.attack+(s.growth||0),q.health+(s.growth||0));break;
   case 'grantShieldToEventMinion':key(other,'shield');break;
   case 'grantReborn':if(limit(r,u,'reborn',q.limitPerTurn||1))key(other,'reborn');break;
   case 'doubleEventMinionStats':case 'multiplySummonedMinionStats':if(other!==u)buff(other,other.attack*((q.statsMultiplier||q.multiplier||2)-1),other.health*((q.statsMultiplier||q.multiplier||2)-1));break;
   case 'giveRebornMinionBuddyAttack':buff(other,u.attack*q.multiplier,0);break;
   case 'buffBoardWhenSummonedOwnTier':if(other.tier===p.tier)team.forEach(t=>boost(t));break;
   case 'immuneFirstAttacks':if((s.firstAttacks||0)<q.attacks){s.firstAttacks=(s.firstAttacks||0)+1;other.immuneAttack=true;}break;
   case 'castStaffOfEnrichment':{const c=H.spells.find(t=>/посох.*обогащ|staff.*enrich/i.test(t.name));if(c)H.applySpell(r,p,c.id);else improveShop(p,2*n,2*n);break;}
   case 'damageTargetNeighbors':{const i=ctx.enemy?.indexOf(ctx.target);if(i>=0)for(const t of [ctx.enemy[i-1],ctx.enemy[i+1]].filter(Boolean))ctx.hit(t,q.damage+(s.growth||0),u);break;}
   case 'summonImprovingInterceptor':{const t=H.token(r,'mech',(q.tokenAttack||q.attack)+(s.growth||0),(q.tokenHealth||q.health)+(s.growth||0));t.name='Перехватчик';ctx.summon?.(t,ctx.index);s.growth=(s.growth||0)+1;break;}
   case 'buffAttackerAndSelfAttack':perm(p,other,q.attack,0);if(other!==u)perm(p,u,q.attack,0);break;
   case 'summonSelfCopies':forCount(q.count,()=>ctx.summon?.(clone(r,u),at+1));break;
   case 'buffSelfByTier':if(q.permanent)perm(p,u,q.attack?p.tier*n:0,q.health?p.tier*n:0);else buff(u,q.attack?p.tier*n:0,q.health?p.tier*n:0);break;
   case 'damageRandomEnemyByAttack':forCount(q.repeats||1,()=>ctx.hit?.(pick(r,alive(ctx.enemy||[])),u.attack,u));break;
   case 'fireBaller':case 'snowBaller':{const stat=u.rule==='fireBaller'?'a':'h',value=(state(p).ballers||0)+N(u);for(const t of p.board)buff(t,stat==='a'?value:0,stat==='h'?value:0);state(p).ballers=(state(p).ballers||0)+N(u);break;}
   default:if(!PASSIVE.has(u.rule))H.fail('Не обработан эффект сезонной карты: '+u.rule);
  }
 }
 const PASSIVE=new Set(['extraBloodGems','gainStatsPerTotalGoldSpent','preventHeroDamageAndGainStats','rewindHeroDamageAndSpellDiscount','rewindHeroDamageAndBuffDemons','extraCoinGold','goldenTripleDiscovery','extraPowerUsesPerTurn','extraEndTurnTriggers','freeRefreshCharges','freeRefreshIfNoCurrentTribeInShop','malygosHigherTier','hooktuskGoldByRemovedTier','spreadDevouredStatsToExtraMinions','repeatFlightRewards','buffVardenBothShopCopies','betterSecrets','makeMagnetHostGolden','doubleTargetStats','helpfulRefresh','gainSameHealth','gainSameStats','giveEventMinionHealth','buffSameMinionHealthPermanently','buffBoardPermanently','dragonsKeepCombatStatsAndKeywords','improveElementalsStatEffects','extraTavernSpellAndSpellBuff','copySpellToSelf','copyPermanentSpellcraftOnSelf','gainConsumedMinionStats','buffSelfInHand','addHigherTierShopMinion','addPirateShopMinion','offerExtraPirate','addFrozenElementalsToShop','offerExtraFrozenElemental','offerExtraBuffedDemons','grantShield','giveAttack','buffByFriendlyNagaCount','transformTavernToTargetTypeKeepingTiers']);
 function giveNamed(r,p,name,count=1){const ids={getBloodGemBarrage:126676,getTavernTempest:64077,getAzeriteEmpowerment:109232,getSpitescaleSpecial:110406,getTemperatureShift:117670},minion=H.cards.find(c=>c.ruleId===ids[name]),spell=H.spells.find(c=>c.ruleId===ids[name]);forCount(count,()=>{const u=minion?H.unit(r,minion.id):spell?H.spell(r,spell.id):null;if(u){u.copies=0;u.poolCopies={};give(r,p,u);}});}
 function creation(r,p){const components=shuffle(r,H.cards.filter(c=>hasTribe(c,'undead')&&c.deathrattle&&c.tier<=Math.min(6,p.tier))).slice(0,2).map(c=>H.unit(r,c.id));const u=H.token(r,'undead',components.reduce((a,t)=>a+t.attack,0)||1,components.reduce((a,t)=>a+t.health,0)||1);u.name='Создание-нежить';u.deathrattle=true;u.deathEffects=components.map(t=>({...t,copies:0,n:1}));u.keywords=[...new Set(components.flatMap(t=>t.keywords))];u.text='Локальное создание: характеристики и предсмертные хрипы двух случайных доступных нежитей.';u.image=components[0]?.image||u.image;return u;}
 function emit(events,r,p,data={},ctx={}){
  if(p.timewarp?.active)return;
  for(const u of [...units(p,ctx.team)]){
   const mission=u.mission;
   if(mission&&events.includes(mission.event)&&(!mission.self||data.unit?.uid===u.uid)&&
      (!mission.attack||u.attack>=mission.attack)&&(!mission.boardCount||p.board.length>=mission.boardCount)){
    const original=p.board.find(t=>t.uid===u.uid)||u;
    if(!original.missionDone){
     original.missionProgress=(original.missionProgress||0)+1;
     const goal=mission.threshold||1;
     original.missionDone=original.missionProgress>=goal;
     original.ruleText=original.missionDone?'Задание выполнено.':u.text+' Осталось: '+(goal-original.missionProgress)+'.';
     u.missionProgress=original.missionProgress;u.missionDone=original.missionDone;u.ruleText=original.ruleText;
     if(original.missionDone)run(r,p,u,mission.event,data,ctx);
    }
   }
   const matches=u.triggers?.filter(t=>events.includes(t))||[];if(!matches.length)continue;
   if(u.selfTrigger&&data.unit?.uid!==u.uid)continue;
   if((matches.includes('selfDamaged')||matches.includes('selfKillsMinion')||matches.includes('selfAttacksAndKills'))&&data.unit?.uid!==u.uid)continue;
   const q=params(u),event=matches[0];
   if(q.threshold&&!['soldSelf'].includes(event)&&!counter(u,'count:'+event,q.threshold,data.amount||1))continue;
   if(q.every&&!counter(u,'every:'+event,q.every))continue;
   run(r,p,u,event,data,ctx);
  }
 }
 function onPlay(r,p,u){
  countRelicSummon(p,u,p.board);
  if(u.seasonCard){S(u).createdRound??=r.round;if(u.spellcraftId)give(r,p,craft(r,u));}
  const events=['playMinion','playedMinion',...(u.tier>=4?['playedCardTierAtLeast4']:['playedCardTierAtMost3'])];
  for(const t of ['beast','mech','dragon','elemental','naga','murloc','undead'])if(hasTribe(u,t))events.push('played'+t[0].toUpperCase()+t.slice(1),'play'+t[0].toUpperCase()+t.slice(1));
  if(hasTribe(u,'dragon'))events.push('dragonEntersWarband');emit(events,r,p,{unit:u});
  state(p).playedIds||={};state(p).playedIds[u.id]=(state(p).playedIds[u.id]||0)+1;
  for(const t of units(p)){if(t===u)continue;if(t.rule==='buffAdjacentAndImproveOnLowTierCard'&&u.tier<=3)S(t).growth=(S(t).growth||0)+1;if(t.rule==='damageRandomEnemiesAndImproveOnDragon'&&hasTribe(u,'dragon'))S(t).growth=(S(t).growth||0)+1;}
 }
 function battlecry(r,p,u,args={}){p.stats.battlecries=(p.stats.battlecries||0)+1;if(u.seasonCard&&u.triggers?.includes('battlecry'))run(r,p,u,'battlecry',{args});}
 function validatePlay(r,p,u,args={}){
  if(!u.seasonCard)return;
  if(u.rule==='discoverMagneticPart'&&p.board.some(t=>t!==u&&hasTribe(t,'mech'))&&!p.board.some(t=>t!==u&&t.uid===args.target&&hasTribe(t,'mech')))H.fail('Выберите другой союзный механизм.');
  const rules={makeBuddyGolden:t=>t.buddy&&!t.golden&&t!==u,makeDeathrattleFriendlyGolden:t=>t.deathrattle&&!t.golden&&t!==u,sellTargetSplitStatsToNeighbors:t=>t!==u};
  const rule=rules[u.rule];if(rule&&params(u).targets!=='all'&&!p.board.some(t=>t.uid===args.target&&rule(t)))H.fail('Выберите подходящее своё существо для боевого клича.');
  if(u.rule==='transformIntoShopTargetCopy'&&!p.shop.some(t=>t?.uid===args.target))H.fail('Выберите существо в таверне для копирования.');
 }
 function onSell(r,p,u){emit(['onSellMinion',...(hasTribe(u,'murloc')?['soldMurloc']:[]),...(hasTribe(u,'elemental')?['soldElemental']:[]),...(u.tier===2?['soldTier2Minion']:[])],r,p,{unit:u});if(u.seasonCard&&(u.triggers?.includes('onSellSelf')||u.triggers?.includes('soldSelf')))run(r,p,u,u.triggers?.includes('onSellSelf')?'onSellSelf':'soldSelf',{unit:u});(state(p).sold||=[]).push({attack:u.attack,health:u.health});}
 function onBuy(r,p,u){emit(['buyCard','boughtCard','buyMinion','boughtMinion',...(hasTribe(u,'elemental')?['boughtElemental']:[]),'verdantSpheresTriggered'],r,p,{unit:u});}
 function onBuySpell(r,p,s){emit(['buyCard','boughtCard',...(s.paidCost===0?['buyZeroCostTavernSpell']:[])],r,p,{spell:s});}
 function onCast(r,p,s,target,board=p.board,fromHand=true){
  if(!s.subtype||s.subtype==='tavern')state(p).tavernSpellsThisTurn=(state(p).tavernSpellsThisTurn||0)+1;
  emit(['castSpell',...(!s.subtype||s.subtype==='tavern'?['castTavernSpell']:[]),...(s.subtype==='spellcraft'?['castSpellcraft']:[]),...(target?['castTargetedSpell']:[]),...(target&&s.subtype==='spellcraft'&&fromHand?['castSpellcraftFromHandOnMinion']:[])],r,p,{spell:s,unit:target,fromHand},{team:board});
  for(const u of units(p,board)){
   if(u.rule==='buffSummonedBeastAndImproveOnSpell')S(u).growth=(S(u).growth||0)+1;
   if(['copySpellToSelf','copyPermanentSpellcraftOnSelf'].includes(u.rule)&&target&&target!==u&&(u.rule!=='copyPermanentSpellcraftOnSelf'||s.subtype==='spellcraft'&&fromHand)&&limit(r,u,'copyTarget',params(u).perTurn||params(u).limitPerTurn||1))forCount(params(u).casts||N(u),()=>H.applySpell(r,p,s.id,u.uid));
  }
  checkQuests(r,p);
 }
 function onRoll(r,p){
  const st=state(p);for(const t of p.shop.filter(Boolean)){buff(t,st.shopA||0,st.shopH||0);applyLowTierShopBonus(p,t);}
  emit(['refresh'],r,p);
  for(const u of units(p)){
   const q=params(u);let tribe=null,count=0,tier=p.tier;
   if(u.rule==='addHigherTierShopMinion'){count=q.count;tier=Math.min(6,p.tier+q.tierOffset);}
   if(['addPirateShopMinion','offerExtraPirate'].includes(u.rule)){tribe='pirate';count=q.count;}
   if(['addFrozenElementalsToShop','offerExtraFrozenElemental'].includes(u.rule)){tribe='elemental';count=q.count;}
   if(u.rule==='offerExtraBuffedDemons'){tribe='demon';count=q.count;}
   forCount(count,()=>{const t=draw(r,tier,false,tribe);if(t){if(u.rule==='offerExtraBuffedDemons')buff(t,q.attack+(S(u).growth||0),q.health+(S(u).growth||0));if(u.rule.includes('Frozen'))t.frozen=true;p.shop.push(t);H.own(p,t);}});
   if(u.rule==='helpfulRefresh'&&limit(r,u,'helpful',q.perTurn))p.shop.filter(Boolean).forEach(t=>buff(t,p.tier*N(u),p.tier*N(u)));
  }
  for(const t of p.shop.filter(Boolean)){if(hasTribe(t,'dragon'))emit(['dragonEntersShop'],r,p,{unit:t});if(t.spellcraft)emit(['spellcraftMinionEntersShop'],r,p,{unit:t});}
 }
 function onRound(r,p){
  state(p).sold=[];state(p).playedIds={};state(p).tavernSpellsThisTurn=0;
  p.freeRefreshes+=(state(p).freeRolls||0);
  for(const u of units(p)){const s=S(u);if(s.tempA||s.tempH){buff(u,-(s.tempA||0),-(s.tempH||0));s.tempA=0;s.tempH=0;}s.createdRound??=r.round;if(u.rule==='getRandomTier7OnSaleAndImprove'&&s.createdRound<r.round)s.growth=(s.growth||0)+N(u);if(u.rule==='offerExtraBuffedDemons'&&s.createdRound<r.round)s.growth=(s.growth||0)+7*N(u);if(u.spellcraftId)give(r,p,craft(r,u));}
  emit(['startTurn','turnStart','turnStartCountdown'],r,p);
  for(const recurring of p.seasonRecurring||[])if(r.round>=recurring.nextRound){cast(r,p,{...H.spell(r,recurring.id),recurringRepeat:true},null,{});recurring.nextRound=r.round+(recurring.interval||1);}
  for(const u of p.hand.filter(t=>t.rule==='transformRandomTimewarpCard')){const list=library.timewarps.filter(c=>!c.season15Rotated&&c.stage==='lesser'&&c.chronumCost===2&&!c.powerHero&&(c.tribes||[]).every(t=>t==='all'||r.activeTribes.includes(t))),c=pick(r,list);if(c){const v=c.kind==='spell'?H.spell(r,c.id):H.unit(r,c.id);v.copies=0;v.uid=u.uid;p.hand[p.hand.indexOf(u)]=v;H.own(p,v);}}
  onSpent(r,p,0);
 }
 function onEnd(r,p){emit(['endTurn','turnEnd'],r,p);for(const t of p.board)if(S(t).gruul)buff(t,4,4);if(state(p).returnCoin){give(r,p,H.spell(r,state(p).returnCoin));delete state(p).returnCoin;}for(const t of [...p.board,...p.hand,...p.shop.filter(Boolean)])if(t.seasonTempA||t.seasonTempH){buff(t,-(t.seasonTempA||0),-(t.seasonTempH||0));delete t.seasonTempA;delete t.seasonTempH;}checkQuests(r,p);}
 function onSpent(r,p,amount){emit(['goldSpent'],r,p,{amount});for(const u of units(p).filter(t=>t.rule==='gainStatsPerTotalGoldSpent')){const q=params(u),value=Math.floor(p.stats.spent/q.everyGold),last=S(u).spentScaled||0;if(value!==last){buff(u,(value-last)*q.attack,(value-last)*q.health);S(u).spentScaled=value;}}checkQuests(r,p);}
 function onDiscover(r,p,u){emit(['discoverMinion'],r,p,{unit:u});}
 function onAdded(r,p,u){if(u.seasonCard)S(u).createdRound??=r.round;if(u.seasonBonus)return;if(u.id==='blood_gem'){let count=0;for(const c of units(p).filter(t=>t.rule==='extraBloodGems'))count+=params(c).extra;forCount(count,()=>{const extra=H.spell(r,'blood_gem');extra.seasonBonus=true;give(r,p,extra);});}emit(['cardAddedToHand'],r,p,{unit:u});}
 function beginCombat(ctx){const {r,p,team}=ctx;state(p).combatMechDeaths=0;state(p).combatKills=0;for(const u of units(p,team)){const s=S(u);s.spaceSummoned=false;s.firstAttacks=0;s.deathTriggers=0;s.combatUses=0;s.tripleCombat=0;s.avenge=0;for(const k of Object.keys(s))if(k.startsWith('count:')&&['avenge','friendlyDeath','otherFriendlyDeath','friendlyBeastDeath'].includes(k.slice(6)))s[k]=0;}emit(['startCombat','combatStart'],r,p,{},ctx);}
 function death(ctx,u,triggered){const {r,p}=ctx;for(const part of u.returningMagneticParts||[])run(r,p,part,'deathrattle',{},ctx);if(u.seasonCard&&u.triggers?.includes('deathrattle'))run(r,p,u,'deathrattle',{},ctx);for(const saved of u.seasonDeathCopies||[])ctx.triggerDeath?.(saved);if(u.deathrattle&&(!u.seasonCard||u.triggers?.includes('deathrattle')))emit(['friendlyDeathrattleTriggered'],r,p,{unit:u},ctx);}
 function friendlyDeath(ctx,u){const {r,p}=ctx;if(hasTribe(u,'mech'))state(p).combatMechDeaths=(state(p).combatMechDeaths||0)+1;if(u.ruleId===127097){const s=state(p);s.timewarpedBoarDeaths=(s.timewarpedBoarDeaths||0)+1;if(s.timewarpedBoarDeaths>=3){s.timewarpedBoarDeaths-=3;run(r,p,u,'friendlyTimewarpedBoarDeath',{unit:u},ctx);}}emit(['friendlyDeath','otherFriendlyDeath','avenge',...(u.deathrattle?['friendlyDeathrattleMinionDied']:[]),...(hasTribe(u,'beast')?['friendlyBeastDeath']:[])],r,p,{unit:u},ctx);}
 function rally(ctx,u){if(u.seasonCard&&u.triggers?.includes('rally'))run(ctx.r,ctx.p,u,'rally',{},ctx);}
 function onSummon(ctx,u){countRelicSummon(ctx.p,u,ctx.team);const events=['summonMinion','summonedFriendlyMinion',...(u.inCombat?['summonInCombat']:[]),...(hasTribe(u,'dragon')?['dragonEntersWarband','whelpSummoned']:[]),...(hasTribe(u,'beast')?['summonedBeast']:[]),...(hasTribe(u,'aberration')?['summonedAberration']:[])];emit(events,ctx.r,ctx.p,{unit:u},ctx);}
 function summonOverflow(ctx,u){emit(['summonOverflow'],ctx.r,ctx.p,{unit:u},ctx);}
 function onAttack(ctx,u){emit(['friendlyAttack'],ctx.r,ctx.p,{unit:u},ctx);if(ctx.target?.keywords.includes('taunt'))emit(['friendlyTauntAttacked'],ctx.r,H.ownerOf(ctx.target),{unit:ctx.target},{...ctx,team:ctx.enemy,enemy:ctx.team});}
 function afterAttack(ctx,u){delete u.immuneAttack;}
 function damaged(ctx,u){emit(['selfDamaged'],ctx.r,ctx.p,{unit:u},ctx);}
 function reborn(ctx,u){emit(['friendlyReborn'],ctx.r,ctx.p,{unit:u},ctx);}
 function attacked(ctx,u){emit(['friendlyAttacked'],ctx.r,ctx.p,{unit:u},ctx);}
 function fillCombatSpace(ctx){
  const {r,p,team,summon}=ctx;
  for(const u of units(p,team)){
   if(!u.summonsWhenSpace||S(u).spaceSummoned||team.length>=7)continue;
   S(u).spaceSummoned=true;
   forCount(N(u),()=>{
    const bot=H.token(r,'mech',2,2);
    bot.keywords=u.keywords.filter(k=>bonusKeywords.includes(k));
    summon(bot,team.indexOf(u)+1);
   });
  }
 }
 function afterCombat(r,p,team){for(const u of alive(team))if(u.mission?.event==='survivedCombat')emit(['survivedCombat'],r,p,{unit:u},{team});}
 function shieldLost(ctx,u){emit(['friendlyShieldLost'],ctx.r,ctx.p,{unit:u},ctx);}
 function kill(ctx,attacker,victim){const st=state(ctx.p);st.combatKills=(st.combatKills||0)+1;emit([...(st.combatKills===2?['secondEnemyKilledInCombat','secondEnemyMinionKilledInCombat','secondEnemyMinionKilled']:[]),'friendlyKill','selfKillsMinion','selfAttacksAndKills'],ctx.r,ctx.p,{unit:attacker,victim},ctx);}
 function finishCombat(p,team,initial){for(const u of p.board.filter(t=>t.seasonCard))S(u).survived=team.some(t=>t.uid===u.uid&&t.health>0);}

 function onMagnetize(r,p,u,target){if(u.rule==='summonRelic'){(target.returningMagneticParts||=[]).push({rule:u.rule,golden:u.golden,normalParams:u.normalParams,goldParams:u.goldParams});target.deathrattle=true;}if(u.rule==='makeMagnetHostGolden')golden(r,p,target);if(u.rule==='doubleTargetStats'){const q=params(u);buff(target,target.attack*((q.statsMultiplier||q.multiplier||2)-1),target.health*((q.statsMultiplier||q.multiplier||2)-1));}if(hasTribe(u,'mech'))emit(['magnetizedMech'],r,p,{unit:u});}
 let buffDepth=0,buffEdges;
 function onBuff(p,target,a,h){
  if(!p||p.timewarp?.active||p._seasonMirror||a<=0&&h<=0)return;
  if(!buffDepth)buffEdges=new Set();if(buffDepth>20)return;buffDepth++;
  try{for(const u of units(p)){if(u.uid===target.uid)continue;const k=u.uid+':'+target.uid+':'+u.rule;if(buffEdges.has(k))continue;buffEdges.add(k);const q=params(u);
    if(u.rule==='gainTemporaryStats'){buff(u,q.attack,q.health);S(u).tempA=(S(u).tempA||0)+q.attack;S(u).tempH=(S(u).tempH||0)+q.health;}
    if(u.rule==='gainSameHealth'&&h>0)buff(u,0,h*q.multiplier);
    if(u.rule==='gainSameStats'&&target.tribe==='all')buff(u,a*q.multiplier,h*q.multiplier);
    if(u.rule==='giveEventMinionHealth'&&a>0)buff(target,0,q.health);
    if(u.rule==='buffSameMinionHealthPermanently'&&target.inCombat&&a>0)perm(p,target,0,q.health);
   }
   for(const u of p.hand.filter(t=>t.rule==='buffSelfInHand'&&t.uid!==target.uid))if(hasTribe(target,'murloc')){const q=params(u);buff(u,q.attack,q.health);}
  }finally{buffDepth--;if(!buffDepth)buffEdges=null;}
 }
 function onConsumed(r,p,target){for(const u of units(p).filter(t=>t.rule==='gainConsumedMinionStats'))buff(u,target.attack*N(u),target.health*N(u));}
 function bonus(p,rule,key){return units(p).filter(u=>u.rule===rule).reduce((n,u)=>n+(params(u)[key]||0),0);}
 function rollCost(r,p,cost){const tribe=r.activeTribes[(r.round-1)%r.activeTribes.length],s=state(p),used=s.refreshRound===r.round?s.refreshUsed||0:0;return bonus(p,'freeRefreshCharges','perTurn')>used||units(p).some(u=>u.rule==='freeRefreshIfNoCurrentTribeInShop')&&!p.shop.some(t=>t&&hasTribe(t,tribe))?0:cost;}
 function consumeRefresh(r,p){if(p.freeRefreshes>0||H.powers().has(p,'freeRoll')&&p.freeRoll)return;const s=state(p);if(s.refreshRound!==r.round){s.refreshRound=r.round;s.refreshUsed=0;}if(s.refreshUsed<bonus(p,'freeRefreshCharges','perTurn'))s.refreshUsed++;}
 function buyCost(r,p,cost){return state(p).minionCost2?Math.min(2,cost):cost;}
 function tripleDiscovery(r,p,s){const max=bonus(p,'goldenTripleDiscovery','perTurn');if(!max)return false;const st=state(p);if(st.goldenTripleRound!==r.round){st.goldenTripleRound=r.round;st.goldenTriples=0;}if(st.goldenTriples>=max)return false;st.goldenTriples++;const tier=Math.min(6,s.level||p.tier+1),options=H.discoverOptions(r,tier,true);options.forEach(u=>golden(r,p,u));if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}return true;}
 function preventDamage(p,n){const board=units(p),guard=board.find(t=>['preventHeroDamageAndGainStats','rewindHeroDamageAndSpellDiscount','rewindHeroDamageAndBuffDemons'].includes(t.rule));if(!guard)return false;for(const u of board){const q=params(u);if(u.rule==='preventHeroDamageAndGainStats')buff(u,n*q.multiplier,n*q.multiplier);if(u.rule==='rewindHeroDamageAndSpellDiscount')p.spellDiscount=(p.spellDiscount||0)+q.spellDiscount;if(u.rule==='rewindHeroDamageAndBuffDemons')p.board.filter(t=>hasTribe(t,'demon')).forEach(t=>buff(t,0,q.health));}return true;}
 function powerCost(r,p,cost,effect){const discount=effect==='elise'?p.heroState.costDiscount||0:0;return Math.max(0,cost-discount);}
 function onPower(r,p,hero,args,target){
  emit(['heroPowerUsed',...(target?['heroPowerTargeted']:[]),...(hero.effect==='tavish'?['tavishShopRemove']:[]),...(hero.effect==='holmes'&&args.correct?['heroPowerCorrectGuess']:[])],r,p,{unit:target,args,hero});
  if(hero.effect==='hooktusk'&&target)p.gold+=bonus(p,'hooktuskGoldByRemovedTier','multiplier')*target.tier;
  if(hero.effect==='mutanus'&&target?.rule==='spreadDevouredStatsToExtraMinions')for(const u of shuffle(r,p.board).slice(0,params(target).extraTargets))buff(u,target.attack,target.health);
  if(hero.effect==='maiev'&&state(p).maievGolden>0&&target){golden(r,p,target);state(p).maievGolden--;}
 }
 function chooseQuest(r,p,option){(p.buddyQuests||=[]).push({...copy(option),baseline:p.stats[option.metric]||0,progress:0,completed:false});}
 function checkQuests(r,p){for(const q of p.buddyQuests||[]){if(q.completed)continue;const metric=q.metric==='totalAttack'?p.board.reduce((n,u)=>n+u.attack,0):(p.stats[q.metric]||0)-q.baseline;q.progress=Math.min(q.target,metric);if(q.progress>=q.target){q.completed=true;const purse=H.spell(r,'quest_purse');purse.amount=q.gold;purse.text='Вы получаете '+q.gold+' золотых.';give(r,p,purse);}}}
 function prize(r,p,count=1,tier=3){const pool=H.spells.filter(s=>s.darkmoonPrize&&s.prizeTier===tier);forCount(count,()=>choices(r,p,shuffle(r,pool).slice(0,3).map(s=>H.spell(r,s.id))));}
 function resolveDiscovery(r,p,u,mode){
  if(mode.zone==='magnetic-part'){
   const target=p.board.find(t=>t.uid===mode.targetUid&&hasTribe(t,'mech'));
   if(target)H.minions().magnetize(r,p,u,target);
   else release(r,u);
   return true;
  }
  if(mode.disableMorph)u.disableMorph=true;if(mode.reborn)key(u,'reborn');
  if(mode.setStats){u.attack=mode.setStats.attack;u.health=mode.setStats.health;}
  if(mode.zone==='transform'){const list=mode.location==='hand'?p.hand:mode.location==='shop'?p.shop:p.board,target=list.find(t=>t?.uid===mode.targetUid);if(target){const uid=target.uid,a=target.attack,h=target.health;release(r,target);if(mode.golden)golden(r,p,u,{rewarded:list!==p.shop});Object.assign(target,u,{uid});if(mode.keepStats){target.attack=a;target.health=h;}}else release(r,u);return true;}
  if(mode.zone==='crew'){const ship=p.board.find(t=>t.uid===mode.targetUid);release(r,u);u.copies=0;u.poolCopies={};if(ship)S(ship).crew=u;return true;}return false;
 }
 function activate(r,p,u,args={}){
  if(u.seasonCard&&Number.isInteger(u.activationCost)){
   if(u.activationRound===r.round)H.fail('Активация уже использована в этом раунде.');
   if(p.gold<u.activationCost)H.fail('Недостаточно золота для активации.');
   if(u.requiresDiscard&&!p.hand.some(t=>t.uid===args.discard))H.fail('Выберите карту в руке для сброса.');
   if(u.activationTarget&&!p.board.some(t=>t!==u&&t.uid===args.target&&(!u.activationTribe||hasTribe(t,u.activationTribe))))H.fail('Выберите другое своё существо.');
   p.gold-=u.activationCost;p.stats.spent+=u.activationCost;u.activationRound=r.round;
   run(r,p,u,'activate',{args});return true;
  }
  if(u.rule!=='chooseMinorTimewarpTransformation')return false;if(u.activationRound===r.round)H.fail('Преображение уже использовано на этом ходу.');u.activationRound=r.round;const list=library.minions.filter(c=>c.timewarp&&!c.season15Rotated&&c.stage==='lesser'&&(c.tribes||[]).every(t=>r.activeTribes.includes(t)));choices(r,p,shuffle(r,list).slice(0,2).map(c=>{const t=H.unit(r,c.id,u.golden);t.copies=0;return t;}),{zone:'transform',targetUid:u.uid,keepStats:true},2);return true;}
 function timeChoices(r,p,predicate,mode={zone:'hand'},count=3){const list=shuffle(r,library.timewarps.filter(c=>!c.season15Rotated&&predicate(c)&&!c.powerHero&&(c.tribes||[]).every(t=>t==='all'||r.activeTribes.includes(t)))).slice(0,count);choices(r,p,list.map(c=>{const u=c.kind==='spell'?H.spell(r,c.id):H.unit(r,c.id);u.copies=0;u.poolCopies={};if(mode.lock)u.lockedUntil=r.round+mode.lock;return u;}),mode,count);}
 function cast(r,p,s,u,args={}){
  const q=params(s),id=s.ruleId,board=args.board||p.board;
  if(s.darkmoonPrize)return castPrize(r,p,s,u);
  if(s.timewarpRelated){
   if(s.timewarpRelated===126517){key(u,'shield');return;}
   if(s.timewarpRelated===127830){if(!u||u.tribe==='neutral')H.fail('Выберите существо с типом.');for(let i=0;i<p.shop.length;i++){const t=p.shop[i];if(t){release(r,t);p.shop[i]=draw(r,t.tier,true,u.tribe);}}return;}
   if(s.timewarpRelated===127247){const count=board.filter(t=>hasTribe(t,'naga')).length;buff(u,2*count*(s.scale||1),2*count*(s.scale||1));return;}
  }
  switch(s.rule){
   case 'getThreeSpellcraft':forCount(3,()=>give(r,p,spellcraft(r,p)));break;
   case 'getBallers':for(const id of [116736,117667]){const c=H.generated.find(t=>t.ruleId===id);if(c){const t=H.unit(r,c.id);t.copies=0;give(r,p,t);}}break;
   case 'improveShop':improveShop(p,2,2);break;
   case 'gainArmor':p.armor+=q.armor;break;
   case 'buffThenDouble':buff(u,q.attack,q.health);buff(u,u.attack,u.health);break;
   case 'makeGolden':golden(r,p,u);break;
   case 'summonExactCopy':if(board.length>=7)H.fail('На поле нет места для копии.');board.push(clone(r,u));break;
   case 'transformDiscoveredMinion':discover(r,p,q.tier,null,{zone:'transform',targetUid:u.uid,location:p.shop.includes(u)?'shop':'board',setStats:{attack:q.attack,health:q.health}});break;
   case 'getSameTypeMinions':if(!u||u.tribe==='neutral')H.fail('Выберите существо с типом.');for(const tier of q.tiers)giveMinions(r,p,q.countEach,tier,u.tribe==='all'?null:u.tribe);break;
   case 'discoverMinion':forCount(q.count,()=>discover(r,p,q.tier==='yourTavernTier'?p.tier:q.tier));break;
   case 'discoverTimewarpCard':timeChoices(r,p,c=>c.stage===(q.stage==='major'?'greater':'lesser')&&c.chronumCost===q.cost,{zone:'hand',lock:q.lockTurns});break;
   case 'discoverTimewarpMinions':for(const cost of q.costs)timeChoices(r,p,c=>c.stage==='lesser'&&c.chronumCost===cost&&c.kind!=='spell');break;
   case 'discoverDeathrattleMinion':discover(r,p,7,t=>t.tier>=q.minTier&&t.deathrattle,{zone:'hand',reborn:true});break;
   case 'discoverPreviousGameMinion':choices(r,p,(p.previousWarband||[]).map(t=>{const c=clone(r,t,true);c.attack=q.attack;c.health=q.health;return c;}));break;
   case 'getRandomMinions':for(const tier of q.tiers)giveMinions(r,p,q.countEach,tier);break;
   case 'getSpell':{const names={'Evolving Tavern':65238,'Shiny Ring':109230,'Enchanted Lasso':104502},definition=H.spells.find(t=>t.ruleId===names[q.spellName])||H.spells.find(t=>t.id==='spell_'+names[q.spellName]);forCount(q.count,()=>give(r,p,definition?H.spell(r,definition.id):null));if(!s.recurringRepeat)(p.seasonRecurring||=[]).push({id:s.id,nextRound:r.round+1,interval:1});break;}
   case 'discoverDarkmoonPrize':prize(r,p,q.count,q.tier);if(!s.recurringRepeat)(p.seasonRecurring||=[]).push({id:s.id,nextRound:r.round+q.interval,interval:q.interval});break;
   case 'fillHandRandomSpellcraft':while(p.hand.length<10)give(r,p,spellcraft(r,p));break;
   case 'fillHandAndImproveSpells':{improveSpells(p,q.spellAttack,q.spellHealth);const banana=H.spells.find(t=>/банан/i.test(t.name)&&!t.timewarp);while(p.hand.length<10)give(r,p,banana?H.spell(r,banana.id):spell(r,p,t=>t.spellEffect==='buff'));break;}
   case 'increaseMaxGoldAndGainGold':p.maxGold+=q.maxGold;p.gold+=q.gold;break;
   case 'tavernBuffAndSlots':improveShop(p,q.attack,q.health);state(p).tavernTotalCards=q.totalCards;break;
   case 'transformRandomTimewarpCard':break;
   default:H.fail('Не обработано заклинание хрономалии: '+s.name+' / '+s.rule);
  }
 }
 function castPrize(r,p,s,u){
  switch(s.ruleId){
   case 65236:discover(r,p,1);break;
   case 65238:for(let i=0;i<p.shop.length;i++){const t=p.shop[i];if(t){release(r,t);p.shop[i]=draw(r,Math.min(6,t.tier+1),true);}}break;
   case 65246:S(u).gruul=true;break;
   case 65248:choices(r,p,(p.previousOpponent||[]).map(t=>clone(r,t,true)));break;
   case 65249:H.powers().discover(r,p,'finley',H.powers().slots(p)[0].key);break;
   case 65250:discover(r,p,p.tier);break;
   case 65254:improveShop(p,1,1);break;
   case 65256:p.gold++;state(p).returnCoin=s.id;break;
   case 65259:buff(u,10,0);key(u,'shield');break;
   case 65260:golden(r,p,u);p.board=p.board.filter(t=>t!==u);give(r,p,u);break;
   case 65262:buff(u,2,0);buff(u,u.attack,0);break;
   case 65264:while(p.hand.length<10)give(r,p,H.spell(r,H.spells.find(t=>/банан/i.test(t.name)&&!t.timewarp).id));break;
   case 65265:discover(r,p,Math.min(7,p.tier+1));break;
   case 65270:state(p).minionCost2=true;break;
   case 65277:state(p).freeRolls=(state(p).freeRolls||0)+5;p.freeRefreshes+=5;break;
   case 65274:p.gold+=12;break;
   case 65380:key(u,'taunt');buff(u,0,u.health);break;
   case 66424:['shield','windfury'].forEach(k=>key(u,k));buff(u,15,15);break;
   case 66427:state(p).freeRolls=(state(p).freeRolls||0)+1;break;
   case 66458:state(p).extraBattlecryRound=r.round;break;
   case 66460:for(let tier=1;tier<4;tier++)prize(r,p,1,tier);break;
   case 66463:state(p).extraRecruit=true;break;
   case 66495:buff(u,6,6);p.board=p.board.filter(t=>t!==u);give(r,p,u);break;
   case 66947:golden(r,p,pick(r,p.shop.filter(t=>t&&!t.golden)));break;
   case 92336:for(const t of p.shop.filter(Boolean))give(r,p,t);p.shop=[];H.refresh(r,p);break;
   case 92337:forCount(2,()=>give(r,p,H.spell(r,H.spells.find(t=>/банан/i.test(t.name)&&!t.timewarp).id)));break;
   case 129192:giveSpells(r,p,1,t=>t.cost>=2);break;
   case 129193:discoverSpells(r,p,1,t=>t.tier===p.tier);break;
   case 129198:state(p).spellCostRound=r.round;break;
   case 129197:while(p.hand.length<10)give(r,p,spell(r,p));break;
   case 129551:improveSpells(p,1,1);break;
   default:H.fail('Не обработан приз Новолуния: '+s.name);
  }
 }
 const api={params,run,emit,state,golden,discover,discoverSpells,choices,perm,wheel,battlecry,validatePlay,onPlay,onSell,onBuy,onBuySpell,onCast,onRoll,onRound,onEnd,onSpent,onDiscover,onAdded,beginCombat,death,friendlyDeath,rally,onSummon,summonOverflow,onAttack,afterAttack,damaged,reborn,attacked,fillCombatSpace,afterCombat,shieldLost,kill,finishCombat,onMagnetize,onBuff,onConsumed,bonus,preventDamage,powerCost,onPower,chooseQuest,checkQuests,resolveDiscovery,activate,prize,rollCost,buyCost,tripleDiscovery,consumeRefresh};
 api.cast=cast;api.applyLowTierShopBonus=applyLowTierShopBonus;api.holmesCorrect=(r,p)=>emit(['heroPowerCorrectGuess'],r,p);api.endMinion=(r,p,u)=>{if(u.triggers?.some(t=>['endTurn','turnEnd'].includes(t)))run(r,p,u,u.triggers.find(t=>['endTurn','turnEnd'].includes(t)));};
 return api;
};
