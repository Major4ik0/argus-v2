'use strict';
const copy=structuredClone;
exports.create=H=>{
 const {catalog,unit}=H;
  function clone(r,u,ordinary=false,preserve=true){
    if(!u)return null;
    if(u.kind==='spell')return {...copy(u),uid:'s'+(++r.seq)};
    const result=u.creationParts?H.creations().fresh(r,u,ordinary?false:u.golden):catalog[u.id]?unit(r,u.id,ordinary?false:u.golden):{...copy(u),uid:'u'+(++r.seq)};
    if(preserve){const uid=result.uid;Object.assign(result,copy(u),{uid});result.attack=u.attack;result.health=u.health>0?u.health:(u.maxHealth||catalog[u.id]?.health||1);delete result.inCombat;delete result.maxHealth;delete result.peakHealth;delete result.maxAttack;delete result.poetSavedA;delete result.poetSavedH;delete result.poetKeywords;}
    if(ordinary){result.golden=catalog[u.id]?.ruleId===119996;result.rewarded=result.golden;}
    else result.rewarded=Boolean(result.golden);
    result.copies=0;result.poolCopies={};delete result.tempAttack;delete result.tempReborn;delete result.lockedUntil;return result;
  }
 return require('./hero-power-system').create({H,raw:require('./official-powers').create(H,clone)});
};
