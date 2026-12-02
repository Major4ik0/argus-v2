'use strict';
const library=require('./public/season-library'),copy=structuredClone;
exports.create=H=>{
 function eligible(r,p,c){return c.stage&&!c.season15Rotated&&(c.tribes||[]).every(t=>r.activeTribes.includes(t)||t==='all')&&(!c.powerHero||H.powers().slots(p).length<2&&!H.powers().slots(p).some(s=>s.heroId===c.powerHero));}
 function options(r,p,stage){
  const all=library.timewarps.filter(c=>c.stage===stage&&eligible(r,p,c)&&!(c.ruleId===128015&&!p.previousWarband?.length));
  const power=stage==='lesser'&&H.powers().slots(p).length<2?H.pick(r,all.filter(c=>c.powerHero)):null;
  const groups={mc:[],me:[],sc:[],se:[]};
  for(const c of all){if(c.powerHero&&c!==power)continue;groups[(c.kind==='spell'?'s':'m')+(c.chronumCost===1?'c':'e')].push(c);}
  const configs=H.shuffle(r,[1,2,3]).filter(x=>groups.mc.length>=x&&groups.me.length>=3-x&&groups.sc.length>=3-x&&groups.se.length>=x-1&&(!power||(power.chronumCost===1?3-x>0:x-1>0)));
  if(!configs.length)H.fail('Не удалось собрать предложения хрономалии.');
  const x=configs[0],counts={mc:x,me:3-x,sc:3-x,se:x-1},result=[];
  for(const [key,n] of Object.entries(counts)){
   const chosen=H.shuffle(r,groups[key]).slice(0,n);if(power&&n>0&&key==='s'+(power.chronumCost===1?'c':'e')&&!chosen.includes(power))chosen[0]=power;result.push(...chosen);
  }
  return result.sort((a,b)=>a.chronumCost-b.chronumCost).map(c=>({...copy(c),uid:'tw'+(++r.seq),bought:false}));
 }
 function open(r,p,stage,source='mode'){
  p.timewarpVisits||=[];const visit=source+':'+stage+':'+r.round;if(p.timewarpVisits.includes(visit))return;
  if(p.timewarp?.active){(p.timewarpQueue||=[]).push({stage,source});return;}
  p.timewarpVisits.push(visit);p.timewarp={active:true,stage,source,round:r.round,chronum:2,offers:options(r,p,stage)};
 }
 function close(r,p){if(!p.timewarp?.active)return;p.timewarp.active=false;p.timewarp.chronum=0;if(p.timewarpQueue?.length){const next=p.timewarpQueue.shift();open(r,p,next.stage,next.source);}}
 function buy(r,p,uid){
  const shop=p.timewarp,u=shop?.active&&shop.offers.find(c=>c.uid===uid&&!c.bought);if(!u)H.fail('Эта карта хрономалии недоступна.');
  if(shop.chronum<u.chronumCost)H.fail('Недостаточно хронума.');
  if(u.powerHero&&(H.powers().slots(p).length>=2||H.powers().slots(p).some(s=>s.heroId===u.powerHero)))H.fail('Эта вторая способность уже недоступна.');
  if(!u.castWhenBought&&p.hand.length>=10)H.fail('В руке максимум 10 карт.');
  shop.chronum-=u.chronumCost;u.bought=true;
  if(u.powerHero)H.powers().add(r,p,u.powerHero);
  else if(u.castWhenBought)H.season().cast(r,p,u,null,{});
  else {const card=u.kind==='spell'?H.spell(r,u.id):H.unit(r,u.id);card.copies=0;card.poolCopies={};if(shop.source==='amber-oracle'){card.unlockSpent=36;card.lockedUntil=Number.MAX_SAFE_INTEGER;}H.give(r,p,card);}
  H.mergeTriples(r,p);
 }
 function onRound(r,p){if(r.features.timewarp&&[6,9].includes(r.round))open(r,p,r.round===6?'lesser':'greater');}
 function auto(r,p){let guard=0;while(p.timewarp?.active&&guard++<20){const affordable=p.timewarp.offers.filter(u=>!u.bought&&u.chronumCost<=p.timewarp.chronum&&(u.castWhenBought||p.hand.length<10));if(affordable.length){const u=affordable.find(c=>c.powerHero)||H.pick(r,affordable);buy(r,p,u.uid);}else close(r,p);}}
 return {open,close,buy,onRound,auto,options,eligible};
};
