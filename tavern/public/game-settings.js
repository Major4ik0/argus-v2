(function (root) {
  const rules = Object.freeze({
    seconds: 75, heroHealth: null, heroArmor: null, startingGold: 3,
    maxGold: 10, goldPerRound: 1, buyCost: 3, rollCost: 1,
  });
  const catalogFields = {
    cards: ['name', 'attack', 'health', 'tier', 'tribe', 'keywords', 'editorText', 'editorAbility', 'season15Rotated', 'activationCost', 'params', 'normalParams', 'goldParams'],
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
        for (const field of catalogFields[group]) {
          if (Object.hasOwn(change, field)) entry[field] = change[field];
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
  const settings = {rules, apply, catalogFields, abilityTriggers, abilityActions, abilityText};
  if (typeof module !== 'undefined') module.exports = settings;
  else root.TAVERN_GAME_SETTINGS = settings;
})(globalThis);
