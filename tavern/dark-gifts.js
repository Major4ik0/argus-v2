'use strict';
exports.create=H=>{
 const C=require('./public/hero-content'),{buff,hasTribe,pick,shuffle}=H,key=(u,k)=>{if(!u.keywords.includes(k))u.keywords.push(k);},gifts=u=>u.darkGifts||[],has=(u,n)=>gifts(u).some(g=>g.id===n),state=u=>u.giftState||(u.giftState={});
 function allowed(r,p,u,g,hero){if(hero==='trastath'){if(!C.giftRules.trastathPool.includes(g.id))return false;}else if(r.round<g.minTurn||g.maxTurn&&r.round>g.maxTurn)return false;
  const id=g.id,typed=u.tribe!=='neutral',avenge=/Месть|Avenge/i.test(u.text)||u.triggers?.includes('avenge');
  if((u.battlecry||u.playChoices)&&![132485,132445,132441,132208].includes(id))return false;
  if(u.deathrattle&&[133421,132733,133424,133476,133480,132553,132555,133361,132202,132192,132200,133482,132207,132205,133359,133457,133363].includes(id))return false;
  if(id===133310&&!u.spellcraft||id===132443&&!u.deathrattle||id===133860&&!typed||id===133423&&avenge)return false;
  if(id===133424&&(r.activeTribes.includes('quilboar')||r.activeTribes.includes('naga')))return false;
  if(id===132448&&!(/В конце|end of|turnEnd|endTurn/i.test(u.text)||u.triggers?.some(t=>['endTurn','turnEnd'].includes(t))))return false;
  if(id===133472&&!avenge||id===133474&&!hasTribe(u,'quilboar'))return false;
  if([133476,132553].includes(id)&&!p.stats.battlecries||[133478,132554].includes(id)&&!p.stats.deathrattlesTriggered||[133480,132555].includes(id)&&!p.stats.tavernSpellsCast)return false;
  if(id===132441&&u.activationCost!=null||id===132442&&!u.keywords.includes('shield')||id===132790&&typed||id===133351&&!hasTribe(u,'demon')||id===133344&&(!hasTribe(u,'mech')||p.tier<3)||id===132732&&!hasTribe(u,'dragon'))return false;
  if([133361,132202,132192,132200,133457,132835,132276,132833].includes(id)&&!typed||id===133482&&typed)return false;
  if(id===133353&&(!hasTribe(u,'murloc')||u.keywords.some(k=>['venom','poisonous'].includes(k)))||id===132201&&(u.keywords.includes('taunt')||avenge))return false;
  if(id===132205&&(hasTribe(u,'beast')||hasTribe(u,'undead')||!typed)||id===133359&&(avenge||!typed)||id===133363&&hasTribe(u,'dragon')||id===132833&&u.keywords.includes('taunt'))return false;
  return true;
 }
 function attach(r,p,u,g){const saved={id:g.id,name:g.name,text:g.text,round:r.round};(u.darkGifts||=[]).push(saved);u.text+=' Тёмный дар «'+g.name+'»: '+g.text;
  if(g.id===132279){key(u,'shield');key(u,'windfury');}if(g.id===133472)key(u,'stealth');if(g.id===133353)key(u,'venom');if(g.id===132790){u.tribe='all';u.tribes=['all'];}
  if(g.id===133421)buff(u,5,5);if(g.id===132202)buff(u,4,4);if(g.id===132192)buff(u,10,0);if(g.id===132200)buff(u,0,10);if(g.id===133363)buff(u,1000,0);
  if(g.id===132441){H.golden(r,p,u);u.rewarded=true;}if(g.id===132442)u.heroShieldHits=3;if(g.id===132833)u.immuneWhileAttacking=true;
  if(g.id===132276){key(u,'reborn');u.fullReborn=true;}if(g.id===133310)u.permanentSpellcraft=true;
  if([132734,132203,132192,132200,132835].includes(g.id))u.deathrattle=true;
  if(g.id===132733)saved.a=r.round===3?1:Math.min(4,r.round-2),saved.h=r.round===3?2:Math.min(4,r.round-2);
  sync(p,u);return u;
 }
 function discover(r,p,tier,mode={}){
  const tiers=tier?[tier]:(C.giftRules.turnMinionTiers[Math.min(10,Math.max(3,r.round))]||[5,6]),options=[];
  const counts=Object.fromEntries(r.activeTribes.map(t=>[t,p.board.filter(u=>hasTribe(u,t)).length])),maximum=Math.max(0,...Object.values(counts)),common=maximum?pick(r,r.activeTribes.filter(t=>counts[t]===maximum)):null;
  const eligible=c=>!c.keywords.includes('magnetic')&&!/когда вы прода|после продажи этого|when you sell this|in your hand|в руке/i.test(c.text)&&!((mode.hero!=='trastath'&&r.round<5)&&(c.battlecry||c.playChoices))&&![62431,97603].includes(c.ruleId);
  for(let i=0;i<3;i++){const t=pick(r,tiers),u=H.draw(r,t,true,r.round>=6&&i===0?common:null,options.map(u=>u.id),eligible);if(u)options.push(u);}
  const lowest=Math.min(...options.map(u=>u.tier));
  for(let i=options.length-1;i>=0;i--){const u=options[i],pool=C.gifts.filter(g=>allowed(r,p,u,g,mode.hero)&&(g.id!==132441||u.tier===lowest));if(!pool.length){H.release(r,u);options.splice(i,1);continue;}attach(r,p,u,pick(r,pool));if(mode.unlockRound)u.lockedUntil=mode.unlockRound;}
  if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand',darkGift:true,...mode});}
 }
 function sync(p,u){const s=state(u);let a=0,h=0;for(const g of gifts(u)){const mult={133476:2,132553:3,133478:1,132554:2,133480:2,132555:3}[g.id];if(mult){const n=[133476,132553].includes(g.id)?p.stats.battlecries||0:[133478,132554].includes(g.id)?p.stats.deathrattlesTriggered||0:p.stats.tavernSpellsCast||0;a+=mult*n;h+=mult*n;}}buff(u,a-(s.scaledA||0),h-(s.scaledH||0));s.scaledA=a;s.scaledH=h;}
 function chosen(r,p,u){if(has(u,132485))H.give(r,p,H.clone(r,u,false,true));}
 function played(r,p){for(const u of p.board){if(has(u,133423))buff(u,3,0);if(has(u,133424))buff(u,0,3);if(has(u,133361))buff(u,2,2);if(has(u,133457))buff(u,4,4);sync(p,u);}}
 function onRound(r,p){for(const u of p.board){for(const g of gifts(u))if(g.id===132202&&r.round>=g.round+2&&!g.done){buff(u,u.attack,u.health);g.done=true;}if(has(u,132448)){H.endMinion(r,p,u);endMinion(r,p,u);}sync(p,u);}}
 function endMinion(r,p,u){for(const g of gifts(u)){if(g.id===132733)buff(u,g.a,g.h);if(g.id===133860&&(r.round-g.round+1)%2===0)H.give(r,p,H.draw(r,p.tier,false,u.tribe==='all'?null:u.tribe));if(g.id===132445&&(r.round-g.round+1)%2===0)H.give(r,p,H.clone(r,u,true,false));if(g.id===132208&&u.battlecry)H.battlecry(r,p,u,H.autoArgs(p,u));if(g.id===133344){const c=pick(r,H.cards.filter(t=>t.tribe==='mech'&&t.keywords.includes('magnetic')&&t.tier<=p.tier));if(c){const m=H.unit(r,c.id);m.copies=0;m.poolCopies={};H.magnetize(r,p,m,u);}}}}
 function onEnd(r,p){p.board.forEach(u=>endMinion(r,p,u));}
 function beginCombat(ctx){for(let i=0;i<ctx.team.length;i++){const u=ctx.team[i];if(has(u,133482))buff(u,2*u.attack,2*u.health);if(has(u,132207)&&ctx.team[i-1])buff(u,ctx.team[i-1].attack,0);if(has(u,132205))buff(u,0,u.health);if(has(u,133359))buff(u,u.attack,0);if(has(u,132443))ctx.triggerDeath(u);}}
 function rally(ctx,u){if(has(u,133474))for(let i=0;i<2;i++)H.give(ctx.r,ctx.p,H.spell(ctx.r,'blood_gem'));if(has(u,133351)){const s=H.minions().hs(ctx.p);(s.fodder||=[]).push({rounds:3});}if(has(u,132201)){const counts=Object.fromEntries(ctx.r.activeTribes.map(t=>[t,ctx.p.board.filter(u=>hasTribe(u,t)).length])),max=Math.max(...Object.values(counts));H.give(ctx.r,ctx.p,H.draw(ctx.r,ctx.p.tier,false,pick(ctx.r,ctx.r.activeTribes.filter(t=>counts[t]===max))));}}
 function death(ctx,u){if(has(u,132734))ctx.p.freeRefreshes+=2;if(has(u,132203))H.give(ctx.r,ctx.p,H.randomSpell(ctx.r,ctx.p));const t=pick(ctx.r,ctx.team.filter(t=>t.health>0));if(has(u,132192))buff(t,u.attack,0);if(has(u,132200))buff(t,0,u.maxHealth||u.health);if(has(u,132835)){const v=H.token(ctx.r,'neutral',u.attack,u.maxHealth||1);v.name='Голем';ctx.summon(v,ctx.index);}ctx.p.stats.deathrattlesTriggered=(ctx.p.stats.deathrattlesTriggered||0)+(u.deathrattle?1:0);ctx.p.board.forEach(t=>sync(ctx.p,t));}
 function finishCombat(p,team,initial){const seen=new Set();for(const u of [...team,...(p.lastDeaths||[])])if(has(u,132732)&&!seen.has(u.uid)){seen.add(u.uid);const original=p.board.find(t=>t.uid===u.uid),base=initial.find(t=>t.uid===u.uid);if(original&&base){buff(original,Math.max(0,2*Math.max(0,u.attack-base.attack)-(original.attack-base.attack)),Math.max(0,2*Math.max(0,(u.maxHealth||u.health)-base.health)-(original.health-base.health)));u.keywords.forEach(k=>key(original,k));}}}
 return {allowed,attach,discover,chosen,sync,played,onRound,onEnd,beginCombat,rally,death,finishCombat};
};
