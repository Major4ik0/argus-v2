(function (root) {
  const tribes = {
    beast: { name: 'Звери', icon: '🐾', color: '#9caf65', description: 'Стая, призыв и предсмертные хрипы' },
    demon: { name: 'Демоны', icon: '🔥', color: '#bc728e', description: 'Сила за здоровье и поглощение таверны' },
    dragon: { name: 'Драконы', icon: '🐉', color: '#d29655', description: 'Рост характеристик и огненные атаки' },
    mech: { name: 'Механизмы', icon: '⚙️', color: '#76b7c6', description: 'Божественные щиты и запасные детали' },
    murloc: { name: 'Мурлоки', icon: '🐟', color: '#63b7a0', description: 'Боевые кличи, усиление стаи и яд' },
    elemental: { name: 'Элементали', icon: '🌪️', color: '#83b3d5', description: 'Цепочки розыгрышей и постоянный рост' },
    pirate: { name: 'Пираты', icon: '🏴‍☠️', color: '#cc9d76', description: 'Экономика, покупки и атаки команды' },
    naga: { name: 'Наги', icon: '🔱', color: '#8d95c9', description: 'Усиления перед боем и защита' },
    quilboar: { name: 'Свинобразы', icon: '🐗', color: '#c78a83', description: 'Усиления стаи и крепкие провокаторы' },
    undead: { name: 'Нежить', icon: '💀', color: '#9bad9b', description: 'Возрождение, призыв и предсмертные хрипы' }
  };
  tribes.aberration={name:'Аберрации',icon:'🌀',color:'#ae84d5',description:'Сброс карт, жертвы и пробуждение Древних богов'};
  const aberrations=typeof module!=='undefined'?require('./aberration-library'):root.ABERRATION_LIBRARY;
  const heroes = typeof module !== 'undefined' ? require('./heroes') : root.HERO_LIBRARY;
  const spells=typeof module!=='undefined'?require('./spells'):root.SPELL_LIBRARY;
  spells.push(...aberrations.spells);
  const expansion=typeof module!=='undefined'?require('./catalog-expansion'):root.CATALOG_EXPANSION;
  const catalogSpells=typeof module!=='undefined'?require('./catalog-spells'):root.CATALOG_SPELLS;
  spells.push(...catalogSpells);
  const neutralBase=typeof module!=='undefined'?require('./neutral-minions'):root.NEUTRAL_MINIONS;
  const neutralCards=[...neutralBase,...expansion.filter(c=>c.tribe==='neutral')];
  for(const c of aberrations.cards)if(c.paradoxVariant)c.officialCatalogId=134401;
  const cards=[...expansion.filter(c=>c.tribe!=='neutral'),...(typeof module!=='undefined'?require('./minion-catalog'):root.MINION_LIBRARY),...neutralCards,...aberrations.cards];
  const neutral={name:'Нейтральные',icon:'✦',description:'Участвуют в каждом матче независимо от типов'};
  const keywords = { taunt: 'Провокация', shield: 'Божественный щит', reborn: 'Перерождение', windfury: 'Неистовство ветра', venom: 'Токсичность', cleave: 'Рассекающая атака',magnetic:'Магнетизм' };
  const generatedMinions=typeof module!=='undefined'?require('./special-cards'):root.GENERATED_MINIONS;
  generatedMinions.push(...aberrations.generated);
  const season=typeof module!=='undefined'?require('./season-library'):root.SEASON_LIBRARY;
  generatedMinions.push(...season.minions);spells.push(...season.spells);
  const season15=typeof module!=='undefined'?require('./season15'):root.TAVERN_SEASON15;
  season15.apply({cards,spells,timewarps:season.timewarps,generatedMinions,heroes});
  const heroContent=typeof module!=='undefined'?require('./hero-content'):root.HERO_CONTENT;generatedMinions.push(...heroContent.minions);spells.push(...heroContent.spells);
  keywords.resilient='?????????';
  keywords.stealth='Маскировка';keywords.poisonous='Ядовитость';
  const matchLibrary=typeof module!=='undefined'?require('./match-library'):root.MATCH_LIBRARY;
  const spellCards=typeof module!=='undefined'?require('./spell-cards'):root.TAVERN_SPELL_CARDS;spellCards.enrich(spells);
  const data = { version: '0.29.0', heroContent, aberrations, season, tribes, neutral, neutralCards, heroes, cards, spells, keywords, generatedMinions, matchLibrary };
  if (typeof module !== 'undefined') module.exports = data;
  else root.GAME_DATA = data;
})(typeof globalThis !== 'undefined' ? globalThis : this);
