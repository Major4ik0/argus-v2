'use strict';
const library=require('./public/match-library'),copy=structuredClone;
// An anomaly and quests never run in the same match, including direct API requests.
const normalize=features=>({anomalies:features?.anomalies===true,quests:features?.quests===true&&features?.anomalies!==true,trinkets:features?.trinkets===true,buddies:features?.buddies===true,timewarp:features?.timewarp!==false});
exports.normalize=normalize;
exports.create=H=>{
 const {pick,shuffle,buff,hasTribe}=H;
 const state=p=>p.modeState||(p.modeState={});
 const trinkets=(p,id)=>(p.trinkets||[]).filter(t=>t.id===id);
 const quests=p=>[p.quest,...(p.heroQuests||[])].filter(Boolean);const reward=(p,id)=>quests(p).some(q=>q.completed&&q.reward.id===id);
 const tavern=s=>!s.subtype||s.subtype==='tavern';
 const give=(r,p,u)=>H.give(r,p,u);
 function initialize(r){r.features=normalize(r.features);r.anomaly=r.features.anomalies?copy(pick(r,library.anomalies.filter(c=>(c.requiresTribes||[]).every(t=>r.activeTribes.includes(t))))):null;for(const p of r.players){p.anomaly=r.anomaly?.id;p.trinkets=[];p.decisions=[];p.modeState={};}}
 function spellDiscover(r,p,count=1){for(let n=0;n<count;n++){const eligible=H.spells.filter(s=>s.shopEligible!==false&&s.tier<=p.tier&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe))),options=shuffle(r,eligible).slice(0,3).map(s=>H.spellUnit(r,s.id));if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}}}
 function metric(p,key,team=p.board){return key==='totalAttack'?team.reduce((n,u)=>n+Math.max(0,u.attack),0):(p.stats[key]||0);}
 function check(r,p,team=p.board){for(const q of quests(p)){if(q.completed)continue;q.progress=Math.max(0,Math.min(q.target,metric(p,q.metric,team)-(q.baseline||0)));if(q.progress<q.target)continue;q.completed=true;q.completedRound=r.round;
  if(q.reward.id===121945){p.maxGold+=5;give(r,p,H.spellUnit(r,'quest_purse'));}
 }}
 function questOffers(r,p,count=3,kind='quest',slotKey=null){const conditions=shuffle(r,library.quests).slice(0,count),rewards=shuffle(r,library.rewards).slice(0,count);p.decisions||=[];p.decisions.push({kind,slotKey,round:r.round,title:'Выберите квест',options:conditions.map((c,i)=>({...copy(c),uid:'f'+(++r.seq),reward:copy(rewards[i])}))});}
 function compassTribe(r,p){const counts=Object.fromEntries(r.activeTribes.map(t=>[t,p.board.filter(u=>hasTribe(u,t)).length])),max=Math.max(0,...Object.values(counts));return pick(r,r.activeTribes.filter(t=>counts[t]===max));}
 function trinketOffers(r,p,stage){const list=library.trinkets.filter(t=>t.stage===stage&&(t.id!==113101||p.tier>=3)&&(t.requiresTribes||[]).every(tribe=>r.activeTribes.includes(tribe))),options=shuffle(r,list).slice(0,4).map(t=>{const v={...copy(t),uid:'f'+(++r.seq)};if([112002,115250].includes(v.id)){v.tribe=compassTribe(r,p);v.text=v.text.replace('выбранного типа','типа «'+H.tribes[v.tribe].name+'»');}return v;});
  if(!options.some(t=>t.cost<=p.gold)){const free=list.find(t=>t.cost===0);if(free&&!options.some(t=>t.id===free.id))options[options.length-1]={...copy(free),uid:'f'+(++r.seq)};}
  p.decisions||=[];p.decisions.push({kind:'trinket',stage,round:r.round,title:stage==='lesser'?'Выберите малый аксессуар':'Выберите большой аксессуар',options});
 }
 function recurringItem(r,p,t){if(t.id===111609||t.id===115230)spellDiscover(r,p,t.id===115230?2:1);if(t.id===112002||t.id===115250)for(let i=0;i<(t.id===115250?2:1);i++)give(r,p,H.draw(r,p.tier,false,t.tribe));}
 function choose(r,p,uid,skip=false){const d=p.decisions?.[0];if(!d)H.fail('Нет ожидающего выбора.');if(skip){if(d.kind!=='trinket')H.fail('Квест нельзя пропустить.');p.decisions.shift();return;}
  const option=d.options.find(c=>c.uid===uid);if(!option)H.fail('Этот вариант недоступен.');if(d.kind==='trinket'&&p.gold<option.cost)H.fail('Недостаточно золота для аксессуара.');if(d.kind==='heroPower'){p.decisions.shift();H.powers().choose(r,p,d,option);return;}if(d.kind==='heroChoice'){p.decisions.shift();H.powers().chooseHero(r,p,d,option);return;}if(d.kind==='heroQuest'){p.decisions.shift();(p.heroQuests||=[]).push({...copy(option),baseline:option.metric==='totalAttack'?0:metric(p,option.metric),progress:0,completed:false,chosenRound:r.round});check(r,p);return;}if(d.kind==='creation'){p.decisions.shift();H.creations().choose(r,p,d,option);return;}if(d.kind==='buddyQuest'){p.decisions.shift();H.season().chooseQuest(r,p,option);return;}p.decisions.shift();
  if(d.kind==='quest'){p.quest={...copy(option),baseline:option.metric==='totalAttack'?0:metric(p,option.metric),progress:0,completed:false,chosenRound:r.round};check(r,p);}
  else{p.gold-=option.cost;p.stats.spent+=option.cost;const t={...copy(option),boughtRound:r.round};delete t.uid;(p.trinkets||=[]).push(t);recurringItem(r,p,t);if(t.id===113101)p.gold+=2;if(t.id===112988){p.gold+=4;p.maxGold+=4;}if(t.id===112075)t.dueRound=r.round+2;check(r,p);}H.mergeTriples(r,p);check(r,p);
 }
 function settle(r,p){let guard=0;while(p.decisions?.length&&guard++<20){const d=p.decisions[0],before=p.stats.spent;if(d.kind==='quest'||d.kind==='heroPower'||d.kind==='buddyQuest'||d.kind==='heroChoice'||d.kind==='heroQuest'||d.kind==='creation')choose(r,p,pick(r,d.options).uid);else{const options=d.options.filter(c=>c.cost<=p.gold).sort((a,b)=>b.cost-a.cost);if(options.length)choose(r,p,options[0].uid);else choose(r,p,null,true);}H.onSpent(r,p,p.stats.spent-before);}}
 function onRound(r,p){const s=state(p);if(r.round===1&&!s.started){s.started=true;if(p.anomaly===119749)for(const u of H.discoverOptions(r,2,true))give(r,p,u);if(p.anomaly===119092&&p.board.length<7){const u=H.unit(r,'neutral_97604',true);u.copies=0;u.rewarded=true;u.scoutTier=1;p.board.push(u);H.own(p,u);}}
  if(r.features?.quests&&r.round===4&&!s.questOffered){s.questOffered=true;questOffers(r,p);}
  if(r.features?.trinkets&&[6,9].includes(r.round)&&!s['offered'+r.round]){s['offered'+r.round]=true;trinketOffers(r,p,r.round===6?'lesser':'greater');}
  if(p.anomaly===118671&&r.round>=3)spellDiscover(r,p);
  if(reward(p,110345))for(let i=0;i<3;i++)give(r,p,H.randomSpell(r,p));
  for(const t of p.trinkets||[]){recurringItem(r,p,t);if(t.dueRound&&r.round>=t.dueRound){p.gold+=10;delete t.dueRound;}}
  check(r,p);
 }
 function onShop(r,p){for(const t of p.trinkets||[]){if(t.id===111999&&p.shop.length<8){const u=H.draw(r,Math.min(6,p.tier+1),true);if(u){H.prepareShop(p,u);if(p.hs?.barrage)H.gem(p,u,2*p.hs.barrage);p.shop.push(u);}}if(t.id===130874){const u=[...p.shop].filter(Boolean).sort((a,b)=>b.health-a.health)[0];if(u)buff(u,u.attack,u.health);}}}
 function onBuy(r,p,u){const s=state(p),first=s.purchaseRound!==r.round;s.purchaseRound=r.round;if(first){if(p.anomaly===102046)give(r,p,H.clone(r,u));if(reward(p,110305))give(r,p,H.clone(r,u));}check(r,p);}
 function onBuySpell(r,p,u){const s=state(p),first=s.purchaseRound!==r.round;s.purchaseRound=r.round;if(p.anomaly===118688&&r.round>=5&&s.spellCopyRound!==r.round){s.spellCopyRound=r.round;give(r,p,H.clone(r,u));}if(first){if(p.anomaly===102046)give(r,p,H.clone(r,u));if(reward(p,110305))give(r,p,H.clone(r,u));}check(r,p);}
 function onPlay(r,p,u){for(const t of p.trinkets||[])if([110991,115237].includes(t.id)){const target=p.hand.find(c=>c.kind!=='spell');buff(target,t.id===115237?6:3,t.id===115237?6:3);}check(r,p);}
 function onCast(r,p,s,target,board=p.board){if(tavern(s)){const n=trinkets(p,112399).length+2*trinkets(p,115226).length;if(n){H.minions().hs(p).undeadA=(p.hs.undeadA||0)+n;H.minions().sync(p,board);}}check(r,p,board);}
 function onDiscover(r,p,u){if(reward(p,90916))give(r,p,H.clone(r,u));check(r,p);}
 function onEnd(r,p){if(p.anomaly===118670&&r.round%2===0&&p.board[0])give(r,p,H.clone(r,p.board[0],true,false));p.maxGold+=trinkets(p,111448).length;check(r,p);}
 function beforeCombat(r,p,ctx){const team=ctx.team;state(p).charmUsed=false;
  if(reward(p,89473))for(const u of [...new Set([team[0],team.at(-1)].filter(Boolean))])if(!u.golden){const base=H.catalog[u.id];buff(u,base?.attack||u.attack,base?.health||u.health);u.golden=true;u.rewarded=true;H.minions().stateBonus(u,p);}
  if(reward(p,89481)&&team.length<7){const u=[...team].sort((a,b)=>b.health-a.health)[0];if(u)ctx.summon(H.clone(r,u),team.length);}
  if(trinkets(p,111488).length)for(const u of team)if(u.tribe==='neutral')buff(u,2*u.attack,2*u.health);
  check(r,p,team);
 }
 function onAttack(ctx,u){
  const {p,team}=ctx,s=state(p);
  if(!trinkets(p,'amber_echo_charm').length||s.charmUsed||!hasTribe(u,'beast'))return;
  const target=team.find(t=>t!==u&&t.health>0&&t.deathrattle);
  if(target){s.charmUsed=true;ctx.triggerDeath(target);}
 }
 function afterCombat(r,p,winner,side){if(reward(p,93074)){const u=p.lastDeaths?.filter(u=>!u.deity).at(-1);if(u)give(r,p,H.clone(r,u,true,false));}if(p.anomaly===102455){if(winner===side)H.discover(r,p,p.tier);else if(winner!==-1)give(r,p,H.draw(r,Math.max(1,p.tier-1),true));}check(r,p);}
 const buyCost=(r,p,cost)=>p.anomaly===102085&&!p.boughtThisRound?0:reward(p,104818)?Math.min(cost,2):cost;
 const spellDiscount=p=>reward(p,110298)?1:0;
 const extraEnd=p=>trinkets(p,120873).length;
 const shopMinTier=p=>trinkets(p,113101).length?3:1;
 return {questOffers,trinketOffers,initialize,choose,settle,onRound,onShop,onBuy,onBuySpell,onPlay,onCast,onDiscover,onEnd,beforeCombat,onAttack,afterCombat,check,buyCost,spellDiscount,extraEnd,shopMinTier,spellDiscover,reward,metric};
};
