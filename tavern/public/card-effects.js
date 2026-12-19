(function(root){
  'use strict';
  const icons={
    taunt:'<path d="M16 2 29 7v9c0 8-6 12-13 15C9 28 3 24 3 16V7Z" fill="#8299ac" stroke="#e8f4fc" stroke-width="2"/><path d="M16 6 25 10v6c0 5-4 9-9 12Z" fill="#c9dce9"/><path d="m9 14 7-5 7 5M16 10v13" fill="none" stroke="#344957" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
    shield:'<path d="M16 3 27 7v9c0 7-5 11-11 14C10 27 5 23 5 16V7Z" fill="#ffdc79" stroke="#fff7cc" stroke-width="2"/><path d="M16 7v18c4-3 7-6 7-10V10Z" fill="#fff9d5"/>',
    deathrattle:'<path d="m5 24 22 6M5 30l22-7" stroke="#efe8ce" stroke-width="3" stroke-linecap="round"/><path d="M9 21h14v-5c4-3 3-9 0-12-4-3-10-3-14 0-4 3-5 9 0 12Z" fill="#fff0d0" stroke="#6f6656" stroke-width="1.3"/><ellipse cx="12" cy="10" rx="2.4" ry="3" fill="#312a23"/><ellipse cx="20" cy="10" rx="2.4" ry="3" fill="#312a23"/><path d="m16 13-2 4h4ZM12 17v4m4-4v4m4-4v4" fill="#312a23" stroke="#312a23" stroke-width="1.2"/>',
    rally:'<path d="M4 20c10-1 14-8 16-14l8 6C25 21 17 28 5 26Z" fill="#efb851" stroke="#ffe7a0" stroke-width="1.6"/><path d="m19 5 10 7M5 19l1 8" stroke="#fff0bd" stroke-width="3" stroke-linecap="round"/><path d="M12 22c5-2 9-5 11-9" fill="none" stroke="#815124" stroke-width="2"/>',
    endTurn:'<path d="m19 2-13 17h9l-2 11 14-18h-9Z" fill="#ffe583" stroke="#fff8d4" stroke-width="1.4"/>',
    venom:'<path d="M16 2C13 9 5 14 5 21a11 11 0 0 0 22 0C27 14 19 9 16 2Z" fill="#99ee3b" stroke="#e0ffad" stroke-width="1.5"/><path d="M10 19c-2-4 3-8 4-10" fill="none" stroke="#efffd7" stroke-width="2" stroke-linecap="round"/><path d="M11 21c0-5 10-5 10 0v4h-3v3h-4v-3h-3Z" fill="#294711"/><circle cx="14" cy="21" r="1.3" fill="#e0ffad"/><circle cx="18" cy="21" r="1.3" fill="#e0ffad"/>',
    reborn:'<path d="M26 13a11 11 0 0 0-19-5M6 19a11 11 0 0 0 19 5" fill="none" stroke="#a5fff4" stroke-width="3.2" stroke-linecap="round"/><path d="m3 3 1 9 9-1M29 29l-1-9-9 1" fill="#6ed7ff" stroke="#d6fffd" stroke-width="1.2" stroke-linejoin="round"/><path d="m16 8 5 8-5 8-5-8Z" fill="#edccff" stroke="#f8edff" stroke-width="1.4"/>'
  };
  const labels={taunt:'Провокация',shield:'Божественный щит',deathrattle:'Предсмертный хрип',rally:'Боевой раж',endTurn:'Эффект конца хода',venom:'Токсичность',reborn:'Перерождение'};
  const descriptions={venom:'Токсичность: уничтожает первое существо, которому нанесёт урон в этом бою.',reborn:'Перерождение: после гибели возвращается с 1 здоровьем без перерождения.'};
  const svg=type=>'<svg viewBox="0 0 32 32" focusable="false" aria-hidden="true">'+icons[type]+'</svg>';
  function own(u){
    const text=u.text||'';
    return {
      deathrattle:/предсмертный\s+хрип\s*:/iu.test(text)||u.effect==='fish'||!!u.deathEffects?.length||!!u.deathrattle||u.editorAbility?.trigger==='death',
      rally:!!u.rally||/боевой\s+раж\s*:/iu.test(text),
      endTurn:!!u.endTurn||/в\s+конце\s+(?:вашего\s+)?хода(?=\s|[.,:!?]|$)/iu.test(text)||/^end(?:Attack|Self|Tribe|TribeBig|Consume|Coin)$/.test(u.effect||'')||u.editorAbility?.trigger==='end'
    };
  }
  function create(data){
    const catalog=new Map([...(data.cards||[]),...(data.generatedMinions||[])].map(u=>[u.ruleId,u]));
    function state(u){
      if(!u||u.kind==='spell')return {taunt:false,shield:false,deathrattle:false,rally:false,endTurn:false,venom:false,reborn:false};
      const effects=own(u);
      for(const attachment of u.attachments||[]){
        const card=catalog.get(attachment.ruleId);if(!card)continue;
        const gained=own(card);for(const key of ['deathrattle','rally','endTurn'])effects[key]||=gained[key];
      }
      return {taunt:!!u.keywords?.includes('taunt'),shield:!!u.keywords?.includes('shield'),venom:!!u.keywords?.some(k=>k==='venom'||k==='poisonous'),reborn:!!u.keywords?.includes('reborn'),...effects};
    }
    function render(u){
      const effects=state(u),badges=['deathrattle','rally','endTurn'].filter(key=>effects[key]);
      return (effects.taunt?'<span class="taunt-frame" aria-hidden="true"><svg viewBox="0 0 404 558" focusable="false"><path class="taunt-rim-shadow" d="M202 14 394 64v336c0 77-90 127-192 148C100 527 10 477 10 400V64Z"/><path class="taunt-rim" d="M202 14 394 64v336c0 77-90 127-192 148C100 527 10 477 10 400V64Z"/><path class="taunt-rim-shine" d="M22 168V74l180-47 180 47v94M72 487c35 22 81 39 130 49 49-10 95-27 130-49"/></svg></span><span class="taunt-status" data-effect="taunt" role="img" aria-label="Провокация активна" title="Провокация: противник сначала атакует существ с этим свойством.">'+svg('taunt')+'</span>':'')+
        (effects.shield?'<span class="divine-shield-aura" aria-hidden="true"></span><span class="shield-status" role="img" aria-label="Божественный щит активен" title="Божественный щит">'+svg('shield')+'</span>':'')+
        ['venom','reborn'].filter(key=>effects[key]).map(key=>'<span class="minion-keyword-status keyword-'+key+'" data-effect="'+key+'" role="img" aria-label="'+labels[key]+(key==='reborn'?' активно':' активна')+'" title="'+(key==='venom'&&u.keywords?.includes('poisonous')?'Ядовитость: уничтожает каждое существо, которому наносит урон.':descriptions[key])+'">'+svg(key)+'</span>').join('')+
        (badges.length?'<span class="minion-effect-badges">'+badges.map(key=>'<span class="effect-seal effect-'+key+'" data-effect="'+key+'" role="img" aria-label="'+labels[key]+'" title="'+labels[key]+'">'+svg(key)+'</span>').join('')+'</span>':'');
    }
    function legend(){return '<div class="effect-legend">'+Object.keys(labels).map(key=>'<span><i class="effect-key effect-'+key+'">'+svg(key)+'</i>'+labels[key]+'</span>').join('')+'</div>';}
    return {state,render,legend};
  }
  const api={create};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TAVERN_CARD_EFFECTS=api;
})(typeof globalThis!=='undefined'?globalThis:this);
