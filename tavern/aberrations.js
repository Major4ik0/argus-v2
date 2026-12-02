'use strict';
exports.create=H=>{
 const id=u=>u?.ruleId,n=u=>u.golden?2:1,active=r=>r.activeTribes.includes('aberration'),combatTeams=new WeakMap(),teamOf=p=>combatTeams.get(p)?.()||p.board;
 const state=(r,p)=>p.aberrationState||(p.aberrationState={deity:r.deityId||130610,attack:1,health:1,discards:0,groups:{},deaths:0,awakened:false});
 const definitions=()=>Object.values(H.catalog),definition=number=>definitions().find(c=>c.ruleId===number);
 function setup(r){r.deityId=active(r)?H.pick(r,[130610,132532,'amber_rift_keeper']):null;r.paradoxId=H.pick(r,[134704,134710,134708,...(r.activeTribes.includes('undead')||r.deityId===132532?[]:[134706]),...(r.deityId===132532?[]:[134716])]);}
 const threshold=s=>definition(s.deity)?.threshold||4;
 const inPool=(r,c)=>!c.paradoxVariant||c.ruleId===r.paradoxId;
 function create(r,number,golden=false){const c=definition(number);if(!c)return null;const u=H.unit(r,c.id,golden);u.copies=0;u.poolCopies={};u.rewarded=golden;return u;}
 function deityBuff(r,p,a,h){if(!active(r))return;const s=state(r,p);s.attack+=a;s.health+=h;for(const u of (combatTeams.get(p)?.()||[]).filter(u=>u.deity&&u.health>0))H.buff(u,a*n(u),h*n(u));}
 function onAdded(r,p){if(!active(r))return;for(const u of teamOf(p).filter(u=>id(u)===131716&&u.health>0))deityBuff(r,p,5*n(u),5*n(u));}
 function spell(r,p,spellId,count=1){for(let i=0;i<count;i++)H.give(r,p,H.makeSpell(r,spellId));}
 function randomSpell(r,p,cost=null){const options=H.spells.filter(s=>s.shopEligible!==false&&s.tier<=p.tier&&(cost===null||s.cost===cost)&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe)));return options.length?H.makeSpell(r,H.pick(r,options).id):null;}
 function linked(r,p,cards,plays){const s=state(r,p),group='g'+(++r.seq);s.groups[group]={left:plays};for(const u of cards.filter(Boolean)){u.discardGroups=[...new Set([...(u.discardGroups||[]),group])];H.give(r,p,u);}}
 function onPlayed(r,p,u){if(!active(r))return;const s=state(r,p);for(const group of new Set(u.discardGroups||[])){const link=s.groups[group];if(!link)continue;link.left--;if(link.left<=0){for(const card of [...p.hand].filter(t=>t.discardGroups?.includes(group)))discard(r,p,card.uid);delete s.groups[group];}else if(!p.hand.some(t=>t.discardGroups?.includes(group)))delete s.groups[group];}}
 function discard(r,p,uid){
  const index=p.hand.findIndex(c=>c.uid===uid);if(index<0)H.fail('Выберите карту в руке для сброса.');const [card]=p.hand.splice(index,1);H.release(r,card);const s=state(r,p);s.discards++;p.stats.discards=(p.stats.discards||0)+1;
  for(const u of [...p.board]){if(u.health<=0)continue;switch(id(u)){
   case 131710:H.buff(u,4*n(u),4*n(u));deityBuff(r,p,4*n(u),4*n(u));break;
   case 131692:p.board.filter(t=>t!==u).forEach(t=>H.buff(t,4*n(u),4*n(u)));break;
   case 130620:{const progress=u.aphProgress||0;deityBuff(r,p,(1+progress)*n(u),(1+progress)*n(u));u.aphProgress=progress+1;break;}
  }}
  if(card.spellEffect==='sludge'||card.spellEffect==='chamber')for(let i=0;i<2;i++)H.applySpell(r,p,card.id);
  if(card.spellEffect==='corruptedCoin')p.maxGold+=2;
  H.notify(r,p.name+' сбрасывает «'+card.name+'».');sync(r,p);return card;
 }
 function battlecry(r,p,u){switch(id(u)){case 131718:deityBuff(r,p,2*n(u),2*n(u));break;case 133096:spell(r,p,'spell_132140',n(u));break;case 131704:spell(r,p,'spell_134496',n(u));break;}}
 function onPlay(r,p,u){onPlayed(r,p,u);for(const t of teamOf(p).filter(t=>id(t)===134704))H.buff(t,3*n(t),0);sync(r,p);}
 function onSell(r,p,u){
  switch(id(u)){
   case 131694:for(let k=0;k<n(u);k++)H.give(r,p,tentacle(r));break;
   case 131698:linked(r,p,Array.from({length:2*n(u)},()=>randomSpell(r,p)),n(u));break;
   case 132182:linked(r,p,Array.from({length:2*n(u)},()=>H.draw(r,p.tier,false,'aberration')),n(u));break;
  }
 }
 function activate(r,p,u,args={}){
  if(u.activationRound===r.round)H.fail('Активация уже использована в этом раунде.');if(p.gold<(u.activationCost||0))H.fail('Недостаточно золота для активации.');if(!p.hand.some(c=>c.uid===args.discard))H.fail('Выберите карту в руке для сброса.');
  const cost=u.activationCost||0;p.gold-=cost;p.stats.spent+=cost;u.activationRound=r.round;discard(r,p,args.discard);
  switch(id(u)){case 131696:deityBuff(r,p,2*n(u),2*n(u));break;case 132213:for(let k=0;k<n(u);k++)H.give(r,p,randomSpell(r,p));break;case 132215:for(let k=0;k<n(u);k++)H.give(r,p,H.draw(r,p.tier,false,'aberration'));break;case 132136:H.minions().spellBonus(p,n(u),n(u));break;}
  sync(r,p);
 }
 function onEnd(r,p){for(const u of [...p.board])switch(id(u)){
  case 133102:spell(r,p,'spell_132140',n(u));break;
  case 133100:{const bonus=(2+(state(r,p).discards||0))*n(u);H.buff(p.board[0],bonus,bonus);break;}
  case 134497:for(const c of [...p.hand].filter(s=>s.kind==='spell'&&(!s.subtype||s.subtype==='tavern')).slice(0,3)){discard(r,p,c.uid);H.buff(u,7*n(u),7*n(u));}break;
 }sync(r,p);}
 function onCast(r,p,s,board=p.board){if(!s.subtype||s.subtype==='tavern')for(const u of board.filter(t=>t.health>0&&id(t)===131714)){H.buff(u,n(u),3*n(u));deityBuff(r,p,n(u),3*n(u));}sync(r,p,board);}
 function onBattlecry(r,p,u){if(u.battlecry){p.stats.battlecriesTriggered=(p.stats.battlecriesTriggered||0)+1;sync(r,p);}}
 function sync(r,p,extra=[]){for(const u of new Set([...p.board,...p.hand,...p.shop.filter(Boolean),...p.discoveries.flat(),...extra])){
  if(id(u)===134710){const desired=3*n(u)*(p.stats.battlecriesTriggered||0),previous=u.paradoxScaled||0;H.buff(u,desired-previous,desired-previous);u.paradoxScaled=desired;u.abPassiveA=desired;u.abPassiveH=desired;}
  if(id(u)===133100){const v=(2+state(r,p).discards)*n(u);u.ruleText='В конце хода ваше крайнее левое существо получает +'+v+'/+'+v+'. Улучшается за каждую сброшенную карту.';}
  if(id(u)===132331){const v=n(u)*(2+(p.stats.tavernSpellsCast||0));u.ruleText='Предсмертный хрип: ваше божество получает +'+v+'/+'+v+'. Улучшается за заклинания таверны.';}
  if(id(u)===130620){const progress=u.aphProgress||0;u.ruleText='Когда вы сбрасываете карту, ваше божество получает +'+((1+progress)*n(u))+'/+'+((1+progress)*n(u))+'. После каждого срабатывания эффект улучшается.';}
 }}
 function beginCombat(r,p,getTeam){combatTeams.set(p,getTeam);if(!active(r))return;const s=state(r,p);s.deaths=0;delete s.lastDeathIndex;s.awakened=false;s.pending=false;s.dead=[];sync(r,p);}
 function endCombat(p){combatTeams.delete(p);}
 function tentacle(r,golden=false){const u=create(r,'tentacle',golden);if(u)return u;throw Error('Нет карты щупальца.');}
 function distribute(r,team,a,h){if(!team.length)return;for(const [value,isHealth] of [[a,false],[h,true]]){
  const whole=Math.max(0,Math.floor(value)),base=whole>10000?Math.floor(whole/team.length):0;let remaining=whole-base*team.length;
  if(base)team.forEach(t=>H.buff(t,isHealth?0:base,isHealth?base:0));while(remaining-->0){const t=H.pick(r,team);H.buff(t,isHealth?0:1,isHealth?1:0);}
 }}
 function fillCombatSpace(ctx){if(!active(ctx.r))return;const {r,p,team,summon}=ctx,s=state(r,p);if(!s.pending||s.awakened||team.length>=7)return;const god=create(r,s.deity,!!s.golden);god.attack=s.attack*(s.golden?2:1);god.health=s.health*(s.golden?2:1);god.maxHealth=god.health;god.deity=true;s.awakened=true;s.pending=false;summon(god,Math.min(s.lastDeathIndex??team.length,team.length));
  if(s.deity===130610)distribute(r,team.filter(t=>t!==god&&t.health>0),god.attack*n(god),god.health*n(god));
  if(s.deity==='amber_rift_keeper'){
   const at=team.indexOf(god);
   for(const neighbor of [team[at-1],team[at+1]].filter(Boolean)){
    if(!neighbor.keywords.includes('resilient'))neighbor.keywords.push('resilient');
    if(god.golden)H.buff(neighbor,2,2);
   }
  }
 }
 function onDeath(ctx,u){if(!active(ctx.r)||u.deity||!H.hasTribe(u,'aberration'))return;const s=state(ctx.r,ctx.p);s.dead.push(structuredClone(u));s.lastDeathIndex=ctx.index;s.deaths++;if(s.deaths>=threshold(s)&&!s.awakened)s.pending=true;}
 function deathrattle(ctx,u){const {r,p,team,summon}=ctx;switch(id(u)){
  case 133104:for(let i=0;i<n(u);i++)summon(tentacle(r),ctx.index);team.forEach(t=>H.buff(t,n(u),0));break;
  case 131700:for(let i=0;i<n(u);i++)H.give(r,p,randomSpell(r,p,1));break;
  case 133098:deityBuff(r,p,2*n(u),n(u));break;
  case 132331:{const v=n(u)*(2+(p.stats.tavernSpellsCast||0));deityBuff(r,p,v,v);break;}
  case 131704:spell(r,p,'spell_134496',n(u));break;
  case 131706:H.minions().spellBonus(p,0,4*n(u));break;
  case 134716:{const golem=create(r,'golem');golem.attack=u.attack*n(u);golem.health=(u.maxHealth||u.health)*n(u);golem.maxHealth=golem.health;summon(golem,ctx.index);break;}
  case 132532:for(const saved of state(r,p).dead.slice(0,u.golden?4:2)){const copy=structuredClone(saved),base=definition(id(saved));copy.uid='u'+(++r.seq);copy.attack=Math.max(saved.attack,saved.maxAttack||0);copy.health=Math.max(1,saved.peakHealth||saved.maxHealth||base?.health||1);copy.maxHealth=copy.health;copy.keywords=[...new Set([...(base?.keywords||[]),...saved.keywords])];copy.copies=0;copy.poolCopies={};delete copy.lastDamager;summon(copy,ctx.index);}break;
 }}
 function afterAttack(ctx,u){if(id(u)!==131702)return;const living=ctx.enemy.filter(t=>t.health>0),max=Math.max(...living.map(t=>t.health)),target=H.pick(ctx.r,living.filter(t=>t.health===max));if(target)ctx.hit(target,u.attack*n(u),u);}
 function rally(ctx,u){if(id(u)!==134708)return;const counts={};for(const t of ctx.team)for(const tribe of ctx.r.activeTribes)if(H.hasTribe(t,tribe))counts[tribe]=(counts[tribe]||0)+1;const maximum=Math.max(...Object.values(counts)),tribe=H.pick(ctx.r,Object.keys(counts).filter(t=>counts[t]===maximum));for(let k=0;k<n(u);k++)H.give(ctx.r,ctx.p,H.draw(ctx.r,ctx.p.tier,false,tribe));}
 function view(r,p,combat=false){if(!active(r))return null;const s=state(r,p),c=definition(s.deity);return {id:s.deity,name:c?.name||'Божество',image:s.golden?c?.goldenImage:c?.image,golden:!!s.golden,attack:s.attack*(s.golden?2:1),health:s.health*(s.golden?2:1),text:s.golden?c?.goldenText:c?.text,progress:combat?Math.min(threshold(s),s.deaths):0,threshold:threshold(s),awakened:combat&&s.awakened,discarded:s.discards};}
 return {setup,inPool,state,create,view,sync,deityBuff,onAdded,onPlayed,discard,battlecry,onPlay,onSell,activate,onEnd,onCast,onBattlecry,beginCombat,endCombat,onDeath,fillCombatSpace,deathrattle,afterAttack,rally};
};
