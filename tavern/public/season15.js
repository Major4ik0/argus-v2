(function (root) {
  'use strict';

  const removedMinions = new Set([
    "catalog_134494", "catalog_115585", "catalog_120754", "catalog_132883", "catalog_133041",
    "catalog_132804", "catalog_132630", "catalog_116190", "catalog_115577", "catalog_126637",
    "catalog_133705", "catalog_132634", "catalog_132322", "catalog_132764", "catalog_133283",
    "catalog_72060", "catalog_129269", "catalog_64042", "catalog_133453", "catalog_132306",
    "catalog_113158", "catalog_130294", "catalog_132762", "catalog_122586", "catalog_116195",
    "catalog_126824", "catalog_110664", "catalog_132921", "catalog_133083", "catalog_132989",
    "catalog_115581", "catalog_116434", "catalog_132632", "catalog_119986", "undead_shade",
    "undead_knight", "undead_banshee", "undead_dragon", "undead_lich", "murloc_leviathan",
    "murloc_elder", "demon_portal", "demon_siphon", "mech_sentry", "mech_tank",
    "mech_repair", "mech_bomb", "mech_reset", "mech_walker", "mech_laser",
    "mech_colossus", "mech_core", "elemental_flame", "elemental_earth", "elemental_primal",
    "beast_cub", "beast_wolf", "beast_spider", "beast_bear", "beast_stag",
    "beast_boar", "beast_raptor", "beast_mammoth", "beast_hydra", "pirate_sailor",
    "pirate_gunner", "pirate_captain", "dragon_whelp", "dragon_egg", "dragon_bronze",
    "dragon_herald", "dragon_scholar", "dragon_ancient", "dragon_phoenix", "quilboar_gem",
    "quilboar_elder", "quilboar_champion", "quilboar_prophet", "quilboar_behemoth", "neutral_132915",
    "neutral_132917", "neutral_121640", "neutral_130884", "neutral_60629", "neutral_133438",
    "aberration_131700", "aberration_133096", "aberration_131714", "aberration_133102", "aberration_133100",
    "aberration_131702", "aberration_132331", "aberration_134497", "aberration_132136", "aberration_131704",
    "aberration_131706", "aberration_134704", "aberration_134710", "aberration_134708", "aberration_134706",
    "aberration_134716"
  ]);
  const removedSpells = new Set([
    "spell_126676",
    "spell_132995", "spell_110412", "spell_132140", "spell_134496"
  ]);
  const removedTimewarps = new Set([
    "timewarp_127400", "timewarp_127968", "timewarp_127446", "timewarp_126511", "timewarp_127515",
    "timewarp_127719", "timewarp_126346", "timewarp_126523", "timewarp_126349", "timewarp_126563",
    "timewarp_127447", "timewarp_127706", "timewarp_129124", "timewarp_127794", "timewarp_128175",
    "timewarp_129105", "timewarp_127778", "timewarp_127133", "timewarp_127976", "timewarp_129098",
    "timewarp_127423", "timewarp_129083", "timewarp_126516"
  ]);

  const minionBalance = {
    catalog_96812: { tier: 2 },
    murloc_tidecaller: { tier: 2, attack: 3, health: 3 },
    murloc_chef: { health: 2 },
    aberration_133098: { keywords: ['taunt'] },
    aberration_131694: {
      text: 'При продаже даёт щупальце 1/1.',
      goldenText: 'При продаже даёт два щупальца 1/1.'
    },
    aberration_133104: {
      text: 'После гибели призывает щупальце 1/1 и даёт вашим существам +1 к атаке.',
      goldenText: 'После гибели призывает два щупальца 1/1 и даёт вашим существам +2 к атаке.'
    },
    aberration_tentacle: { attack: 1, health: 1, keywords: [], text: '', goldenText: '' }
  };

  const timewarpBalance = {
    timewarp_126276: { chronumCost: 1 },
    timewarp_126267: { chronumCost: 1 },
    timewarp_128177: { chronumCost: 1 },
    timewarp_126235: { attack: 6, health: 4 }
  };

  const invocations = [
    ['stone', 'Каменный обет', 2, 3, 'taunt', 'Провокацию'],
    ['ember', 'Дар углей', 3, 4, 'reborn', 'Возрождение'],
    ['gale', 'Вольный шквал', 4, 5, 'windfury', 'Неистовство ветра'],
    ['tide', 'Покров прилива', 5, 6, 'shield', 'Божественный щит']
  ];

  function apply({ cards, spells, timewarps, generatedMinions, heroes }) {
    const mukla = heroes.find(hero => hero.id === 'king-mukla');
    mukla.text = 'В начале хода вы получаете два банана из меню, остальные игроки получают по одному.';
    mukla.officialText = mukla.text;
    cards.push(
      {
        id: 'amber_basalt_guard', name: 'Базальтовый страж',
        tribe: 'demon', kind: 'minion', tier: 2, attack: 2, health: 5,
        effect: '', icon: '◆', keywords: ['resilient'],
        text: 'Стойкость: прямые атаки наносят этому существу половину урона с округлением вверх.'
      },
      {
        id: 'amber_wind_apprentice', name: 'Ученик ветра',
        tribe: 'elemental', kind: 'minion', tier: 3, attack: 3, health: 5,
        effect: '', icon: '✧', keywords: [], invocationMission: 2,
        text: 'Задание: разыграйте два стихийных заклинания, пока это существо на поле. Награда — «Вольный шквал».',
        goldenText: 'Задание: разыграйте два стихийных заклинания, пока это существо на поле. Награда — два «Вольных шквала».'
      }
    );
    for (const card of [...cards, ...generatedMinions]) {
      if (removedMinions.has(card.id)) card.season15Rotated = true;
      if (minionBalance[card.id]) Object.assign(card, minionBalance[card.id]);
      if (timewarpBalance[card.id]) Object.assign(card, timewarpBalance[card.id]);
    }
    for (const spell of spells) {
      if (removedSpells.has(spell.id)) spell.shopEligible = false;
    }
    for (const card of timewarps) {
      if (removedTimewarps.has(card.id)) card.season15Rotated = true;
      if (timewarpBalance[card.id]) Object.assign(card, timewarpBalance[card.id]);
    }
    for (const [id, name, tier, stats, invocationKeyword, keywordName] of invocations) {
      spells.push({
        id: 'invocation_' + id,
        name, tier, cost: 1, kind: 'spell', subtype: 'tavern', copies: 0,
        attack: 0, health: 0, keywords: [], icon: '✧',
        requiresTribe: 'elemental', target: 'board',
        spellEffect: 'elementalInvocation', a: stats, h: stats, invocationKeyword,
        text: 'Выбранное существо получает +' + stats + '/+' + stats +
          '. Если это элементаль, он также получает «' + keywordName + '» до следующего хода.'
      });
    }
  }

  if (typeof module !== 'undefined') module.exports = { apply };
  else root.TAVERN_SEASON15 = { apply };
})(globalThis);
