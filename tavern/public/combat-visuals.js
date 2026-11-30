(function(root){
  'use strict';
  function create({paint,card,formatNumber,getStyle=()=> 'classic'}){
    let layer=null;const animations=[],timers=[];
    const P=()=>root.TAVERN_COMBAT_PLAYBACK,later=(fn,ms)=>timers.push(setTimeout(fn,Math.max(0,ms))),reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
    function clear(){timers.splice(0).forEach(clearTimeout);animations.splice(0).forEach(a=>a.cancel());layer?.remove();layer=null;document.querySelectorAll('.combat-source,.combat-target,.combat-damaged,.combat-taunt-target,.combat-taunt-hit,.hero-struck,.hero-charging').forEach(el=>el.classList.remove('combat-source','combat-target','combat-damaged','combat-taunt-target','combat-taunt-hit','hero-struck','hero-charging'));}
    function makeLayer(zone){layer=document.createElement('div');layer.className='combat-effects'+(reduced()?' reduced-effects':'');layer.setAttribute('aria-hidden','true');zone.append(layer);}
    function unitElement(uid){return [...document.querySelectorAll('.combat-zone [data-zone="combat"]')].find(el=>el.dataset.uid===uid);}
    function keepVisible(el){if(!el)return;const row=el.parentElement,r=el.getBoundingClientRect(),bounds=row.getBoundingClientRect();if(r.left<bounds.left)row.scrollLeft-=bounds.left-r.left+8;else if(r.right>bounds.right)row.scrollLeft+=r.right-bounds.right+8;}
    function point(el){const r=el.getBoundingClientRect(),base=layer.getBoundingClientRect();return {x:r.left-base.left+r.width/2,y:r.top-base.top+r.height*.38,width:r.width,height:r.height};}
    function animate(el,frames,duration,offset=0){if(!el.animate||reduced())return;const a=el.animate(frames,{duration,fill:'both',easing:'ease-out'});a.currentTime=Math.max(0,offset);animations.push(a);return a;}
    function ghost(el,className){
      const r=el.getBoundingClientRect(),base=layer.getBoundingClientRect(),copy=el.cloneNode(true);
      for(const attr of ['data-zone','data-uid','aria-label','id'])copy.removeAttribute(attr);copy.setAttribute('aria-hidden','true');copy.tabIndex=-1;copy.disabled=true;copy.classList.remove('combat-source','combat-target','combat-damaged','combat-taunt-target','combat-taunt-hit');copy.classList.add(className);
      Object.assign(copy.style,{position:'absolute',left:(r.left-base.left)+'px',top:(r.top-base.top)+'px',width:r.width+'px',minWidth:r.width+'px',maxWidth:'none',height:r.height+'px',margin:'0'});layer.append(copy);return copy;
    }
    function route(from,to,hero=false){
      const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length,bend=getStyle()==='arcane'?50:getStyle()==='inferno'?-32:20;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('combat-attack-route');if(hero)svg.classList.add('hero-attack-route');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',`M ${from.x} ${from.y} Q ${(from.x+to.x)/2-uy*bend} ${(from.y+to.y)/2+ux*bend} ${to.x} ${to.y}`);svg.append(path);
      const arrow=document.createElementNS(svg.namespaceURI,'path');arrow.setAttribute('d',`M ${to.x-ux*18-uy*8} ${to.y-uy*18+ux*8} L ${to.x} ${to.y} L ${to.x-ux*18+uy*8} ${to.y-uy*18-ux*8}`);svg.append(arrow);layer.append(svg);return svg;
    }
    function sparks(p,large=false){
      if(reduced())return;const count=large?16:getStyle()==='inferno'?9:6;
      for(let i=0;i<count;i++){const dot=document.createElement('i'),angle=i/count*Math.PI*2,distance=(large?75:30)+(i%3)*12;dot.className='combat-spark';Object.assign(dot.style,{left:p.x+'px',top:p.y+'px'});layer.append(dot);animate(dot,[{transform:'translate(-50%,-50%) scale(1.4)',opacity:1},{transform:`translate(${Math.cos(angle)*distance}px,${Math.sin(angle)*distance}px) scale(.1)`,opacity:0}],large?650:400);}
    }
    function impact(el,event,counter=false,hero=false){
      if(!el||(!event.damage&&!event.shield))return;el.classList.add('combat-damaged');const p=point(el),burst=document.createElement('span');burst.className='combat-impact-burst'+(event.shield?' shield-impact':'')+(hero?' hero-impact-burst':'');burst.style.left=p.x+'px';burst.style.top=p.y+'px';layer.append(burst);sparks(p,hero);
      const number=document.createElement('span');number.className='combat-damage-number'+(event.shield?' blocked':event.poison?' poisonous':'')+(hero?' hero-damage-number':'');number.textContent=event.shield?'Щит!':(event.poison?'☠ ':'')+'−'+formatNumber(event.damage);number.setAttribute('aria-hidden','true');number.style.left=(p.x+(counter?-1:1)*p.width*.25)+'px';number.style.top=(p.y+(counter?1:-1)*p.height*.12)+'px';layer.append(number);
    }
    function tauntImpact(el){
      if(!el)return;el.classList.add('combat-taunt-hit');if(reduced())return;
      const p=point(el),ring=document.createElement('span');ring.className='combat-taunt-impact';Object.assign(ring.style,{left:p.x+'px',top:p.y+'px',width:p.width*1.22+'px',height:p.height*.88+'px'});layer.append(ring);
    }
    function advance(previous,frame,skip=null){
      const old=new Map((previous?.teams||[]).flat().map(u=>[u.uid,u])),next=new Map(frame.teams.flat().map(u=>[u.uid,u])),fallen=new Map();
      for(const [uid] of old){const el=unitElement(uid);if(!next.has(uid)&&uid!==skip&&el){const dying=ghost(el,'combat-fallen');fallen.set(uid,dying);if(!reduced())animate(dying,[{transform:'scale(1)',opacity:.9},{transform:'translateY(-22px) rotate(8deg) scale(.75)',opacity:0}],280);else dying.style.opacity='0';}}
      paint(frame,previous);
      for(const [uid,u] of next){const el=unitElement(uid),before=old.get(uid);if(!el)continue;if(previous&&!before){el.classList.add('combat-summoned');animate(el,[{transform:'scale(.45)',opacity:.2},{transform:'scale(1.06)',opacity:1,offset:.7},{transform:'scale(1)',opacity:1}],280);}else if(before&&(u.attack>before.attack||u.health>before.health||u.keywords?.length>before.keywords?.length))el.classList.add('combat-empowered');}
      return fallen;
    }
    function play(previous,frame,{offset=0,duration=300}={}){
      clear();const zone=document.querySelector('.combat-zone');if(!zone)return;const attack=frame.attack,events=P().impacts(previous,frame);paint(previous||frame,previous);makeLayer(zone);
      const source=attack&&unitElement(attack.from),target=attack&&unitElement(attack.to),guarded=!!attack&&(previous?.teams||[]).flat().some(u=>u.uid===attack.to&&u.keywords?.includes('taunt'));
      if(guarded)target?.classList.add('combat-taunt-target');
      if(attack&&previous&&source&&target&&!reduced()){
        keepVisible(source);keepVisible(target);const start=point(source),end=point(target),flying=ghost(source,'combat-striker'),trail=route(start,end);source.classList.add('combat-source');target.classList.add('combat-target');animate(flying,P().strikeFrames(end.x-start.x,end.y-start.y,getStyle()),duration,offset);
        const contact=()=>{
          if(!layer?.isConnected)return;const fallen=advance(previous,frame,attack.from);unitElement(attack.from)?.classList.add('combat-source');unitElement(attack.to)?.classList.add('combat-target');const updated=frame.teams.flat().find(u=>u.uid===attack.from);
          if(updated){const template=document.createElement('div');template.innerHTML=card(updated,'',0);if(template.firstElementChild)flying.innerHTML=template.firstElementChild.innerHTML;}else flying.classList.add('striker-fallen');trail.classList.add('contact');
          const defender=unitElement(attack.to)||fallen.get(attack.to);if(guarded)defender?.classList.add('combat-taunt-target');
          if(offset<P().IMPACT_MS+160){if(guarded)tauntImpact(defender);events.forEach(event=>impact(event.uid===attack.from?flying:unitElement(event.uid)||fallen.get(event.uid),event,event.uid===attack.from));animate(zone,[{transform:'translate(0,0)'},{transform:'translate(2px,-2px)',offset:.25},{transform:'translate(-2px,1px)',offset:.6},{transform:'translate(0,0)'}],180);}
        };
        if(offset>=P().IMPACT_MS)contact();else later(contact,P().IMPACT_MS-offset);later(()=>{flying.remove();trail.remove();unitElement(attack.from)?.classList.remove('combat-source');unitElement(attack.to)?.classList.remove('combat-target');},duration-offset-8);
      }else{const fallen=advance(previous,frame);if(attack){unitElement(attack.from)?.classList.add('combat-target');unitElement(attack.to)?.classList.add('combat-target');if(guarded){const defender=unitElement(attack.to)||fallen.get(attack.to);defender?.classList.add('combat-taunt-target');if(offset<160)tauntImpact(defender);}}if(offset<160)events.forEach(event=>impact(unitElement(event.uid)||fallen.get(event.uid),event,event.uid===attack?.from));}
    }
    function finish(result,{offset=0,onImpact=()=>{}}={}){
      clear();const zone=document.querySelector('.combat-zone');if(!zone)return;makeLayer(zone);const outcome=P().outcome(result),source=document.querySelector('[data-combat-hero-side="'+outcome.from+'"] .combat-hero-portrait'),target=document.querySelector('[data-combat-hero-side="'+outcome.to+'"] .combat-hero-portrait');
      const banner=document.createElement('div');banner.className='combat-finale-result '+outcome.kind;const title=document.createElement('strong');title.textContent=outcome.kind==='draw'?'Ничья':outcome.kind==='victory'?'Победа!':'Поражение';banner.append(title);const detail=document.createElement('span');detail.textContent=outcome.canStrike?(outcome.kind==='victory'?'Сопернику':'Вашему герою')+' −'+outcome.damage+' · броня −'+outcome.absorbed+' · здоровье −'+outcome.healthDamage:outcome.ghost?'Бой с призраком завершён':'Герои не получают урон';banner.append(detail);const announce=()=>{if(layer?.isConnected)layer.append(banner);};
      if(!outcome.canStrike||offset>=P().HERO_MS||!source||!target){onImpact();announce();return;}
      let flying,trail;
      if(!reduced()&&offset<P().HERO_IMPACT_MS+550){const start=point(source),end=point(target);flying=ghost(source,'combat-hero-striker');const badge=document.createElement('b');badge.className='hero-strike-value';badge.textContent=outcome.damage;flying.append(badge);source.classList.add('hero-charging');trail=route(start,end,true);animate(flying,P().strikeFrames(end.x-start.x,end.y-start.y,getStyle(),true),P().HERO_MS,offset);}
      const hit=()=>{if(!layer?.isConnected)return;onImpact();announce();target.classList.add('hero-struck');trail?.classList.add('contact');if(offset<P().HERO_IMPACT_MS+300){impact(target,{damage:outcome.damage},false,true);animate(zone,[{transform:'translate(0,0)'},{transform:'translate(5px,-3px)',offset:.2},{transform:'translate(-4px,2px)',offset:.45},{transform:'translate(2px,0)',offset:.7},{transform:'translate(0,0)'}],350);}};
      if(offset>=P().HERO_IMPACT_MS)hit();else later(hit,P().HERO_IMPACT_MS-offset);later(()=>{flying?.remove();trail?.remove();source.classList.remove('hero-charging');},P().HERO_MS-offset-10);
    }
    return {play,finish,clear};
  }
  root.TAVERN_COMBAT_VISUALS={create};
})(typeof globalThis!=='undefined'?globalThis:this);
