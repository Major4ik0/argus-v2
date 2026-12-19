'use strict';
const {bonusKeywords}=require('./public/season15');
const MinionInfo=require('./public/minion-info');
const RULE_SETTINGS=require('./RULE_SETTINGS.json'),tokenArt=require('./token-art.json').tokens;
exports.create=H=>{
 let Extra;
 const {buff,hasTribe,pick,draw,unit,token,release,catalog,cards,fail}=H;
 const num=u=>u.golden?2:1,id=u=>u?.ruleId||Number(u?.effect?.slice(3))||0;
 const hs=p=>p.hs||(p.hs={});
 const key=(u,k)=>{if(u&&k&&!u.keywords.includes(k)){u.keywords.push(k);Extra?.recordKeyword(H.ownerOf?.(u),u,k);}};
 const each=p=>[...(p.board||[]),...(p.hand||[]),...(p.shop||[]).filter(Boolean),...(p.discoveries||[]).flat()].filter(u=>u.kind!=='spell');
 const of=(list,c)=>list.filter(u=>id(u)===c);
 const strongestRepeat=(list,c)=>Math.max(1,...of(list,c).map(u=>u.golden?3:2));
 const deathRepeats=team=>1+of(team,97408).reduce((n,u)=>n+(u.golden?2:1),0);
 const sellValue=(r,p,u)=>id(u)===92406&&p.lastCombatOutcome==='loss'?5*num(u):1;
 const byOfficial=n=>[...cards,...H.generatedMinions].find(c=>c.ruleId===n);
 function create(r,n,golden=false){const c=byOfficial(n);if(!c)return null;const u=unit(r,c.id,golden);u.copies=0;u.rewarded=golden;return u;}
 function give(r,p,u){return H.give(r,p,u);}
 function spell(r,p,name,count=1){for(let i=0;i<count;i++)give(r,p,H.makeSpell(r,name));}
 function generated(r,tribe,name,a,h,effect='',keywords=[]){const u=token(r,tribe,a,h);u.name=name;u.effect=effect;u.keywords=keywords;u.generated=true;return u;}
 function stateBonus(u,p){
  const s=hs(p),n=num(u),base=id(u);u.hsScaled||={};
  const current={knight:base===95261?(s.knightsDead||0):0,death:base===130798?(s.deathrattles||0):0,spell:base===130658?(p.stats?.tavernSpellsCast||0):0};
  u.passiveScaledA=0;u.passiveScaledH=0;for(const [k,v] of Object.entries(current)){const amount={knight:[4*n,2*n],death:[4*n,2*n],spell:[2*n,n]}[k],a=v*amount[0],h=v*amount[1];buff(u,a-(u.hsScaled[k+'_a']||0),h-(u.hsScaled[k+'_h']||0));u.hsScaled[k]=v;u.hsScaled[k+'_a']=a;u.hsScaled[k+'_h']=h;u.passiveScaledA+=a;u.passiveScaledH+=h;}

  const tunerCount=([126822,126824,126826].includes(base)?1:0)+(u.attachments||[]).filter(t=>[126822,126824,126826].includes(t.ruleId)).length;
  if(tunerCount){const a=(s.tunerA||0)*tunerCount,h=(s.tunerH||0)*tunerCount;buff(u,a-(u.hsScaled.tunerA||0),h-(u.hsScaled.tunerH||0));u.hsScaled.tunerA=a;u.hsScaled.tunerH=h;}
  if(hasTribe(u,'undead')){const a=s.undeadA||0;buff(u,a-(u.hsScaled.undeadA||0),0);u.hsScaled.undeadA=a;}
  if(u.beetle){const a=s.beetleA||0,h=s.beetleH||0;buff(u,a-(u.hsScaled.beetleA||0),h-(u.hsScaled.beetleH||0));u.hsScaled.beetleA=a;u.hsScaled.beetleH=h;}
  if(base===129749&&!u.thresholdShield&&u.attack>=6){key(u,'shield');u.thresholdShield=true;}
  if(base===132676){const a=2+(u.satellites||0)*RULE_SETTINGS.satelliteImproveAttack,h=2+(u.satellites||0)*RULE_SETTINGS.satelliteImproveHealth;u.ruleText='Когда вы разыгрываете механизм, примагничивает к нему спутник '+(a*n)+'/'+(h*n)+' и улучшает этот эффект.';}
  if(base===132796)u.ruleText='Предсмертный хрип: ваш случайный зверь получает +'+((2+(s.lobsterA||0))*n)+'/+'+((1+(s.lobsterH||0))*n)+'. Улучшает следующих вкусных омаров.';
  if(base===114816){const a=(1+Math.floor((p.stats?.spellsCast||0)/3)*RULE_SETTINGS.nagaScalePerThreeSpells)*n;u.ruleText='После розыгрыша наги получает +'+a+'/+'+a+'. Улучшается за каждые 3 заклинания.';}
  if(base===97604){u.scoutTier||=1;u.ruleText='Когда вы продаёте это существо, вы раскапываете '+(u.golden?'2 существ':'существо')+' '+u.scoutTier+'-го уровня. Улучшается каждый ход, максимум до 6-го уровня.';}
  Extra?.stateBonus(u,p);
 }
 function sync(p,extra=[]){for(const u of [...each(p),...extra])stateBonus(u,p);}
 function shopBuff(p,a,h,tribe='all'){const s=hs(p);s.shopBonuses||={};s.shopBonuses[tribe]||=[0,0];s.shopBonuses[tribe][0]+=a;s.shopBonuses[tribe][1]+=h;p.shop.filter(Boolean).filter(u=>tribe==='all'||hasTribe(u,tribe)).forEach(u=>buff(u,a,h));}
 function onRoll(r,p){const s=hs(p);for(const u of p.shop.filter(Boolean)){for(const [t,[a,h]] of Object.entries(s.shopBonuses||{})){if(t==='all'||hasTribe(u,t))buff(u,a,h);}stateBonus(u,p);if(s.barrage)gem(p,u,2*s.barrage);}
  if(s.waveA||s.waveH)buff(pick(r,p.shop.filter(Boolean)),s.waveA||0,s.waveH||0);
  const fodder=(s.fodder||[]).filter(x=>x.rounds>0);for(const f of fodder){const slot=Math.floor(r.rng()*Math.max(1,p.shop.length));release(r,p.shop[slot]);const food=create(r,130084);prepareShop(p,food);p.shop[slot]=food;feedFodder(r,p);f.rounds--;};s.fodder=fodder.filter(x=>x.rounds>0);sync(p);
 }
 function prepareShop(p,u){if(!u)return;for(const [t,[a,h]] of Object.entries(hs(p).shopBonuses||{}))if(t==='all'||hasTribe(u,t))buff(u,a,h);if(p.shopBuff)buff(u,p.shopBuff,p.shopBuff);stateBonus(u,p);}
 function feedFodder(r,p){for(let i=0;i<p.shop.length;i++){const food=p.shop[i];if(id(food)!==130084)continue;const demon=pick(r,p.board.filter(u=>hasTribe(u,'demon')));if(demon){buff(demon,food.attack,food.health);p.shop[i]=draw(r,p.tier);prepareShop(p,p.shop[i]);}}}
 function spellBonus(p,a,h){const s=hs(p);s.spellA=(s.spellA||0)+a;s.spellH=(s.spellH||0)+h;}
 function gem(p,u,count=1,permanent=false){if(!u)return;const s=hs(p),a=count*(1+(s.gemA||0)),h=count*(1+(s.gemH||0)),applied=buff(u,a,h);MinionInfo.addGems(u,applied[0],applied[1],count);
  if(permanent){const real=p.board.find(t=>t.uid===u.uid);if(real&&real!==u){const applied=buff(real,a,h);MinionInfo.addGems(real,applied[0],applied[1],count);}}
 }
 function gemBonus(p,a,h){hs(p).gemA=(hs(p).gemA||0)+a;hs(p).gemH=(hs(p).gemH||0)+h;}
 function reward(r,p,count=1){const repeats=p.board.filter(u=>id(u)===122520).reduce((n,u)=>n*(u.golden?3:2),1);for(let i=0;i<count;i++)spell(r,p,pick(r,['spell_122186','spell_122183','spell_122185','spell_122182','spell_122184']));hs(p).rewardRepeat=repeats;}
 function discover(r,p,tribe,mode={zone:'hand'}){const options=H.discoverOptions(r,p.tier,false,tribe);options.forEach(u=>stateBonus(u,p));if(options.length){p.discoveries.push(options);p.discoveryModes.push(mode);}}
 const bcTarget=new Map([[93321,'demon'],[121508,'undead'],[99011,'pirate'],[104610,'undead']]);
 const choices=new Set([113154,116182,132929,120223]);
 function validatePlay(r,p,u,args={}){if(u.pendingRule)fail('Эффект этой карты ещё требует проверенных данных связанных карт.');if(bcTarget.has(id(u))){const target=[...p.board,u].find(t=>t.uid===args.target&&hasTribe(t,bcTarget.get(id(u))));if(!target)fail('Выберите своё существо подходящего типа для боевого клича.');}
  if(choices.has(id(u))&&!['first','second'].includes(args.choice))fail('Выберите один из двух эффектов.');
 }
 function battlecry(r,p,u,args={}){const n=num(u),target=args.target?p.board.find(t=>t.uid===args.target):p.board.find(t=>bcTarget.has(id(u))&&hasTribe(t,bcTarget.get(id(u)))),s=hs(p);
  switch(id(u)){
   case 120223:spellBonus(p,args.choice==='first'?2*n:0,args.choice==='second'?2*n:0);break;
   case 132895:spell(r,p,'spell_133711',n);break;
   case 103666:spell(r,p,'spell_103791',2*n);break;
   case 104610:if(target&&p.board.includes(target)){api.destroyRecruitMinion(r,p,target);for(let i=0;i<n;i++)give(r,p,create(r,id(target))||H.clone(r,target,true,false));}break;
   case 104466:for(let i=0;i<n;i++){const definitions=H.spellDefinitions().filter(t=>t.shopEligible!==false&&t.tier<=p.tier&&(!t.requiresTribe||r.activeTribes.includes(t.requiresTribe)));const remaining=[...definitions],options=[];while(options.length<3&&remaining.length){const t=pick(r,remaining);remaining.splice(remaining.indexOf(t),1);options.push(H.makeSpell(r,t.id));}if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}}break;
   case 126717:p.board.filter(t=>t!==u&&hasTribe(t,'dragon')).forEach(t=>buff(t,3*n,n));break;
   case 126715:p.board.filter(t=>t!==u&&hasTribe(t,'dragon')).forEach(t=>buff(t,n,3*n));break;
   case 126718:spellBonus(p,n,0);break;
   case 126713:spellBonus(p,0,n);break;
   case 126711:for(let i=0;i<n;i++)give(r,p,H.makeSpell(r,pick(r,H.spellDefinitions().filter(s=>s.cost===2&&s.shopEligible!==false&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe)))).id));break;
   case 116178:for(let i=0;i<n;i++){const available=bonusKeywords.filter(k=>!u.keywords.includes(k));if(available.length)key(u,pick(r,available));}break;
   case 120689:spell(r,p,'spell_120940',n);break;
   case 117553:p.spellDiscount=(p.spellDiscount||0)+n;break;
   case 93321:consume(r,p,target,1,false,n);break;
   case 99232:for(let i=0;i<n;i++)discover(r,p,'demon',{zone:'hand',damageByTier:true});break;
   case 126814:for(let i=0;i<n;i++)give(r,p,create(r,pick(r,[126822,126826])));break;
   case 116734:shopBuff(p,n,n,'elemental');break;
   case 64077:for(let i=0;i<n;i++)give(r,p,draw(r,p.tier,false,'elemental'));break;
   case 132923:for(let i=0;i<n;i++){const t=draw(r,4,true);if(t){t.attack*=2;t.health*=2;t.golden=true;t.rewarded=true;give(r,p,t);}}break;
   case 132756:lockbox(r,p,n);break;
   case 126860:chromadrake(r,p,n);break;
   case 130296:spell(r,p,'spell_130310',n);break;
   case 123325:spellBonus(p,n,0);break;
   case 122177:reward(r,p,n);break;
   case 98501:p.extraGold+=n;break;
   case 99011:buff(target,0,n*(1+(p.spentThisRound||0)));break;
   case 100026:p.board.filter(t=>t!==u&&hasTribe(t,'dragon')).forEach(t=>buff(t,n,n));break;
   case 70143:spell(r,p,'blood_gem',2*n);break;
   case 113154:if(args.choice==='first')gemBonus(p,n,n);else spell(r,p,'blood_gem',4*n);break;
   case 116182:if(args.choice==='first')spell(r,p,'blood_gem',2*n);else spell(r,p,'gem_day',n);break;
   case 132929:if(args.choice==='first')p.board.forEach(t=>gem(p,t,3*n));else for(let i=0;i<3*n;i++)H.applySpell(r,p,'spell_126676');break;
   case 80755:gemBonus(p,2*n,n);break;
   case 121508:if(target&&p.board.includes(target)){api.destroyRecruitMinion(r,p,target);for(let i=0;i<n;i++)discover(r,p,'undead');}break;
   case 80740:spell(r,p,'spell_104436',n);break;
   case 120213:spell(r,p,'spell_109230',n);break;
  }
  if(u.battlecry||u.learnedSpell)for(const t of of(p.board,60630))p.board.filter(t=>hasTribe(t,'dragon')).forEach(v=>buff(v,2*num(t),2*num(t)));
  if(u.learnedSpell)for(let i=0;i<n;i++){try{H.applySpell(r,p,u.learnedSpell,u.uid);}catch{}}
 }
 function chromadrake(r,p,count=1){for(let i=0;i<count;i++)give(r,p,create(r,pick(r,[126717,126715,126718,126713,126711])));}
 function lockbox(r,p,advance=1){const existing=p.hand.find(u=>u.id==='lockbox');if(existing){existing.lockedUntil=Math.max(r.round,existing.lockedUntil-advance);}else{const box=H.makeSpell(r,'lockbox');box.lockedUntil=r.round+5;give(r,p,box);}}
 function consume(r,p,u,count,keywords=false,scale=1){if(!u)return;for(let i=0;i<count;i++){const target=pick(r,p.shop.filter(Boolean));if(!target)return;buff(u,target.attack*scale,target.health*scale);if(keywords)target.keywords.forEach(k=>key(u,k));release(r,target);p.shop[p.shop.indexOf(target)]=null;}}
 function spellcraft(r,p,u){Extra?.spellcraft(r,p,u);const spec={80738:['craft_attack',2,0],80742:['craft_taunt',2,6],80745:['craft_wind',2,2]}[id(u)];if(spec){const v=H.makeSpell(r,spec[0]);v.a=spec[1]*num(u);v.h=spec[2]*num(u);v.expires=r.round;v.sourceUid=u.uid;v.permanent=!!u.permanentSpellcraft;give(r,p,v);}}
 function tuner(r,p,u){if(u.tunerTriggered)return;const n=num(u),s=hs(p);if([126822,126826].includes(id(u))){s.tunerA=(s.tunerA||0)+(id(u)===126822?3:1)*n;s.tunerH=(s.tunerH||0)+(id(u)===126826?n:0);u.tunerTriggered=true;sync(p);}}
 function onPlay(r,p,u){const n=num(u);stateBonus(u,p);tuner(r,p,u);spellcraft(r,p,u);if(hasTribe(u,'elemental'))p.elementsThisRound=(p.elementsThisRound||0)+1;
  for(const other of [...p.board]){const k=num(other);switch(id(other)){
   case 59670:if(hasTribe(u,'demon')){H.damageHero(p,1);buff(other,2*k,2*k);}break;
   case 114816:if(hasTribe(u,'naga')){const a=1+Math.floor((p.stats.spellsCast||0)/3);buff(other,a*k,a*k);}break;
   case 132676:if(hasTribe(u,'mech')){const a=2+(other.satellites||0)*RULE_SETTINGS.satelliteImproveAttack,h=2+(other.satellites||0)*RULE_SETTINGS.satelliteImproveHealth;attachSatellite(r,p,u,a*k,h*k);other.satellites=(other.satellites||0)+1;}break;
   case 132983:if(hasTribe(u,'elemental')){other.elements=(other.elements||0)+1;if(other.elements%3===0){const t=[...p.shop].filter(Boolean).sort((a,b)=>b.health-a.health)[0];if(t)buff(other,t.attack*k,t.health*k);}}break;
  }}
  if(hasTribe(u,'murloc'))for(const other of of(p.hand,98509))buff(other,6*num(other),6*num(other));feedFodder(r,p);sync(p);
 }
 function attachSatellite(r,p,u,a,h){const count=1+(u.extraMagnetic||0);u.extraMagnetic=0;buff(u,a*count,h*count);u.magneticCount=(u.magneticCount||0)+count;}
 function magnetize(r,p,u,target){const n=1+(target.extraMagnetic||0);target.extraMagnetic=0;tuner(r,p,u);stateBonus(u,p);for(let i=0;i<n;i++){buff(target,u.attack,u.health);u.keywords.filter(k=>k!=='magnetic').forEach(k=>key(target,k));target.attachments=(target.attachments||[]).concat(MinionInfo.attachment(u),structuredClone(u.attachments||[]));target.magneticCount=(target.magneticCount||0)+1+(u.magneticCount||0);}
  target.hsScaled||={};target.hsScaled.tunerA=(target.hsScaled.tunerA||0)+(u.hsScaled?.tunerA||0)*n;target.hsScaled.tunerH=(target.hsScaled.tunerH||0)+(u.hsScaled?.tunerH||0)*n;
  if(!target.copies)target.poolCopies={};target.poolCopies||={[target.id]:target.copies};for(const [key,qty] of Object.entries(u.copies?(u.poolCopies||{[u.id]:u.copies}):{})){target.poolCopies[key]=(target.poolCopies[key]||0)+qty;}target.copies+=u.copies;sync(p);
 }
 function onSell(r,p,u){const n=num(u),s=hs(p);switch(id(u)){
  case 97604:for(let k=0;k<n;k++){const options=H.discoverOptions(r,u.scoutTier||1,true);options.forEach(t=>stateBonus(t,p));if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}}break;
  case 87060:for(let i=0;i<n;i++)give(r,p,draw(r,p.tier,false,'murloc'));break;
  case 120215:spellBonus(p,n,n);break;
  case 64038:for(let i=0;i<n;i++)give(r,p,generated(r,'elemental','Капля воды',3,3));break;
  case 116736:case 133455:{const a=(id(u)===116736?1:2)+(s.throwerA||0),h=(id(u)===116736?0:2)+(s.throwerH||0);p.board.forEach(t=>buff(t,a*n,h*n));s.throwerA=(s.throwerA||0)+RULE_SETTINGS.throwerImproveAttack;s.throwerH=(s.throwerH||0)+(id(u)===133455?RULE_SETTINGS.throwerImproveHealth:0);break;}
  }
  for(const t of of(p.board,130662))for(let i=0;i<num(t);i++)(s.fodder||=[]).push({rounds:1});sync(p);
 }
 function onRound(r,p){const s=hs(p);p.hand=p.hand.filter(u=>!u.expires||u.expires>=r.round);p.spentThisRound=0;p.elementsThisRound=0;
  for(const u of p.board){if(id(u)===97604)u.scoutTier=Math.min(6,(u.scoutTier||1)+1);if(u.spellTemp){buff(u,-u.spellTemp.a,-u.spellTemp.h);u.keywords=u.keywords.filter(k=>!u.spellTemp.keywords.includes(k));delete u.spellTemp;}u.activationRound=0;u.malchezaarUses=0;u.vashjPermanent=0;u.shroomUsed=0;spellcraft(r,p,u);}sync(p);
 }
 function onEnd(r,p,only=null){const s=hs(p);for(const u of only?[only]:[...p.board]){const n=num(u),index=p.board.indexOf(u);switch(id(u)){
  case 130884:if(p.lastSpell)spell(r,p,p.lastSpell,n);break;
  case 120299:spellBonus(p,n,n);break;
  case 98582:buff(u,0,n);break;
  case 98588:p.board.forEach(t=>buff(t,4*n*(t.magneticCount||0),5*n*(t.magneticCount||0)));break;
  case 119994:{const count=p.board.filter(t=>t.golden).length;[p.board[index-1],p.board[index+1]].filter(Boolean).forEach(t=>buff(t,2*n*count,0));break;}
  case 126671:spell(r,p,'spell_110642',n);break;
  case 120905:for(const t of [p.board[index-1],p.board[index+1]].filter(Boolean))for(let i=0;i<n;i++)H.applySpell(r,p,'spell_104472',t.uid);break;
  }
  for(const a of u.attachments||[])if(a.ruleId===98582)buff(u,0,a.golden?2:1);
 }sync(p);}
 function onBuySpell(r,p,spellCard){for(const u of of(p.board,122277)){if(u.shroomUsed)continue;u.shroomUsed=true;for(let i=0;i<num(u);i++){const t=generated(r,'murloc','Обученный мурлок',1,1);t.learnedSpell=spellCard.id;t.battlecry=true;t.text='Боевой клич: применяет «'+spellCard.name+'».';give(r,p,t);}}}
 function onCast(r,p,s,target,board=p.board,fromHand=true){const state=hs(p),tavern=!s.subtype||s.subtype==='tavern';
  if(tavern)p.stats.tavernSpellsCast=(p.stats.tavernSpellsCast||0)+1;
  for(const u of [...board]){const n=num(u);if(target&&hasTribe(target,'murloc')&&id(u)===133026)[...board,...p.hand].filter(t=>t!==target&&hasTribe(t,'murloc')).forEach(t=>buff(t,3*n,3*n));if(target===u&&id(u)===133451)buff(u,0,n);if(target===u&&id(u)===132901)shopBuff(p,2*n,2*n);if(target&&hasTribe(target,'mech')&&id(u)===132893)for(let i=0;i<n;i++)attachSatellite(r,p,target,4,4);if(tavern&&id(u)===110321)board.filter(t=>t.keywords.includes('shield')).forEach(t=>buff(t,4*n,0));if(tavern&&id(u)===107939)shopBuff(p,3*n,2*n,'elemental');}
  sync(p,board);
 }
 function onSpent(r,p,n){p.spentThisRound=(p.spentThisRound||0)+n;for(const u of of(p.board,122516)){u.rogers=(u.rogers||0)+n;while(u.rogers>=9){u.rogers-=9;reward(r,p,num(u));}}}
 function preventDamage(p,n){if(n<=0)return false;const rewinder=of(p.board||[],100949);if(rewinder.length){rewinder.forEach(u=>buff(u,0,2*num(u)));return true;}return false;}
 function onHeroDamage(r,p,n){for(const u of of(p.board||[],133028)){u.heroDamage=(u.heroDamage||0)+n;while(u.heroDamage>=4){u.heroDamage-=4;spell(r,p,'spell_110407',num(u));}}}
 function activate(r,p,u,args={}){if(u.activationCost===null||u.activationCost===undefined)fail('У существа нет активации.');if(u.activationRound===r.round)fail('Активация уже использована в этом раунде.');if(p.gold<u.activationCost)fail('Недостаточно золота для активации.');const target=p.board.find(t=>t.uid===args.target);if(id(u)===132957&&(!target||!target.rally))fail('Выберите своё существо с боевым ражем.');const baitIndex=p.shop.findIndex(t=>t?.uid===args.target);const beast=p.board.find(t=>hasTribe(t,'beast'));if(id(u)===132794&&(baitIndex<0||!beast))fail('Выберите карту таверны. На вашем поле нужен зверь.');
  if([132915,133438].includes(id(u))&&(!target||target===u||target.cannotGainStats))fail('Выберите другое ваше существо, которое может получать характеристики.');
  if(id(u)===133434&&!p.shop.some(Boolean))fail('В таверне нет существ.');
  if([133434,132917].includes(id(u))&&p.hand.length>=10)fail('В руке нет места.');
  p.gold-=u.activationCost;p.stats.spent+=u.activationCost;u.activationRound=r.round;
  if(id(u)===132915)buff(target,3*num(u),3*num(u));
  if(id(u)===133438){target.attack=50*num(u);target.health=50*num(u);}
  if(id(u)===132917)spell(r,p,'spell_105752',2*num(u));
  if(id(u)===133434)for(let i=0;i<num(u);i++){const t=pick(r,p.shop.filter(Boolean).filter(t=>t.attack===Math.max(...p.shop.filter(Boolean).map(t=>t.attack))));if(t){p.shop[p.shop.indexOf(t)]=null;give(r,p,t);}}
  if(id(u)===132312)u.extraMagnetic=(u.extraMagnetic||0)+num(u);
  if(id(u)===132951)chromadrake(r,p,num(u));
  if(id(u)===132794)api.attackBait(r,p,beast,num(u),baitIndex);
  if(id(u)===132957)for(let i=0;i<num(u);i++)rally(recruitContext(r,p,p.board.indexOf(target)),target);
 }
 function beetle(r,p){const u=generated(r,'beast','Жук',2,2);Object.assign(u,tokenArt.beetle.art);u.beetle=true;stateBonus(u,p);return u;}
 function beetleBonus(p,a,h,team){const s=hs(p);s.beetleA=(s.beetleA||0)+a;s.beetleH=(s.beetleH||0)+h;sync(p,team);}
 function beginCombat(ctx){const {r,p,team,summon}=ctx;for(const u of p.hand||[]){if(id(u)===120677)for(let i=0;i<num(u);i++)summon(H.clone(r,u),team.length);}
  for(const u of [...team])if(id(u)===133703&&u.health>0)for(let k=0;k<num(u);k++)for(const t of [...team,...(ctx.enemy||[])])if(t!==u)ctx.hit?.(t,3,u);
  for(const u of [...team]){stateBonus(u,p);const n=num(u);if(id(u)===98939){team.filter(t=>hasTribe(t,'beast')).forEach(t=>buff(t,n,0));hs(p).beastCombatA=(hs(p).beastCombatA||0)+n;}if(id(u)===98948){const hand=(p.hand||[]).filter(t=>t.kind!=='spell');buff(u,n*hand.reduce((a,t)=>a+t.attack,0),n*hand.reduce((a,t)=>a+t.health,0));}if(id(u)===100026)team.filter(t=>t!==u&&hasTribe(t,'dragon')).forEach(t=>buff(t,n,n));if(id(u)===108922)u.handSummonPending=true;}
 }
 function fillCombatSpace(ctx){const {r,p,team,summon}=ctx;for(const u of [...team])if(u.health>0&&u.handSummonPending&&team.length<7){const target=[...(p.hand||[])].filter(t=>hasTribe(t,'murloc')&&!(t.lockedUntil>r.round)).sort((a,b)=>b.attack-a.attack)[0];if(target){u.handSummonPending=false;for(let i=0;i<num(u);i++)summon(H.clone(r,target),team.indexOf(u)+1);}}}
 function onSummon(ctx,u){const {p,team}=ctx;stateBonus(u,p);if(hasTribe(u,'beast')){buff(u,hs(p).beastCombatA||0,0);for(const t of of(team,98824))u.attack*=t.golden?3:2;}}
 function onAttack(ctx,u){const {p,team}=ctx;for(const t of [...team]){const n=num(t);if(t!==u&&id(t)===122098)gem(p,u,n);if(t!==u&&id(t)===109806&&hasTribe(u,'dragon'))buff(u,3*n,n);}stateBonus(u,p);}
 function rally(ctx,u){H.Ab().rally(ctx,u);const {r,p,team,summon}=ctx,n=num(u),i=team.indexOf(u);switch(id(u)){
  case 126966:if(ctx.target)buff(u,ctx.target.attack*n,0);break;
  case 95286:if(ctx.target)ctx.target.keywords=ctx.target.keywords.filter(k=>!bonusKeywords.includes(k));break;
  case 133039:summon(create(r,132796,u.golden),i+1);break;
  case 132955:chromadrake(r,p,n);break;
  case 132792:for(let k=0;k<n;k++)summon(generated(r,'beast','Маленький зверь',1,1),i+1);break;
  case 132806:team.filter(t=>t!==u).forEach(t=>buff(t,4*n,n));break;
  case 113346:buff(u,2*n,0);break;
  case 132953:for(let k=0;k<n;k++)H.applySpell(r,p,'spell_132995',null,team);break;
  case 122219:for(let k=0;k<n;k++)key(pick(r,team.filter(t=>t!==u&&hasTribe(t,'murloc')&&!t.keywords.includes('venom'))),'venom');break;
  case 122179:reward(r,p,n);break;
  case 70173:team.filter(t=>t!==u).forEach(t=>gem(p,t,n));break;
  case 122562:gem(p,u,3*n,true);break;
  case 122568:gem(p,u,n);break;
  case 122566:gemBonus(p,n,2*n);break;
  case 126916:{const target=team[i+1];if(target)for(let k=0;k<n;k++)H.applySpell(r,p,'spell_105664',target.uid,team);break;}
 }}
 function afterAttack(ctx,u){H.Ab().afterAttack(ctx,u);const {p,team}=ctx;for(const t of [...team]){if(t.health<=0)continue;if(id(t)===132949)beetleBonus(p,5*num(t),5*num(t),team);if(id(t)===132808&&u.rally){const v=team.find(t=>t.deathrattle&&t.health>0);if(v)for(let i=0;i<num(t);i++)ctx.triggerDeath(v);}}}
 function damaged(ctx,u){if(id(u)===109879){const v=pick(ctx.r,(ctx.p.hand||[]).filter(t=>t.kind!=='spell'));buff(v,2*num(u),num(u));}}
 function reborn(ctx,u){for(const t of of(ctx.team,133081)){key(t,'shield');buff(t,7*num(t),7*num(t));}}
 function rebornCopy(r,u){
  const fresh=!u.fullReborn&&(u.creationParts?H.creations().fresh(r,u):catalog[u.id]?unit(r,u.id,u.golden):null);
  const revived=fresh||{...structuredClone(u),uid:'u'+(++r.seq)};
  revived.health=u.fullReborn?(u.peakHealth||u.maxHealth||1):1;
  revived.keywords=revived.keywords.filter(k=>k!=='reborn');
  delete revived.tempReborn;
  delete revived.fullReborn;
  delete revived.lastDamager;
  return revived;
 }
 function hasDeathrattle(u){
  return Boolean(u.deathrattle||u.deathEffects?.length||u.editorAbility?.trigger==='death'||
   /^(deathTribe(Big)?|deathBolt(Big)?|spawn(1|2|Big|Demon|Mech)|handSummon)$/.test(u.effect||''));
 }
 function death(ctx,u,triggered=false){Extra?.death(ctx,u,triggered);H.Ab().deathrattle(ctx,u);const {r,p,team,summon}=ctx,n=num(u),s=hs(p),index=Math.max(0,ctx.index||0);if(u.deathrattle){s.deathrattles=(s.deathrattles||0)+1;}
  for(let i=0;i<(u.skeletonRituals||0)*2;i++)summon(H.token(r,'undead',1,1),index+i);
  if(!triggered&&id(u)===95261)s.knightsDead=(s.knightsDead||0)+1;
  switch(id(u)){
   case 90425:{const killer=[...team,...(ctx.enemy||[])].find(t=>t.uid===u.lastDamager);if(killer)killer.health=0;break;}
   case 60629:{const dragons=team.filter(t=>hasTribe(t,'dragon')&&!t.keywords.includes('shield'));for(let i=0;i<3*n&&dragons.length;i++){const t=pick(r,dragons);dragons.splice(dragons.indexOf(t),1);key(t,'shield');}break;}
   case 116240:case 132949:summon(beetle(r,p),index);if(n===2)summon(beetle(r,p),index+1);break;
   case 119255:beetleBonus(p,5*n,5*n,team);for(let i=0;i<n;i++)summon(beetle(r,p),index+i);break;
   case 132796:{const a=2+(s.lobsterA||0),h=1+(s.lobsterH||0);buff(pick(r,team.filter(t=>hasTribe(t,'beast'))),a*n,h*n);s.lobsterA=(s.lobsterA||0)+RULE_SETTINGS.lobsterImproveAttack;s.lobsterH=(s.lobsterH||0)+RULE_SETTINGS.lobsterImproveHealth;break;}
   case 130996:for(let i=0;i<2;i++)summon(create(r,70790,u.golden),index+i);break;
   case 70790:summon(generated(r,'beast','Черепаха',2*n,3*n,'',['taunt']),index);break;
   case 132758:lockbox(r,p,n);break;
   case 126860:chromadrake(r,p,n);break;
   case 104551:for(let i=0;i<2*n;i++)summon(generated(r,'undead','Скелет',1,1),index+i);break;
   case 95280:buff(pick(r,team.filter(t=>hasTribe(t,'undead'))),n,2*n);break;
   case 95265:for(let i=0;i<n;i++)summon(generated(r,'undead','Рука Отрекшейся',2,1,'',['reborn']),index+i);break;
   case 120219:spellBonus(p,n,0);break;
   case 108992:for(let i=0;i<n;i++)key(pick(r,team.filter(t=>hasTribe(t,'undead')&&!t.keywords.includes('reborn'))),'reborn');break;
   case 95263:summon(create(r,95261,u.golden),index);break;
   case 115610:{const remembered=u.avengeCards||[u.avengeCard].filter(Boolean);for(const uid of remembered){const t=(p.hand||[]).find(t=>t.uid===uid);if(t)summon(H.clone(r,t),index);}break;}
   case 132899:spell(r,p,'spell_132903',n);break;
   case 132897:for(let i=0;i<n;i++)(s.fodder||=[]).push({rounds:3});break;
   case 110101:summon(generated(r,'mech','Микробот',n,n),index);break;
   case 132895:spell(r,p,'spell_133711',n);break;
   case 126169:s.waveA=(s.waveA||0)+4*n;s.waveH=(s.waveH||0)+4*n;break;
   case 120689:spell(r,p,'spell_120940',n);break;
   case 122177:reward(r,p,n);break;
   case 80755:gemBonus(p,2*n,n);break;
   case 120213:spell(r,p,'spell_109230',n);break;
   case 115565:{const k=1+Math.floor((p.stats?.spellsCast||0)/3);team.filter(t=>hasTribe(t,'naga')).forEach(t=>buff(t,2*k*n,k*n));break;}
  }
  if(!triggered)for(const t of [...team])if(t.avenge){t.avengeDeaths=(t.avengeDeaths||0)+1;if(t.avengeDeaths%t.avenge===0){if(id(t)===115610){for(let i=0;i<num(t);i++){const v=draw(r,p.tier,false,'undead');if(v&&give(r,p,v)){t.avengeCard=v.uid;(t.avengeCards||=[]).push(v.uid);}}}if(id(t)===120104)spell(r,p,'spell_110412',num(t));}}
  sync(p,team);
 }
 function recruitContext(r,p,index=0){
  const ctx={r,p,team:p.board,enemy:[],index,
   summon:(u,at=index)=>{
    if(!u||p.board.length>=7)return false;
    p.board.splice(Math.max(0,at),0,u);
    p.stats.summoned=(p.stats.summoned||0)+1;
    H.own(p,u);
    api.onSummon(ctx,u);
    return true;
   },
   triggerDeath:u=>triggerRecruitDeathrattle(r,p,u),
  };
  return ctx;
 }
 function resolveRecruitDeathrattles(ctx,u,triggered){
  for(let i=0,n=deathRepeats(ctx.team);i<n;i++){
   api.death(ctx,u,triggered||i>0);
   H.editorEffect('death',ctx.p,u,ctx.team);
  }
 }
 function triggerRecruitDeathrattle(r,p,u){
  resolveRecruitDeathrattles(recruitContext(r,p,p.board.indexOf(u)),u,true);
 }
 function destroyRecruitMinion(r,p,u){
  const index=p.board.indexOf(u);
  if(index<0)return false;
  p.board.splice(index,1);
  release(r,u);
  p.stats.deaths=(p.stats.deaths||0)+1;
  const ctx=recruitContext(r,p,index);
  resolveRecruitDeathrattles(ctx,u,false);
  if(u.keywords.includes('reborn')&&p.board.length<7){
   const revived=rebornCopy(r,u);
   revived.copies=0;
   revived.poolCopies={};
   if(ctx.summon(revived))api.reborn(ctx,revived);
  }
  return true;
 }
 function finishCombat(p,team,initial){for(const u of [...team,...(p.lastDeaths||[])])if(id(u)===72062){const original=p.board.find(t=>t.uid===u.uid),start=initial.find(t=>t.uid===u.uid);if(original&&start&&!u.savedPersistence){buff(original,Math.max(0,u.attack-start.attack),Math.max(0,(u.maxHealth||u.health)-start.health));u.keywords.forEach(k=>key(original,k));u.savedPersistence=true;}}hs(p).beastCombatA=0;sync(p);}
 function healthRoller(p){return of(p.board||[],99199).find(u=>(u.malchezaarUses||0)<2*num(u));}
 function autoPlayArgs(p,u){const magnetic=u.keywords.includes('magnetic')?[...p.board].filter(t=>hasTribe(t,'mech')).sort((a,b)=>b.attack+b.health-a.attack-a.health)[0]:null;const target=magnetic||(bcTarget.has(id(u))?[...p.board,u].find(t=>hasTribe(t,bcTarget.get(id(u)))):null);return {target:target?.uid,magnetize:Boolean(magnetic),choice:choices.has(id(u))?'first':undefined};}
 function canAutoPlay(p,u){return !u.pendingRule&&(!bcTarget.has(id(u))||Boolean(autoPlayArgs(p,u).target));}
 const api={prepareShop,create,beetle,beetleBonus,give,generated,hs,id,num,strongestRepeat,deathRepeats,hasDeathrattle,sellValue,stateBonus,sync,onRoll,shopBuff,spellBonus,gem,gemBonus,reward,discover,validatePlay,battlecry,onPlay,onSell,onRound,onEnd,onCast,onBuySpell,onSpent,preventDamage,onHeroDamage,activate,spellcraft,magnetize,consume,beginCombat,fillCombatSpace,onSummon,onAttack,rally,afterAttack,damaged,reborn,rebornCopy,death,destroyRecruitMinion,finishCombat,bcTarget,choices,healthRoller,autoPlayArgs,canAutoPlay,feedFodder,lockbox};
 Extra=require('./catalog-effects').create(H,api);
 for(const name of ['validatePlay','battlecry','onPlay','onSell','onRoll','onRound','onEnd','onCast','onSpent','onHeroDamage','beginCombat','onAttack','rally','reborn','finishCombat']){
  const original=api[name];api[name]=(...args)=>{if(name==='validatePlay')Extra.validatePlay(...args);if(name==='battlecry')Extra.beforeBattlecry(...args);if(name==='onRound')Extra.onRound(...args);original(...args);if(name==='battlecry'&&hs(args[1]).combinedChoiceUid===args[2].uid&&[113154,116182,132929,120223].includes(id(args[2])))original(args[0],args[1],args[2],{...args[3],choice:args[3].choice==='first'?'second':'first'});if(!['validatePlay','onRound'].includes(name))Extra[name](...args);};
 }
 const baseonSummon=api.onSummon;api.onSummon=(...args)=>{Extra.onSummon(...args);baseonSummon(...args);};
 const basemagnetize=api.magnetize;api.magnetize=(...args)=>{const target=args[3],u=args[2];target.extraScaled||={};target.extraScaled.blueTunerH=(target.extraScaled.blueTunerH||0)+(u.extraScaled?.blueTunerH||0);basemagnetize(...args);target.extraScaled.blueTunerH-=(u.extraScaled?.blueTunerH||0);Extra.onMagnetize(...args);};
 const basepreventDamage=api.preventDamage;api.preventDamage=(...args)=>{const extra=Extra.preventDamage(...args),original=basepreventDamage(...args);return extra||original;};
 const baseactivate=api.activate;api.activate=(r,p,u,args={})=>Extra.activationIds.has(id(u))?Extra.activate(r,p,u,args):baseactivate(r,p,u,args);
 for(const k of ['openCombat','recordCombatBuff','recordKeyword','captureKeywords','onBuy','onDiscover','damageDealt','randomSpell','statSpell'])api[k]=Extra[k];
 api.beforeChoice=Extra.beforeBattlecry;api.onChoiceSpell=Extra.onPlay;
 for(const k of [132630,132634,108909])choices.add(k);
 const autoArgs=api.autoPlayArgs;api.autoPlayArgs=(p,u)=>{const args=autoArgs(p,u);if([97539,119986,108909].includes(id(u))){const target=p.board.find(t=>id(u)===108909?hasTribe(t,'beast'):!t.golden&&t.tier<=(id(u)===97539?6:4)&&(id(u)!==119986||hasTribe(t,'pirate')));args.target=target?.uid;}return args;};
 const autoCan=api.canAutoPlay;api.canAutoPlay=(p,u)=>autoCan(p,u)&&(![97539,119986,108909].includes(id(u))||Boolean(api.autoPlayArgs(p,u).target));
 api.attackBait=(r,p,beast,q,slot)=>{let at=slot??p.shop.findIndex(Boolean);if(at<0)at=0;release(r,p.shop[at]);const bait=generated(r,'beast','Наживка',0,q);bait.cannotGainStats=true;bait.ruleId=q===2?132803:132802;bait.image=q===2?'assets/catalog-related/132803-gold.png':'assets/catalog-related/132802.png';bait.text='Не может получать характеристики. Предсмертный хрип: уничтожившее наживку существо получает +'+(5*q)+'/+'+(5*q)+'.';p.shop[at]=bait;const ctx={...recruitContext(r,p),enemy:[bait],target:bait};api.onAttack(ctx,beast);api.rally(ctx,beast);if(beast.attack>0){bait.health-=beast.attack;api.damageDealt(ctx,beast,beast.attack);if(bait.health<=0){p.shop[at]=null;buff(beast,5*q,5*q);}}api.afterAttack(ctx,beast);};
 return api;
};
