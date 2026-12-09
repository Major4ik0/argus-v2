(function(root){
  'use strict';
  const number=n=>Number.isFinite(n)?n:0;
  const signed=n=>(n>=0?'+':'')+n;
  const pair=(a,h)=>signed(a)+'/'+signed(h);
  const stats=(a,h)=>a&&h?pair(a,h):a?signed(a)+' атаки':h?signed(h)+' здоровья':pair(0,0);
  function bonuses(player){
    const state=player?.hs||{};const heroBonus=(player?.heroPowers||[]).filter(s=>s.heroId==='rakanishu').reduce((n,s)=>n+(s.state.spellBonusApplied||1),0);
    const aura=(player?.board||[]).filter(u=>u.ruleId===121640&&(!u.inCombat||u.health>0)).reduce((n,u)=>n+(u.golden?2:1),0);
    const sentinel=(player?.board||[]).filter(u=>!u.inCombat||u.health>0).reduce((total,u)=>total+(u.ruleId===130796?(u.golden?2:1):0)+(u.attachments||[]).filter(a=>a.ruleId===130796).reduce((n,a)=>n+(a.golden?2:1),0),0);
    const season=(player?.board||[]).filter(u=>u.rule==='extraTavernSpellAndSpellBuff'&&(!u.inCombat||u.health>0)).map(u=>u.golden?u.goldParams:u.normalParams);
    return {spellAttack:number(state.spellA)+heroBonus+aura+sentinel+season.reduce((n,p)=>n+number(p?.spellAttack),0),spellHealth:number(state.spellH)+heroBonus+2*aura+sentinel+season.reduce((n,p)=>n+number(p?.spellHealth),0),gemAttack:1+number(state.gemA),gemHealth:1+number(state.gemH)};
  }
  const targetedRepeats=player=>Math.max(1,...(player?.board||[]).filter(u=>u.ruleId===130298&&(!u.inCombat||u.health>0)).map(u=>u.golden?3:2));
  const extraTavern=(spell,player)=>(!spell.subtype||spell.subtype==='tavern')&&[player?.quest,...(player?.heroQuests||[])].some(q=>q?.completed&&q.reward.id===110299)?1:0;
  function repetitions(spell,player,onBoard=false){const bounty=spell.bounty?(player.board||[]).filter(u=>u.ruleId===122520).reduce((n,u)=>n*(u.golden?3:2),1):1;return bounty*((onBoard?targetedRepeats(player):1)+extraTavern(spell,player));}
  function buff(spell,player,attack,health){
    const b=bonuses(player),boost=!spell.subtype||spell.subtype==='tavern';
    return [attack+(boost?b.spellAttack:0),health+(boost?b.spellHealth:0)];
  }
  function description(spell,player=null){
    let text=spell.text||'',value=null;const b=bonuses(player),board=player?.board||[],targeted=targetedRepeats(player);
    const extra=extraTavern(spell,player),finish=text=>text+(spell.target&&targeted>1?' На ваше существо: срабатывает '+(targeted+extra)+' раза.':extra?' Срабатывает '+(1+extra)+' раза.':'');
    switch(spell.spellEffect){
      case 'tripleReward':return 'Раскопайте существо '+Math.min(6,spell.level||(player?.tier||1)+1)+'-го уровня.';
      case 'sludge':case 'chamber':case 'buff':case 'armyBuff':case 'shopBuff':case 'bountyBuff':case 'teaSet':case 'easterly':value=buff(spell,player,number(spell.a),number(spell.h));break;
      case 'fortify':value=buff(spell,player,0,3);break;
      case 'stormwind':case 'pockets':value=buff(spell,player,2,2);break;
      case 'tauntBuff':value=buff(spell,player,3,3);break;
      case 'dragonBuff':value=buff(spell,player,3,2);break;
      case 'naturalBlessing':value=buff(spell,player,2,1);break;
      case 'bountyLeft':value=buff(spell,player,6,6);break;
      case 'conflagration':{const n=4+number(player?.elementsThisRound)*(player?.spellContext?.conflagrationPerElemental??1);value=buff(spell,player,n,n);break;}
      case 'chowder':if(player){const n=Math.max(1,new Set(board.flatMap(u=>u.keywords||[])).size);return finish('Существо получает '+stats(...buff(spell,player,n,n))+'. Учтено разных свойств вашей армии: '+n+'.');}break;
      case 'strategy':return 'Вы получаете '+((spell.scale||1)>1?'2 случайных наг':'случайную нагу')+' '+(spell.level||1)+'-го уровня.';
      case 'sirenCopy':return 'Вы получаете '+((spell.scale||1)>1?'2 простые копии':'простую копию')+' выбранного существа таверны. Нельзя выбрать морскую ведьму Зар’джиру.';
      case 'rimescale':return 'Вы получаете '+((spell.scale||1)>1?'2 случайных заклинания':'случайное заклинание')+' таверны, увеличивающее характеристики.';
      case 'meditation':return 'Ваши заклинания таверны дают ещё '+pair(number(spell.a),number(spell.h))+' до конца матча.';
      case 'craft':value=[number(spell.a),number(spell.h)];break;
      case 'gem':{
        const count=targeted*(1+board.filter(u=>u.ruleId===113152).reduce((sum,u)=>sum+(u.golden?2:1),0));
        const values=count===1?'Ваше существо получает '+stats(b.gemAttack,b.gemHealth)+'.':'Применяет '+count+' кровавых самоцвета: по '+pair(b.gemAttack,b.gemHealth)+', всего '+pair(count*b.gemAttack,count*b.gemHealth)+'.';
        const keyword={taunt:'Провокация',shield:'Божественный щит',reborn:'Перерождение'}[spell.gemKeyword];
        return values+(keyword?' Свинобраз также получает «'+keyword+'».':'');
      }
      case 'stealGems':return finish('Применяет 2 самоцвета по '+pair(b.gemAttack,b.gemHealth)+' (всего '+pair(2*b.gemAttack,2*b.gemHealth)+'). Крадёт все усиления от самоцветов у соседних существ.');
      case 'barrage':return 'После каждого обновления таверны применяет ещё по два самоцвета ('+pair(2*b.gemAttack,2*b.gemHealth)+') к её существам до конца матча.';
      case 'gemDay':return 'Выберите: ваши самоцветы дают '+pair(b.gemAttack+1,b.gemHealth)+' или '+pair(b.gemAttack,b.gemHealth+1)+' до конца матча.';
    }
    if(value)text=text.replace(/\+\d+\/\+\d+|\+\d+\s+(?:атаки|здоровья)/u,stats(...value));
    const repeats=spell.bounty?board.filter(u=>u.ruleId===122520).reduce((n,u)=>n*(u.golden?3:2),1):1;
    if(repeats>1)text+=' Срабатывает '+repeats+' раза.';
    return finish(text);
  }
  const api={bonuses,buff,description,pair,targetedRepeats,repetitions};if(typeof module==='object'&&module.exports)module.exports=api;else root.TAVERN_SPELL_VALUES=api;
})(typeof globalThis!=='undefined'?globalThis:this);
