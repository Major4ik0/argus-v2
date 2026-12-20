'use strict';
const {invocationIds}=require('./public/season15');
const MinionInfo=require('./public/minion-info');
const SpellValues=require('./public/spell-values');
exports.create=H=>{
  const {spells,cards,pick,shuffle,draw,buff,hasTribe,catalog,unit,release,releaseShop,shopSize,fail,heroOf,battlecries}=H;
  const catalogSpells=Object.fromEntries(spells.map(s=>[s.id,s]));
  function make(r,id){if(!catalogSpells[id])fail('Неизвестное заклинание.');return {...structuredClone(catalogSpells[id]),uid:'s'+(++r.seq)};}
  function tripleReward(r,p){const s=make(r,'triple_reward');s.level=Math.min(6,p.tier+1);s.tier=s.level;s.text=SpellValues.description(s,p);give(r,p,s);return s;}
  function drawSpell(r,p){const options=spells.filter(s=>s.shopEligible!==false&&s.subtype!=='bloodGem'&&s.subtype!=='spellcraft'&&s.tier<=p.tier&&(!s.requiresTribe||r.activeTribes.includes(s.requiresTribe)));return make(r,pick(r,options).id);}
  function slots(p){return (p.spellOnlyShop?H.shopSize(p)+1:1)+(p.anomaly===118680?1:0)+H.Season().bonus(p,'extraTavernSpellAndSpellBuff','extraSpellSlots');}
  function fill(r,p){p.shopSpells=Array.from({length:slots(p)},()=>drawSpell(r,p));}
  function price(r,p,s){let n=s.cost;const ids=H.Powers().slots(p).map(s=>s.heroId);if((!s.subtype||s.subtype==='tavern')&&H.Powers().slots(p).some(t=>t.heroId==='taethelan-bloodwatcher'&&(t.state.spells||0)%3===2))n=0;n=H.HeroCards().price(r,p,s,n);return Math.max(0,n-(p.spellDiscount||0)-H.Modes().spellDiscount(p)-(H.Season().state(p).spellCostRound===r.round?1:0));}
  function targetFor(p,s,uid){return (s.target==='shop'?p.shop.filter(Boolean):[...p.board,...(s.target==='friendly'?p.shop.filter(Boolean):[])]).find(u=>u.uid===uid);}
  function validate(r,p,s,args={}){
    if(s.unplayable)fail('Эта карта преобразуется в руке в начале следующего хода.');
    if(s.unlockSpent>p.stats.spent)fail('Для этой карты нужно потратить ещё '+(s.unlockSpent-p.stats.spent)+' золота.');
    if(s.lockedUntil>r.round)fail('Карта станет доступна в раунде '+s.lockedUntil+'.');
    if(s.playChoices&&!['first','second'].includes(args.choice))fail('Выберите один из двух эффектов.');
    const u=s.target?targetFor(p,s,args.uid):null;
    if(s.target&&!u)fail(s.target==='board'?'Выберите своё существо на поле.':'Выберите существо на вашем поле или в таверне.');
    if(s.targetTribe&&!hasTribe(u,s.targetTribe))fail('Выберите ваше существо подходящего типа.');
    if(['tribeRecruit','naturalBlessing'].includes(s.spellEffect)&&u?.tribe==='neutral')fail('У нейтрального существа нет типа. Выберите существо с типом.');
    if(u?.cannotGainStats&&s.spellEffect!=='sirenCopy')fail('Это существо не может получать характеристики.');
    if(s.spellEffect==='sirenCopy'&&u?.ruleId===103069)fail('Нельзя выбрать морскую ведьму Зар’джиру.');
    if(['recruit','lasso','tribeRecruit','clone','discover','battlecryDiscover'].includes(s.spellEffect)&&p.hand.length>10)fail('В руке нет места.');
    if(['lasso','demonConsume'].includes(s.spellEffect)&&!p.shop.some(Boolean))fail('В таверне нет существ.');
    if(s.spellEffect==='goldenShop'&&!p.shop.some(u=>u&&!u.golden))fail('В таверне нет обычных существ.');
    if(['stormwind','armyBuff','tauntBuff','chowder','dragonBuff','doubleAttack'].includes(s.spellEffect)&&!p.board.length)fail('На вашем поле нет существ.');
    if(s.spellEffect==='tauntBuff'&&!p.board.some(u=>u.keywords.includes('taunt')))fail('На вашем поле нет существ с провокацией.');
    if(s.spellEffect==='dragonBuff'&&!p.board.some(u=>hasTribe(u,'dragon')))fail('На вашем поле нет драконов.');
    if(s.spellEffect==='tribeRecruit'&&u.tribe!=='all'&&!r.activeTribes.includes(u.tribe))fail('Этот тип не участвует в матче.');
    return u;
  }
  function give(r,p,u){return H.give(r,p,u);}
  function discover(r,p,s,predicate){
    const options=H.discoverOptions(r,s.level||p.tier,!predicate,null,predicate);
    if(s.lock)options.forEach(u=>u.lockedUntil=r.round+1);
    if(options.length){p.discoveries.push(options);p.discoveryModes.push({zone:'hand'});}
  }
  function cast(r,p,uid,args={}){
    const index=p.hand.findIndex(s=>s.uid===uid&&s.kind==='spell');if(index<0)fail('Нет такого заклинания в руке.');
    const s=p.hand[index],u=validate(r,p,s,args);p.hand.splice(index,1);
    if(s.playChoices){H.Minions().beforeChoice(r,p,s,args);if(p.hs?.combinedChoiceUid===s.uid)args={...args,choice:'both'};}
    resolve(r,p,s,u,args,true);
    if(s.spellEffect==='elementalInvocation'){
      for(const apprentice of p.board.filter(card=>card.invocationMission>0)){
        apprentice.invocationMission--;
        apprentice.ruleText=apprentice.invocationMission
          ? 'Задание «Вольный шквал». Осталось стихийных заклинаний: '+apprentice.invocationMission+'.'
          : 'Задание «Вольный шквал» выполнено.';
        if(!apprentice.invocationMission){
          for(let i=0;i<(apprentice.golden?2:1);i++)give(r,p,make(r,'invocation_gale'));
        }
      }
    }
    if(s.playChoices)H.Minions().onChoiceSpell(r,p,s);H.Ab().onPlay(r,p,s);H.mergeTriples(r,p);return s;
  }
  function recast(r,p,s,preferred){
    if(s.spellEffect==='heroCard')return;
    const args=autoArgs(r,p,s);
    if(s.target&&preferred&&targetFor(p,s,preferred.uid)&&(!s.targetTribe||hasTribe(preferred,s.targetTribe)))args.uid=preferred.uid;
    let u;
    try{u=validate(r,p,s,args);}catch{return;}
    resolve(r,p,s,u,args,false);
  }
  function apply(r,p,id,args={}){const s=make(r,id),board=args.board||p.board;const u=s.target?[...board,...p.shop.filter(Boolean)].find(t=>t.uid===args.uid):null;resolve(r,p,s,u,args,false);return s;}
  function resolve(r,p,s,u,args={},fromHand=true){
    const M=H.Minions(),board=args.board||p.board,context={...p,board},repeats=SpellValues.repetitions(s,context,!!s.target&&board.includes(u));
    const boost=(t,a,h)=>{if(t)buff(t,...SpellValues.buff(s,{...p,board},a,h));};
    for(let repeat=0;repeat<repeats;repeat++){
    if(repeat>0&&s.target&&board.includes(u)&&!p.board.includes(u)&&!args.board)break;
    switch(s.spellEffect){
      case 'heroCard':H.HeroCards().cast(r,p,s);break;
      case 'timewarp':H.Season().cast(r,p,s,u,args);break;
      case 'sludge':board.forEach(t=>boost(t,s.a,s.h));break;
      case 'chamber':H.Ab().deityBuff(r,p,...SpellValues.buff(s,context,s.a,s.h));break;
      case 'corruptedCoin':p.gold+=2;break;
      case 'buff':boost(u,s.a,s.h);break;
      case 'reefGathering':boost(u,s.a,s.h);for(const t of board.filter(t=>hasTribe(t,'murloc')))boost(t,1,2);break;
      case 'beastBlessing':{
        const state=M.hs(p);
        state.beastBlessingA=(state.beastBlessingA||0)+1;
        state.beastBlessingH=(state.beastBlessingH||0)+1;
        M.sync(p,board);
        break;
      }
      case 'dragonGrowth':
        for(const dragon of board.filter(t=>hasTribe(t,'dragon')))dragon.emberGrowth=(dragon.emberGrowth||0)+2;
        break;
      case 'emberGrowth':
        if(u)u.emberGrowth=(u.emberGrowth||0)+3;
        break;
      case 'skeletonDeath':
        if(u){u.skeletonRituals=(u.skeletonRituals||0)+1;u.deathrattle=true;}
        break;
      case 'randomTavernCasts':{
        const options=spells.filter(card=>card.shopEligible!==false&&card.tier<=p.tier&&
          card.spellEffect!=='randomTavernCasts'&&(!card.subtype||card.subtype==='tavern')&&
          (!card.requiresTribe||r.activeTribes.includes(card.requiresTribe)));
        for(let i=0;i<2;i++){
          for(const card of shuffle(r,options)){
            const spell=make(r,card.id);
            const targets=spell.target?[u,...board,...p.shop.filter(Boolean)].filter(Boolean):[null];
            const choice=spell.playChoices?pick(r,['first','second']):undefined;
            let resolved=false;
            for(const target of new Set(targets)){
              const castArgs={uid:target?.uid,choice};
              let valid;
              try{valid=validate(r,{...p,board},spell,castArgs);}catch{continue;}
              resolve(r,p,spell,valid,{...castArgs,board},false);
              resolved=true;break;
            }
            if(resolved)break;
          }
        }
        break;
      }
      case 'giveInvocations':
        for(const id of invocationIds)give(r,p,make(r,id));
        break;
      case 'shieldAttack':
        board.filter(t=>t.keywords.includes('shield')).forEach(t=>boost(t,s.a,0));
        break;
      case 'elementalInvocation':
        boost(u,s.a,s.h);
        if(u&&hasTribe(u,'elemental')&&!u.keywords.includes(s.invocationKeyword)){
          u.keywords.push(s.invocationKeyword);
          (u.invocationKeywords||=[]).push(s.invocationKeyword);
        }
        break;
      case 'recruit':give(r,p,draw(r,s.level,true));break;
      case 'lasso':{const t=pick(r,p.shop.filter(Boolean));p.shop[p.shop.indexOf(t)]=null;give(r,p,t);break;}
      case 'coin':p.gold+=s.amount+H.Season().bonus(p,'extraCoinGold','extraGold');break;
      case 'fortify':boost(u,0,3);if(!u.keywords.includes('taunt'))u.keywords.push('taunt');break;
      case 'discover':discover(r,p,s);break;
      case 'tripleReward':if(!H.Season().tripleDiscovery(r,p,s))discover(r,p,{...s,level:Math.min(6,s.level||p.tier+1)});break;
      case 'shopBuff':p.shop.filter(Boolean).forEach(t=>boost(t,s.a,s.h));break;
      case 'tribeRecruit':give(r,p,draw(r,p.tier,false,u.tribe==='all'?null:u.tribe));break;
      case 'stormwind':shuffle(r,board).slice(0,4).forEach(t=>boost(t,2,2));break;
      case 'maxGold':p.maxGold++;break;
      case 'refreshes':p.freeRefreshes+=2;break;
      case 'armyBuff':board.forEach(t=>boost(t,s.a,s.h));break;
      case 'investment':p.extraGold+=2;break;
      case 'permanentShop':p.shopBuff++;p.shop.filter(Boolean).forEach(t=>buff(t,1,1));break;
      case 'confidence':p.confidence=(p.confidence||0)+1;break;
      case 'chowder':{const n=Math.max(1,new Set(board.flatMap(t=>t.keywords)).size);boost(u,n,n);break;}
      case 'pockets':boost(u,2,2);if(u.keywords.includes('taunt'))u.keywords=u.keywords.filter(k=>k!=='taunt');else u.keywords.push('taunt');break;
      case 'tauntBuff':board.filter(t=>t.keywords.includes('taunt')).forEach(t=>boost(t,3,3));break;
      case 'clone':{const t={...structuredClone(u),uid:'u'+(++r.seq),golden:false,rewarded:false,copies:0};delete t.tempAttack;delete t.tempReborn;give(r,p,t);break;}
      case 'dragonBuff':board.forEach(t=>{const n=1+(hasTribe(t,'dragon')?1:0)+(t.keywords.includes('shield')?1:0);for(let i=0;i<n;i++)boost(t,3,2);});break;
      case 'armor':p.armor=5;break;
      case 'initiative':p.nextInitiative=(p.nextInitiative||0)+1;break;
      case 'doubleAttack':p.nextDouble=(p.nextDouble||0)+1;break;
      case 'goldenShop':H.Season().golden(r,p,pick(r,p.shop.filter(t=>t&&!t.golden)));break;
      case 'demonConsume':for(let i=0;i<3;i++){const t=pick(r,p.shop.filter(Boolean));if(t){buff(u,t.attack,t.health);release(r,t);p.shop[p.shop.indexOf(t)]=null;}}break;
      case 'spellShop':releaseShop(r,p);p.shop=[];p.spellOnlyShop=true;fill(r,p);break;
      case 'battlecryDiscover':discover(r,p,s,c=>c.battlecry||battlecries.includes(c.effect));break;
      case 'lockbox':{const t=draw(r,6);if(t){if(!t.golden){t.attack*=2;t.health*=2;}t.golden=true;t.rewarded=true;give(r,p,t);}break;}
      case 'gemDay':M.gemBonus(p,args.choice==='first'||args.choice==='both'?1:0,args.choice==='second'||args.choice==='both'?1:0);break;
      case 'teaSet':{const used=new Set(),selected=[];for(const t of shuffle(r,board).sort((a,b)=>(a.tribe==='all')-(b.tribe==='all'))){const types=t.tribe==='all'?Object.keys(H.tribes):(t.tribes||[t.tribe]);const tribe=types.find(k=>k!=='neutral'&&!used.has(k));if(tribe){used.add(tribe);selected.push(t);}}selected.forEach(t=>boost(t,s.a,s.h));break;}
      case 'absorption':{const t=[...p.shop].filter(Boolean).sort((a,b)=>b.health-a.health)[0];if(t&&u)boost(u,Math.ceil(t.attack/2),Math.ceil(t.health/2));break;}
      case 'easterly':{const [a,h]=SpellValues.buff(s,context,s.a,s.h);(M.hs(p).waveEvents||=[]).push({a,h});break;}
      case 'sirenCopy':if(u&&u.ruleId!==103069)for(let i=0;i<(s.scale||1);i++)give(r,p,H.clone(r,u,true,false));break;
      case 'strategy':for(let i=0;i<(s.scale||1);i++)give(r,p,draw(r,Math.min(6,s.level||1),true,'naga'));break;
      case 'rimescale':for(let i=0;i<(s.scale||1);i++)give(r,p,M.randomSpell(r,p,M.statSpell));break;
      case 'meditation':M.spellBonus(p,s.a,s.h);break;
      case 'conflagration':{const n=4+(p.elementsThisRound||0)*require('./RULE_SETTINGS.json').conflagrationPerElemental;boost(u,n,n);break;}
      case 'barrage':M.hs(p).barrage=(M.hs(p).barrage||0)+1;break;
      case 'gem':{const n=fromHand?1+board.filter(t=>t.ruleId===113152).reduce((n,t)=>n+(t.golden?2:1),0):1;M.gem(p,u,n);if(s.gemKeyword&&u&&hasTribe(u,'quilboar')&&!u.keywords.includes(s.gemKeyword))u.keywords.push(s.gemKeyword);break;}
      case 'craft':{if(!u)break;const permanent=s.permanent||u.ruleId===80747&&!(u.vashjPermanent>= (u.golden?2:1));boost(u,s.a,s.h);const added=[];if(s.grant&&(s.grant!=='windfury'||hasTribe(u,'naga'))&&!u.keywords.includes(s.grant)){u.keywords.push(s.grant);added.push(s.grant);}if(permanent)u.vashjPermanent=(u.vashjPermanent||0)+1;else{u.spellTemp||={a:0,h:0,keywords:[]};u.spellTemp.a+=s.a;u.spellTemp.h+=s.h;u.spellTemp.keywords.push(...added);}break;}
      case 'consumeKeywords':if(u)M.consume(r,p,u,2,true);break;
      case 'naturalBlessing':if(u)board.filter(t=>hasTribe(t,u.tribe)||u.tribe==='all').forEach(t=>boost(t,2,1));break;
      case 'butchery':if(u){M.hs(p).undeadA=(M.hs(p).undeadA||0)+3;M.destroyRecruitMinion(r,p,u);M.sync(p);}break;
      case 'stealGems':if(u){M.gem(p,u,2);const i=board.indexOf(u);for(const t of [board[i-1],board[i+1]].filter(Boolean)){buff(u,t.gemAttack||0,t.gemHealth||0);buff(t,-(t.gemAttack||0),-(t.gemHealth||0));MinionInfo.moveGems(u,t);}}break;
      case 'bountyBuff':shuffle(r,board).slice(0,4).forEach(t=>boost(t,s.a,s.h));break;
      case 'bountyLeft':boost(board[0],6,6);break;
      case 'bountyTribe':{const counts={};board.forEach(t=>{if(r.activeTribes.includes(t.tribe))counts[t.tribe]=(counts[t.tribe]||0)+1;});const n=Math.max(0,...Object.values(counts));const options=Object.keys(counts).filter(t=>counts[t]===n);give(r,p,draw(r,p.tier,false,pick(r,options)||null));break;}
      case 'setStats':u.attack=20;u.health=20;break;
    }
    p.stats.spellsCast++;if(fromHand)H.Gifts().played(r,p);if(!s.subtype||s.subtype==='tavern')p.lastSpell=s.id;M.onCast(r,p,s,u,board,fromHand);H.Ab().onCast(r,p,s,board);H.Modes().onCast(r,p,s,u,args.board||p.board);
    }
    return s;
  }
  function buy(r,p,uid){
    const i=p.shopSpells.findIndex(s=>s.uid===uid);if(i<0)fail('Это заклинание уже недоступно.');const s=p.shopSpells[i],n=price(r,p,s);
    if(p.gold<n)fail('Недостаточно золота для заклинания.');if(p.hand.length>=10)fail('В руке максимум 10 карт.');
    p.shopSpells.splice(i,1);give(r,p,s);p.gold-=n;p.stats.spent+=n;p.stats.spellsBought++;p.spellDiscount=0;s.paidCost=n;H.HeroCards().bought(r,p,s);H.Powers().onBuySpell(r,p,s);H.Minions().onBuySpell(r,p,s);H.Modes().onBuySpell(r,p,s);
  }
  function autoArgs(r,p,s){const list=s.target==='friendly'?[...p.board,...p.shop.filter(Boolean)]:p.board;const u=[...list].filter(t=>(!s.targetTribe||hasTribe(t,s.targetTribe))&&(!['tribeRecruit','naturalBlessing'].includes(s.spellEffect)||t.tribe!=='neutral')).sort((a,b)=>b.attack+b.health-a.attack-a.health)[0];return {uid:u?.uid,choice:s.playChoices?'first':undefined};}
  function beforeCombat(r,p,own,enemy){
    if(own[0]&&p.nextDouble){
      const target=own[0];
      target.nozdormuAttackBonus=target.attack*(2**Math.min(10,p.nextDouble)-1);
      target.attack+=target.nozdormuAttackBonus;
      target.maxAttack=Math.max(target.maxAttack??0,target.attack);
    }
    for(let i=0;i<(p.nextInitiative||0);i++){const t=pick(r,enemy);if(t)t.health=1;}
    p.nextDouble=0;p.nextInitiative=0;
  }
  function afterCombat(p,winner,side,team){
    for(const unit of [...team,...(p.lastDeaths||[])]){
      if(unit.nozdormuAttackBonus===undefined)continue;
      unit.attack=Math.max(0,unit.attack-unit.nozdormuAttackBonus);
      delete unit.nozdormuAttackBonus;
    }
    if(p.confidence){p.extraGold+=p.confidence*(winner===side?3:winner===-1?1:0);p.confidence=0;}
  }
  return {make,tripleReward,apply,recast,drawSpell,slots,fill,price,cast,buy,autoArgs,validate,beforeCombat,afterCombat,catalog:catalogSpells};
};
