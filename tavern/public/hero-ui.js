(function(root){
 'use strict';
 function create({D,esc}){
  const image=(src)=>src?'<img src="'+esc(src)+'" alt="" loading="lazy">':'<span class="hero-art-symbol" aria-hidden="true">✦</span>';
  const hint=(id,title,text,extra='')=>'<span class="hero-tooltip" role="tooltip" id="'+esc(id)+'"><strong>'+esc(title)+'</strong><span>'+esc(text)+'</span>'+(extra?'<small>'+esc(extra)+'</small>':'')+'</span>';
  function status(p,h,locked){
   if(h.passive)return 'Пассивная способность · действует автоматически';
   if(p.health<=0)return 'Ваш герой выбыл из матча';
   if(p.timewarp?.active)return 'Вернитесь из хрономалии';
   if(locked)return 'Набор армии завершён';
   if(!h.canPower)return 'Сейчас недоступна: использована или ещё не открыта';
   if(p.gold<h.cost)return 'Не хватает золота · требуется '+h.cost;
   return h.target?'Нажмите, затем выберите подсвеченную цель':'Нажмите, чтобы применить';
  }
  function powers(p,list,locked,targetingPower){
   return '<div class="hero-powers" aria-label="Способности героя">'+list.map(h=>{
    const armed=targetingPower?.key===h.key,disabled=!h.passive&&(locked||!h.canPower||p.gold<h.cost);
    const id='hero-hint-'+h.key,label=h.title+(h.temporary?' · на этот ход':'');
    return '<div class="power-slot hero-hint'+(disabled?' is-unavailable':'')+'" data-power-slot="'+esc(h.key)+'"'+(disabled?' tabindex="0" aria-label="'+esc(label)+'" aria-describedby="'+id+'"':'')+'><button type="button" class="hero-power power-orb'+(armed?' power-armed':'')+(h.passive?' power-passive':'')+'" '+(h.passive?'data-cmd="power-info"':'data-action="power"')+' data-power="'+esc(h.key)+'" aria-label="'+esc(label+(h.passive?' · пассивная':', '+h.cost+' золота'))+'" aria-describedby="'+id+'"'+(!h.passive?' aria-pressed="'+!!armed+'"':'')+(disabled?' disabled':'')+'>'+image(h.image||h.cardImage)+'<span class="power-orb-rim" aria-hidden="true"></span><em class="power-cost" aria-hidden="true">'+(h.passive?'∞':h.cost)+'</em>'+(armed?'<span class="power-aim" aria-hidden="true">◎</span>':'')+(h.temporary?'<span class="power-temporary" aria-hidden="true">◷</span>':'')+'</button>'+hint(id,label,h.text,status(p,h,locked))+'</div>';
   }).join('')+'</div>';
  }
  function buddy(p,locked){
   const b=p.buddy;if(!b)return '';
   if(!b.available)return '<span class="hero-hint buddy-unavailable" tabindex="0" aria-label="Компаньон недоступен">♟'+hint('buddy-hint','Компаньон','У этого героя пока нет официального компаньона.')+'</span>';
   const disabled=locked||b.purchases>=2||p.gold<b.cost||p.hand.length+b.copies>10;
   const text=b.purchases>=2?'Обе покупки получены':p.hand.length+b.copies>10?'Освободите место в руке':locked?'Набор армии завершён':p.gold<b.cost?'Не хватает золота':b.copies===1?'Получить компаньона':'Получить ещё двух компаньонов';
   return '<div class="buddy-panel hero-hint'+(disabled?' is-unavailable':'')+'"'+(disabled?' tabindex="0" aria-label="'+esc(b.name)+'" aria-describedby="buddy-hint"':'')+'><button type="button" class="buddy-orb" data-action="buddy" aria-label="'+esc('Компаньон: '+b.name+'. '+text)+', '+b.cost+' золота" aria-describedby="buddy-hint"'+(disabled?' disabled':'')+'>'+image(b.card.image)+'<em class="power-cost" aria-hidden="true">'+(b.purchases>=2?'✓':b.cost)+'</em><span class="buddy-pips" aria-hidden="true">'+[0,1].map(n=>'<i class="'+(b.purchases>n?'filled':'')+'"></i>').join('')+'</span></button>'+hint('buddy-hint',b.name+' · уровень '+b.tier,b.card.text,text+'. Покупки: '+b.purchases+'/2. После победы или ничьей цена −3, после поражения −2.')+'</div>';
  }
  function badge(id,{label,text,extra='',art,icon='✦',value='',command='match-info',className=''}){
   return '<span class="hero-hint hero-badge '+className+'"><button type="button" class="hero-token" data-cmd="'+command+'" aria-label="'+esc(label)+(value?' · '+esc(value):'')+'" aria-describedby="'+id+'">'+(art?image(art):'<span aria-hidden="true">'+icon+'</span>')+(value?'<b aria-hidden="true">'+esc(value)+'</b>':'')+'</button>'+hint(id,label,text,extra)+'</span>';
  }
  function features(p,state){
   let html='';const q=p.quest;
   if(q)html+=badge('quest-hint',{label:q.name,text:q.completed?q.reward.text:q.text,extra:q.completed?'Квест выполнен · '+q.reward.name:'Награда: '+q.reward.name,icon:q.completed?'✓':'!',value:q.completed?'✓':q.progress+'/'+q.target,className:'quest-token'});
   else if(state.features?.quests&&state.round<4)html+=badge('quest-hint',{label:'Квест',text:'Выбор квеста появится на 4-м ходу.',icon:'!',value:'4'});
   for(const [i,t]of(p.trinkets||[]).entries())html+=badge('trinket-hint-'+i,{label:t.name,text:t.text,art:t.image,className:'trinket-token'});
   for(const [i,q]of(p.heroQuests||[]).entries())html+=badge('hero-quest-hint-'+i,{label:'Квест героя: '+q.name,text:q.completed?q.reward.text:q.text,icon:'!',value:q.completed?'✓':q.progress+'/'+q.target});
   for(const [i,q]of(p.buddyQuests||[]).entries())html+=badge('buddy-quest-hint-'+i,{label:'Задание компаньона',text:q.text,icon:'♟',value:q.completed?'✓':q.progress+'/'+q.target,command:'hero-info'});
   const secrets=(p.heroPowers||[]).flatMap(s=>s.state.secrets||[]);
   if(secrets.length)html+=badge('secrets-hint',{label:'Ваши секреты',text:secrets.map(id=>D.heroContent.definitions[id]?.name).filter(Boolean).join(', '),icon:'?',value:secrets.length,command:'hero-info',className:'secret-token'});
   const d=p.deity;
   if(d)html+=badge('deity-hint',{label:d.name,text:d.text,extra:d.attack+'/'+d.health+' · Сброшено за матч: '+d.discarded,art:d.image,value:d.awakened?'✓':d.progress+'/'+d.threshold,command:'deity-info',className:'deity-token'});
   const thorim=(p.powers||[]).find(h=>h.effect==='thorim'),ts=thorim&&(p.heroPowers||[]).find(s=>s.key===thorim.key)?.state;
   if(thorim)html+=badge('thorim-hint',{label:'Защитник Торима',text:ts?.thorimMinion?.name||(ts?.claimed?'Защитник получен':'Выбранное существо 7-го уровня'),icon:'★',value:Math.min(60,p.stats.spent)+'/60',command:'hero-info'});
   return '<div class="hero-tokens" aria-label="Награды и эффекты героя">'+html+'</div>'+(p.decisions?.length?'<button class="hero-decision" data-cmd="open-feature">✦ '+esc(p.decisions[0].title)+'</button>':'');
  }
  function render({p,h,state,locked,targetingPower,portrait,modifiers}){
   const roundGold=p.roundGold??Math.min(p.maxGold,state.round+2);
   return '<aside class="hero-bar hero-sidebar compact-hero" aria-label="Ваш герой и действия"><div class="hero-identity hero-hint"><button type="button" class="hero-portrait" data-cmd="hero-info" aria-label="'+esc(h.name)+'. Здоровье '+p.health+', броня '+p.armor+'. Подробнее" aria-describedby="portrait-hint">'+portrait+'<span class="steel-shield" aria-hidden="true">'+p.armor+'</span><span class="hero-heart" aria-hidden="true">'+p.health+'</span></button><strong class="hero-name">'+esc(h.name)+'</strong>'+hint('portrait-hint',h.name,'Здоровье: '+p.health+'. Броня: '+p.armor+'. Броня поглощает урон первой.','Нажмите на портрет, чтобы посмотреть подробности')+'</div><div class="hero-skills">'+powers(p,p.powers||[],locked,targetingPower)+buddy(p,locked)+'</div>'+features(p,state)+modifiers+'<div class="hero-economy"><div class="gold-counter" role="group" aria-label="Золото: '+p.gold+'. Запас за раунд: '+roundGold+'. Максимум: '+p.maxGold+'" title="Максимальный запас: '+p.maxGold+'"><span aria-hidden="true">🪙</span> '+p.gold+'<small>/ '+roundGold+'</small></div><button class="primary hero-ready" data-action="ready"'+(p.health<=0||!state.canReady?' disabled':'')+' title="'+(state.canReady?'Завершить набор армии':'В сетевой партии бой начнётся по таймеру')+'">'+(!state.canReady?'Бой по таймеру':p.ready?'Продолжить сбор':'Готов к бою ✓')+'</button></div></aside>';
  }
  function details(p,h,powers){
   const last=p.lastDamage,damage=last?.cancelled?'Отменено '+last.cancelled+' урона':last?'Последний урон: '+last.absorbed+' в броню, '+last.healthDamage+' в здоровье':'Броня поглощает урон первой.';
   const thorim=powers.find(h=>h.effect==='thorim'),ts=thorim&&(p.heroPowers||[]).find(s=>s.key===thorim.key)?.state;
   return '<div class="hero-detail-summary">'+image(h.cardImage)+'<div><h3>'+esc(h.name)+'</h3><p>Здоровье: '+p.health+' · Броня: '+p.armor+'</p><p>'+esc(damage)+'</p></div></div>'+powers.map(h=>'<article class="hero-detail-power"><h3>'+esc(h.title)+(h.temporary?' · на этот ход':'')+'</h3><p>'+esc(h.text)+'</p><small>'+esc(status(p,h,p.ready||p.health<=0||p.timewarp?.active))+(h.passive?'':' · '+h.cost+' золота')+'</small>'+(h.adapted?'<p>Локальное правило этой сборки.</p>':'')+'</article>').join('')+(p.heroPowers||[]).flatMap(s=>s.state.secrets||[]).map(id=>D.heroContent.definitions[id]).filter(Boolean).map(s=>'<article class="hero-detail-power"><h3>Секрет: '+esc(s.name)+'</h3><p>'+esc(s.text)+'</p></article>').join('')+(p.buddyQuests||[]).map(q=>'<p>Задание компаньона: '+esc(q.text)+' · '+(q.completed?'выполнено':q.progress+'/'+q.target)+'</p>').join('')+(thorim?'<p>Защитник Торима: '+Math.min(60,p.stats.spent)+'/60 золота · '+esc(ts?.thorimMinion?.name||(ts?.claimed?'Получен':'Выберите существо в раскопке'))+'</p>':'');
  }
  return {render,powers,buddy,features,details};
 }
 const api={create};if(typeof module!=='undefined')module.exports=api;else root.TAVERN_HERO_UI=api;
})(typeof globalThis!=='undefined'?globalThis:this);
