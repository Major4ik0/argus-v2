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
  neutralCards.push(...cards.filter(card=>card.seasonCard&&card.tribe==='neutral'));
  const heroContent=typeof module!=='undefined'?require('./hero-content'):root.HERO_CONTENT;generatedMinions.push(...heroContent.minions);spells.push(...heroContent.spells);
  keywords.resilient='Стойкость';
  keywords.stealth='Маскировка';keywords.poisonous='Ядовитость';
  const matchLibrary=typeof module!=='undefined'?require('./match-library'):root.MATCH_LIBRARY;
  const spellCards=typeof module!=='undefined'?require('./spell-cards'):root.TAVERN_SPELL_CARDS;spellCards.enrich(spells);
  const illustratedCreatures = [
    'amber_lantern_keeper', 'amber_dock_patron', 'amber_shore_gunner',
    'amber_forge_sentinel', 'amber_ossuary_guard', 'amber_pit_veteran',
    'amber_rune_tender', 'amber_tide_runner', 'amber_fire_courier',
    'amber_grave_marshal', 'amber_bonfire_wolf', 'amber_crossroads_hound',
    'amber_amber_drake', 'amber_mirror_hatchling', 'amber_thunder_caller',
    'amber_vault_shade', 'amber_watcher_in_mist', 'amber_skull_drummer',
    'amber_salt_lecturer', 'amber_reef_chemist', 'amber_banner_carrier',
    'amber_cathedral_shield', 'amber_arc_furnace', 'amber_bench_assembler',
    'amber_crystal_bear', 'amber_warehouse_guard', 'amber_burning_dune',
    'amber_forest_oracle', 'amber_grim_flint', 'amber_rift_harvester',
    'amber_festival_organist', 'amber_basalt_guard', 'amber_wind_apprentice',
    'aberration_tentacle', 'aberration_golem', 'amber_time_lantern',
    'amber_time_sundial', 'amber_time_quartz', 'amber_time_wolf',
    'amber_time_drake', 'amber_time_forge', 'amber_rift_keeper',
  ];
  const creatureArt = Object.fromEntries(illustratedCreatures.map(id=>[id,'assets/amber-creatures/'+id+'.jpg']));
  const artwork=typeof module!=='undefined'?require('./art-refresh'):root.AMBER_ARTWORK;
  const suppliedArt=typeof module!=='undefined'?require('./supplied-artwork'):root.TAVERN_SUPPLIED_ARTWORK;
  const goldenCreatureArt={...suppliedArt.golden};
  for(const card of [...cards,...generatedMinions]){
    const portrait=suppliedArt.normal[card.id]||artwork[card.id];
    if(portrait)creatureArt[card.id]=portrait;
  }
  for(const hero of heroes){
    const portrait=suppliedArt.normal[hero.id]||artwork[hero.id];
    if(portrait){
      hero.image=portrait;
      hero.cardImage=hero.image;
    }
  }
  const spellArt=Object.fromEntries(spells.filter(spell=>suppliedArt.normal[spell.id]||artwork[spell.id]).map(spell=>[spell.id,suppliedArt.normal[spell.id]||artwork[spell.id]]));
  for(const timewarp of season.timewarps){
    if(suppliedArt.normal[timewarp.id])creatureArt[timewarp.id]=suppliedArt.normal[timewarp.id];
  }
  const deityArt=Object.fromEntries(generatedMinions.filter(card=>card.deity&&creatureArt[card.id]).map(card=>[card.ruleId,creatureArt[card.id]]));
  const server = typeof module !== 'undefined';
  const settings = server ? require('./game-settings') : root.TAVERN_GAME_SETTINGS;
  const data = { creatureArt, goldenCreatureArt, spellArt, deityArt, version: '0.32.0', heroContent, aberrations, season, tribes, neutral, neutralCards, heroes, cards, spells, keywords, generatedMinions, matchLibrary, rules: {...settings.rules} };
  if (server) module.exports = data;
  else {
    settings.apply(data, root.TAVERN_GAME_OVERRIDES);
    root.GAME_DATA = data;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
