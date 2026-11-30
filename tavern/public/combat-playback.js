(function(root){
  'use strict';
  const ATTACK_MS=680,IMPACT_MS=250,HERO_MS=2600,HERO_IMPACT_MS=1100;
  const STYLES=['classic','arcane','inferno'];
  function timeline(frames,result=null){
    let total=0;const steps=frames.map((frame,index)=>{const duration=frame.attack?ATTACK_MS:index===frames.length-1?(result?600:1600):index===0?420:300;const step={start:total,duration};total+=duration;return step;});
    return {steps,heroStart:total,heroDuration:result?HERO_MS:0,duration:total+(result?HERO_MS:0)};
  }
  function indexAt(plan,elapsed){let index=0;while(index+1<plan.steps.length&&plan.steps[index+1].start<=elapsed)index++;return index;}
  function impacts(previous,frame){
    const before=new Map((previous?.teams||[]).flat().map(u=>[u.uid,u])),events=(frame.impacts||[]).map(event=>({...event})),explicit=new Set(events.map(e=>e.uid));
    for(const unit of frame.teams.flat()){
      const old=before.get(unit.uid);if(!old||explicit.has(unit.uid))continue;
      const damage=Math.max(0,old.health-unit.health),shield=old.keywords?.includes('shield')&&!unit.keywords?.includes('shield');
      if(damage||shield)events.push({uid:unit.uid,damage,shield});
    }
    return events;
  }
  function outcome(result){
    const from=result.winner,to=from<0?-1:1-from,hit=result.heroDamage?.[to];
    return {kind:from<0?'draw':from===result.side?'victory':'defeat',from,to,damage:hit?.amount||0,absorbed:hit?.absorbed||0,healthDamage:hit?.healthDamage||0,canStrike:from>=0&&!!hit&&hit.amount>0,ghost:!!result.ghost};
  }
  function strikeFrames(dx,dy,style='classic',hero=false){
    const hit=hero?HERO_IMPACT_MS/HERO_MS:IMPACT_MS/ATTACK_MS,curve=style==='arcane'?45:style==='inferno'?-28:0,length=Math.hypot(dx,dy)||1;
    const x=dx*.48-dy/length*curve,y=dy*.48+dx/length*curve;
    return [{transform:'translate(0,0) scale(1)',offset:0},{transform:`translate(${-dx*.045}px,${-dy*.045}px) scale(.94) rotate(-4deg)`,offset:hit*.4},{transform:`translate(${x}px,${y}px) scale(1.08) rotate(4deg)`,offset:hit*.72},{transform:`translate(${dx}px,${dy}px) scale(${hero?1.35:1.14}) rotate(0deg)`,offset:hit},{transform:`translate(${dx*.94}px,${dy*.94}px) scale(1.08)`,offset:hit+.09},{transform:'translate(0,0) scale(1)',offset:.9},{transform:'translate(0,0) scale(1)',offset:1}];
  }
  const api={ATTACK_MS,IMPACT_MS,HERO_MS,HERO_IMPACT_MS,STYLES,timeline,indexAt,impacts,outcome,strikeFrames};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.TAVERN_COMBAT_PLAYBACK=api;
})(typeof globalThis!=='undefined'?globalThis:this);
