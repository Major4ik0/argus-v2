(function (root) {
  const rules = Object.freeze({
    seconds: 75, heroHealth: null, heroArmor: null, startingGold: 3,
    maxGold: 10, goldPerRound: 1, buyCost: 3, rollCost: 1,
  });
  const catalogFields = {
    cards: ['name', 'attack', 'health', 'tier', 'tribe', 'keywords', 'editorText', 'editorGoldenText', 'editorAbility', 'season15Rotated', 'activationCost', 'params', 'normalParams', 'goldParams'],
    heroes: ['name', 'health', 'armor', 'cost'],
    spells: ['name', 'cost', 'editorText', 'a', 'h', 'amount', 'params', 'normalParams', 'goldParams'],
  };
  const abilityTriggers = ['play', 'end', 'death'];
  const abilityActions = ['self', 'army', 'gold'];
  function apply(data, config = {}) {
    for (const hero of data.heroes) {
      hero.health = config.rules?.heroHealth ?? hero.health;
      hero.armor = config.rules?.heroArmor ?? hero.armor;
    }
    const groups = {cards: [...data.cards, ...data.generatedMinions], heroes: data.heroes, spells: data.spells};
    for (const [group, entries] of Object.entries(groups)) {
      for (const entry of entries) {
        const change = config[group]?.[entry.id];
        if (!change) continue;
        const baseEffect = group === 'cards' ? effectDefinition(entry) : null;
        for (const field of catalogFields[group]) {
          if (Object.hasOwn(change, field)) entry[field] = change[field];
        }
        if (baseEffect && ['params', 'normalParams', 'goldParams', 'activationCost'].some(key => Object.hasOwn(change, key))) {
          entry.editorGeneratedText = effectDescription(baseEffect, entry, false);
          entry.editorGeneratedGoldenText = effectDescription(baseEffect, entry, true);
        }
        if (group === 'spells' && change.name) entry.editorName = change.name;
        if (group === 'cards' && change.tribe) {
          entry.tribes = [change.tribe];
          if (['neutral', 'all'].includes(change.tribe)) entry.tribes = [];
        }
        if (!change.art) continue;
        if (group === 'cards') {
          data.creatureArt[entry.id] = change.art;
          data.goldenCreatureArt[entry.id] = change.art;
          if (entry.deity) data.deityArt[entry.ruleId] = change.art;
        }
        if (group === 'heroes') entry.image = entry.cardImage = change.art;
        if (group === 'spells') data.spellArt[entry.id] = change.art;
      }
    }
    Object.assign(data.rules, rules, config.rules);
  }
  function abilityText(ability, golden = false) {
    if (!ability) return '';
    const trigger = {play: 'Боевой клич', end: 'В конце хода', death: 'Предсмертный хрип'}[ability.trigger];
    const n = golden ? 2 : 1;
    if (ability.action === 'gold') {
      return trigger + ': получите ' + ability.amount * n + ' золота' + (ability.trigger === 'end' ? ' в следующем раунде.' : '.');
    }
    return trigger + ': ' + (ability.action === 'self' ? 'получает ' : 'ваши существа получают ') +
      '+' + ability.attack * n + '/+' + ability.health * n + '.';
  }
  function conciseRules(u){const short={95261:'Везде: +4/+2 за каждого вашего Вечного рыцаря, погибшего в этом матче.',130798:'Божественный щит. Везде: +4/+2 за каждый ваш сработавший предсмертный хрип.',122277:'Раз за ход: купив заклинание таверны, получите мурлока 1/1 с этим заклинанием в боевом кличе.',108922:'Начало боя: на свободное место призывает мурлока с наибольшей атакой из вашей руки.',98509:'В руке: после розыгрыша мурлока получает +6/+6.',133026:'Заклинание на мурлока: другим вашим мурлокам в руке и на поле +3/+3.',115610:'Месть (4): получите нежить. Хрип: призовите полученную нежить из руки до конца боя.',132929:'Выберите: по 3 самоцвета всей армии или Кровавый обстрел 3 раза.'};return short[u.ruleId]||u.text;}
  function minionText(u){
    if(u.creationParts?.length)return u.creationParts.map(part=>minionText({...part,golden:u.golden,creationParts:undefined})).join(' ');
    const override=u.golden?u.editorGoldenText:u.editorText;
    if(override!=null)return override;
    if(u.ruleId===134706)return u.keywords?.includes('shield')?'Божественный щит. Осталось попаданий до разрушения: '+(u.shieldHits??(u.golden?4:3))+'.':'Божественный щит разрушен.';
    if(u.ruleText)return u.ruleText;
    const generated=u.golden?u.editorGeneratedGoldenText:u.editorGeneratedText;
    if(generated!=null)return generated;
    if(u.golden&&u.goldenText)return u.goldenText;
    if(u.golden&&u.goldParams){
      const base = {text:u.text, goldenText:u.text, params:u.params, normalParams:u.normalParams, goldParams:u.normalParams};
      const description = effectDescription(base, u, true);
      if(description!==u.text)return description;
      const labels={count:'Количество',repeat:'Повторы',repeats:'Повторы',amount:'Величина эффекта',attack:'Атака',health:'Здоровье',a:'Атака',h:'Здоровье',gold:'Золото',multiplier:'Множитель'};
      const changes=Object.entries(u.goldParams).filter(([key,value])=>labels[key]&&Number.isInteger(value)&&value!==(u.normalParams?.[key]??1));
      if(changes.length)return [description,changes.map(([key,value])=>labels[key]+': '+value).join(' · ') + '.'].filter(Boolean).join(' ');
    }
    if(u.official){if(!u.golden)return conciseRules(u);const cases={59670:'Когда вы разыгрываете демона, наносит 1 урон вашему герою и получает +4/+4.',72062:'Удваивает и навсегда сохраняет свойства и усиления, полученные в бою.',119996:u.text,129749:u.text,110101:'Божественный щит. Предсмертный хрип: призывает микробота 2/2.',95263:'Перерождение. Предсмертный хрип: призывает золотого вечного рыцаря.',93321:'Боевой клич: выбранный демон поглощает существо таверны и получает его удвоенные характеристики.',132893:'Заклинание на механизм: дважды примагничивает к нему спутник 4/4.',99199:'Четыре обновления на каждом ходу расходуют здоровье вместо золота.'};const text=cases[u.ruleId]||conciseRules(u).replace(/\d+/g,n=>String(Number(n)*2));return u.activationCost!==null&&u.activationCost!==undefined?text.replace(/Активация \(\d+\)/,'Активация ('+u.activationCost+')'):text;}
    if(!u.golden)return u.text;
    const spawn={spawn1:[2,1,1],spawn2:[4,1,1],spawnBig:[2,6,6],spawnDemon:[4,3,3],spawnMech:[4,4,4]}[u.effect];
    if(spawn)return 'Предсмертный хрип: призовите '+spawn[0]+' существ '+spawn[1]+'/'+spawn[2]+'.';
    if(u.effect==='consume')return 'Боевой клич: поглотите 2 существа таверны и получите их характеристики.';
    if(u.effect==='consumeAll')return 'Боевой клич: поглотите 4 существа таверны и получите их характеристики.';
    if(u.effect==='endConsume')return 'В конце хода дважды поглотите существо таверны и дайте его характеристики случайному вашему демону.';
    if(u.effect==='discover'||!u.effect)return u.text;
    return u.text.replace(/\d+/g,n=>String(Number(n)*2));
  }
  function effectDefinition(card) {
    return {
      text: minionText({...card, golden: false}),
      goldenText: minionText({...card, golden: true}),
      params: card.params, normalParams: card.normalParams, goldParams: card.goldParams,
      activationCost: card.activationCost,
    };
  }

  function effectParameters(card, golden) {
    const params = {};
    for (const [key, value] of Object.entries(card.params || {})) {
      if (!key.startsWith('gold')) params[key] = value;
    }
    if (golden) {
      for (const [key, value] of Object.entries(card.params || {})) {
        if (key.startsWith('gold') && key.length > 4) params[key[4].toLowerCase()+key.slice(5)] = value;
      }
    }
    return {...params, ...(golden ? card.goldParams || card.normalParams : card.normalParams)};
  }

  function effectDescription(base, card, golden) {
    const override = golden ? card.editorGoldenText : card.editorText;
    if (override != null) return override;
    let text = (golden ? base.goldenText : base.text) || '';
    const before = effectParameters(base, golden);
    const after = effectParameters(card, golden);
    const substitutions = new Map();
    for (const [key, old] of Object.entries(before)) {
      if (!Number.isInteger(old) || old > 99 || !Number.isInteger(after[key])) continue;
      const options = substitutions.get(old) || new Set();
      options.add(after[key]);
      substitutions.set(old, options);
    }
    const attack = ['a','attack','spellAttack'].find(key => Number.isInteger(before[key]) && Number.isInteger(after[key]));
    const health = ['h','health','spellHealth'].find(key => Number.isInteger(before[key]) && Number.isInteger(after[key]));
    text = text.replace(/(\+?)(\d+)\/(\+?)(\d+)|\d+/g, (match, aSign, a, hSign, h) => {
      if (a !== undefined) {
        if (attack && health && Number(a) === before[attack] && Number(h) === before[health]) {
          return aSign+after[attack]+'/'+hSign+after[health];
        }
        return match;
      }
      const options = substitutions.get(Number(match));
      return options?.size === 1 ? String([...options][0]) : match;
    });
    if (Number.isInteger(card.activationCost)) text = text.replace(/Активация \(\d+\)/, 'Активация ('+card.activationCost+')');
    return text;
  }

  const settings = {rules, apply, catalogFields, abilityTriggers, abilityActions, abilityText, minionText, effectDefinition, effectDescription};
  if (typeof module !== 'undefined') module.exports = settings;
  else root.TAVERN_GAME_SETTINGS = settings;
})(globalThis);
