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
    catalog_59955: {tier: 6, attack: 5, health: 5, params: {a: 5, h: 5, goldA: 10, goldH: 10},
      text: 'После гибели даёт вашим зверям +5/+5 до конца матча.', goldenText: 'После гибели даёт вашим зверям +10/+10 до конца матча.'},
    catalog_130711: {health: 8, params: {a: 2, goldA: 4, improveA: 2, goldImproveA: 4},
      text: 'Призванный зверь получает +2 к атаке. Каждый раз бонус растёт.',
      goldenText: 'Призванный зверь получает +4 к атаке. Каждый раз бонус растёт.'},
    catalog_132925: {attack: 8, health: 8, params: {a: 2, h: 2, attack: 2, health: 2, goldAttack: 4, goldHealth: 4},
      text: 'После раскопки другие ваши пираты получают +2/+2. Разыгранные золотые существа усиливают эффект.',
      goldenText: 'После раскопки другие ваши пираты получают +4/+4. Разыгранные золотые существа усиливают эффект.'},
    catalog_99228: {tier: 6, health: 8, params: {a: 2, h: 2, goldA: 4, goldH: 4}, endTurn: true,
      text: 'Урон вашему герою даёт вашим демонам +2/+2. Бонус растёт в конце хода.',
      goldenText: 'Урон вашему герою даёт вашим демонам +4/+4. Бонус растёт в конце хода.'},
    demon_fiend: {attack: 5, health: 8,
      text: 'Когда вы применяете к этому существу заклинание, таверна получает +1/+1 до конца матча.',
      goldenText: 'Когда вы применяете к этому существу заклинание, таверна получает +2/+2 до конца матча.'},
    demon_lord: {tier: 6, attack: 8, health: 7},
    mech_assembly: {tier: 4, attack: 4, battlecry: true,
      text: 'При розыгрыше и гибели выдаёт по одной «Починке».', goldenText: 'При розыгрыше и гибели выдаёт по две «Починки».'},
    pirate_raider: {tier: 3, attack: 2, health: 4,
      text: 'В конце хода соседи получают по +2 к атаке за каждое ваше золотое существо.',
      goldenText: 'В конце хода соседи получают по +4 к атаке за каждое ваше золотое существо.'},
    neutral_120223: {tier: 3, attack: 4, health: 5,
      playChoices: ['Заклинания дают дополнительно +2 к атаке', 'Заклинания дают дополнительно +2 к здоровью'],
      text: 'Выберите, будут ли заклинания таверны давать +2 к атаке или +2 к здоровью до конца матча.',
      goldenText: 'Выберите, будут ли заклинания таверны давать +4 к атаке или +4 к здоровью до конца матча.'},
    neutral_95286: {text: 'Боевой раж: лишает цель бонусных свойств.',
      goldenText: 'Боевой раж: лишает цель бонусных свойств.'},
    catalog_126959: {activationCost: 0,
      text: 'Активация (0): следующее купленное в этом ходу существо получает +20/+20, затем его характеристики удваиваются.',
      goldenText: 'Активация (0): следующее купленное в этом ходу существо получает +20/+20, затем его характеристики утраиваются.'},
    catalog_132987: {text: 'Задание: нанесите 35 урона этим существом. Награда — «Золотое прикосновение».'},
    dragon_storm: {text: 'Задание: доведите атаку этого существа до 6. Награда — постоянный божественный щит.'},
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
    timewarp_126235: { attack: 6, health: 4 },
    timewarp_127714: {normalParams: {health: 3}, goldParams: {health: 6},
      text: 'При гибели союзного зверя навсегда получает +2/+3.', goldenText: 'При гибели союзного зверя навсегда получает +4/+6.'},
    timewarp_126756: {normalParams: {spellAttack: 2, spellHealth: 2}, goldParams: {spellAttack: 4, spellHealth: 4},
      text: 'В таверне на одно заклинание больше. Заклинания таверны дают дополнительно +2/+2.',
      goldenText: 'В таверне на два заклинания больше. Заклинания таверны дают дополнительно +4/+4.'},
    timewarp_127539: {health: 6, normalParams: {health: 2}, goldParams: {health: 4},
      text: 'Отменяет урон герою и даёт вашим демонам +2 к здоровью.',
      goldenText: 'Отменяет урон герою и даёт вашим демонам +4 к здоровью.'},
    timewarp_127126: {health: 3, normalParams: {attack: 4, health: 3}, goldParams: {attack: 8, health: 6},
      text: 'За сработавший предсмертный хрип навсегда получает +4/+3.',
      goldenText: 'За сработавший предсмертный хрип навсегда получает +8/+6.'},
    timewarp_127430: {goldParams: {count: 2}, goldenText: 'Месть (5): два самоцвета и ещё +2/+2 к эффекту ваших самоцветов.'},
    timewarp_126754: {tribe: 'dragon', tribes: ['dragon']},
    timewarp_126560: {normalParams: {threshold: 7}, goldParams: {threshold: 7},
      text: 'За каждые 7 потраченных золотых таверна навсегда получает +3/+3.',
      goldenText: 'За каждые 7 потраченных золотых таверна навсегда получает +6/+6.'},
    timewarp_127877: {chronumCost: 1},
    timewarp_126514: {tribe: 'elemental', tribes: ['elemental'],
      normalParams: {attack: 5, health: 5}, goldParams: {attack: 10, health: 10},
      text: 'После розыгрыша элементаля таверна навсегда получает +5/+5.',
      goldenText: 'После розыгрыша элементаля таверна навсегда получает +10/+10.'},
    timewarp_129114: {condition: {anotherGolden: true},
      text: 'Рассекающая атака. Боевой раж: получает щит, если есть другое золотое существо.',
      goldenText: 'Рассекающая атака. Боевой раж: получает щит, если есть другое золотое существо.'},
    timewarp_127948: {activationCost: 1, triggers: [], condition: {},
      text: 'Активация (1): увеличивает запас золота на 1.', goldenText: 'Активация (1): увеличивает запас золота на 2.'},
    timewarp_127721: {activationCost: 0, activationTarget: 'board', triggers: [], rule: 'consumeFriendlyForGold',
      text: 'Активация (0): поглощает другое ваше существо, получает его характеристики и 3 золота.',
      goldenText: 'Активация (0): поглощает другое ваше существо, получает вдвое больше характеристик и 6 золота.'},
    timewarp_127245: {chronumCost: 2, rule: 'repairAdjacentMechs',
      text: 'В конце хода применяет «Починку» к соседним механизмам.',
      goldenText: 'В конце хода дважды применяет «Починку» к соседним механизмам.'},
    timewarp_127868: {activationCost: 0, requiresDiscard: true, triggers: [], rule: 'discardCardAndGemBoard', condition: {},
      text: 'Активация (0): сбросьте карту, чтобы применить по 4 кровавых самоцвета к вашим существам.',
      goldenText: 'Активация (0): сбросьте карту, чтобы применить по 8 кровавых самоцветов к вашим существам.'},
    timewarp_126583: {activationCost: 0, triggers: [],
      text: 'Активация (0): получите 5 кровавых самоцветов, которые считаются заклинаниями таверны.',
      goldenText: 'Активация (0): получите 10 кровавых самоцветов, которые считаются заклинаниями таверны.'},
    timewarp_127168: {tribe: 'all', tribes: ['all'], attack: 13, health: 13, triggers: ['endTurn'], rule: 'buffEachTypeForSpells',
      normalParams: {attack: 3, health: 3}, goldParams: {attack: 6, health: 6},
      text: 'В конце хода даёт одному вашему существу каждого типа +3/+3. Заклинания таверны, разыгранные в этот ход, усиливают эффект.',
      goldenText: 'В конце хода даёт одному вашему существу каждого типа +6/+6. Заклинания таверны, разыгранные в этот ход, усиливают эффект.'},
    timewarp_126565: {triggers: ['endTurn'], rule: 'castAzerite',
      text: 'В конце хода дважды разыгрывает «Азеритовое усиление».',
      goldenText: 'В конце хода четырежды разыгрывает «Азеритовое усиление».'},
    timewarp_127800: {normalParams: {attack: 1, health: 1, allFriendly: true}, goldParams: {attack: 2, health: 2, allFriendly: true},
      text: 'В конце хода ваши существа получают +1/+1. Карты до 3-го уровня усиливают эффект.',
      goldenText: 'В конце хода ваши существа получают +2/+2. Карты до 3-го уровня усиливают эффект.'}
  };

  const invocations = [
    ['stone', 'Каменный обет', 2, 3, 'taunt', 'Провокацию'],
    ['ember', 'Дар углей', 3, 4, 'reborn', 'Возрождение'],
    ['gale', 'Вольный шквал', 4, 5, 'windfury', 'Неистовство ветра'],
    ['tide', 'Покров прилива', 5, 6, 'shield', 'Божественный щит']
  ];

  const bonusKeywords = Object.freeze(['taunt', 'shield', 'reborn', 'windfury', 'venom', 'resilient']);
  const invocationIds = invocations.map(([id]) => 'invocation_' + id);

  function applyBalance(card, balance) {
    if (!balance) return;
    const {params, normalParams, goldParams, ...fields} = balance;
    Object.assign(card, fields);
    for (const [key, values] of Object.entries({params, normalParams, goldParams})) {
      if (values) card[key] = {...card[key], ...values};
    }
  }

  function seasonalMinion(id, name, tribe, tier, attack, health, text, rules) {
    const triggers = rules.triggers || [];
    return {
      id: 'amber_' + id, name, tribe, tribes: tribe==='neutral'?[]:[tribe], tier, attack, health, text, kind: 'minion',
      ruleId: 'amber_' + id, effect: 'season', seasonCard: true,
      keywords: [], icon: '✦',
      battlecry: triggers.includes('battlecry'), deathrattle: triggers.includes('deathrattle'),
      rally: triggers.includes('rally'), endTurn: triggers.includes('endTurn'),
      ...rules
    };
  }

  const minionAdditions = [
    ['lantern_keeper', 'Хранитель фонарей', 'neutral', 1, 2, 2,
      'Задание: выставьте семь существ. Награда — +1/+2 вашей армии.',
      {rule: 'buffBoardPermanently', mission: {event: 'playMinion', boardCount: 7}, normalParams: {attack: 1, health: 2}, goldParams: {attack: 2, health: 4}}],
    ['dock_patron', 'Завсегдатай дока', 'neutral', 2, 3, 5,
      'Задание: купите шесть карт. Награда — раскопка существа 4-го уровня.',
      {rule: 'discoverByTier', mission: {event: 'buyCard', threshold: 6}, normalParams: {tier: 4}, goldParams: {tier: 4, count: 2}}],
    ['shore_gunner', 'Канонир с отмели', 'pirate', 2, 2, 6,
      'Задание: завершите ход с атакой не меньше 8. Награда — увеличивает запас золота.',
      {rule: 'increaseMaxGold', mission: {event: 'endTurn', attack: 8}, normalParams: {amount: 1}, goldParams: {amount: 2}}],
    ['forge_sentinel', 'Дозорный литейной', 'mech', 3, 3, 2,
      'Щит. Задание: союзники теряют божественный щит четыре раза. Награда — случайный механизм с магнетизмом.',
      {keywords: ['shield'], rule: 'getMagneticMechs', mission: {event: 'friendlyShieldLost', threshold: 4},
        normalParams: {count: 1}, goldParams: {count: 2}}],
    ['ossuary_guard', 'Сторож костницы', 'undead', 3, 4, 6,
      'Задание: переживите 15 гибелей союзников. Награда — вашей нежити +8 к атаке до конца матча.',
      {rule: 'undeadAttackAura', mission: {event: 'friendlyDeath', threshold: 15},
        normalParams: {attack: 8}, goldParams: {attack: 16}}],
    ['pit_veteran', 'Ветеран ямы', 'demon', 3, 3, 7,
      'Провокация, Стойкость. Задание: выдержите четыре атаки. Награда — случайный золотой демон вашего уровня.',
      {keywords: ['taunt', 'resilient'], rule: 'getGoldenByTribe', mission: {event: 'friendlyAttacked', self: true, threshold: 4},
        normalParams: {tribe: 'demon', count: 1}, goldParams: {tribe: 'demon', count: 2}}],
    ['rune_tender', 'Хранительница терновых рун', 'quilboar', 3, 3, 4,
      'Задание: примените к этому существу шесть заклинаний. Награда — ваши кровавые самоцветы дают дополнительно +2/+2.',
      {rule: 'improveBloodGems', mission: {event: 'castTargetedSpell', self: true, threshold: 6},
        normalParams: {attack: 2, health: 2}, goldParams: {attack: 4, health: 4}}],
    ['tide_runner', 'Гонец прибоя', 'elemental', 3, 2, 4,
      'В конце хода выдаёт случайное воззвание стихии.',
      {rule: 'getElementalInvocation', triggers: ['endTurn']}],
    ['fire_courier', 'Курьер из Нагорья', 'elemental', 4, 5, 3,
      'При розыгрыше и гибели выдаёт случайное воззвание стихии.',
      {rule: 'getElementalInvocation', triggers: ['battlecry', 'deathrattle']}],
    ['grave_marshal', 'Смотритель курганов', 'undead', 2, 2, 4,
      'При розыгрыше выдаёт «Руны костяной стражи».',
      {rule: 'giveSeasonSpell', triggers: ['battlecry'], normalParams: {id: 'amber_guard_runes'}, goldParams: {id: 'amber_guard_runes', count: 2}}],
    ['bonfire_wolf', 'Волк у костра', 'beast', 3, 5, 4,
      'При розыгрыше выдаёт «Договор со стаей».',
      {rule: 'giveSeasonSpell', triggers: ['battlecry'], normalParams: {id: 'amber_wild_pact'}, goldParams: {id: 'amber_wild_pact', count: 2}}],
    ['crossroads_hound', 'Пёс с перекрёстка', 'beast', 4, 7, 5,
      'Боевой раж: выдаёт «Договор со стаей».',
      {rule: 'giveSeasonSpell', triggers: ['rally'], normalParams: {id: 'amber_wild_pact'}, goldParams: {id: 'amber_wild_pact', count: 2}}],
    ['amber_drake', 'Янтарный дракон', 'dragon', 4, 5, 5,
      'После гибели выдаёт «Долгий жар».',
      {rule: 'giveSeasonSpell', triggers: ['deathrattle'], normalParams: {id: 'amber_slow_ember'}, goldParams: {id: 'amber_slow_ember', count: 2}}],
    ['mirror_hatchling', 'Зеркальный дракончик', 'dragon', 6, 6, 6,
      'Активация (2): разыгрывает «Тлеющее наследие».',
      {rule: 'castSeasonSpell', activationCost: 2, normalParams: {id: 'amber_dragon_embers'}, goldParams: {id: 'amber_dragon_embers', count: 2}}],
    ['thunder_caller', 'Созывательница гроз', 'elemental', 5, 6, 4,
      'При продаже выдаёт «Совет четырёх стихий».',
      {rule: 'giveSeasonSpell', triggers: ['onSellSelf'], normalParams: {id: 'amber_elemental_council'}, goldParams: {id: 'amber_elemental_council', count: 2}}],
    ['vault_shade', 'Тень под хранилищем', 'aberration', 4, 4, 8,
      'Месть (3): ваше божество получает +6/+8.',
      {rule: 'improveDeity', triggers: ['avenge'], avenge: 3,
        normalParams: {threshold: 3, attack: 6, health: 8}, goldParams: {threshold: 3, attack: 12, health: 16}}],
    ['watcher_in_mist', 'Наблюдатель в тумане', 'aberration', 3, 2, 5,
      'Когда вы призываете аберрацию, ваше божество получает +1/+2.',
      {rule: 'improveDeity', triggers: ['summonedAberration'],
        normalParams: {attack: 1, health: 2}, goldParams: {attack: 2, health: 4}}],
    ['skull_drummer', 'Костяной барабанщик', 'undead', 5, 5, 7,
      'После гибели союзника с предсмертным хрипом ваша нежить получает +1 к атаке до конца матча.',
      {rule: 'undeadAttackAura', triggers: ['friendlyDeathrattleMinionDied'],
        normalParams: {attack: 1}, goldParams: {attack: 2}}],
    ['salt_lecturer', 'Лектор соляной бухты', 'murloc', 4, 5, 7,
      'Боевой клич: крайнее левое существо в руке получает +5/+5. Заклинания этого хода усиливают эффект.',
      {rule: 'buffHandForSpells', triggers: ['battlecry'], normalParams: {attack: 5, health: 5}, goldParams: {attack: 10, health: 10}}],
    ['reef_chemist', 'Химик Рифового дома', 'murloc', 5, 6, 7,
      'В конце хода разыгрывает копию крайнего левого заклинания таверны в руке.',
      {rule: 'castLeftmostTavernSpell', triggers: ['endTurn']}],
    ['banner_carrier', 'Знаменосец перевала', 'neutral', 2, 2, 5,
      'Задание: переживите бой. Награда — «Награда за триплет».',
      {rule: 'getTripleReward', mission: {event: 'survivedCombat', self: true}, normalParams: {count: 1}, goldParams: {count: 2}}],
    ['cathedral_shield', 'Щит караульни', 'mech', 5, 3, 11,
      'Провокация. При каждой атаке на него другой случайный союзник получает божественный щит.',
      {keywords: ['taunt'], rule: 'shieldAnotherWhenAttacked', triggers: ['friendlyAttacked']}],
    ['arc_furnace', 'Печь дугового разряда', 'mech', 6, 6, 7,
      'Когда союзник теряет божественный щит, ваши заклинания таверны дают дополнительно +1 к атаке до конца матча.',
      {rule: 'improveTavernSpells', triggers: ['friendlyShieldLost'], normalParams: {attack: 1, health: 0}, goldParams: {attack: 2, health: 0}}],
    ['bench_assembler', 'Сборщик с верстака', 'mech', 3, 2, 2,
      'Когда впервые освобождается место в бою, призывает механизм 2/2 со своими бонусными свойствами.',
      {rule: 'assembleWhenSpace', summonsWhenSpace: true}],
    ['crystal_bear', 'Медведь кристальной пещеры', 'beast', 6, 8, 10,
      'Когда вы применяете к этому существу заклинание, разыгрывает «Договор со стаей».',
      {rule: 'castSeasonSpell', triggers: ['castTargetedSpell'], selfTrigger: true,
        normalParams: {id: 'amber_wild_pact'}, goldParams: {id: 'amber_wild_pact', count: 2}}],
    ['warehouse_guard', 'Сторож торгового ряда', 'pirate', 5, 5, 8,
      'При покупке карты за 2 золота или дешевле ваши пираты получают +3/+4.',
      {rule: 'buffCheapBuyPirates', triggers: ['buyCard'], normalParams: {attack: 3, health: 4}, goldParams: {attack: 6, health: 8}}],
    ['burning_dune', 'Мастер жаркой дюны', 'elemental', 5, 4, 8,
      'В конце хода даёт вашим элементалям +2/+2 за каждое разное бонусное свойство в армии.',
      {rule: 'buffElementalsByKeywords', triggers: ['endTurn'], normalParams: {attack: 2, health: 2}, goldParams: {attack: 4, health: 4}}],
    ['forest_oracle', 'Знахарь на болотной тропе', 'beast', 5, 5, 8,
      'Месть (4): заклинания таверны дают дополнительно +1/+1 до конца матча.',
      {rule: 'improveTavernSpells', triggers: ['avenge'], avenge: 4,
        normalParams: {threshold: 4, attack: 1, health: 1}, goldParams: {threshold: 4, attack: 2, health: 2}}],
    ['grim_flint', 'Кремень Подземья', 'undead', 4, 5, 5,
      'Активация (0): уничтожьте другую свою нежить и получите 2 золота.',
      {rule: 'destroyUndeadForGold', activationCost: 0, activationTarget: 'board', activationTribe: 'undead',
        normalParams: {gold: 2}, goldParams: {gold: 4}}],
    ['rift_harvester', 'Собиратель осколков разлома', 'aberration', 6, 5, 10,
      'Месть (4): наносит свой урон самому здоровому противнику.',
      {rule: 'strikeHealthiestEnemy', triggers: ['avenge'], avenge: 4, normalParams: {threshold: 4}, goldParams: {threshold: 4, count: 2}}],
    ['festival_organist', 'Органист ярмарки', 'neutral', 5, 6, 5,
      'В конце хода даёт одному существу каждого типа +2/+2. Бонус растёт после каждого срабатывания.',
      {rule: 'buffEachTypeAndGrow', triggers: ['endTurn'], normalParams: {attack: 2, health: 2}, goldParams: {attack: 4, health: 4}}]
  ];


  // Returning season mechanics are represented by Amber Tavern creatures.
  const returningMinions = [
    ['alley_mouser','Мышелов Старого квартала','beast',1,1,2,'При розыгрыше выводит в армию котёнка 1/1.', 'recruitCat',['battlecry']],
    ['clockwork_relic','Реликтовый механизм','mech',2,2,4,'Получает +2/+2 за каждый другой реликтовый механизм, призванный вами в этом матче.', 'relicScaling',[]],
    ['shoal_initiate','Ученик рифовой школы','murloc',4,4,5,'В конце хода получает +2/+1 и случайное бонусное свойство.', 'growAndKeywords',['endTurn'],{attack:2,health:1,keywords:1}],
    ['relic_assembler','Сборщик реликвий','mech',4,2,3,'Магнетизм. После гибели призывает реликтовый механизм.', 'summonRelic',['deathrattle'],{count:1},{keywords:['magnetic']}],
    ['cavern_tamer','Укротитель пещер','demon',6,5,4,'После заклинания таверны случайный другой союзный демон поглощает существо из таверны.', 'feedOtherDemon',['castTavernSpell']],
    ['thorn_guard','Страж колючей изгороди','quilboar',2,2,3,'Провокация. После гибели выдаёт самоцвет, который даёт свинобразу провокацию.', 'giveKeywordGem',['deathrattle'],{keyword:'taunt',count:1},{keywords:['taunt']}],
    ['junkyard_artificer','Мастер со свалки','mech',4,4,3,'Боевой клич: найдите механизм с магнетизмом и прикрепите его к другому союзному механизму.', 'discoverMagneticPart',['battlecry'],{}, {playTarget:'mech',playSelf:false}],
    ['reef_warden','Страж подводного рифа','murloc',4,4,2,'При розыгрыше и гибели выдаёт «Сбор рифа».', 'giveSeasonSpell',['battlecry','deathrattle'],{id:'amber_reef_gathering',count:1}],
    ['spark_guard','Искровой дозорный','mech',3,2,3,'Щит. При призыве другого механизма в бою получает +1 к атаке и восстанавливает щит.', 'renewShieldOnMech',['summonInCombat'],{attack:1},{keywords:['shield']}],
    ['gem_chanter','Певец каменной рощи','quilboar',6,5,6,'Неистовство ветра. В конце хода применяет по одному самоцвету к союзникам за каждое своё бонусное свойство.', 'gemBoardByKeywords',['endTurn'],{gems:1},{keywords:['windfury']}],
    ['kiln_dragon','Дракон горна','dragon',6,7,7,'В начале боя даёт драконам +1/+2. Заклинания таверны, разыгранные за матч, увеличивают бонус к атаке.', 'growDragonsFromSpells',['startCombat'],{attack:1,health:2}],
    ['gem_guardian','Хранитель щитового самоцвета','neutral',5,4,6,'При розыгрыше выдаёт самоцвет, который даёт свинобразу божественный щит.', 'giveKeywordGem',['battlecry'],{keyword:'shield',count:1}],
    ['scrapyard_restorer','Реставратор механизмов','neutral',5,4,5,'После гибели возвращает обычную копию первого вашего механизма, погибшего в этом бою.', 'restoreEarlyMechs',['deathrattle'],{count:1}],
    ['crystal_cook','Повар кристальной кухни','quilboar',2,3,2,'При розыгрыше навсегда усиливает здоровье от ваших самоцветов на 1.', 'improveBloodGems',['battlecry'],{attack:0,health:1}],
    ['thorn_flutist','Флейтист терновника','quilboar',3,4,2,'После гибели навсегда усиливает атаку от ваших самоцветов на 1.', 'improveBloodGems',['deathrattle'],{attack:1,health:0}],
    ['seed_of_return','Сеятель нового круга','quilboar',4,4,6,'В конце хода выдаёт самоцвет, который даёт свинобразу перерождение.', 'giveKeywordGem',['endTurn'],{keyword:'reborn',count:1}],
    ['tidal_wayfinder','Путеводитель отмелей','neutral',4,4,4,'При розыгрыше раскапывает существо типа, которого пока нет на вашем поле.', 'discoverMissingType',['battlecry']],
    ['echo_drake','Дракончик отголосков','dragon',3,3,2,'При розыгрыше применяет «Долгий жар» к другому случайному вашему дракону.', 'emberOtherDragon',['battlecry']],
    ['scrap_forager','Искатель шестерёнок','mech',5,5,6,'После гибели выдаёт случайный механизм с магнетизмом.', 'getMagneticMechs',['deathrattle'],{count:1}],
    ['canal_otter','Выдра из канала','beast',2,2,3,'После гибели призывает черепаху 1/4 с провокацией.', 'summonAmberBeast',['deathrattle'],{name:'Панцирная черепаха',tokenAttack:1,tokenHealth:4,count:1}],
    ['porcupine_trio','Три игольчатых брата','quilboar',5,4,4,'После гибели применяет по два кровавых самоцвета к вашим свинобразам.', 'gemFriendlyQuilboar',['deathrattle'],{gems:2}],
    ['rift_hound_keeper','Смотритель гончих разлома','demon',5,6,8,'При розыгрыше этой карты существа таверны уровней 1–3 получают +2/+3 до конца матча.', 'improveLowTierTavern',['battlecry'],{attack:2,health:3}],
    ['frost_crypt_guard','Страж морозного склепа','undead',5,4,6,'После гибели выдаёт «Руны костяной стражи».', 'giveSeasonSpell',['deathrattle'],{id:'amber_guard_runes',count:1}],
    ['marsh_mantis','Богомол Туманного болота','neutral',6,6,4,'Токсичность. В начале боя получает +3/+4 и случайное бонусное свойство за каждый тип в вашей армии.', 'growByTypes',['startCombat'],{attack:3,health:4},{keywords:['venom']}],
    ['moon_cat','Кошка лунной тропы','beast',1,3,2,'После гибели призывает двух котят 0/1 с провокацией.', 'summonAmberBeast',['deathrattle'],{name:'Лунный котёнок',tokenAttack:0,tokenHealth:1,count:2}],
    ['crag_parrot','Попугай каменного уступа','beast',3,3,4,'Боевой раж: запускает предсмертный хрип первого другого союзника с этой способностью.', 'triggerLeftDeathrattle',['rally']],
    ['cinder_dancer','Танцовщик у тлеющих углей','demon',4,3,4,'Провокация. После гибели выдаёт «Сбор рифа» для усиления выбранного существа.', 'giveSeasonSpell',['deathrattle'],{id:'amber_reef_gathering',count:1},{keywords:['taunt']}],
    ['ember_inquisitor','Дознаватель угольной башни','demon',5,6,4,'После заклинания таверны наносит вам 1 урон и даёт демонам +1/+2.', 'demonSpellSacrifice',['castTavernSpell'],{attack:1,health:2}],
    ['jade_whelp','Нефритовый птенец','dragon',1,1,2,'В конце хода получает +1/+1.', 'buffSelf',['endTurn'],{attack:1,health:1}],
    ['clocktower_dragon','Дракон-часовщик','dragon',5,4,7,'Активация (1): запускает эффект конца хода у другого выбранного союзника.', 'repeatFriendlyEnd',['activate'],{}, {activationCost:1,activationTarget:'board'}],
    ['twilight_drake','Дракон над вечерней башней','dragon',5,4,10,'В конце хода даёт вашим драконам +1/+2. Бонус растёт после каждого срабатывания.', 'growDragonsEachTurn',['endTurn'],{attack:1,health:2}],
    ['flame_archivist','Архивариус пламени','dragon',5,7,7,'В конце хода выдаёт два случайных заклинания таверны.', 'getRandomTavernSpell',['endTurn'],{count:2}],
    ['mist_spirit','Хранитель туманного источника','elemental',5,4,7,'Провокация. После гибели выдаёт случайного элементаля не выше уровня таверны.', 'giveRandomReturningElemental',['deathrattle'],{count:1},{keywords:['taunt']}],
    ['sacred_spark','Освящённая искра','mech',4,3,2,'Провокация, щит. После гибели выдаёт «Резонанс щитов».', 'giveSeasonSpell',['deathrattle'],{id:'amber_shield_resonance',count:1},{keywords:['taunt','shield']}],
    ['forge_jouster','Копейщик кузницы','mech',5,5,6,'После магнетизма даёт вашей армии +3/+4.', 'buffFriendlyBoard',['magnetizedMech'],{attack:3,health:4}],
    ['shell_painter','Художник по раковинам','murloc',6,4,6,'После розыгрыша существа 1–3 уровня ваши мурлоки получают +3/+4.', 'boostReturningMurlocs',['playedCardTierAtMost3'],{attack:3,health:4}],
    ['deck_scribe','Палубный писарь','pirate',3,3,2,'Когда вы получаете карту в руку, другой случайный пират получает +1/+2.', 'buffOtherPirate',['cardAddedToHand'],{attack:1,health:2}],
    ['deep_sea_captain','Капитан дальних вод','pirate',6,6,7,'После заклинания таверны даёт вашим пиратам +2/+3.', 'buffFriendlyPirates',['castTavernSpell'],{attack:2,health:3}],
    ['rally_boar','Вепрь боевого сбора','quilboar',6,5,6,'Когда союзник с боевым ражем атакует, применяет по два самоцвета к вашей армии.', 'gemBoardOnRallyAttack',['friendlyAttack'],{gems:2}],
    ['crypt_colossus','Колосс из гробницы','undead',5,3,5,'Когда вы призываете нежить в бою, навсегда получает +2/+1. Если нежить не помещается, получает +4/+2.', 'growFromUndeadSummons',['summonInCombat','summonOverflow'],{attack:2,health:1}],
    ['vault_breaker','Проломщик склепа','undead',6,5,9,'Когда призванное существо не помещается на поле, союзники навсегда получают +1/+2.', 'buffBoardPermanently',['summonOverflow'],{attack:1,health:2}]
  ];

  function returningMinion([id,name,tribe,tier,attack,health,text,rule,triggers,params={},options={}]) {
    const golden = {...params};
    for (const key of ['attack','health','count','gems','keywords']) {
      if (typeof golden[key] === 'number') golden[key] *= 2;
    }
    return seasonalMinion(id,name,tribe,tier,attack,health,text,
      {rule,triggers,normalParams:params,goldParams:golden,...options});
  }

  const timewarpAdditions = [
    ['time_lantern', 'Фонарь часовой башни', 'neutral', 3, 4, 5,
      'Активация (2): удваивает характеристики двух других ваших существ с наименьшей атакой.',
      {rule: 'doubleLowestAttack', activationCost: 2, stage: 'lesser', chronumCost: 2}],
    ['time_sundial', 'Хранитель солнечных часов', 'neutral', 3, 5, 6,
      'Задание: добавьте 12 карт в руку. Награда — заклинания таверны дают дополнительно +3/+3.',
      {rule: 'improveTavernSpells', mission: {event: 'cardAddedToHand', threshold: 12},
        normalParams: {attack: 3, health: 3}, goldParams: {attack: 6, health: 6}, stage: 'lesser', chronumCost: 1}],
    ['time_quartz', 'Кварцевый великан', 'neutral', 5, 10, 9,
      'Активация (3): выбранное другое существо получает характеристики великана.',
      {rule: 'shareCurrentStats', activationCost: 3, activationTarget: 'board', stage: 'greater', chronumCost: 2}],
    ['time_wolf', 'Волк из Янтарного часа', 'beast', 5, 11, 12,
      'После гибели дважды разыгрывает «Договор со стаей».',
      {rule: 'castSeasonSpell', triggers: ['deathrattle'], normalParams: {id: 'amber_wild_pact', count: 2},
        goldParams: {id: 'amber_wild_pact', count: 4}, stage: 'greater', chronumCost: 1}],
    ['time_drake', 'Дракон утреннего круга', 'dragon', 5, 7, 7,
      'Боевой клич и боевой раж: выдаёт «Тлеющее наследие».',
      {rule: 'giveSeasonSpell', triggers: ['battlecry', 'rally'], normalParams: {id: 'amber_dragon_embers'},
        goldParams: {id: 'amber_dragon_embers', count: 2}, stage: 'greater', chronumCost: 2}],
    ['time_forge', 'Кузнец из Завтрашнего дня', 'mech', 5, 8, 6,
      'В конце хода разыгрывает «Резонанс щитов» за каждого союзника со щитом.',
      {rule: 'castResonancePerShield', triggers: ['endTurn'], stage: 'greater', chronumCost: 2}]
  ];

  function apply({ cards, spells, timewarps, generatedMinions, heroes }) {
    cards.push(...minionAdditions.map(definition => seasonalMinion(...definition)), ...returningMinions.map(returningMinion));
    for (const definition of timewarpAdditions) {
      const card = seasonalMinion(...definition);
      card.timewarp = true;
      card.tribes = card.tribe === 'neutral' ? [] : [card.tribe];
      generatedMinions.push(card);
      timewarps.push(card);
    }
    heroes.push(
      {id: 'amber-clock-oracle', name: 'Провидица башенных часов', title: 'Покупки из будущего',
        icon: '◷', health: 30, armor: 14, cost: 0, passive: true, adapted: true, effect: 'amberEarlyTimewarp',
        text: 'Вместо первого хода посетите большую хрономалию. Купленные там карты откроются, когда вы потратите 36 золота.'},
      {id: 'amber-harbor-guide', name: 'Проводник Янтарной гавани', title: 'Надёжные связи',
        icon: '⚓', health: 30, armor: 11, cost: 1, passive: false, adapted: true, effect: 'amberHarborSearch',
        text: 'Раскопайте существо 1-го уровня. Каждые две покупки существ в этот ход повышают уровень раскопки.'}
    );
    for (const [heroId, chronumCost] of [['buttons',2],['mister-clocksworth',1],['murozond-unbounded',2],['snake-eyes',1],['zerek-master-cloner',2]]) {
      const hero = heroes.find(h => h.id===heroId);
      const power = {id: 'amber_power_' + heroId, kind: 'spell', subtype: 'timewarp', spellEffect: 'timewarp',
        timewarp: true, stage: 'lesser', chronumCost, tier: 3, powerHero: heroId, castWhenBought: true, shopEligible: false,
        name: hero.title, text: 'Эта сила героя добавляется как вторая способность.'};
      timewarps.push(power);
      spells.push(power);
    }
    const zerek = heroes.find(hero => hero.id === 'zerek-master-cloner');
    zerek.text = 'Один раз за матч призовите точную копию вашего существа.';
    zerek.officialText = zerek.text;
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
    generatedMinions.push({
      id: 'amber_rift_keeper', ruleId: 'amber_rift_keeper', name: 'Смотритель Разлома',
      tribe: 'aberration', tribes: ['aberration'], kind: 'minion', tier: 1, attack: 1, health: 1,
      keywords: [], deity: true, threshold: 3,
      text: 'Пробуждается после гибели трёх ваших аберраций и даёт соседям Стойкость.',
      goldenText: 'Пробуждается после гибели трёх ваших аберраций, даёт соседям Стойкость и +2/+2.'
    });
    spells.push(
      {id: 'amber_elemental_council', name: 'Совет четырёх стихий', tier: 5, cost: 3,
        kind: 'spell', subtype: 'tavern', copies: 0, target: '', requiresTribe: 'elemental',
        spellEffect: 'giveInvocations', text: 'Добавляет в руку по одному воззванию каждой стихии.'},
      {id: 'amber_shield_resonance', name: 'Резонанс щитов', tier: 4, cost: 1,
        kind: 'spell', subtype: 'tavern', copies: 0, target: '',
        spellEffect: 'shieldAttack', a: 4, text: 'Ваши существа с божественным щитом получают +4 к атаке.'}
    );
    spells.push(
      {id: 'amber_reef_gathering', name: 'Сбор рифа', tier: 4, cost: 2, requiresTribe: 'murloc',
        kind: 'spell', subtype: 'tavern', target: 'board', copies: 0, spellEffect: 'reefGathering', a: 2, h: 2,
        text: 'Выбранное существо получает +2/+2. Ваши мурлоки дополнительно получают +1/+2.'},
      {id: 'amber_honed_bolt', name: 'Точёный болт', tier: 1, cost: 1,
        kind: 'spell', subtype: 'tavern', target: 'friendly', copies: 0, spellEffect: 'buff', a: 1, h: 2,
        text: 'Выбранное существо получает +1/+2.'},
      {id: 'amber_wild_pact', name: 'Договор со стаей', tier: 4, cost: 1, requiresTribe: 'beast',
        kind: 'spell', subtype: 'tavern', target: '', copies: 0, spellEffect: 'beastBlessing',
        text: 'Ваши звери получают +1/+1 до конца матча, где бы они ни находились.'},
      {id: 'amber_dragon_embers', name: 'Тлеющее наследие', tier: 6, cost: 3, requiresTribe: 'dragon',
        kind: 'spell', subtype: 'tavern', target: '', copies: 0, spellEffect: 'dragonGrowth',
        text: 'Ваши драконы получают способность в конце каждого хода набирать +2/+2.'},
      {id: 'amber_wild_mix', name: 'Бурлящая настойка', tier: 4, cost: 2,
        kind: 'spell', subtype: 'tavern', target: 'friendly', copies: 0, spellEffect: 'randomTavernCasts',
        text: 'Разыграйте два случайных заклинания таверны. Каждое по возможности выбирает указанное существо.'},
      {id: 'amber_guard_runes', name: 'Руны костяной стражи', tier: 3, cost: 1, requiresTribe: 'undead',
        kind: 'spell', subtype: 'tavern', target: 'board', targetTribe: 'undead', copies: 0, spellEffect: 'skeletonDeath',
        text: 'После гибели выбранная нежить призывает двух скелетов 1/1.'},
      {id: 'amber_slow_ember', name: 'Долгий жар', tier: 4, cost: 2, requiresTribe: 'dragon',
        kind: 'spell', subtype: 'tavern', target: 'board', copies: 0, spellEffect: 'emberGrowth',
        text: 'Выбранное существо получает +3/+3 в конце каждого хода.'}
    );
    for (const card of [...new Set([...cards, ...generatedMinions, ...timewarps])]) {
      if (removedMinions.has(card.id)) card.season15Rotated = true;
      if (removedTimewarps.has(card.id)) card.season15Rotated = true;
      applyBalance(card, minionBalance[card.id] || timewarpBalance[card.id]);
    }
    for (const spell of spells) {
      if (removedSpells.has(spell.id)) {spell.shopEligible = false;spell.season15Rotated = true;}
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

  const season = {apply, bonusKeywords, invocationIds};
  if (typeof module !== 'undefined') module.exports = season;
  else root.TAVERN_SEASON15 = season;
})(globalThis);
