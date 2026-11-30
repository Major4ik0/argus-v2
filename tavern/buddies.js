'use strict';
const library=require('./public/season-library');
exports.create=H=>{
 const eligible=id=>library.buddies[id]?.available===true;
 const state=p=>p.buddyState||(p.buddyState={purchases:0,discount:0});
 function cost(r,p){const b=library.buddies[p.hero],s=state(p);return b?.available&&s.purchases<2?Math.max(0,(s.purchases?11:9)+2*b.tier-s.discount):Infinity;}
 function get(r,heroId,golden=false){const b=library.buddies[heroId];if(!b?.available)return null;const u=H.unit(r,b.id,golden);u.copies=0;u.poolCopies={};u.rewarded=golden;return u;}
 function buy(r,p){
  if(!r.features.buddies)H.fail('Режим компаньонов выключен.');
  const b=library.buddies[p.hero],s=state(p),price=cost(r,p);
  if(!b?.available||s.purchases>=2)H.fail('Компаньон больше недоступен.');
  if(p.gold<price)H.fail('Недостаточно золота для компаньона.');
  const count=s.purchases?2:1;if(p.hand.length+count>10)H.fail('Освободите место в руке для компаньонов.');
  p.gold-=price;p.stats.spent+=price;for(let i=0;i<count;i++)H.give(r,p,get(r,p.hero));s.purchases++;s.discount=0;H.spent(r,p,price);
 }
 function afterCombat(r,p,wonOrTied){if(r.features.buddies&&state(p).purchases<2)state(p).discount+=wonOrTied?3:2;}
 function view(r,p){if(!r.features.buddies)return null;const b=library.buddies[p.hero];return b?.available?{...b,cost:Number.isFinite(cost(r,p))?cost(r,p):0,purchases:state(p).purchases,copies:state(p).purchases?2:1,card:library.minions.find(u=>u.id===b.id)}:{available:false};}
 function redraft(r){const kept=new Set(r.players.filter(p=>eligible(p.hero)).map(p=>p.hero));for(const p of r.players){if(!eligible(p.hero))p.hero=null;const options=H.shuffle(r,H.heroes.filter(h=>!h.duosOnly&&(!h.requiredAnyTribe?.length||h.requiredAnyTribe.some(t=>r.activeTribes.includes(t)))&&eligible(h.id)&&!kept.has(h.id))).slice(0,p.hero?3:4).map(h=>h.id);p.heroOffers=p.hero?[p.hero,...options]:options;options.forEach(id=>kept.add(id));}}
 return {eligible,cost,get,buy,afterCombat,view,redraft};
};
