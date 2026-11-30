'use strict';
// The creation is one untripplable card with two original component abilities.
// Pool provenance and the unpublished current server partition are documented
// in ГЕРОИ-И-ПРАВИЛА.md.
exports.create=H=>{
 const copy=structuredClone,C=require('./public/hero-content');
 function offers(r,p,stage,first){
  const removed=new Set(C.creations.confirmedRemoved);
  let pool=H.cards.filter(c=>H.hasTribe(c,'undead')&&c.tier<=p.tier&&!c.pendingRule&&!removed.has(c.name));
  if(first)pool=pool.filter(c=>c.id!==first.id);
  const options=H.shuffle(r,pool).slice(0,3).map(c=>{const u=H.unit(r,c.id);u.copies=0;u.poolCopies={};return u;});
  if(!options.length)throw Error('Нет доступных компонентов нежити.');
  (p.decisions||=[]).push({kind:'creation',stage,first:first?copy(first):null,title:stage===1?'Создание нежити: первый компонент':'Создание нежити: второй компонент',options});
 }
 function begin(r,p,slotKey){offers(r,p,1);p.decisions.at(-1).slotKey=slotKey;}
 function compose(r,parts,golden=false){
  const plain=parts.map(part=>H.unit(r,part.id)),u=plain[0],targeted=plain.find(p=>p.playTarget),activation=plain.findIndex(p=>p.activationCost!=null);
  u.name='Создание нежити';u.creationParts=copy(plain);u.creationBaseAttack=plain.reduce((n,p)=>n+p.attack,0);u.creationBaseHealth=plain.reduce((n,p)=>n+p.health,0);
  u.attack=u.creationBaseAttack*(golden?2:1);u.health=u.creationBaseHealth*(golden?2:1);u.golden=golden;u.rewarded=golden;
  u.tier=Math.max(...plain.map(p=>p.tier));u.cannotTriple=true;u.keywords=[...new Set(plain.flatMap(p=>p.keywords))];u.battlecry=plain.some(p=>p.battlecry);u.deathrattle=plain.some(p=>p.deathrattle);u.text=plain.map(p=>p.text).join(' ');
  if(targeted){u.playTarget=targeted.playTarget;u.playZone=targeted.playZone;}
  if(activation>=0){u.creationActivation=activation;u.activationCost=plain[activation].activationCost;}
  u.copies=0;u.poolCopies={};return u;
 }
 function fresh(r,u,golden=u.golden){return compose(r,u.creationParts,golden);}
 function choose(r,p,d,o){if(d.stage===1){offers(r,p,2,o);return;}H.give(r,p,compose(r,[d.first,o]));}
 function component(u,part,run){const keys=['ruleId','rule','effect','params','normalParams','goldParams','triggers','playTarget','playZone','playChoices','activationCost'],saved={};for(const k of keys){saved[k]=u[k];if(part[k]===undefined)delete u[k];else u[k]=copy(part[k]);}try{return run();}finally{for(const k of keys){if(saved[k]===undefined)delete u[k];else u[k]=saved[k];}}}
 function extra(u,run){for(const part of (u?.creationParts||[]).slice(1))component(u,part,run);}
 function activate(r,p,u,args,original){return u.creationParts&&u.creationActivation!=null?component(u,u.creationParts[u.creationActivation],()=>original(r,p,u,args)):original(r,p,u,args);}
 return {begin,choose,extra,compose,fresh,activate};
};
