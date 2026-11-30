(function(root){
 'use strict';
 const number=x=>Number.isFinite(x)?x:0;
 const pair=(a,h)=>(a<0?'':'+')+number(a)+'/'+(h<0?'':'+')+number(h);
 function gemCount(u){return Number.isFinite(u.gemCount)?u.gemCount:!u.gemAttack&&!u.gemHealth?0:null;}
 function addGems(u,a,h,count){const old=gemCount(u);u.gemAttack=number(u.gemAttack)+a;u.gemHealth=number(u.gemHealth)+h;u.gemCount=old===null?null:old+count;}
 function mergeGems(target,units){
  const a=units.reduce((n,u)=>n+number(u.gemAttack),0),h=units.reduce((n,u)=>n+number(u.gemHealth),0),counts=units.map(gemCount);
  target.gemCount=counts.includes(null)?null:counts.reduce((n,c)=>n+c,0);target.gemAttack=a;target.gemHealth=h;
 }
 function moveGems(target,source){mergeGems(target,[target,source]);source.gemAttack=0;source.gemHealth=0;source.gemCount=0;}
 function attachment(u){return {ruleId:u.ruleId||Number(u.effect?.slice(3))||0,golden:!!u.golden,name:u.name,attack:u.attack,health:u.health};}
 function describe(u,data={}){
  if(!u||u.kind==='spell')return null;
  const rows=[],s=u.hsScaled||{},e=u.extraScaled||{},stats=(key,label,a,h,note='')=>{a=number(a);h=number(h);if(a||h)rows.push({key,label,value:pair(a,h),note});};
  const definitions=[...(data.cards||[]),...(data.generatedMinions||[])],byRule=new Map(definitions.map(c=>[c.ruleId,c]));
  const magnets=Math.max(number(u.magneticCount),(u.attachments||[]).length),groups=new Map();
  for(const part of u.attachments||[]){const name=part.name||byRule.get(part.ruleId)?.name||'Механизм',key=name+':'+!!part.golden;const group=groups.get(key)||{name,golden:!!part.golden,count:0};group.count++;groups.set(key,group);}
  if(magnets)rows.push({key:'magnetic',label:'Магнитные присоединения',value:String(magnets),note:'Включая спутники и вложенные механизмы'});
  const count=gemCount(u);
  if(u.gemAttack||u.gemHealth||count>0)rows.push({key:'gems',label:'Кровавые самоцветы',value:pair(number(u.gemAttack),number(u.gemHealth)),note:count===null?'Суммарное усиление':('Применений: '+count)});
  stats('undead','Усиление атаки нежити',s.undeadA,0,'Бонус до конца матча');
  stats('tuner','Улучшения спутников',s.tunerA,number(s.tunerH)+number(e.blueTunerH));
  stats('knight','Погибшие вечные рыцари',s.knight_a,s.knight_h,'Погибло: '+number(s.knight));
  stats('deathrattles','Сработавшие предсмертные хрипы',s.death_a,s.death_h,'Срабатываний: '+number(s.death));
  stats('spells','Применённые заклинания таверны',s.spell_a,s.spell_h,'Заклинаний: '+number(s.spell));
  stats('beetles','Усиление жуков',s.beetleA,s.beetleH);
  stats('golden','Разыгранные золотые существа',e.goldA,e.goldH);
  stats('gnoll','Гибель существ в этом бою',e.gnollA,e.gnollH);
  stats('paradox','Усиление от боевых кличей',u.abPassiveA,u.abPassiveH);
  stats('temporary','Чародейство до следующего хода',u.spellTemp?.a,u.spellTemp?.h);
  stats('buddyTemporary','Временное усиление компаньона',u.seasonState?.tempA,u.seasonState?.tempH,'До следующего хода');
  if(u.shieldHits>0&&u.keywords?.includes('shield'))rows.push({key:'shieldHits',label:'Попаданий до разрушения щита',value:String(u.shieldHits),note:''});
  if(u.extraMagnetic>0)rows.push({key:'extraMagnetic',label:'Дополнительных копий следующего магнита',value:String(u.extraMagnetic),note:''});
  const keywords=(u.keywords||[]).filter(k=>data.keywords?.[k]).map(k=>({key:k,label:data.keywords[k]}));
  const gifts=(u.darkGifts||[]).map(g=>{const id=typeof g==='object'?g.id:g;return g.name||data.heroContent?.darkGifts?.find?.(x=>x.id===id)?.name||'Тёмный дар';});
  return {rows,attachments:[...groups.values()],keywords,gifts,attack:number(u.attack),health:number(u.health),maxHealth:Number.isFinite(u.maxHealth)?u.maxHealth:null,combat:!!u.inCombat};
 }
 const api={describe,gemCount,addGems,mergeGems,moveGems,attachment,pair};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.TAVERN_MINION_INFO=api;
})(typeof globalThis!=='undefined'?globalThis:this);
