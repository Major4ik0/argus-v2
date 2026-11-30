(function(root){const data={
  "minions": [
    {
      "id": "buddy_77774",
      "ruleId": 77774,
      "name": "Торговец закусками",
      "tribe": "neutral",
      "tribes": [],
      "tier": 6,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода существо 3-го уровня получает характеристики этого существа.",
      "goldenText": "В конце вашего хода существо 3-го уровня получает характеристики этого существа дважды.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77774.png",
      "cardImage": "assets/buddies/77774.png",
      "goldCardImage": "assets/buddies/77774-gold.png",
      "goldenImage": "assets/buddies/77774-gold.png",
      "portraitImage": "assets/buddies/77774-crop.jpg",
      "buddy": true,
      "buddyHero": "a-f-kay",
      "rule": "giveSelfStatsToRandomTier3",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "targets": 1,
        "tier": 3,
        "repeats": 1
      },
      "goldParams": {
        "targets": 1,
        "tier": 3,
        "repeats": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77447",
      "ruleId": 77447,
      "name": "Дух воздуха",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 1,
      "attack": 5,
      "health": 2,
      "keywords": [],
      "text": "Предсмертный хрип: ваше случайное существо получает «Неистовство ветра», «Божественный щит» и «Провокацию».",
      "goldenText": "Предсмертный хрип: 2 ваших случайных существа получают «Неистовство ветра», «Божественный щит» и «Провокацию».",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77447.png",
      "cardImage": "assets/buddies/77447.png",
      "goldCardImage": "assets/buddies/77447-gold.png",
      "goldenImage": "assets/buddies/77447-gold.png",
      "portraitImage": "assets/buddies/77447-crop.jpg",
      "buddy": true,
      "buddyHero": "alakir",
      "rule": "grantKeywordsRandomFriendly",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "targets": 1,
        "keywords": [
          "windfury",
          "shield",
          "taunt"
        ]
      },
      "goldParams": {
        "targets": 2,
        "keywords": [
          "windfury",
          "shield",
          "taunt"
        ]
      },
      "englishArt": false
    },
    {
      "id": "buddy_77448",
      "ruleId": 77448,
      "name": "Валестраз",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Боевой раж: вы получаете случайного дракона.",
      "goldenText": "Боевой раж: вы получаете двух случайных драконов.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/buddies/77448.png",
      "cardImage": "assets/buddies/77448.png",
      "goldCardImage": "assets/buddies/77448-gold.png",
      "goldenImage": "assets/buddies/77448-gold.png",
      "portraitImage": "assets/buddies/77448-crop.jpg",
      "buddy": true,
      "buddyHero": "alexstrasza",
      "rule": "getRandomMinion",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "tribe": "dragon",
        "count": 1
      },
      "goldParams": {
        "tribe": "dragon",
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77468",
      "ruleId": 77468,
      "name": "Охотник на демонов Склиб",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "После обновления в таверне всегда появляется еще одно существо более высокого уровня.",
      "goldenText": "После обновления в таверне всегда появляется еще два существа более высокого уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77468.png",
      "cardImage": "assets/buddies/77468.png",
      "goldCardImage": "assets/buddies/77468-gold.png",
      "goldenImage": "assets/buddies/77468-gold.png",
      "portraitImage": "assets/buddies/77468-crop.jpg",
      "buddy": true,
      "buddyHero": "aranna-starseeker",
      "rule": "addHigherTierShopMinion",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1,
        "tierOffset": 1
      },
      "goldParams": {
        "count": 2,
        "tierOffset": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_122329",
      "ruleId": 122329,
      "name": "Пробиус",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 4,
      "attack": 8,
      "health": 4,
      "keywords": [
        "magnetic"
      ],
      "text": "Магнетизм. После того как вы примагничиваете это существо к механизму, он становится золотым.",
      "goldenText": "Магнетизм. После того как вы примагничиваете это существо к механизму, он становится золотым.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122329.png",
      "cardImage": "assets/buddies/122329.png",
      "goldCardImage": "assets/buddies/122329-gold.png",
      "goldenImage": "assets/buddies/122329-gold.png",
      "portraitImage": "assets/buddies/122329.png",
      "buddy": true,
      "buddyHero": "artanis",
      "rule": "makeMagnetHostGolden",
      "triggers": [
        "magnetized"
      ],
      "normalParams": {
        "golden": true
      },
      "goldParams": {
        "golden": true
      },
      "englishArt": true
    },
    {
      "id": "buddy_77839",
      "ruleId": 77839,
      "name": "Уличный маг",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 3,
      "health": 5,
      "keywords": [],
      "text": "Ваш секрет усиливает армию на +6/+6 или даёт выбранное свойство двум существам. (Локальное правило.)",
      "goldenText": "Ваш секрет усиливает армию на +9/+9 или даёт выбранное свойство трём существам. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77839.png",
      "cardImage": "assets/buddies/77839.png",
      "goldCardImage": "assets/buddies/77839-gold.png",
      "goldenImage": "assets/buddies/77839-gold.png",
      "portraitImage": "assets/buddies/77839-crop.jpg",
      "buddy": true,
      "buddyHero": "the-great-akazamzarak",
      "rule": "betterSecrets",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "heroPower": "secret",
        "discoverCount": 1
      },
      "goldParams": {
        "heroPower": "secret",
        "discoverCount": 2
      },
      "englishArt": false,
      "adapted": true
    },
    {
      "id": "buddy_113633",
      "ruleId": 113633,
      "name": "Безликий",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "При продаже вы получаете компаньона силы героя следующего соперника. (Локальное правило.)",
      "goldenText": "При продаже вы получаете двух компаньонов силы героя следующего соперника. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113633.png",
      "cardImage": "assets/buddies/113633.png",
      "goldCardImage": "assets/buddies/113633-gold.png",
      "goldenImage": "assets/buddies/113633-gold.png",
      "portraitImage": "assets/buddies/113633-crop.jpg",
      "buddy": true,
      "buddyHero": "the-nameless-one",
      "rule": "getBuddyOfTeammatePower",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_77845",
      "ruleId": 77845,
      "name": "Коллекционер купонов",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы раскапываете приз ярмарки Новолуния следующего уровня.",
      "goldenText": "Когда вы продаете это существо, вы раскапываете 2 приза ярмарки Новолуния следующего уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77845.png",
      "cardImage": "assets/buddies/77845.png",
      "goldCardImage": "assets/buddies/77845-gold.png",
      "goldenImage": "assets/buddies/77845-gold.png",
      "portraitImage": "assets/buddies/77845-crop.jpg",
      "buddy": true,
      "buddyHero": "tickatus",
      "rule": "discoverDarkmoonPrize",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "count": 1,
        "tierOffset": 1
      },
      "goldParams": {
        "count": 2,
        "tierOffset": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77882",
      "ruleId": 77882,
      "name": "Дух ящера",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 1,
      "attack": 3,
      "health": 2,
      "keywords": [],
      "text": "Когда вы взываете к новой стихии, запоминает эффект. Предсмертный хрип: взывает к этим стихиям.",
      "goldenText": "Когда вы взываете к новой стихии, запоминает эффект. Предсмертный хрип: дважды взывает к этим стихиям.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77882.png",
      "cardImage": "assets/buddies/77882.png",
      "goldCardImage": "assets/buddies/77882-gold.png",
      "goldenImage": "assets/buddies/77882-gold.png",
      "portraitImage": "assets/buddies/77882.png",
      "buddy": true,
      "buddyHero": "brukan",
      "rule": "rememberAndReplayInvocations",
      "triggers": [
        "heroPowerUsed",
        "deathrattle"
      ],
      "normalParams": {
        "rememberDistinctElements": true,
        "repeats": 1
      },
      "goldParams": {
        "rememberDistinctElements": true,
        "repeats": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77788",
      "ruleId": 77788,
      "name": "Учитель полетов",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Эффекты ваших летных маршрутов срабатывают дважды.",
      "goldenText": "Эффекты ваших летных маршрутов срабатывают трижды.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77788.png",
      "cardImage": "assets/buddies/77788.png",
      "goldCardImage": "assets/buddies/77788-gold.png",
      "goldenImage": "assets/buddies/77788-gold.png",
      "portraitImage": "assets/buddies/77788-crop.jpg",
      "buddy": true,
      "buddyHero": "galewing",
      "rule": "repeatFlightRewards",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "multiplier": 2
      },
      "goldParams": {
        "multiplier": 3
      },
      "englishArt": false
    },
    {
      "id": "buddy_77886",
      "ruleId": 77886,
      "name": "Лейтенант Грозовой Вершины",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 4,
      "health": 7,
      "keywords": [],
      "text": "В конце вашего хода ваше крайнее правое существо получает +10 к здоровью.",
      "goldenText": "В конце вашего хода ваше крайнее правое существо получает +20 к здоровью.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77886.png",
      "cardImage": "assets/buddies/77886.png",
      "goldCardImage": "assets/buddies/77886-gold.png",
      "goldenImage": "assets/buddies/77886-gold.png",
      "portraitImage": "assets/buddies/77886-crop.jpg",
      "buddy": true,
      "buddyHero": "vanndar-stormpike",
      "rule": "buffRightmost",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "attack": 0,
        "health": 10
      },
      "goldParams": {
        "attack": 0,
        "health": 20
      },
      "englishArt": false
    },
    {
      "id": "buddy_77888",
      "ruleId": 77888,
      "name": "Водевоин Вардена",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 1,
      "attack": 3,
      "health": 6,
      "keywords": [],
      "text": "«Две головы лучше» дает обоим существам бонус к характеристикам, равный уровню вашей таверны.",
      "goldenText": "«Две головы лучше» дает обоим существам бонус к характеристикам, равный удвоенному уровню вашей таверны.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77888.png",
      "cardImage": "assets/buddies/77888.png",
      "goldCardImage": "assets/buddies/77888-gold.png",
      "goldenImage": "assets/buddies/77888-gold.png",
      "portraitImage": "assets/buddies/77888-crop.jpg",
      "buddy": true,
      "buddyHero": "varden-dawngrasp",
      "rule": "buffVardenBothShopCopies",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "multiplier": 1,
        "stat": "tier"
      },
      "goldParams": {
        "multiplier": 2,
        "stat": "tier"
      },
      "englishArt": false
    },
    {
      "id": "buddy_77478",
      "ruleId": 77478,
      "name": "Ведунья Мертвой Головы",
      "tribe": "undead",
      "tribes": [
        "undead",
        "quilboar"
      ],
      "tier": 3,
      "attack": 3,
      "health": 7,
      "keywords": [],
      "text": "Когда вы получаете кровавый самоцвет, вы получаете еще одну его копию.",
      "goldenText": "Когда вы получаете кровавый самоцвет, вы получаете еще две его копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77478.png",
      "cardImage": "assets/buddies/77478.png",
      "goldCardImage": "assets/buddies/77478-gold.png",
      "goldenImage": "assets/buddies/77478-gold.png",
      "portraitImage": "assets/buddies/77478-crop.jpg",
      "buddy": true,
      "buddyHero": "death-speaker-blackthorn",
      "rule": "extraBloodGems",
      "triggers": [
        "getBloodGem"
      ],
      "normalParams": {
        "extra": 1
      },
      "goldParams": {
        "extra": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77507",
      "ruleId": 77507,
      "name": "Механическая помощница",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 3,
      "health": 3,
      "keywords": [],
      "text": "Боевой клич: вы раскапываете существо из таверны более высокого уровня.",
      "goldenText": "Боевой клич: вы раскапываете двух существ из таверны более высокого уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77507.png",
      "cardImage": "assets/buddies/77507.png",
      "goldCardImage": "assets/buddies/77507-gold.png",
      "goldenImage": "assets/buddies/77507-gold.png",
      "portraitImage": "assets/buddies/77507-crop.jpg",
      "buddy": true,
      "buddyHero": "infinite-toki",
      "rule": "discoverHigherTierMinion",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "count": 1,
        "tierOffset": 1
      },
      "goldParams": {
        "count": 2,
        "tierOffset": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77813",
      "ruleId": 77813,
      "name": "Дранош Саурфанг",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "После того как вы вербуете существо, получает половину его характеристик.",
      "goldenText": "После того как вы вербуете существо, получает его характеристики.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77813.png",
      "cardImage": "assets/buddies/77813.png",
      "goldCardImage": "assets/buddies/77813-gold.png",
      "goldenImage": "assets/buddies/77813-gold.png",
      "portraitImage": "assets/buddies/77813-crop.jpg",
      "buddy": true,
      "buddyHero": "overlord-saurfang",
      "rule": "gainBoughtMinionStats",
      "triggers": [
        "buyMinion"
      ],
      "normalParams": {
        "fraction": 0.5,
        "rounding": "implementation must choose rounding explicitly"
      },
      "goldParams": {
        "fraction": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77849",
      "ruleId": 77849,
      "name": "Мастер Гадрин",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 7,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: существо слева получает бонус к здоровью в размере его атаки.",
      "goldenText": "Начало боя: соседние существа получают бонус к здоровью в размере своей атаки.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77849.png",
      "cardImage": "assets/buddies/77849.png",
      "goldCardImage": "assets/buddies/77849-gold.png",
      "goldenImage": "assets/buddies/77849-gold.png",
      "portraitImage": "assets/buddies/77849-crop.jpg",
      "buddy": true,
      "buddyHero": "voljin",
      "rule": "buffAdjacentHealthByOwnAttack",
      "triggers": [
        "startCombat"
      ],
      "normalParams": {
        "side": "left",
        "multiplier": 1
      },
      "goldParams": {
        "side": "both",
        "multiplier": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77494",
      "ruleId": 77494,
      "name": "Первосвященник Галакронда",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 2,
      "health": 4,
      "keywords": [],
      "text": "Боевой клич: заменяет карты в таверне картами из таверны на уровень выше.",
      "goldenText": "Боевой клич: заменяет карты в таверне картами из таверны на 2 уровня выше.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77494.png",
      "cardImage": "assets/buddies/77494.png",
      "goldCardImage": "assets/buddies/77494-gold.png",
      "goldenImage": "assets/buddies/77494-gold.png",
      "portraitImage": "assets/buddies/77494-crop.jpg",
      "buddy": true,
      "buddyHero": "galakrond",
      "rule": "replaceShopAtHigherTier",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "tierOffset": 1
      },
      "goldParams": {
        "tierOffset": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_113692",
      "ruleId": 113692,
      "name": "Полтас Мудрый",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В начале хода раскопайте заклинание вашего уровня. Карта остаётся у вас. (Локальное правило.)",
      "goldenText": "В начале хода дважды раскопайте заклинание вашего уровня. Карты остаются у вас. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113692.png",
      "cardImage": "assets/buddies/113692.png",
      "goldCardImage": "assets/buddies/113692-gold.png",
      "goldenImage": "assets/buddies/113692-gold.png",
      "portraitImage": "assets/buddies/113692-crop.jpg",
      "buddy": true,
      "buddyHero": "gall",
      "rule": "discoverTavernSpellAtOwnTier",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1,
        "passChance": 0.5
      },
      "goldParams": {
        "count": 2,
        "passChance": 0.5
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_77790",
      "ruleId": 77790,
      "name": "Детеныш кодо",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 4,
      "attack": 3,
      "health": 6,
      "keywords": [],
      "text": "Боевой клич: обновляет выбор существ в таверне, добавляя существо каждого уровня.",
      "goldenText": "Боевой клич: обновляет выбор существ в таверне, добавляя существо каждого уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77790.png",
      "cardImage": "assets/buddies/77790.png",
      "goldCardImage": "assets/buddies/77790-gold.png",
      "goldenImage": "assets/buddies/77790-gold.png",
      "portraitImage": "assets/buddies/77790-crop.jpg",
      "buddy": true,
      "buddyHero": "guff-runetotem",
      "rule": "refreshOneOfEachTier",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "minTier": 1,
        "maxTier": 6
      },
      "goldParams": {
        "minTier": 1,
        "maxTier": 6
      },
      "englishArt": false
    },
    {
      "id": "buddy_77786",
      "ruleId": 77786,
      "name": "Искрожабр-прорицатель",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 2,
      "attack": 4,
      "health": 3,
      "keywords": [],
      "text": "Боевой клич: заменяет существ в таверне мурлоками того же уровня.",
      "goldenText": "Боевой клич: заменяет существ в таверне Боба мурлоками более высокого уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77786.png",
      "cardImage": "assets/buddies/77786.png",
      "goldCardImage": "assets/buddies/77786-gold.png",
      "goldenImage": "assets/buddies/77786-gold.png",
      "portraitImage": "assets/buddies/77786-crop.jpg",
      "buddy": true,
      "buddyHero": "fungalmancer-flurgl",
      "rule": "replaceShopWithMurlocs",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "tierOffset": 0
      },
      "goldParams": {
        "tierOffset": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77792",
      "ruleId": 77792,
      "name": "Подмастерье Джандис",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 5,
      "health": 6,
      "keywords": [],
      "text": "После того как вы разыгрываете существо, уже разыгранное на этом ходу, ваши существа получают характеристики, равные вашему уровню.",
      "goldenText": "После того как вы разыгрываете существо, уже разыгранное на этом ходу, ваши существа получают характеристики, равные вашему удвоенному уровню.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77792.png",
      "cardImage": "assets/buddies/77792.png",
      "goldCardImage": "assets/buddies/77792-gold.png",
      "goldenImage": "assets/buddies/77792-gold.png",
      "portraitImage": "assets/buddies/77792-crop.jpg",
      "buddy": true,
      "buddyHero": "jandice-barov",
      "rule": "buffBoardAfterRepeatPlayedId",
      "triggers": [
        "playMinion"
      ],
      "normalParams": {
        "statMultiplier": 1,
        "stat": "tier"
      },
      "goldParams": {
        "statMultiplier": 2,
        "stat": "tier"
      },
      "englishArt": false
    },
    {
      "id": "buddy_122369",
      "ruleId": 122369,
      "name": "Тайкус Финдли",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "После того как вы применяете два заклинания таверны, вы получаете случайное улучшение крейсера. (Еще 2!)",
      "goldenText": "После того как вы применяете два заклинания таверны, вы получаете 2 случайных улучшения крейсера. (Еще 2!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122369.png",
      "cardImage": "assets/buddies/122369.png",
      "goldCardImage": "assets/buddies/122369-gold.png",
      "goldenImage": "assets/buddies/122369-gold.png",
      "portraitImage": "assets/buddies/122369.png",
      "buddy": true,
      "buddyHero": "jim-raynor",
      "rule": "getBattlecruiserUpgrade",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "every": 2,
        "count": 1
      },
      "goldParams": {
        "every": 2,
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77495",
      "ruleId": 77495,
      "name": "Карл Потерявшийся",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 3,
      "health": 4,
      "keywords": [],
      "text": "Когда вы применяете силу героя, ваши существа с «Божественным щитом» получают +2 к атаке.",
      "goldenText": "Когда вы применяете силу героя, ваши существа с «Божественным щитом» получают +4 к атаке.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77495.png",
      "cardImage": "assets/buddies/77495.png",
      "goldCardImage": "assets/buddies/77495-gold.png",
      "goldenImage": "assets/buddies/77495-gold.png",
      "portraitImage": "assets/buddies/77495-crop.jpg",
      "buddy": true,
      "buddyHero": "george-the-fallen",
      "rule": "buffShieldMinionAttack",
      "triggers": [
        "heroPowerUsed"
      ],
      "normalParams": {
        "attack": 2
      },
      "goldParams": {
        "attack": 4
      },
      "englishArt": false
    },
    {
      "id": "buddy_113631",
      "ruleId": 113631,
      "name": "Девять лягушек",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 6,
      "attack": 9,
      "health": 9,
      "keywords": [],
      "text": "После того как вы вербуете существо, вы получаете случайное заклинание таверны того же уровня. (Еще 9!)",
      "goldenText": "После того как вы вербуете существо, вы получаете 2 случайных заклинания таверны того же уровня. (Еще 9!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113631.png",
      "cardImage": "assets/buddies/113631.png",
      "goldCardImage": "assets/buddies/113631-gold.png",
      "goldenImage": "assets/buddies/113631-gold.png",
      "portraitImage": "assets/buddies/113631-crop.jpg",
      "buddy": true,
      "buddyHero": "doctor-hollidae",
      "rule": "getTavernSpellOfBoughtTier",
      "triggers": [
        "buyMinion"
      ],
      "normalParams": {
        "count": 1,
        "charges": 9
      },
      "goldParams": {
        "count": 2,
        "charges": 9
      },
      "englishArt": true
    },
    {
      "id": "buddy_77884",
      "ruleId": 77884,
      "name": "Командир Северного Волка",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 7,
      "health": 4,
      "keywords": [],
      "text": "В конце вашего хода ваше крайнее левое существо получает +10 к атаке.",
      "goldenText": "В конце вашего хода ваше крайнее левое существо получает +20 к атаке.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77884.png",
      "cardImage": "assets/buddies/77884.png",
      "goldCardImage": "assets/buddies/77884-gold.png",
      "goldenImage": "assets/buddies/77884-gold.png",
      "portraitImage": "assets/buddies/77884-crop.jpg",
      "buddy": true,
      "buddyHero": "drekthar",
      "rule": "buffLeftmost",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "attack": 10,
        "health": 0
      },
      "goldParams": {
        "attack": 20,
        "health": 0
      },
      "englishArt": false
    },
    {
      "id": "buddy_77827",
      "ruleId": 77827,
      "name": "Гряземетатель",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Боевой клич: вы получаете случайное существо с «Боевым кличем».",
      "goldenText": "Боевой клич: вы получаете 2 случайных существ с «Боевым кличем».",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77827.png",
      "cardImage": "assets/buddies/77827.png",
      "goldCardImage": "assets/buddies/77827-gold.png",
      "goldenImage": "assets/buddies/77827-gold.png",
      "portraitImage": "assets/buddies/77827-crop.jpg",
      "buddy": true,
      "buddyHero": "shudderwock",
      "rule": "getRandomBattlecryMinion",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77859",
      "ruleId": 77859,
      "name": "Фиреж",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 4,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы раскапываете простую копию другого существа, которое у вас есть только в одном экземпляре.",
      "goldenText": "Когда вы продаете это существо, вы дважды раскапываете простую копию другого существа, которое у вас есть только в одном экземпляре.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77859.png",
      "cardImage": "assets/buddies/77859.png",
      "goldCardImage": "assets/buddies/77859-gold.png",
      "goldenImage": "assets/buddies/77859-gold.png",
      "portraitImage": "assets/buddies/77859.png",
      "buddy": true,
      "buddyHero": "zephrys-the-great",
      "rule": "discoverSingleOwnedPlainCopy",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "count": 1,
        "excludeSelf": true
      },
      "goldParams": {
        "count": 2,
        "excludeSelf": true
      },
      "englishArt": true
    },
    {
      "id": "buddy_77851",
      "ruleId": 77851,
      "name": "Детеныш элекка",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы разыгрываете существо с более низкой атакой, оно получает +1/+1, а это свойство улучшается.",
      "goldenText": "Когда вы разыгрываете существо с более низкой атакой, оно получает +2/+2, а это свойство улучшается.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77851.png",
      "cardImage": "assets/buddies/77851.png",
      "goldCardImage": "assets/buddies/77851-gold.png",
      "goldenImage": "assets/buddies/77851-gold.png",
      "portraitImage": "assets/buddies/77851-crop.jpg",
      "buddy": true,
      "buddyHero": "xyrella",
      "rule": "buffLowerAttackPlayedMinionAndImprove",
      "triggers": [
        "playMinion"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1,
        "improveStep": null
      },
      "goldParams": {
        "attack": 2,
        "health": 2,
        "improveStep": null
      },
      "englishArt": false
    },
    {
      "id": "buddy_113559",
      "ruleId": 113559,
      "name": "Крытые вагоны",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В начале вашего хода вы бросаете 6-гранный кубик и раскапываете заклинание из таверны выпавшего уровня.",
      "goldenText": "В начале вашего хода вы бросаете 2 6-гранных кубика и раскапываете по заклинанию из таверны каждого из выпавших уровней.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113559.png",
      "cardImage": "assets/buddies/113559.png",
      "goldCardImage": "assets/buddies/113559-gold.png",
      "goldenImage": "assets/buddies/113559-gold.png",
      "portraitImage": "assets/buddies/113559-crop.jpg",
      "buddy": true,
      "buddyHero": "snake-eyes",
      "rule": "rollAndDiscoverTavernSpell",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "dice": 1,
        "faces": 6
      },
      "goldParams": {
        "dice": 2,
        "faces": 6
      },
      "englishArt": true
    },
    {
      "id": "buddy_77857",
      "ruleId": 77857,
      "name": "Малыш И'Шарадж",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "После того как вы призываете существо вашего уровня, ваши существа получают +1/+1.",
      "goldenText": "После того как вы призываете существо вашего уровня, ваши существа получают +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77857.png",
      "cardImage": "assets/buddies/77857.png",
      "goldCardImage": "assets/buddies/77857-gold.png",
      "goldenImage": "assets/buddies/77857-gold.png",
      "portraitImage": "assets/buddies/77857-crop.jpg",
      "buddy": true,
      "buddyHero": "yshaarj",
      "rule": "buffBoardWhenSummonedOwnTier",
      "triggers": [
        "summonMinion"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77855",
      "ruleId": 77855,
      "name": "Валитрия Сноходица",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 1,
      "attack": 6,
      "health": 4,
      "keywords": [],
      "text": "Когда в вашей армии или в таверне появляется дракон, получает +1/+1.",
      "goldenText": "Когда в вашей армии или в таверне появляется дракон, получает +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77855.png",
      "cardImage": "assets/buddies/77855.png",
      "goldCardImage": "assets/buddies/77855-gold.png",
      "goldenImage": "assets/buddies/77855-gold.png",
      "portraitImage": "assets/buddies/77855-crop.jpg",
      "buddy": true,
      "buddyHero": "ysera",
      "rule": "gainStats",
      "triggers": [
        "dragonEntersShop",
        "dragonEntersWarband"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77626",
      "ruleId": 77626,
      "name": "Иллидари Затмения",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 6,
      "health": 3,
      "keywords": [],
      "text": "Ваше первое атаковавшее существо получает «Неуязвимость во время атаки» на одну атаку.",
      "goldenText": "Два ваших первых атаковавших существа получают «Неуязвимость во время атаки» на одну атаку.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77626.png",
      "cardImage": "assets/buddies/77626.png",
      "goldCardImage": "assets/buddies/77626-gold.png",
      "goldenImage": "assets/buddies/77626-gold.png",
      "portraitImage": "assets/buddies/77626-crop.jpg",
      "buddy": true,
      "buddyHero": "illidan-stormrage",
      "rule": "immuneFirstAttacks",
      "triggers": [
        "friendlyAttack"
      ],
      "normalParams": {
        "attacks": 1
      },
      "goldParams": {
        "attacks": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_113627",
      "ruleId": 113627,
      "name": "Импозантный трубадур",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 2,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "Когда вы применяете силу героя к существу, оно получает атаку в размере половины атаки этого компаньона. На следующем ходу эффект меняется на здоровье.",
      "goldenText": "Когда вы применяете силу героя к существу, оно получает атаку в размере атаки этого компаньона. На следующем ходу эффект меняется на здоровье.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113627.png",
      "cardImage": "assets/buddies/113627.png",
      "goldCardImage": "assets/buddies/113627-gold.png",
      "goldenImage": "assets/buddies/113627-gold.png",
      "portraitImage": "assets/buddies/113627-crop.jpg",
      "buddy": true,
      "buddyHero": "inge-the-iron-hymn",
      "rule": "buffPowerTargetByBuddyStats",
      "triggers": [
        "heroPowerTargeted"
      ],
      "normalParams": {
        "fraction": 0.5,
        "alternates": "attackHealth"
      },
      "goldParams": {
        "fraction": 1,
        "alternates": "attackHealth"
      },
      "englishArt": true
    },
    {
      "id": "buddy_82600",
      "ruleId": 82600,
      "name": "Подводный полотер",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Когда вы разыгрываете механизм, получает +3/+3.",
      "goldenText": "Когда вы разыгрываете механизм, получает +6/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/82600.png",
      "cardImage": "assets/buddies/82600.png",
      "goldCardImage": "assets/buddies/82600-gold.png",
      "goldenImage": "assets/buddies/82600-gold.png",
      "portraitImage": "assets/buddies/82600-crop.jpg",
      "buddy": true,
      "buddyHero": "ini-stormcoil",
      "rule": "gainStats",
      "triggers": [
        "playMech"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "englishArt": false
    },
    {
      "id": "buddy_77853",
      "ruleId": 77853,
      "name": "Послушник Йогг-Сарона",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 6,
      "health": 4,
      "keywords": [],
      "text": "В начале вашего хода вы крутите колесо Йогг-Сарона.",
      "goldenText": "В начале вашего хода вы крутите колесо Йогг-Сарона, а его эффект удваивается.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77853.png",
      "cardImage": "assets/buddies/77853.png",
      "goldCardImage": "assets/buddies/77853-gold.png",
      "goldenImage": "assets/buddies/77853-gold.png",
      "portraitImage": "assets/buddies/77853-crop.jpg",
      "buddy": true,
      "buddyHero": "yogg-saron-hopes-end",
      "rule": "spinYoggWheel",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "multiplier": 1
      },
      "goldParams": {
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77475",
      "ruleId": 77475,
      "name": "Щупальце К'Туна",
      "tribe": "aberration",
      "tribes": [
        "aberration"
      ],
      "tier": 2,
      "attack": 3,
      "health": 3,
      "keywords": [],
      "text": "Когда другое ваше существо получает прибавку к характеристикам, получает +1/+1 до следующего хода.",
      "goldenText": "Когда другое ваше существо получает прибавку к характеристикам, получает +2/+2 до следующего хода.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77475.png",
      "cardImage": "assets/buddies/77475.png",
      "goldCardImage": "assets/buddies/77475-gold.png",
      "goldenImage": "assets/buddies/77475-gold.png",
      "portraitImage": "assets/buddies/77475-crop.jpg",
      "buddy": true,
      "buddyHero": "cthun",
      "rule": "gainTemporaryStats",
      "triggers": [
        "otherFriendlyStatsGain"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1,
        "expires": "nextTurn"
      },
      "goldParams": {
        "attack": 2,
        "health": 2,
        "expires": "nextTurn"
      },
      "englishArt": false
    },
    {
      "id": "buddy_114598",
      "ruleId": 114598,
      "name": "Блестящий моряк",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 4,
      "health": 5,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит После обновления в таверне всегда появляется дополнительный пират.",
      "goldenText": "Божественный щит После обновления в таверне всегда появляются два дополнительных пирата.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/114598.png",
      "cardImage": "assets/buddies/114598.png",
      "goldCardImage": "assets/buddies/114598-gold.png",
      "goldenImage": "assets/buddies/114598-gold.png",
      "portraitImage": "assets/buddies/114598-crop.jpg",
      "buddy": true,
      "buddyHero": "capn-hoggarr",
      "rule": "addPirateShopMinion",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1,
        "shield": true
      },
      "goldParams": {
        "count": 2,
        "shield": true
      },
      "englishArt": true
    },
    {
      "id": "buddy_77776",
      "ruleId": 77776,
      "name": "Буйный претендент",
      "tribe": "neutral",
      "tribes": [],
      "tier": 6,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "«Никудышное сокровище» дает вам золото в количестве, равном уровню убранного существа.",
      "goldenText": "«Никудышное сокровище» дает вам золото в количестве, равном удвоенному уровню убранного существа.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77776.png",
      "cardImage": "assets/buddies/77776.png",
      "goldCardImage": "assets/buddies/77776-gold.png",
      "goldenImage": "assets/buddies/77776-gold.png",
      "portraitImage": "assets/buddies/77776-crop.jpg",
      "buddy": true,
      "buddyHero": "captain-hooktusk",
      "rule": "hooktuskGoldByRemovedTier",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "multiplier": 1
      },
      "goldParams": {
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77472",
      "ruleId": 77472,
      "name": "Дагвик Липышка",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 2,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода ваше случайное золотое существо получает +5/+5",
      "goldenText": "В конце вашего хода ваше случайное золотое существо получает +10/+10",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77472.png",
      "cardImage": "assets/buddies/77472.png",
      "goldCardImage": "assets/buddies/77472-gold.png",
      "goldenImage": "assets/buddies/77472-gold.png",
      "portraitImage": "assets/buddies/77472-crop.jpg",
      "buddy": true,
      "buddyHero": "captain-eudora",
      "rule": "buffRandomGoldenFriendly",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "attack": 5,
        "health": 5
      },
      "goldParams": {
        "attack": 10,
        "health": 10
      },
      "englishArt": false
    },
    {
      "id": "buddy_77778",
      "ruleId": 77778,
      "name": "Капитан Гордостанная",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 7,
      "health": 5,
      "keywords": [],
      "text": "В конце хода случайным образом улучшает «Убежденность».",
      "goldenText": "В конце хода случайным образом улучшает «Убежденность» дважды.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77778.png",
      "cardImage": "assets/buddies/77778.png",
      "goldCardImage": "assets/buddies/77778-gold.png",
      "goldenImage": "assets/buddies/77778-gold.png",
      "portraitImage": "assets/buddies/77778-crop.jpg",
      "buddy": true,
      "buddyHero": "cariel-roame",
      "rule": "improveConvictionRandomly",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "times": 1
      },
      "goldParams": {
        "times": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_122333",
      "ruleId": 122333,
      "name": "Сломанный рог",
      "tribe": "neutral",
      "tribes": [],
      "tier": 6,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы раскапываете зерга. Его характеристики становятся равны 6/6, и он не может мутировать.",
      "goldenText": "Когда вы продаете это существо, вы раскапываете двух зергов. Их характеристики становятся равны 6/6, и они не могут мутировать.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122333.png",
      "cardImage": "assets/buddies/122333.png",
      "goldCardImage": "assets/buddies/122333-gold.png",
      "goldenImage": "assets/buddies/122333-gold.png",
      "portraitImage": "assets/buddies/122333.png",
      "buddy": true,
      "buddyHero": "kerrigan-queen-of-blades",
      "rule": "discoverZergFixedStats",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "count": 1,
        "attack": 6,
        "health": 6,
        "disableMorph": true
      },
      "goldParams": {
        "count": 2,
        "attack": 6,
        "health": 6,
        "disableMorph": true
      },
      "englishArt": true
    },
    {
      "id": "buddy_122327",
      "ruleId": 122327,
      "name": "Мини-Зерек",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "Боевой клич: превращается в копию выбранного существа из таверны.",
      "goldenText": "Боевой клич: превращается в золотую копию выбранного существа из таверны.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122327.png",
      "cardImage": "assets/buddies/122327.png",
      "goldCardImage": "assets/buddies/122327-gold.png",
      "goldenImage": "assets/buddies/122327-gold.png",
      "portraitImage": "assets/buddies/122327.png",
      "buddy": true,
      "buddyHero": "zerek-master-cloner",
      "rule": "transformIntoShopTargetCopy",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "golden": false
      },
      "goldParams": {
        "golden": true
      },
      "englishArt": true,
      "playTarget": "any",
      "playSelf": false,
      "playZone": "shop"
    },
    {
      "id": "buddy_122325",
      "ruleId": 122325,
      "name": "Застежок",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: вы получаете полезную карту.",
      "goldenText": "Предсмертный хрип: вы получаете две полезные карты.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122325.png",
      "cardImage": "assets/buddies/122325.png",
      "goldCardImage": "assets/buddies/122325-gold.png",
      "goldenImage": "assets/buddies/122325-gold.png",
      "portraitImage": "assets/buddies/122325.png",
      "buddy": true,
      "buddyHero": "buttons",
      "rule": "getHelpfulCard",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77872",
      "ruleId": 77872,
      "name": "Су-шеф",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 1,
      "attack": 2,
      "health": 5,
      "keywords": [],
      "text": "Вы можете использовать силу героя еще один раз за ход.",
      "goldenText": "Вы можете использовать силу героя еще два раза за ход.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77872.png",
      "cardImage": "assets/buddies/77872.png",
      "goldCardImage": "assets/buddies/77872-gold.png",
      "goldenImage": "assets/buddies/77872-gold.png",
      "portraitImage": "assets/buddies/77872-crop.jpg",
      "buddy": true,
      "buddyHero": "cookie-the-cook",
      "rule": "extraPowerUsesPerTurn",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "extra": 1
      },
      "goldParams": {
        "extra": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77894",
      "ruleId": 77894,
      "name": "Защитник империи",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 3,
      "health": 4,
      "keywords": [],
      "text": "После того как вы применяете заклинание к другому вашему существу, вы также применяете его к этому существу. (Один раз за ход.)",
      "goldenText": "После того как вы применяете заклинание к другому вашему существу, вы также дважды применяете его к этому существу. (Один раз за ход.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77894.png",
      "cardImage": "assets/buddies/77894.png",
      "goldCardImage": "assets/buddies/77894-gold.png",
      "goldenImage": "assets/buddies/77894-gold.png",
      "portraitImage": "assets/buddies/77894-crop.jpg",
      "buddy": true,
      "buddyHero": "queen-azshara",
      "rule": "copySpellToSelf",
      "triggers": [
        "castTargetedSpell"
      ],
      "normalParams": {
        "casts": 1,
        "perTurn": 1
      },
      "goldParams": {
        "casts": 2,
        "perTurn": 1
      },
      "englishArt": true
    },
    {
      "id": "buddy_77629",
      "ruleId": 77629,
      "name": "Старейшина Тыгыдых",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Начало боя: если у вас под контролем 4 существа разных типов, получает наивысшие характеристики из вашей армии.",
      "goldenText": "Начало боя: если у вас под контролем 4 существа разных типов, получает удвоенные наивысшие характеристики из вашей армии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77629.png",
      "cardImage": "assets/buddies/77629.png",
      "goldCardImage": "assets/buddies/77629-gold.png",
      "goldenImage": "assets/buddies/77629-gold.png",
      "portraitImage": "assets/buddies/77629-crop.jpg",
      "buddy": true,
      "buddyHero": "queen-wagtoggle",
      "rule": "gainBoardMaximumStatsIfMenagerie",
      "triggers": [
        "startCombat"
      ],
      "normalParams": {
        "differentTypes": 4,
        "multiplier": 1
      },
      "goldParams": {
        "differentTypes": 4,
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77508",
      "ruleId": 77508,
      "name": "Бешеная мартышка",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 1,
      "attack": 1,
      "health": 4,
      "keywords": [],
      "text": "Когда вы продаёте это существо, оно кормит всех ваших существ одним бананом. После каждых 2 применённых заклинаний количество бананов увеличивается.",
      "goldenText": "Когда вы продаёте это существо, оно кормит всех ваших существ двумя бананами. После каждых 2 применённых заклинаний количество бананов увеличивается.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77508.png",
      "cardImage": "assets/buddies/77508.png",
      "goldCardImage": "assets/buddies/77508-gold.png",
      "goldenImage": "assets/buddies/77508-gold.png",
      "portraitImage": "assets/buddies/77508-crop.jpg",
      "buddy": true,
      "buddyHero": "king-mukla",
      "rule": "improveBananasThenFeedBoard",
      "triggers": [
        "castSpell",
        "onSellSelf"
      ],
      "normalParams": {
        "startBananas": 1,
        "spellsPerImprove": 2,
        "baseBanana": [
          1,
          1
        ]
      },
      "goldParams": {
        "startBananas": 2,
        "spellsPerImprove": 2,
        "baseBanana": [
          1,
          1
        ]
      },
      "englishArt": false
    },
    {
      "id": "buddy_98650",
      "ruleId": 98650,
      "name": "Воскожуть Оплывший",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "dragon"
      ],
      "tier": 4,
      "attack": 7,
      "health": 5,
      "keywords": [],
      "text": "Боевой клич: обновляет таверну, добавляя по существу самого высокого уровня из отрядов всех противников.",
      "goldenText": "Боевой клич: обновляет таверну, добавляя по существу самого высокого уровня из отрядов всех противников.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/98650.png",
      "cardImage": "assets/buddies/98650.png",
      "goldCardImage": "assets/buddies/98650-gold.png",
      "goldenImage": "assets/buddies/98650-gold.png",
      "portraitImage": "assets/buddies/98650-crop.jpg",
      "buddy": true,
      "buddyHero": "heistbaron-togwaggle",
      "rule": "refreshHighestTierOfEachOpponent",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "perOpponent": 1
      },
      "goldParams": {
        "perOpponent": 1
      },
      "englishArt": true
    },
    {
      "id": "buddy_77841",
      "ruleId": 77841,
      "name": "Псартас",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 2,
      "attack": 8,
      "health": 4,
      "keywords": [],
      "text": "Когда ваше существо перерождается, оно получает атаку этого существа.",
      "goldenText": "Когда ваше существо перерождается, оно получает удвоенную атаку этого существа.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77841.png",
      "cardImage": "assets/buddies/77841.png",
      "goldCardImage": "assets/buddies/77841-gold.png",
      "goldenImage": "assets/buddies/77841-gold.png",
      "portraitImage": "assets/buddies/77841-crop.jpg",
      "buddy": true,
      "buddyHero": "the-lich-king",
      "rule": "giveRebornMinionBuddyAttack",
      "triggers": [
        "friendlyReborn"
      ],
      "normalParams": {
        "multiplier": 1
      },
      "goldParams": {
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77833",
      "ruleId": 77833,
      "name": "Живец",
      "tribe": "beast",
      "tribes": [
        "beast",
        "pirate"
      ],
      "tier": 5,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы можете снова использовать силу героя.",
      "goldenText": "Когда вы продаете это существо, вы можете снова использовать силу героя.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77833.png",
      "cardImage": "assets/buddies/77833.png",
      "goldCardImage": "assets/buddies/77833-gold.png",
      "goldenImage": "assets/buddies/77833-gold.png",
      "portraitImage": "assets/buddies/77833-crop.jpg",
      "buddy": true,
      "buddyHero": "skycapn-kragg",
      "rule": "resetOncePerGameHeroPower",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "resets": 1
      },
      "goldParams": {
        "resets": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_77843",
      "ruleId": 77843,
      "name": "Владыка голубей",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 3,
      "health": 4,
      "keywords": [],
      "text": "Обновления таверны становятся бесплатными, если в ней нет существ, соответствующих вашей силе героя.",
      "goldenText": "Обновления таверны становятся бесплатными, если в ней нет существ, соответствующих вашей силе героя.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77843.png",
      "cardImage": "assets/buddies/77843.png",
      "goldCardImage": "assets/buddies/77843-gold.png",
      "goldenImage": "assets/buddies/77843-gold.png",
      "portraitImage": "assets/buddies/77843-crop.jpg",
      "buddy": true,
      "buddyHero": "the-rat-king",
      "rule": "freeRefreshIfNoCurrentTribeInShop",
      "triggers": [
        "refreshCost"
      ],
      "normalParams": {
        "cost": 0
      },
      "goldParams": {
        "cost": 0
      },
      "englishArt": false
    },
    {
      "id": "buddy_77796",
      "ruleId": 77796,
      "name": "Оживший кошмар",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 2,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы покупаете карту, существа в таверне получают +2/+2 до конца хода.",
      "goldenText": "Когда вы покупаете карту, существа в таверне получают +4/+4 до конца хода.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77796.png",
      "cardImage": "assets/buddies/77796.png",
      "goldCardImage": "assets/buddies/77796-gold.png",
      "goldenImage": "assets/buddies/77796-gold.png",
      "portraitImage": "assets/buddies/77796-crop.jpg",
      "buddy": true,
      "buddyHero": "kurtrus-ashfallen",
      "rule": "buffShopUntilEndTurn",
      "triggers": [
        "buyCard"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "expires": "endTurn"
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "expires": "endTurn"
      },
      "englishArt": false
    },
    {
      "id": "buddy_101458",
      "ruleId": 101458,
      "name": "Ветеран Кривого Клыка",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 1,
      "attack": 3,
      "health": 2,
      "keywords": [],
      "text": "Когда в таверне появляется существо с «Чародейством», вы получаете копию его заклинания.",
      "goldenText": "Когда в таверне появляется существо с «Чародейством», вы получаете 2 копии его заклинания.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101458.png",
      "cardImage": "assets/buddies/101458.png",
      "goldCardImage": "assets/buddies/101458-gold.png",
      "goldenImage": "assets/buddies/101458-gold.png",
      "portraitImage": "assets/buddies/101458-crop.jpg",
      "buddy": true,
      "buddyHero": "lady-vashj",
      "rule": "getSpellcraftCopy",
      "triggers": [
        "spellcraftMinionEntersShop"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_122335",
      "ruleId": 122335,
      "name": "Малорн",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "Получает +1/+1 за каждые 3 золотых, потраченных вами в этом матче.",
      "goldenText": "Получает +2/+2 за каждые 3 золотых, потраченных вами в этом матче.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122335.png",
      "cardImage": "assets/buddies/122335.png",
      "goldCardImage": "assets/buddies/122335-gold.png",
      "goldenImage": "assets/buddies/122335-gold.png",
      "portraitImage": "assets/buddies/122335.png",
      "buddy": true,
      "buddyHero": "forest-lord-cenarius",
      "rule": "gainStatsPerTotalGoldSpent",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "everyGold": 3,
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "everyGold": 3,
        "attack": 2,
        "health": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77510",
      "ruleId": 77510,
      "name": "Раскопанный прислужник",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 1,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Когда ваш герой получает урон, этот урон отменяется, а это существо получает характеристики, равные отменному урону.",
      "goldenText": "Когда ваш герой получает урон, этот урон отменяется, а это существо получает характеристики, равные удвоенному отменному урону.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77510.png",
      "cardImage": "assets/buddies/77510.png",
      "goldCardImage": "assets/buddies/77510-gold.png",
      "goldenImage": "assets/buddies/77510-gold.png",
      "portraitImage": "assets/buddies/77510-crop.jpg",
      "buddy": true,
      "buddyHero": "lich-bazhial",
      "rule": "preventHeroDamageAndGainStats",
      "triggers": [
        "heroWouldTakeDamage"
      ],
      "normalParams": {
        "prevent": true,
        "multiplier": 1
      },
      "goldParams": {
        "prevent": true,
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_123075",
      "ruleId": 123075,
      "name": "Панцирный камнестраж",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Первая награда за триплет на каждом ходу позволяет раскопать золотое существо. (Еще 1!)",
      "goldenText": "Первые две награды за триплет на каждом ходу позволяют раскопать золотое существо. (Еще 2!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/123075.png",
      "cardImage": "assets/buddies/123075.png",
      "goldCardImage": "assets/buddies/123075-gold.png",
      "goldenImage": "assets/buddies/123075-gold.png",
      "portraitImage": "assets/buddies/123075-crop.jpg",
      "buddy": true,
      "buddyHero": "loh-the-living-legend",
      "rule": "goldenTripleDiscovery",
      "triggers": [
        "tripleReward"
      ],
      "normalParams": {
        "perTurn": 1
      },
      "goldParams": {
        "perTurn": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77511",
      "ruleId": 77511,
      "name": "Подмастерье Барова",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 5,
      "health": 4,
      "keywords": [],
      "text": "Ваши монеты дают еще 1 золотой.",
      "goldenText": "Ваши монеты дают еще 2 золотых.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77511.png",
      "cardImage": "assets/buddies/77511.png",
      "goldCardImage": "assets/buddies/77511-gold.png",
      "goldenImage": "assets/buddies/77511-gold.png",
      "portraitImage": "assets/buddies/77511-crop.jpg",
      "buddy": true,
      "buddyHero": "lord-barov",
      "rule": "extraCoinGold",
      "triggers": [
        "playCoin"
      ],
      "normalParams": {
        "extraGold": 1
      },
      "goldParams": {
        "extraGold": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77798",
      "ruleId": 77798,
      "name": "Кил'рек",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 3,
      "health": 6,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете случайного демона.",
      "goldenText": "Провокация. Предсмертный хрип: вы получаете 2 случайных демонов.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77798.png",
      "cardImage": "assets/buddies/77798.png",
      "goldCardImage": "assets/buddies/77798-gold.png",
      "goldenImage": "assets/buddies/77798-gold.png",
      "portraitImage": "assets/buddies/77798-crop.jpg",
      "buddy": true,
      "buddyHero": "lord-jaraxxus",
      "rule": "getRandomDemon",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "taunt": true
      },
      "goldParams": {
        "count": 2,
        "taunt": true
      },
      "englishArt": false
    },
    {
      "id": "buddy_77817",
      "ruleId": 77817,
      "name": "Поганчик",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода существо слева получает +1 к здоровью. (Улучшается за каждую единицу здоровья, потерянную вашим героем!)",
      "goldenText": "В конце хода существа по обе стороны получают +1 к здоровью. (Улучшается за каждую единицу здоровья, потерянную вашим героем!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77817.png",
      "cardImage": "assets/buddies/77817.png",
      "goldCardImage": "assets/buddies/77817-gold.png",
      "goldenImage": "assets/buddies/77817-gold.png",
      "portraitImage": "assets/buddies/77817-crop.jpg",
      "buddy": true,
      "buddyHero": "patchwerk",
      "rule": "buffNeighborMissingHeroHealth",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "side": "left",
        "base": 1,
        "perMissingHealth": 1
      },
      "goldParams": {
        "side": "both",
        "base": 1,
        "perMissingHealth": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_113635",
      "ruleId": 113635,
      "name": "Мистер Чу",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В конце хода вы получаете существо самого высокого уровня из своей таверны. (Локальное правило.)",
      "goldenText": "В конце хода вы получаете двух существ самых высоких уровней из своей таверны. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113635.png",
      "cardImage": "assets/buddies/113635.png",
      "goldCardImage": "assets/buddies/113635-gold.png",
      "goldenImage": "assets/buddies/113635-gold.png",
      "portraitImage": "assets/buddies/113635-crop.jpg",
      "buddy": true,
      "buddyHero": "madam-goya",
      "rule": "passHighestTierShopMinion",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_77800",
      "ruleId": 77800,
      "name": "Темная стражница",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Боевой клич: ваша следующая сила героя сделает существо золотым.",
      "goldenText": "Боевой клич: 2 ваши следующие силы героя сделают существо золотым.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77800.png",
      "cardImage": "assets/buddies/77800.png",
      "goldCardImage": "assets/buddies/77800-gold.png",
      "goldenImage": "assets/buddies/77800-gold.png",
      "portraitImage": "assets/buddies/77800-crop.jpg",
      "buddy": true,
      "buddyHero": "maiev-shadowsong",
      "rule": "nextMaievPowerGolden",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "charges": 1
      },
      "goldParams": {
        "charges": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77723",
      "ruleId": 77723,
      "name": "Повелительница Нексуса",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "«Чародейское превращение» заменяет карту на другую, уровнем выше.",
      "goldenText": "«Чародейское превращение» заменяет карту на другую, на два уровня выше.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77723.png",
      "cardImage": "assets/buddies/77723.png",
      "goldCardImage": "assets/buddies/77723-gold.png",
      "goldenImage": "assets/buddies/77723-gold.png",
      "portraitImage": "assets/buddies/77723-crop.jpg",
      "buddy": true,
      "buddyHero": "malygos",
      "rule": "malygosHigherTier",
      "triggers": [
        "heroPowerModifier"
      ],
      "normalParams": {
        "tierOffset": 1
      },
      "goldParams": {
        "tierOffset": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77514",
      "ruleId": 77514,
      "name": "Лэй Огненная Лапа",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "В начале хода вы получаете компаньона, связанного с силой героя.",
      "goldenText": "В начале хода вы получаете 2 копии компаньона, связанного с силой героя.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77514.png",
      "cardImage": "assets/buddies/77514.png",
      "goldCardImage": "assets/buddies/77514-gold.png",
      "goldenImage": "assets/buddies/77514-gold.png",
      "portraitImage": "assets/buddies/77514-crop.jpg",
      "buddy": true,
      "buddyHero": "master-nguyen",
      "rule": "getBuddyOfCurrentPower",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_122323",
      "ruleId": 122323,
      "name": "Фантастический коридорный",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода вы получаете полезную карту.",
      "goldenText": "В конце вашего хода вы получаете две полезные карты.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122323.png",
      "cardImage": "assets/buddies/122323.png",
      "goldCardImage": "assets/buddies/122323-gold.png",
      "goldenImage": "assets/buddies/122323-gold.png",
      "portraitImage": "assets/buddies/122323.png",
      "buddy": true,
      "buddyHero": "marin-the-manager",
      "rule": "getHelpfulCard",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_101973",
      "ruleId": 101973,
      "name": "Медусилятор",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 1,
      "attack": 3,
      "health": 3,
      "keywords": [],
      "text": "После того как вы вербуете существо, получает +3/+3 за каждое его бонусное свойство.",
      "goldenText": "После того как вы вербуете существо, получает +6/+6 за каждое его бонусное свойство.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101973.png",
      "cardImage": "assets/buddies/101973.png",
      "goldCardImage": "assets/buddies/101973-gold.png",
      "goldenImage": "assets/buddies/101973-gold.png",
      "portraitImage": "assets/buddies/101973-crop.jpg",
      "buddy": true,
      "buddyHero": "enhance-o-mechano",
      "rule": "gainPerBoughtBonusKeyword",
      "triggers": [
        "buyMinion"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "englishArt": true
    },
    {
      "id": "buddy_77805",
      "ruleId": 77805,
      "name": "Элементиевая бомбелка",
      "tribe": "mech",
      "tribes": [
        "mech",
        "beast"
      ],
      "tier": 4,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Предсмертный хрип: наносит 4 ед. урона случайному существу противника за каждый ваш механизм, погибший в этом бою.",
      "goldenText": "Предсмертный хрип: наносит 8 ед. урона случайному существу противника за каждый ваш механизм, погибший в этом бою.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77805.png",
      "cardImage": "assets/buddies/77805.png",
      "goldCardImage": "assets/buddies/77805-gold.png",
      "goldenImage": "assets/buddies/77805-gold.png",
      "portraitImage": "assets/buddies/77805-crop.jpg",
      "buddy": true,
      "buddyHero": "millificent-manastorm",
      "rule": "damageRandomEnemyPerFriendlyMechDeath",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "damagePerMech": 4
      },
      "goldParams": {
        "damagePerMech": 8
      },
      "englishArt": false
    },
    {
      "id": "buddy_77803",
      "ruleId": 77803,
      "name": "Магнус Манашторм",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Два обновления на каждом ходу становятся бесплатными. (Еще 0!)",
      "goldenText": "Четыре обновления на каждом ходу становятся бесплатными. (Еще 0!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77803.png",
      "cardImage": "assets/buddies/77803.png",
      "goldCardImage": "assets/buddies/77803-gold.png",
      "goldenImage": "assets/buddies/77803-gold.png",
      "portraitImage": "assets/buddies/77803-crop.jpg",
      "buddy": true,
      "buddyHero": "millhouse-manastorm",
      "rule": "freeRefreshCharges",
      "triggers": [
        "refreshCost"
      ],
      "normalParams": {
        "perTurn": 2
      },
      "goldParams": {
        "perTurn": 4
      },
      "englishArt": false
    },
    {
      "id": "buddy_77807",
      "ruleId": 77807,
      "name": "Коро'Тышка",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [],
      "text": "В начале вашего хода вы получаете простое существо из армии оппонента с самым низким здоровьем.",
      "goldenText": "В начале вашего хода вы получаете двух простых существ из армии оппонента с самым низким здоровьем.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77807.png",
      "cardImage": "assets/buddies/77807.png",
      "goldCardImage": "assets/buddies/77807-gold.png",
      "goldenImage": "assets/buddies/77807-gold.png",
      "portraitImage": "assets/buddies/77807-crop.jpg",
      "buddy": true,
      "buddyHero": "mr-bigglesworth",
      "rule": "getPlainMinionFromLowestHealthOpponent",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_101349",
      "ruleId": 101349,
      "name": "Разведчик талантов",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Боевой клич: делает компаньона золотым.",
      "goldenText": "Боевой клич: делает 2 компаньонов золотыми.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101349.png",
      "cardImage": "assets/buddies/101349.png",
      "goldCardImage": "assets/buddies/101349-gold.png",
      "goldenImage": "assets/buddies/101349-gold.png",
      "portraitImage": "assets/buddies/101349-crop.jpg",
      "buddy": true,
      "buddyHero": "etc-band-manager",
      "rule": "makeBuddyGolden",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "targets": 1
      },
      "goldParams": {
        "targets": 2
      },
      "englishArt": true,
      "playTarget": "any",
      "playSelf": false
    },
    {
      "id": "buddy_98656",
      "ruleId": 98656,
      "name": "Кватсон",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 2,
      "attack": 2,
      "health": 5,
      "keywords": [],
      "text": "Когда вы правильно угадываете существо с помощью «Наемного детектива», вы также получаете простую копию этого существа.",
      "goldenText": "Когда вы правильно угадываете существо с помощью «Наемного детектива», вы также получаете 2 простые копии этого существа.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/98656.png",
      "cardImage": "assets/buddies/98656.png",
      "goldCardImage": "assets/buddies/98656-gold.png",
      "goldenImage": "assets/buddies/98656-gold.png",
      "portraitImage": "assets/buddies/98656-crop.jpg",
      "buddy": true,
      "buddyHero": "murloc-holmes",
      "rule": "getGuessedPlainMinion",
      "triggers": [
        "heroPowerCorrectGuess"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77809",
      "ruleId": 77809,
      "name": "Эктоплазма кошмаров",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Когда вы «Пожираете» это существо, его характеристики получает еще 1 существо.",
      "goldenText": "Когда вы «Пожираете» это существо, его характеристики получают еще 2 существа.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77809.png",
      "cardImage": "assets/buddies/77809.png",
      "goldCardImage": "assets/buddies/77809-gold.png",
      "goldenImage": "assets/buddies/77809-gold.png",
      "portraitImage": "assets/buddies/77809-crop.jpg",
      "buddy": true,
      "buddyHero": "mutanus-the-devourer",
      "rule": "spreadDevouredStatsToExtraMinions",
      "triggers": [
        "heroPowerDevourSelf"
      ],
      "normalParams": {
        "extraTargets": 1
      },
      "goldParams": {
        "extraTargets": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77811",
      "ruleId": 77811,
      "name": "Малыш Н'Зот",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 8,
      "health": 4,
      "keywords": [],
      "text": "Боевой клич: ваше существо с «Предсмертным хрипом» становится золотым.",
      "goldenText": "Боевой клич: все ваши существа с «Предсмертным хрипом» становятся золотыми.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77811.png",
      "cardImage": "assets/buddies/77811.png",
      "goldCardImage": "assets/buddies/77811-gold.png",
      "goldenImage": "assets/buddies/77811-gold.png",
      "portraitImage": "assets/buddies/77811-crop.jpg",
      "buddy": true,
      "buddyHero": "nzoth",
      "rule": "makeDeathrattleFriendlyGolden",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "targets": 1
      },
      "goldParams": {
        "targets": "all"
      },
      "englishArt": false,
      "playTarget": "any",
      "playSelf": false
    },
    {
      "id": "buddy_77780",
      "ruleId": 77780,
      "name": "Снежный элементаль",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [],
      "text": "Добавляет в таверну еще одного замороженного элементаля после обновления.",
      "goldenText": "Добавляет в таверну еще 2 замороженных элементалей после обновления.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77780.png",
      "cardImage": "assets/buddies/77780.png",
      "goldCardImage": "assets/buddies/77780-gold.png",
      "goldenImage": "assets/buddies/77780-gold.png",
      "portraitImage": "assets/buddies/77780-crop.jpg",
      "buddy": true,
      "buddyHero": "chenvaala",
      "rule": "addFrozenElementalsToShop",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1,
        "frozen": true
      },
      "goldParams": {
        "count": 2,
        "frozen": true
      },
      "englishArt": false
    },
    {
      "id": "buddy_77512",
      "ruleId": 77512,
      "name": "Хроми",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "При первом обновлении за ход существа в таверне получают +X/+X, где X — её уровень. (Локальное правило.)",
      "goldenText": "При первых двух обновлениях за ход существа в таверне получают +2X/+2X, где X — её уровень. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77512.png",
      "cardImage": "assets/buddies/77512.png",
      "goldCardImage": "assets/buddies/77512-gold.png",
      "goldenImage": "assets/buddies/77512-gold.png",
      "portraitImage": "assets/buddies/77512-crop.jpg",
      "buddy": true,
      "buddyHero": "nozdormu",
      "rule": "helpfulRefresh",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "perTurn": 1
      },
      "goldParams": {
        "perTurn": 2
      },
      "englishArt": false,
      "adapted": true
    },
    {
      "id": "buddy_98635",
      "ruleId": 98635,
      "name": "Тамузо",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "После того как вы призываете существо во время боя, его характеристики удваиваются.",
      "goldenText": "После того как вы призываете существо во время боя, его характеристики утраиваются.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/98635.png",
      "cardImage": "assets/buddies/98635.png",
      "goldCardImage": "assets/buddies/98635-gold.png",
      "goldenImage": "assets/buddies/98635-gold.png",
      "portraitImage": "assets/buddies/98635-crop.jpg",
      "buddy": true,
      "buddyHero": "ozumat",
      "rule": "multiplySummonedMinionStats",
      "triggers": [
        "summonInCombat"
      ],
      "normalParams": {
        "multiplier": 2
      },
      "goldParams": {
        "multiplier": 3
      },
      "englishArt": true
    },
    {
      "id": "buddy_77890",
      "ruleId": 77890,
      "name": "Туча дракончиков",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 4,
      "health": 2,
      "keywords": [],
      "text": "Когда вы призываете дракончика, навсегда получает +2/+2.",
      "goldenText": "Когда вы призываете дракончика, навсегда получает +4/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77890.png",
      "cardImage": "assets/buddies/77890.png",
      "goldCardImage": "assets/buddies/77890-gold.png",
      "goldenImage": "assets/buddies/77890-gold.png",
      "portraitImage": "assets/buddies/77890-crop.jpg",
      "buddy": true,
      "buddyHero": "onyxia",
      "rule": "gainStatsPermanently",
      "triggers": [
        "whelpSummoned"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "englishArt": false
    },
    {
      "id": "buddy_77819",
      "ruleId": 77819,
      "name": "Страж титанов",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 5,
      "health": 2,
      "keywords": [],
      "text": "Когда другое существо у вас в руке или на поле боя получает здоровье, также получает его.",
      "goldenText": "Когда другое существо у вас в руке или на поле боя получает здоровье, также получает его в удвоенном размере.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77819.png",
      "cardImage": "assets/buddies/77819.png",
      "goldCardImage": "assets/buddies/77819-gold.png",
      "goldenImage": "assets/buddies/77819-gold.png",
      "portraitImage": "assets/buddies/77819-crop.jpg",
      "buddy": true,
      "buddyHero": "pyramad",
      "rule": "gainSameHealth",
      "triggers": [
        "otherMinionHealthGain"
      ],
      "normalParams": {
        "multiplier": 1,
        "scope": [
          "hand",
          "board"
        ]
      },
      "goldParams": {
        "multiplier": 2,
        "scope": [
          "hand",
          "board"
        ]
      },
      "englishArt": false
    },
    {
      "id": "buddy_77815",
      "ruleId": 77815,
      "name": "Клыкарр-налетчик",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Боевой клич, предсмертный хрип и боевой раж: вы получаете случайную карту вознаграждения.",
      "goldenText": "Боевой клич, предсмертный хрип и боевой раж: вы получаете 2 случайные карты вознаграждения.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": true,
      "icon": "⧖",
      "image": "assets/buddies/77815.png",
      "cardImage": "assets/buddies/77815.png",
      "goldCardImage": "assets/buddies/77815-gold.png",
      "goldenImage": "assets/buddies/77815-gold.png",
      "portraitImage": "assets/buddies/77815-crop.jpg",
      "buddy": true,
      "buddyHero": "patches-the-pirate",
      "rule": "getRandomBounty",
      "triggers": [
        "battlecry",
        "deathrattle",
        "rally"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_82604",
      "ruleId": 82604,
      "name": "Подводный шеф-повар",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 4,
      "health": 3,
      "keywords": [],
      "text": "Боевой клич: вы получаете случайное существо 1, 3 и 5 уровня таверны.",
      "goldenText": "Боевой клич: вы получаете по 2 случайных существа 1, 3 и 5 уровня таверны.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/82604.png",
      "cardImage": "assets/buddies/82604.png",
      "goldCardImage": "assets/buddies/82604-gold.png",
      "goldenImage": "assets/buddies/82604-gold.png",
      "portraitImage": "assets/buddies/82604-crop.jpg",
      "buddy": true,
      "buddyHero": "ambassador-faelin",
      "rule": "getMinionsAtFixedTiers",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "tiers": [
          1,
          3,
          5
        ],
        "perTier": 1
      },
      "goldParams": {
        "tiers": [
          1,
          3,
          5
        ],
        "perTier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_122331",
      "ruleId": 122331,
      "name": "Солнцементаль Запределья",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 4,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Боевой клич: вы раскапываете заклинание таверны любого уровня стоимостью (3) или больше.",
      "goldenText": "Боевой клич: вы раскапываете два заклинания таверны любого уровня стоимостью (3) или больше.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122331.png",
      "cardImage": "assets/buddies/122331.png",
      "goldCardImage": "assets/buddies/122331-gold.png",
      "goldenImage": "assets/buddies/122331-gold.png",
      "portraitImage": "assets/buddies/122331.png",
      "buddy": true,
      "buddyHero": "farseer-nobundo",
      "rule": "discoverTavernSpellMinCost",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "count": 1,
        "minCost": 3,
        "anyTier": true
      },
      "goldParams": {
        "count": 2,
        "minCost": 3,
        "anyTier": true
      },
      "englishArt": true
    },
    {
      "id": "buddy_77847",
      "ruleId": 77847,
      "name": "Шеф Трюмных Вод",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода увеличивает максимальное количество золота на 1.",
      "goldenText": "В конце вашего хода увеличивает максимальное количество золота на 2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77847.png",
      "cardImage": "assets/buddies/77847.png",
      "goldCardImage": "assets/buddies/77847-gold.png",
      "goldenImage": "assets/buddies/77847-gold.png",
      "portraitImage": "assets/buddies/77847-crop.jpg",
      "buddy": true,
      "buddyHero": "trade-prince-gallywix",
      "rule": "increaseMaxGold",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "amount": 1
      },
      "goldParams": {
        "amount": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77794",
      "ruleId": 77794,
      "name": "Центурион Багровой Длани",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 3,
      "health": 3,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит После срабатывания «Зеленеющих сфер» получает характеристики последнего купленного вами существа.",
      "goldenText": "Божественный щит После срабатывания «Зеленеющих сфер» получает удвоенные характеристики последнего купленного вами существа.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77794.png",
      "cardImage": "assets/buddies/77794.png",
      "goldCardImage": "assets/buddies/77794-gold.png",
      "goldenImage": "assets/buddies/77794-gold.png",
      "portraitImage": "assets/buddies/77794-crop.jpg",
      "buddy": true,
      "buddyHero": "kaelthas-sunstrider",
      "rule": "gainLastBoughtStats",
      "triggers": [
        "verdantSpheresTriggered"
      ],
      "normalParams": {
        "multiplier": 1,
        "shield": true
      },
      "goldParams": {
        "multiplier": 2,
        "shield": true
      },
      "englishArt": false
    },
    {
      "id": "buddy_101442",
      "ruleId": 101442,
      "name": "Тухлопуз",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 6,
      "health": 2,
      "keywords": [],
      "text": "Предсмертный хрип: призывает и добавляет в руку создание из двух случайных доступных нежитей с предсмертным хрипом. (Локальное правило.)",
      "goldenText": "Предсмертный хрип: дважды призывает и добавляет в руку такое создание. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101442.png",
      "cardImage": "assets/buddies/101442.png",
      "goldCardImage": "assets/buddies/101442-gold.png",
      "goldenImage": "assets/buddies/101442-gold.png",
      "portraitImage": "assets/buddies/101442-crop.jpg",
      "buddy": true,
      "buddyHero": "professor-putricide",
      "rule": "summonAndGetUndeadCreation",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_77821",
      "ruleId": 77821,
      "name": "Люцифрон",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "Ваши эффекты конца хода срабатывают еще один раз.",
      "goldenText": "Ваши эффекты конца хода срабатывают еще 2 раза.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77821.png",
      "cardImage": "assets/buddies/77821.png",
      "goldCardImage": "assets/buddies/77821-gold.png",
      "goldenImage": "assets/buddies/77821-gold.png",
      "portraitImage": "assets/buddies/77821-crop.jpg",
      "buddy": true,
      "buddyHero": "ragnaros-the-firelord",
      "rule": "extraEndTurnTriggers",
      "triggers": [
        "endTurnMultiplier"
      ],
      "normalParams": {
        "extra": 1
      },
      "goldParams": {
        "extra": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77823",
      "ruleId": 77823,
      "name": "Фонарщик",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 4,
      "keywords": [],
      "text": "В конце хода вы получаете 2 случайных заклинания таверны, повышающих характеристики.",
      "goldenText": "В конце хода вы получаете 4 случайных заклинания таверны, повышающих характеристики.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77823.png",
      "cardImage": "assets/buddies/77823.png",
      "goldCardImage": "assets/buddies/77823-gold.png",
      "goldenImage": "assets/buddies/77823-gold.png",
      "portraitImage": "assets/buddies/77823-crop.jpg",
      "buddy": true,
      "buddyHero": "rakanishu",
      "rule": "getRandomStatsTavernSpell",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "count": 2
      },
      "goldParams": {
        "count": 4
      },
      "englishArt": false
    },
    {
      "id": "buddy_77825",
      "ruleId": 77825,
      "name": "Старший знаток гробниц",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 5,
      "health": 1,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: делает ваше крайнее правое существо золотым.",
      "goldenText": "Провокация. Предсмертный хрип: делает ваше крайнее правое существо и соседнее с ним золотыми.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77825.png",
      "cardImage": "assets/buddies/77825.png",
      "goldCardImage": "assets/buddies/77825-gold.png",
      "goldenImage": "assets/buddies/77825-gold.png",
      "portraitImage": "assets/buddies/77825-crop.jpg",
      "buddy": true,
      "buddyHero": "reno-jackson",
      "rule": "goldenRightmostFriendly",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "targets": 1,
        "taunt": true
      },
      "goldParams": {
        "targets": 2,
        "taunt": true
      },
      "englishArt": false
    },
    {
      "id": "buddy_113629",
      "ruleId": 113629,
      "name": "Акали, рок-люторог",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце каждого второго хода вы получаете простую копию крайней левой карты в руке.",
      "goldenText": "В конце каждого хода вы получаете простую копию крайней левой карты в руке.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113629.png",
      "cardImage": "assets/buddies/113629.png",
      "goldCardImage": "assets/buddies/113629-gold.png",
      "goldenImage": "assets/buddies/113629-gold.png",
      "portraitImage": "assets/buddies/113629-crop.jpg",
      "buddy": true,
      "buddyHero": "rock-master-voone",
      "rule": "plainCopyLeftmostHandCard",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "everyTurns": 2,
        "count": 1
      },
      "goldParams": {
        "everyTurns": 1,
        "count": 1
      },
      "englishArt": true
    },
    {
      "id": "buddy_77876",
      "ruleId": 77876,
      "name": "Могучий Ледорык",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 6,
      "health": 2,
      "keywords": [],
      "text": "После того как ваше существо убивает противника, навсегда получает +3 к здоровью.",
      "goldenText": "После того как ваше существо убивает противника, навсегда получает +6 к здоровью.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77876.png",
      "cardImage": "assets/buddies/77876.png",
      "goldCardImage": "assets/buddies/77876-gold.png",
      "goldenImage": "assets/buddies/77876-gold.png",
      "portraitImage": "assets/buddies/77876-crop.jpg",
      "buddy": true,
      "buddyHero": "rokara",
      "rule": "buffKillerHealthPermanently",
      "triggers": [
        "friendlyKill"
      ],
      "normalParams": {
        "health": 3
      },
      "goldParams": {
        "health": 6
      },
      "englishArt": false
    },
    {
      "id": "buddy_77829",
      "ruleId": 77829,
      "name": "Бурт",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 6,
      "health": 7,
      "keywords": [],
      "text": "Когда вы раскапываете существо, оно получает +2/+2, а этот эффект улучшается.",
      "goldenText": "Когда вы раскапываете существо, оно получает +4/+4, а этот эффект улучшается.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77829.png",
      "cardImage": "assets/buddies/77829.png",
      "goldCardImage": "assets/buddies/77829-gold.png",
      "goldenImage": "assets/buddies/77829-gold.png",
      "portraitImage": "assets/buddies/77829-crop.jpg",
      "buddy": true,
      "buddyHero": "silas-darkmoon",
      "rule": "buffDiscoveredAndImprove",
      "triggers": [
        "discoverMinion"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "improveStep": null
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "improveStep": null
      },
      "englishArt": false
    },
    {
      "id": "buddy_77502",
      "ruleId": 77502,
      "name": "Бродячий древень",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 3,
      "health": 9,
      "keywords": [],
      "text": "Когда ваше существо с провокацией атакуют, ваши существа навсегда получают +1/+1.",
      "goldenText": "Когда ваше существо с провокацией атакуют, ваши существа навсегда получают +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77502.png",
      "cardImage": "assets/buddies/77502.png",
      "goldCardImage": "assets/buddies/77502-gold.png",
      "goldenImage": "assets/buddies/77502-gold.png",
      "portraitImage": "assets/buddies/77502-crop.jpg",
      "buddy": true,
      "buddyHero": "greybough",
      "rule": "buffBoardPermanently",
      "triggers": [
        "friendlyTauntAttacked"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_98660",
      "ruleId": 98660,
      "name": "Натанос Гнилостень",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 6,
      "health": 7,
      "keywords": [],
      "text": "Боевой клич: вы продаете свое существо и поровну делите его характеристики между соседними существами.",
      "goldenText": "Боевой клич: вы продаете свое существо и поровну делите его удвоенные характеристики между соседними существами.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/98660.png",
      "cardImage": "assets/buddies/98660.png",
      "goldCardImage": "assets/buddies/98660-gold.png",
      "goldenImage": "assets/buddies/98660-gold.png",
      "portraitImage": "assets/buddies/98660-crop.jpg",
      "buddy": true,
      "buddyHero": "sylvanas-windrunner",
      "rule": "sellTargetSplitStatsToNeighbors",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "statsMultiplier": 1,
        "split": "evenly"
      },
      "goldParams": {
        "statsMultiplier": 2,
        "split": "evenly"
      },
      "englishArt": true,
      "playTarget": "any",
      "playSelf": false
    },
    {
      "id": "buddy_77724",
      "ruleId": 77724,
      "name": "Оттаявший защитник",
      "tribe": "neutral",
      "tribes": [],
      "tier": 6,
      "attack": 4,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода делает случайное замороженное существо в таверне золотым.",
      "goldenText": "В конце вашего хода делает 2 случайных замороженных существ в таверне золотыми.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77724.png",
      "cardImage": "assets/buddies/77724.png",
      "goldCardImage": "assets/buddies/77724-gold.png",
      "goldenImage": "assets/buddies/77724-gold.png",
      "portraitImage": "assets/buddies/77724-crop.jpg",
      "buddy": true,
      "buddyHero": "sindragosa",
      "rule": "goldenRandomFrozenShopMinion",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_101435",
      "ruleId": 101435,
      "name": "Скользкий аристократ",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы раскапываете задание. Выполните его, чтобы получить кошель с 8 монетами.",
      "goldenText": "Когда вы продаете это существо, вы раскапываете задание. Выполните его, чтобы получить кошель с 16 монетами.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101435.png",
      "cardImage": "assets/buddies/101435.png",
      "goldCardImage": "assets/buddies/101435-gold.png",
      "goldenImage": "assets/buddies/101435-gold.png",
      "portraitImage": "assets/buddies/101435-crop.jpg",
      "buddy": true,
      "buddyHero": "sire-denathrius",
      "rule": "discoverQuestForGoldPouch",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "rewardGold": 8
      },
      "goldParams": {
        "rewardGold": 16
      },
      "englishArt": true
    },
    {
      "id": "buddy_77870",
      "ruleId": 77870,
      "name": "Тюремщик Телвотер",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 2,
      "health": 6,
      "keywords": [],
      "text": "В начале вашего хода вы получаете компаньона вашего следующего оппонента.",
      "goldenText": "В начале вашего хода вы получаете 2 компаньонов вашего следующего оппонента.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77870.png",
      "cardImage": "assets/buddies/77870.png",
      "goldCardImage": "assets/buddies/77870-gold.png",
      "goldenImage": "assets/buddies/77870-gold.png",
      "portraitImage": "assets/buddies/77870-crop.jpg",
      "buddy": true,
      "buddyHero": "scabbs-cutterbutter",
      "rule": "getNextOpponentBuddy",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77782",
      "ruleId": 77782,
      "name": "Синестра",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 2,
      "attack": 2,
      "health": 6,
      "keywords": [],
      "text": "Когда ваше существо получает прибавку к атаке в ходе боя, оно навсегда получает +1 к здоровью.",
      "goldenText": "Когда ваше существо получает прибавку к атаке в ходе боя, оно навсегда получает +2 к здоровью.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77782.png",
      "cardImage": "assets/buddies/77782.png",
      "goldCardImage": "assets/buddies/77782-gold.png",
      "goldenImage": "assets/buddies/77782-gold.png",
      "portraitImage": "assets/buddies/77782-crop.jpg",
      "buddy": true,
      "buddyHero": "deathwing",
      "rule": "buffSameMinionHealthPermanently",
      "triggers": [
        "friendlyAttackGainInCombat"
      ],
      "normalParams": {
        "health": 1
      },
      "goldParams": {
        "health": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77837",
      "ruleId": 77837,
      "name": "Месиво",
      "tribe": "all",
      "tribes": [
        "all"
      ],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда ваше Слияние получает прибавку к характеристикам, это существо получает такую же прибавку.",
      "goldenText": "Когда ваше Слияние получает прибавку к характеристикам, это существо получает такую же прибавку дважды.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77837.png",
      "cardImage": "assets/buddies/77837.png",
      "goldCardImage": "assets/buddies/77837-gold.png",
      "goldenImage": "assets/buddies/77837-gold.png",
      "portraitImage": "assets/buddies/77837-crop.jpg",
      "buddy": true,
      "buddyHero": "the-curator",
      "rule": "gainSameStats",
      "triggers": [
        "amalgamStatsGain"
      ],
      "normalParams": {
        "multiplier": 1
      },
      "goldParams": {
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77874",
      "ruleId": 77874,
      "name": "Пилотируемый вихретрон",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 4,
      "attack": 6,
      "health": 4,
      "keywords": [],
      "text": "Начало боя: копирует два крайних левых «Предсмертных хрипа» (кроме других вихретронов).",
      "goldenText": "Начало боя: дважды копирует два крайних левых «Предсмертных хрипа» (кроме других вихретронов).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77874.png",
      "cardImage": "assets/buddies/77874.png",
      "goldCardImage": "assets/buddies/77874-gold.png",
      "goldenImage": "assets/buddies/77874-gold.png",
      "portraitImage": "assets/buddies/77874-crop.jpg",
      "buddy": true,
      "buddyHero": "sneed",
      "rule": "copyLeftmostDeathrattles",
      "triggers": [
        "startCombat"
      ],
      "normalParams": {
        "sources": 2,
        "repeats": 1,
        "excludeId": 77874
      },
      "goldParams": {
        "sources": 2,
        "repeats": 2,
        "excludeId": 77874
      },
      "englishArt": false
    },
    {
      "id": "buddy_77493",
      "ruleId": 77493,
      "name": "Вечнозеленый ботани",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 8,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода вы кладете в руку случайное существо из таверны вашего уровня.",
      "goldenText": "В конце вашего хода вы кладете в руку двух случайных существ из таверны вашего уровня.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77493.png",
      "cardImage": "assets/buddies/77493.png",
      "goldCardImage": "assets/buddies/77493-gold.png",
      "goldenImage": "assets/buddies/77493-gold.png",
      "portraitImage": "assets/buddies/77493-crop.jpg",
      "buddy": true,
      "buddyHero": "forest-warden-omu",
      "rule": "getRandomMinionAtOwnTier",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77470",
      "ruleId": 77470,
      "name": "Верный подручный",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "Когда вы убиваете второе существо в каждом бою, вы кладете в руку его простую копию.",
      "goldenText": "Когда вы убиваете второе существо в каждом бою, вы кладете в руку 2 его простые копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77470.png",
      "cardImage": "assets/buddies/77470.png",
      "goldCardImage": "assets/buddies/77470-gold.png",
      "goldenImage": "assets/buddies/77470-gold.png",
      "portraitImage": "assets/buddies/77470-crop.jpg",
      "buddy": true,
      "buddyHero": "arch-villain-rafaam",
      "rule": "getKilledMinionPlainCopy",
      "triggers": [
        "secondEnemyKilledInCombat"
      ],
      "normalParams": {
        "killNumber": 2,
        "count": 1
      },
      "goldParams": {
        "killNumber": 2,
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77831",
      "ruleId": 77831,
      "name": "Могучий скакун Максвелл",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 4,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы получаете компаньона, соответствующего силе вашего героя.",
      "goldenText": "Когда вы продаете это существо, вы получаете 2 компаньонов, соответствующих силе вашего героя.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77831.png",
      "cardImage": "assets/buddies/77831.png",
      "goldCardImage": "assets/buddies/77831-gold.png",
      "goldenImage": "assets/buddies/77831-gold.png",
      "portraitImage": "assets/buddies/77831-crop.jpg",
      "buddy": true,
      "buddyHero": "sir-finley-mrrgglton",
      "rule": "getBuddyOfCurrentPower",
      "triggers": [
        "onSellSelf"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77880",
      "ruleId": 77880,
      "name": "Крабби",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 2,
      "health": 3,
      "keywords": [],
      "text": "После того как вы удаляете существо с помощью «На изготовку!», вы получаете его простую копию.",
      "goldenText": "После того как вы удаляете существо с помощью «На изготовку!», вы получаете 2 его простые копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77880.png",
      "cardImage": "assets/buddies/77880.png",
      "goldCardImage": "assets/buddies/77880-gold.png",
      "goldenImage": "assets/buddies/77880-gold.png",
      "portraitImage": "assets/buddies/77880-crop.jpg",
      "buddy": true,
      "buddyHero": "tavish-stormpike",
      "rule": "getRemovedMinionPlainCopy",
      "triggers": [
        "tavishShopRemove"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77878",
      "ruleId": 77878,
      "name": "Чудовище",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 5,
      "health": 10,
      "keywords": [],
      "text": "Когда ваше существо умирает, получает его атаку.",
      "goldenText": "Когда ваше существо умирает, получает его атаку дважды.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77878.png",
      "cardImage": "assets/buddies/77878.png",
      "goldCardImage": "assets/buddies/77878-gold.png",
      "goldenImage": "assets/buddies/77878-gold.png",
      "portraitImage": "assets/buddies/77878-crop.jpg",
      "buddy": true,
      "buddyHero": "tamsin-roame",
      "rule": "gainDeadMinionAttack",
      "triggers": [
        "friendlyDeath"
      ],
      "normalParams": {
        "multiplier": 1
      },
      "goldParams": {
        "multiplier": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_77477",
      "ruleId": 77477,
      "name": "Эшер Галантерейщик",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Когда вы продаете существо, получает 2 шляпы +1/+1, которые при продаже передаются другому вашему существу.",
      "goldenText": "Когда вы продаете существо, получает 4 шляпы +1/+1, которые при продаже передаются другому вашему существу.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77477.png",
      "cardImage": "assets/buddies/77477.png",
      "goldCardImage": "assets/buddies/77477-gold.png",
      "goldenImage": "assets/buddies/77477-gold.png",
      "portraitImage": "assets/buddies/77477-crop.jpg",
      "buddy": true,
      "buddyHero": "dancin-deryl",
      "rule": "collectAndTransferHats",
      "triggers": [
        "onSellMinion",
        "onSellSelf"
      ],
      "normalParams": {
        "hats": 2,
        "attackPerHat": 1,
        "healthPerHat": 1
      },
      "goldParams": {
        "hats": 4,
        "attackPerHat": 1,
        "healthPerHat": 1
      },
      "englishArt": false
    },
    {
      "id": "buddy_113650",
      "ruleId": 113650,
      "name": "Смотритель Реликвария",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 6,
      "health": 4,
      "keywords": [],
      "text": "Раз за ход: когда вы применяете заклинание из таверны, вы получаете его копию.",
      "goldenText": "Раз за ход: когда вы применяете заклинание из таверны, вы получаете 2 его копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113650.png",
      "cardImage": "assets/buddies/113650.png",
      "goldCardImage": "assets/buddies/113650-gold.png",
      "goldenImage": "assets/buddies/113650-gold.png",
      "portraitImage": "assets/buddies/113650-crop.jpg",
      "buddy": true,
      "buddyHero": "taethelan-bloodwatcher",
      "rule": "getCastSpellCopy",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "count": 1,
        "perTurn": 1
      },
      "goldParams": {
        "count": 2,
        "perTurn": 1
      },
      "englishArt": true
    },
    {
      "id": "buddy_101459",
      "ruleId": 101459,
      "name": "Темное создание",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 2,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "После того как другое ваше существо умирает, получает его максимальные характеристики. (Один раз за бой.)",
      "goldenText": "После того как другое ваше существо умирает, получает его максимальные характеристики. (Два раза за бой.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/101459.png",
      "cardImage": "assets/buddies/101459.png",
      "goldCardImage": "assets/buddies/101459-gold.png",
      "goldenImage": "assets/buddies/101459-gold.png",
      "portraitImage": "assets/buddies/101459-crop.jpg",
      "buddy": true,
      "buddyHero": "teron-gorefiend",
      "rule": "gainDeadMaximumStats",
      "triggers": [
        "otherFriendlyDeath"
      ],
      "normalParams": {
        "perCombat": 1
      },
      "goldParams": {
        "perCombat": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77835",
      "ruleId": 77835,
      "name": "Старомодный охотник",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "В начале вашего хода вы получаете компаньона вашего прошлого оппонента.",
      "goldenText": "В начале вашего хода вы получаете 2 компаньонов вашего прошлого оппонента.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77835.png",
      "cardImage": "assets/buddies/77835.png",
      "goldCardImage": "assets/buddies/77835-gold.png",
      "goldenImage": "assets/buddies/77835-gold.png",
      "portraitImage": "assets/buddies/77835-crop.jpg",
      "buddy": true,
      "buddyHero": "tess-greymane",
      "rule": "getLastOpponentBuddy",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": false
    },
    {
      "id": "buddy_113557",
      "ruleId": 113557,
      "name": "Веранус, дракон владыки бури",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 2,
      "attack": 5,
      "health": 2,
      "keywords": [],
      "text": "В конце вашего хода превращает существо слева от себя в существо на уровень выше. (Вплоть до 7-го уровня!)",
      "goldenText": "В конце вашего хода превращает существо слева от себя в существо на 2 уровня выше. (Вплоть до 7-го уровня!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113557.png",
      "cardImage": "assets/buddies/113557.png",
      "goldCardImage": "assets/buddies/113557-gold.png",
      "goldenImage": "assets/buddies/113557-gold.png",
      "portraitImage": "assets/buddies/113557-crop.jpg",
      "buddy": true,
      "buddyHero": "thorim-stormlord",
      "rule": "transformLeftNeighborHigherTier",
      "triggers": [
        "endTurn"
      ],
      "normalParams": {
        "tierOffset": 1,
        "maxTier": 7
      },
      "goldParams": {
        "tierOffset": 2,
        "maxTier": 7
      },
      "englishArt": true
    },
    {
      "id": "buddy_98690",
      "ruleId": 98690,
      "name": "Хранитель душ Утробы",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 4,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Предсмертный хрип: призывает две случайные нежити.",
      "goldenText": "Предсмертный хрип: призывает четыре случайные нежити.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/98690.png",
      "cardImage": "assets/buddies/98690.png",
      "goldCardImage": "assets/buddies/98690-gold.png",
      "goldenImage": "assets/buddies/98690-gold.png",
      "portraitImage": "assets/buddies/98690-crop.jpg",
      "buddy": true,
      "buddyHero": "the-jailer",
      "rule": "summonRandomUndead",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 2
      },
      "goldParams": {
        "count": 4
      },
      "englishArt": true
    },
    {
      "id": "buddy_77784",
      "ruleId": 77784,
      "name": "Эпическое яйцо Бранна",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 0,
      "health": 3,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация. Предсмертный хрип: призывает случайное существо с «Боевым кличем» и дает его копию.",
      "goldenText": "Провокация. Предсмертный хрип: призывает 2 случайных существ с «Боевым кличем» и дает их копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77784.png",
      "cardImage": "assets/buddies/77784.png",
      "goldCardImage": "assets/buddies/77784-gold.png",
      "goldenImage": "assets/buddies/77784-gold.png",
      "portraitImage": "assets/buddies/77784-crop.jpg",
      "buddy": true,
      "buddyHero": "dinotamer-brann",
      "rule": "summonAndGetRandomBattlecry",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "taunt": true
      },
      "goldParams": {
        "count": 2,
        "taunt": true
      },
      "englishArt": false
    },
    {
      "id": "buddy_113637",
      "ruleId": 113637,
      "name": "Шикарная жижа",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "В начале каждого второго хода вы получаете простую копию существа следующего соперника самого высокого уровня. (Локальное правило.)",
      "goldenText": "В начале каждого второго хода вы получаете две простые копии существа следующего соперника самого высокого уровня. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113637.png",
      "cardImage": "assets/buddies/113637.png",
      "goldCardImage": "assets/buddies/113637-gold.png",
      "goldenImage": "assets/buddies/113637-gold.png",
      "portraitImage": "assets/buddies/113637-crop.jpg",
      "buddy": true,
      "buddyHero": "flobbidinous-floop",
      "rule": "getPlainHighestTierTeammateMinion",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "everyTurns": 2,
        "count": 1
      },
      "goldParams": {
        "everyTurns": 2,
        "count": 2
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_113690",
      "ruleId": 113690,
      "name": "Полтас Могучий",
      "tribe": "neutral",
      "tribes": [],
      "tier": 4,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В начале хода раскопайте существо вашего уровня. Карта остаётся у вас. (Локальное правило.)",
      "goldenText": "В начале хода дважды раскопайте существо вашего уровня. Карты остаются у вас. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/113690.png",
      "cardImage": "assets/buddies/113690.png",
      "goldCardImage": "assets/buddies/113690-gold.png",
      "goldenImage": "assets/buddies/113690-gold.png",
      "portraitImage": "assets/buddies/113690-crop.jpg",
      "buddy": true,
      "buddyHero": "cho",
      "rule": "discoverMinionOwnTier",
      "triggers": [
        "startTurn"
      ],
      "normalParams": {
        "count": 1,
        "passChance": 0.5
      },
      "goldParams": {
        "count": 2,
        "passChance": 0.5
      },
      "englishArt": true,
      "adapted": true
    },
    {
      "id": "buddy_77479",
      "ruleId": 77479,
      "name": "Разведчица ШРУ",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Когда вы покупаете карту, получает +2/+2.",
      "goldenText": "Когда вы покупаете карту, получает +4/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77479.png",
      "cardImage": "assets/buddies/77479.png",
      "goldCardImage": "assets/buddies/77479-gold.png",
      "goldenImage": "assets/buddies/77479-gold.png",
      "portraitImage": "assets/buddies/77479-crop.jpg",
      "buddy": true,
      "buddyHero": "edwin-vancleef",
      "rule": "gainStats",
      "triggers": [
        "buyCard"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "englishArt": false
    },
    {
      "id": "buddy_122342",
      "ruleId": 122342,
      "name": "«Небесный архив»",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 1,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Когда вы покупаете заклинание таверны за (0), вы получаете его копию.",
      "goldenText": "Когда вы покупаете заклинание таверны за (0), вы получаете две его копии.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/122342.png",
      "cardImage": "assets/buddies/122342.png",
      "goldCardImage": "assets/buddies/122342-gold.png",
      "goldenImage": "assets/buddies/122342-gold.png",
      "portraitImage": "assets/buddies/122342.png",
      "buddy": true,
      "buddyHero": "exarch-othaar",
      "rule": "getBoughtSpellCopy",
      "triggers": [
        "buyZeroCostTavernSpell"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "englishArt": true
    },
    {
      "id": "buddy_77484",
      "ruleId": 77484,
      "name": "Младший навигатор",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "Боевой клич: уменьшает стоимость «Ведущей исследовательницы» на (2).",
      "goldenText": "Боевой клич: уменьшает стоимость «Ведущей исследовательницы» на (4).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/buddies/77484.png",
      "cardImage": "assets/buddies/77484.png",
      "goldCardImage": "assets/buddies/77484-gold.png",
      "goldenImage": "assets/buddies/77484-gold.png",
      "portraitImage": "assets/buddies/77484-crop.jpg",
      "buddy": true,
      "buddyHero": "elise-starseeker",
      "rule": "discountElisePower",
      "triggers": [
        "battlecry"
      ],
      "normalParams": {
        "goldDiscount": 2
      },
      "goldParams": {
        "goldDiscount": 4
      },
      "englishArt": false
    },
    {
      "id": "timewarp_127568",
      "ruleId": 127568,
      "name": "Хрономальная «Стрела прилива»",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 4 случайных пиратов и добавляет их копии в руку.",
      "goldenText": "Предсмертный хрип: призывает 8 случайных пиратов и добавляет их копии в руку.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127568.png",
      "cardImage": "assets/timewarp/127568.png",
      "goldCardImage": "assets/timewarp/127568-gold.png",
      "goldenImage": "assets/timewarp/127568-gold.png",
      "portraitImage": "assets/timewarp/127568-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon and get 4 random Pirates.",
      "goldTextEn": "Deathrattle: Summon and get 8 random Pirates.",
      "rule": "summonAndGetRandomPirates",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 4
      },
      "goldParams": {
        "count": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_126523",
      "ruleId": 126523,
      "name": "Хрономальная Гнойрон",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 4,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Когда вы разыгрываете существо, оно получает «Божественный щит».",
      "goldenText": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126523.png",
      "cardImage": "assets/timewarp/126523.png",
      "goldCardImage": "assets/timewarp/126523-gold.png",
      "goldenImage": "assets/timewarp/126523-gold.png",
      "portraitImage": "assets/timewarp/126523-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "goldTextEn": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "rule": "grantShieldToEventMinion",
      "triggers": [
        "playedMinion"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126349",
      "ruleId": 126349,
      "name": "Хрономальная Крюкохвост",
      "tribe": "dragon",
      "tribes": [
        "dragon",
        "pirate"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [],
      "text": "Когда вы применяете заклинание таверны, ваши существа получают +2/+2 .",
      "goldenText": "Whenever you cast a Tavern spell, give your minions +2/+2 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126349.png",
      "cardImage": "assets/timewarp/126349.png",
      "goldCardImage": "assets/timewarp/126349-gold.png",
      "goldenImage": "assets/timewarp/126349-gold.png",
      "portraitImage": "assets/timewarp/126349-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you cast a Tavern spell, give your minions +2/+2.",
      "goldTextEn": "Whenever you cast a Tavern spell, give your minions +2/+2 twice.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 2,
        "health": 2,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127168",
      "ruleId": 127168,
      "name": "Хрономальная Налаа",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Когда вы применяете заклинание, одно ваше существо каждого типа получает +4/+3 .",
      "goldenText": "Whenever you cast a spell, give a friendly minion of each type +8/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127168.png",
      "cardImage": "assets/timewarp/127168.png",
      "goldCardImage": "assets/timewarp/127168-gold.png",
      "goldenImage": "assets/timewarp/127168-gold.png",
      "portraitImage": "assets/timewarp/127168-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you cast a spell, give a friendly minion of each type +4/+3.",
      "goldTextEn": "Whenever you cast a spell, give a friendly minion of each type +8/+6.",
      "rule": "buffOneFriendlyEachType",
      "triggers": [
        "castSpell"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3
      },
      "goldParams": {
        "attack": 8,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_126563",
      "ruleId": 126563,
      "name": "Хрономальная Пасть Сумрака",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Месть (1): ваши драконы получают +6/+4 .",
      "goldenText": "Avenge (1): Give your Dragons +12/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126563.png",
      "cardImage": "assets/timewarp/126563.png",
      "goldCardImage": "assets/timewarp/126563-gold.png",
      "goldenImage": "assets/timewarp/126563-gold.png",
      "portraitImage": "assets/timewarp/126563-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (1): Give your Dragons +6/+4.",
      "goldTextEn": "Avenge (1): Give your Dragons +12/+8.",
      "rule": "buffFriendlyDragons",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 1,
        "attack": 6,
        "health": 4
      },
      "goldParams": {
        "threshold": 1,
        "attack": 12,
        "health": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_127249",
      "ruleId": 127249,
      "name": "Хрономальная Пашмар",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 9,
      "health": 10,
      "keywords": [],
      "text": "Месть (3): вы получаете случайное чародейское заклинание и случайное заклинание таверны.",
      "goldenText": "Avenge (3): Get 2 random Spellcraft spells and Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127249.png",
      "cardImage": "assets/timewarp/127249.png",
      "goldCardImage": "assets/timewarp/127249-gold.png",
      "goldenImage": "assets/timewarp/127249-gold.png",
      "portraitImage": "assets/timewarp/127249-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (3): Get a random Spellcraft spell and Tavern spell.",
      "goldTextEn": "Avenge (3): Get 2 random Spellcraft spells and Tavern spells.",
      "rule": "getSpellcraftAndTavernSpell",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 3,
        "countEach": 1
      },
      "goldParams": {
        "threshold": 3,
        "countEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127508",
      "ruleId": 127508,
      "name": "Хрономальная Пегги",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 9,
      "health": 5,
      "keywords": [],
      "text": "Когда вы кладете карту в руку, ваши пираты получают +1/+1 .",
      "goldenText": "Whenever a card is added to your hand, give your Pirates +1/+1 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127508.png",
      "cardImage": "assets/timewarp/127508.png",
      "goldCardImage": "assets/timewarp/127508-gold.png",
      "goldenImage": "assets/timewarp/127508-gold.png",
      "portraitImage": "assets/timewarp/127508-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a card is added to your hand, give your Pirates +1/+1.",
      "goldTextEn": "Whenever a card is added to your hand, give your Pirates +1/+1 twice.",
      "rule": "buffFriendlyPirates",
      "triggers": [
        "cardAddedToHand"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 1,
        "health": 1,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126517",
      "ruleId": 126517,
      "name": "Хрономальная Светящаяся Чешуя",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация. Чародейство: существо получает «Божественный щит».",
      "goldenText": "Taunt Spellcraft: Give a minion Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126517.png",
      "cardImage": "assets/timewarp/126517.png",
      "goldCardImage": "assets/timewarp/126517-gold.png",
      "goldenImage": "assets/timewarp/126517-gold.png",
      "portraitImage": "assets/timewarp/126517-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Spellcraft: Give a minion Divine Shield.",
      "goldTextEn": "Taunt Spellcraft: Give a minion Divine Shield.",
      "rule": "grantShield",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "target": "minion",
        "temporary": true,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "target": "minion",
        "temporary": true,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_126518",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_128719"
    },
    {
      "id": "timewarp_126521",
      "ruleId": 126521,
      "name": "Хрономальная Элиза",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 7,
      "keywords": [],
      "text": "После того как вы обновляете таверну 5 раз, существо самого высокого уровня в таверне становится золотым.",
      "goldenText": "After you Refresh 5 times, make the two highest-Tier minions in the Tavern Golden. (5 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126521.png",
      "cardImage": "assets/timewarp/126521.png",
      "goldCardImage": "assets/timewarp/126521-gold.png",
      "goldenImage": "assets/timewarp/126521-gold.png",
      "portraitImage": "assets/timewarp/126521-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you Refresh 5 times, make the highest-Tier minion in the Tavern Golden. (5 left!)",
      "goldTextEn": "After you Refresh 5 times, make the two highest-Tier minions in the Tavern Golden. (5 left!)",
      "rule": "makeHighestTierTavernMinionGolden",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "threshold": 5
      },
      "goldParams": {
        "threshold": 5,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_128044",
      "ruleId": 128044,
      "name": "Хрономальная вурд-акабра",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 15,
      "keywords": [],
      "text": "Когда вы активируете «Предсмертный хрип», ваши существа навсегда получают +3/+2 .",
      "goldenText": "After you trigger a Deathrattle, give your minions +6/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128044.png",
      "cardImage": "assets/timewarp/128044.png",
      "goldCardImage": "assets/timewarp/128044-gold.png",
      "goldenImage": "assets/timewarp/128044-gold.png",
      "portraitImage": "assets/timewarp/128044-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you trigger a Deathrattle, give your minions +3/+2 permanently.",
      "goldTextEn": "After you trigger a Deathrattle, give your minions +6/+4 permanently.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "friendlyDeathrattleTriggered"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127714",
      "ruleId": 127714,
      "name": "Хрономальная гиена",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 3,
      "health": 5,
      "keywords": [],
      "text": "Навсегда получает +2/+2 , когда погибает ваш зверь.",
      "goldenText": "Whenever a friendly Beast dies, gain +4/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127714.png",
      "cardImage": "assets/timewarp/127714.png",
      "goldCardImage": "assets/timewarp/127714-gold.png",
      "goldenImage": "assets/timewarp/127714-gold.png",
      "portraitImage": "assets/timewarp/127714-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever a friendly Beast dies, gain +2/+2 permanently.",
      "goldTextEn": "Whenever a friendly Beast dies, gain +4/+4 permanently.",
      "rule": "buffSelf",
      "triggers": [
        "friendlyBeastDeath"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_126568",
      "ruleId": 126568,
      "name": "Хрономальная грозовая туча",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 11,
      "health": 9,
      "keywords": [],
      "text": "Предсмертный хрип и Месть (3): вы получаете бурю в таверне.",
      "goldenText": "Deathrattle and Avenge (3): Get 2 Tavern Tempests.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126568.png",
      "cardImage": "assets/timewarp/126568.png",
      "goldCardImage": "assets/timewarp/126568-gold.png",
      "goldenImage": "assets/timewarp/126568-gold.png",
      "portraitImage": "assets/timewarp/126568-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle and Avenge (3): Get a Tavern Tempest.",
      "goldTextEn": "Deathrattle and Avenge (3): Get 2 Tavern Tempests.",
      "rule": "getTavernTempest",
      "triggers": [
        "deathrattle",
        "avenge"
      ],
      "normalParams": {
        "threshold": 3
      },
      "goldParams": {
        "threshold": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126758",
      "ruleId": 126758,
      "name": "Хрономальная заклинательница шипов",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "Боевой клич и предсмертный хрип: вы получаете «Кровавый обстрел».",
      "goldenText": "Battlecry and Deathrattle: Get 2 Blood Gem Barrages.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126758.png",
      "cardImage": "assets/timewarp/126758.png",
      "goldCardImage": "assets/timewarp/126758-gold.png",
      "goldenImage": "assets/timewarp/126758-gold.png",
      "portraitImage": "assets/timewarp/126758-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry and Deathrattle: Get a Blood Gem Barrage.",
      "goldTextEn": "Battlecry and Deathrattle: Get 2 Blood Gem Barrages.",
      "rule": "getBloodGemBarrage",
      "triggers": [
        "battlecry",
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127447",
      "ruleId": 127447,
      "name": "Хрономальная звезда радио",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "Предсмертный хрип: вы получаете точную копию существа противника, убившего это существо, с полным здоровьем и чарами.",
      "goldenText": "Deathrattle: Get 2 copies of the enemy minion that killed this with full Health and enchantments.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127447.png",
      "cardImage": "assets/timewarp/127447.png",
      "goldCardImage": "assets/timewarp/127447-gold.png",
      "goldenImage": "assets/timewarp/127447-gold.png",
      "portraitImage": "assets/timewarp/127447-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Get a copy of the enemy minion that killed this with full Health and enchantments.",
      "goldTextEn": "Deathrattle: Get 2 copies of the enemy minion that killed this with full Health and enchantments.",
      "rule": "getExactKillerCopyFullHealth",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129119",
      "ruleId": 129119,
      "name": "Хрономальная карга",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: существо-нежить справа получает «Перерождение» и перерождается с максимальным здоровьем и всеми усилениями.",
      "goldenText": "Start of Combat: Give adjacent Undead Reborn and \"This is Reborn with full Health and enchantments\".",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129119.png",
      "cardImage": "assets/timewarp/129119.png",
      "goldCardImage": "assets/timewarp/129119-gold.png",
      "goldenImage": "assets/timewarp/129119-gold.png",
      "portraitImage": "assets/timewarp/129119-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Give the Undead to the right Reborn and \"This is Reborn with full Health and enchantments\".",
      "goldTextEn": "Start of Combat: Give adjacent Undead Reborn and \"This is Reborn with full Health and enchantments\".",
      "rule": "grantFullHealthEnchantedRebornToUndeadRight",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "target": "adjacentUndead",
        "bothNeighbors": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127250",
      "ruleId": 127250,
      "name": "Хрономальная лучница",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 4,
      "health": 9,
      "keywords": [],
      "text": "Чародейство: дает существу +12 к атаке.",
      "goldenText": "Spellcraft: Give a minion +24 Attack.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127250.png",
      "cardImage": "assets/timewarp/127250.png",
      "goldCardImage": "assets/timewarp/127250-gold.png",
      "goldenImage": "assets/timewarp/127250-gold.png",
      "portraitImage": "assets/timewarp/127250-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Spellcraft: Give a minion +12 Attack.",
      "goldTextEn": "Spellcraft: Give a minion +24 Attack.",
      "rule": "giveAttack",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "attack": 12,
        "target": "minion",
        "temporary": true
      },
      "goldParams": {
        "attack": 24,
        "target": "minion",
        "temporary": true
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127251",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127425"
    },
    {
      "id": "timewarp_127948",
      "ruleId": 127948,
      "name": "Хрономальная официантка",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Если в конце вашего хода у вас осталось неистраченное золото, увеличивает максимальное количество золота на 1.",
      "goldenText": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127948.png",
      "cardImage": "assets/timewarp/127948.png",
      "goldCardImage": "assets/timewarp/127948-gold.png",
      "goldenImage": "assets/timewarp/127948-gold.png",
      "portraitImage": "assets/timewarp/127948-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 1.",
      "goldTextEn": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 2.",
      "rule": "increaseMaxGold",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "amount": 1
      },
      "goldParams": {
        "amount": 2
      },
      "condition": {
        "unspentGoldAtLeast": 1
      }
    },
    {
      "id": "timewarp_128177",
      "ruleId": 128177,
      "name": "Хрономальная попечительница",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 5 скелетов 1/1. За каждого скелета, которому не хватило места, ваша нежить в этом матче получает +1 к атаке (где бы она ни находилась).",
      "goldenText": "Deathrattle: Summon ten 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128177.png",
      "cardImage": "assets/timewarp/128177.png",
      "goldCardImage": "assets/timewarp/128177-gold.png",
      "goldenImage": "assets/timewarp/128177-gold.png",
      "portraitImage": "assets/timewarp/128177-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Summon five 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "goldTextEn": "Deathrattle: Summon ten 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "rule": "summonSkeletonsAndOverflowUndeadAttack",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 5,
        "attack": 1,
        "health": 1,
        "overflowAttack": 1,
        "persistentAura": true
      },
      "goldParams": {
        "count": 10,
        "attack": 1,
        "health": 1,
        "overflowAttack": 1,
        "persistentAura": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127830",
      "ruleId": 127830,
      "name": "Хрономальная призывательница",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 9,
      "keywords": [],
      "text": "Чародейство: выберите существо. Все существа в таверне превращаются в существ того же типа, сохраняя свой уровень.",
      "goldenText": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127830.png",
      "cardImage": "assets/timewarp/127830.png",
      "goldCardImage": "assets/timewarp/127830-gold.png",
      "goldenImage": "assets/timewarp/127830-gold.png",
      "portraitImage": "assets/timewarp/127830-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "goldTextEn": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "rule": "transformTavernToTargetTypeKeepingTiers",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "target": "minion"
      },
      "goldParams": {
        "target": "minion"
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127851",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127873"
    },
    {
      "id": "timewarp_126577",
      "ruleId": 126577,
      "name": "Хрономальная сирена",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Когда вы разыгрываете нагу, ваши наги получают +6/+10 .",
      "goldenText": "After you play a Naga, give all your Naga +12/+20.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126577.png",
      "cardImage": "assets/timewarp/126577.png",
      "goldCardImage": "assets/timewarp/126577-gold.png",
      "goldenImage": "assets/timewarp/126577-gold.png",
      "portraitImage": "assets/timewarp/126577-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you play a Naga, give all your Naga +6/+10.",
      "goldTextEn": "After you play a Naga, give all your Naga +12/+20.",
      "rule": "buffFriendlyNaga",
      "triggers": [
        "playedNaga"
      ],
      "normalParams": {
        "attack": 6,
        "health": 10
      },
      "goldParams": {
        "attack": 12,
        "health": 20
      },
      "condition": {}
    },
    {
      "id": "timewarp_128003",
      "ruleId": 128003,
      "name": "Хрономальная теневая танцовщица",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 6,
      "health": 5,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация В конце вашего хода применяет «Посох изобилия».",
      "goldenText": "Taunt At the end of your turn, cast Staff of Enrichment twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128003.png",
      "cardImage": "assets/timewarp/128003.png",
      "goldCardImage": "assets/timewarp/128003-gold.png",
      "goldenImage": "assets/timewarp/128003-gold.png",
      "portraitImage": "assets/timewarp/128003-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt At the end of your turn, cast Staff of Enrichment.",
      "goldTextEn": "Taunt At the end of your turn, cast Staff of Enrichment twice.",
      "rule": "castStaffOfEnrichment",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127875",
      "ruleId": 127875,
      "name": "Хрономальная терзательница",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 13,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: вы получаете копию предыдущего разыгранного вами заклинания таверны.",
      "goldenText": "Deathrattle: Get 2 copies of the last Tavern spell you cast.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127875.png",
      "cardImage": "assets/timewarp/127875.png",
      "goldCardImage": "assets/timewarp/127875-gold.png",
      "goldenImage": "assets/timewarp/127875-gold.png",
      "portraitImage": "assets/timewarp/127875-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Get a copy of the last Tavern spell you cast.",
      "goldTextEn": "Deathrattle: Get 2 copies of the last Tavern spell you cast.",
      "rule": "getLastCastTavernSpellCopy",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126754",
      "ruleId": 126754,
      "name": "Хрономальная торговка",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 3,
      "health": 8,
      "keywords": [],
      "text": "Когда ваше существо получает бонус к атаке, дает ему +3 к здоровью.",
      "goldenText": "Whenever a friendly minion gains Attack, give it +6 Health.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126754.png",
      "cardImage": "assets/timewarp/126754.png",
      "goldCardImage": "assets/timewarp/126754-gold.png",
      "goldenImage": "assets/timewarp/126754-gold.png",
      "portraitImage": "assets/timewarp/126754-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a friendly minion gains Attack, give it +3 Health.",
      "goldTextEn": "Whenever a friendly minion gains Attack, give it +6 Health.",
      "rule": "giveEventMinionHealth",
      "triggers": [
        "friendlyMinionAttackIncreased"
      ],
      "normalParams": {
        "health": 3
      },
      "goldParams": {
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_129428",
      "ruleId": 129428,
      "name": "Хрономальная химера",
      "tribe": "all",
      "tribes": [
        "all"
      ],
      "tier": 3,
      "attack": 1,
      "health": 8,
      "keywords": [],
      "text": "Когда это существо получает урон, одно ваше существо каждого типа навсегда получает +2/+1 .",
      "goldenText": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently, twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129428.png",
      "cardImage": "assets/timewarp/129428.png",
      "goldCardImage": "assets/timewarp/129428-gold.png",
      "goldenImage": "assets/timewarp/129428-gold.png",
      "portraitImage": "assets/timewarp/129428-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently.",
      "goldTextEn": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently, twice.",
      "rule": "buffOneFriendlyEachType",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 2,
        "health": 1,
        "permanent": true
      },
      "goldParams": {
        "attack": 2,
        "health": 1,
        "permanent": true,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127567",
      "ruleId": 127567,
      "name": "Хрономальная шиварра",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 4,
      "health": 2,
      "keywords": [],
      "text": "Когда любое другое существо поглощают, это существо получает его характеристики.",
      "goldenText": "Whenever a minion is consumed, this gains double its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127567.png",
      "cardImage": "assets/timewarp/127567.png",
      "goldCardImage": "assets/timewarp/127567-gold.png",
      "goldenImage": "assets/timewarp/127567-gold.png",
      "portraitImage": "assets/timewarp/127567-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a minion is consumed, this gains its stats.",
      "goldTextEn": "Whenever a minion is consumed, this gains double its stats.",
      "rule": "gainConsumedMinionStats",
      "triggers": [
        "minionConsumed"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127167",
      "ruleId": 127167,
      "name": "Хрономальное морское стеклышко",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 10,
      "health": 8,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. Боевой раж: удваивает характеристики. Не более 2 раз за бой.",
      "goldenText": "Божественный щит. Боевой раж: утраивает характеристики. Не более 2 раз за бой.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127167.png",
      "cardImage": "assets/timewarp/127167.png",
      "goldCardImage": "assets/timewarp/127167-gold.png",
      "goldenImage": "assets/timewarp/127167-gold.png",
      "portraitImage": "assets/timewarp/127167-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Rally: Double this minion's stats. (2 times per combat.)",
      "goldTextEn": "Divine Shield Rally: Triple this minion's stats. (2 times per combat.)",
      "rule": "doubleSelfStats",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "limitPerCombat": 2,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "limitPerCombat": 2,
        "keywords": [
          "shield"
        ],
        "statsMultiplier": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_129124",
      "ruleId": 129124,
      "name": "Хрономальное яйцо удачи",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Через два хода превратится в одно из трех золотых существ 7-го уровня по вашему выбору.",
      "goldenText": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129124.png",
      "cardImage": "assets/timewarp/129124.png",
      "goldCardImage": "assets/timewarp/129124-gold.png",
      "goldenImage": "assets/timewarp/129124-gold.png",
      "portraitImage": "assets/timewarp/129124-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "goldTextEn": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "rule": "chooseGoldenTier7Transformation",
      "triggers": [
        "turnStartCountdown"
      ],
      "normalParams": {
        "turns": 2,
        "offers": 3
      },
      "goldParams": {
        "turns": 2,
        "offers": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_127794",
      "ruleId": 127794,
      "name": "Хрономальные девять лягушек",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "После того как вы вербуете существо, вы получаете случайное заклинание таверны того же уровня. Не более 9 раз за матч.",
      "goldenText": "After you buy a minion, get 2 random Tavern spells from the same Tier. (9 left!) Не более 9 раз за матч.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127794.png",
      "cardImage": "assets/timewarp/127794.png",
      "goldCardImage": "assets/timewarp/127794-gold.png",
      "goldenImage": "assets/timewarp/127794-gold.png",
      "portraitImage": "assets/timewarp/127794-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you buy a minion, get a random Tavern spell from the same Tier. (9 left!)",
      "goldTextEn": "After you buy a minion, get 2 random Tavern spells from the same Tier. (9 left!)",
      "rule": "getRandomTavernSpellSameTier",
      "triggers": [
        "boughtMinion"
      ],
      "normalParams": {
        "limitGame": 9
      },
      "goldParams": {
        "limitGame": 9,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127498",
      "ruleId": 127498,
      "name": "Хрономальный «мрррглр»",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: дает соседним мурлокам характеристики всех существ в вашей руке.",
      "goldenText": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127498.png",
      "cardImage": "assets/timewarp/127498.png",
      "goldCardImage": "assets/timewarp/127498-gold.png",
      "goldenImage": "assets/timewarp/127498-gold.png",
      "portraitImage": "assets/timewarp/127498-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand.",
      "goldTextEn": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand twice.",
      "rule": "giveAdjacentMurlocsHandMinionStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126584",
      "ruleId": 126584,
      "name": "Хрономальный Ануб'арак",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "Когда вы разыгрываете нежить, ваша нежить получает еще +3 к атаке до конца матча.",
      "goldenText": "After you play an Undead, your Undead have an extra +6 Attack this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126584.png",
      "cardImage": "assets/timewarp/126584.png",
      "goldCardImage": "assets/timewarp/126584-gold.png",
      "goldenImage": "assets/timewarp/126584-gold.png",
      "portraitImage": "assets/timewarp/126584-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play an Undead, your Undead have an extra +3 Attack this game.",
      "goldTextEn": "After you play an Undead, your Undead have an extra +6 Attack this game.",
      "rule": "undeadAttackAura",
      "triggers": [
        "playedUndead"
      ],
      "normalParams": {
        "attack": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127771",
      "ruleId": 127771,
      "name": "Хрономальный Архимонд",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "После того как ваш герой получает урон, этот урон отменяется, а стоимость следующего заклинания таверны уменьшается на (1).",
      "goldenText": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (2).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127771.png",
      "cardImage": "assets/timewarp/127771.png",
      "goldCardImage": "assets/timewarp/127771-gold.png",
      "goldenImage": "assets/timewarp/127771-gold.png",
      "portraitImage": "assets/timewarp/127771-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (1).",
      "goldTextEn": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (2).",
      "rule": "rewindHeroDamageAndSpellDiscount",
      "triggers": [
        "heroDamaged"
      ],
      "normalParams": {
        "spellDiscount": 1
      },
      "goldParams": {
        "spellDiscount": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127725",
      "ruleId": 127725,
      "name": "Хрономальный Валестраз",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Боевой раж: вы получаете случайного дракона.",
      "goldenText": "Rally: Get 2 random Dragons.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127725.png",
      "cardImage": "assets/timewarp/127725.png",
      "goldCardImage": "assets/timewarp/127725-gold.png",
      "goldenImage": "assets/timewarp/127725-gold.png",
      "portraitImage": "assets/timewarp/127725-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Rally: Get a random Dragon.",
      "goldTextEn": "Rally: Get 2 random Dragons.",
      "rule": "getRandomDragon",
      "triggers": [
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_128917",
      "ruleId": 128917,
      "name": "Хрономальный Зерус",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Один раз за ход вы можете превратить это существо в одно из двух малых хрономальных существ. Характеристики этого существа при этом сохраняются.",
      "goldenText": "Once per turn, choose from 2 Golden Minor Timewarped minions to transform into. Keep this minion's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128917.png",
      "cardImage": "assets/timewarp/128917.png",
      "goldCardImage": "assets/timewarp/128917-gold.png",
      "goldenImage": "assets/timewarp/128917-gold.png",
      "portraitImage": "assets/timewarp/128917-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Once per turn, choose from 2 Minor Timewarped minions to transform into. Keep this minion's stats.",
      "goldTextEn": "Once per turn, choose from 2 Golden Minor Timewarped minions to transform into. Keep this minion's stats.",
      "rule": "chooseMinorTimewarpTransformation",
      "triggers": [
        "oncePerTurn"
      ],
      "normalParams": {
        "offers": 2,
        "keepStats": true
      },
      "goldParams": {
        "offers": 2,
        "keepStats": true,
        "goldenChoices": true
      },
      "condition": {},
      "activationCost": 0
    },
    {
      "id": "timewarp_127780",
      "ruleId": 127780,
      "name": "Хрономальный Кил'джеден",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "После каждого обновления в таверне появляются еще два демона с +7/+7 . (Улучшается каждый ход!)",
      "goldenText": "The Tavern offers two extra Demons with +14/+14 whenever it is Refreshed. (Upgrades each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127780.png",
      "cardImage": "assets/timewarp/127780.png",
      "goldCardImage": "assets/timewarp/127780-gold.png",
      "goldenImage": "assets/timewarp/127780-gold.png",
      "portraitImage": "assets/timewarp/127780-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "The Tavern offers two extra Demons with +7/+7 whenever it is Refreshed. (Upgrades each turn!)",
      "goldTextEn": "The Tavern offers two extra Demons with +14/+14 whenever it is Refreshed. (Upgrades each turn!)",
      "rule": "offerExtraBuffedDemons",
      "triggers": [
        "refresh",
        "turnStart"
      ],
      "normalParams": {
        "count": 2,
        "attack": 7,
        "health": 7
      },
      "goldParams": {
        "count": 2,
        "attack": 14,
        "health": 14
      },
      "condition": {}
    },
    {
      "id": "timewarp_127723",
      "ruleId": 127723,
      "name": "Хрономальный Кил'рек",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 4,
      "health": 7,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете случайного демона.",
      "goldenText": "Taunt Deathrattle: Get 2 random Demons.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127723.png",
      "cardImage": "assets/timewarp/127723.png",
      "goldCardImage": "assets/timewarp/127723-gold.png",
      "goldenImage": "assets/timewarp/127723-gold.png",
      "portraitImage": "assets/timewarp/127723-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a random Demon.",
      "goldTextEn": "Taunt Deathrattle: Get 2 random Demons.",
      "rule": "getRandomDemon",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127790",
      "ruleId": 127790,
      "name": "Хрономальный Лэй",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 3,
      "health": 5,
      "keywords": [],
      "text": "В начале хода вы получаете компаньона, связанного с силой героя.",
      "goldenText": "At the start of your turn, get 2 copies of the Buddy of your Hero Power.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127790.png",
      "cardImage": "assets/timewarp/127790.png",
      "goldCardImage": "assets/timewarp/127790-gold.png",
      "goldenImage": "assets/timewarp/127790-gold.png",
      "portraitImage": "assets/timewarp/127790-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the start of your turn, get the Buddy of your Hero Power.",
      "goldTextEn": "At the start of your turn, get 2 copies of the Buddy of your Hero Power.",
      "rule": "getBuddyOfHeroPower",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {
        "heroMustHaveBuddy": true,
        "excludedPowers": [
          "skycapn-kragg"
        ]
      }
    },
    {
      "id": "timewarp_129128",
      "ruleId": 129128,
      "name": "Хрономальный Митракс",
      "tribe": "all",
      "tribes": [
        "all"
      ],
      "tier": 5,
      "attack": 8,
      "health": 9,
      "keywords": [],
      "text": "Начало боя: получает характеристики трех ваших существ разных типов (кроме хрономального Митракса).",
      "goldenText": "Start of Combat: Gain twice the stats of 3 friendly minions of different types. (except Timewarped Mythrax).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129128.png",
      "cardImage": "assets/timewarp/129128.png",
      "goldCardImage": "assets/timewarp/129128-gold.png",
      "goldenImage": "assets/timewarp/129128-gold.png",
      "portraitImage": "assets/timewarp/129128-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of 3 friendly minions of different types (except Timewarped Mythrax).",
      "goldTextEn": "Start of Combat: Gain twice the stats of 3 friendly minions of different types. (except Timewarped Mythrax).",
      "rule": "gainStatsDifferentTypedMinions",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "count": 3,
        "excluded": "Timewarped Mythrax",
        "race": "all"
      },
      "goldParams": {
        "count": 3,
        "excluded": "Timewarped Mythrax",
        "race": "all",
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127799",
      "ruleId": 127799,
      "name": "Хрономальный Мрачноглаз",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 12,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода вызывает срабатывание всех ваших «Боевых кличей».",
      "goldenText": "At the end of your turn, trigger all friendly Battlecries twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127799.png",
      "cardImage": "assets/timewarp/127799.png",
      "goldCardImage": "assets/timewarp/127799-gold.png",
      "goldenImage": "assets/timewarp/127799-gold.png",
      "portraitImage": "assets/timewarp/127799-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, trigger all friendly Battlecries.",
      "goldTextEn": "At the end of your turn, trigger all friendly Battlecries twice.",
      "rule": "triggerAllFriendlyBattlecries",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127181",
      "ruleId": 127181,
      "name": "Хрономальный Муркулес",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 10,
      "health": 5,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. Когда это существо убивает другое существо, крайнее левое существо в вашей руке получает +4/+4 .",
      "goldenText": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +8/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127181.png",
      "cardImage": "assets/timewarp/127181.png",
      "goldCardImage": "assets/timewarp/127181-gold.png",
      "goldenImage": "assets/timewarp/127181-gold.png",
      "portraitImage": "assets/timewarp/127181-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +4/+4.",
      "goldTextEn": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +8/+8.",
      "rule": "buffLeftmostHandMinion",
      "triggers": [
        "selfKillsMinion"
      ],
      "normalParams": {
        "attack": 4,
        "health": 4,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "attack": 8,
        "health": 8,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127180",
      "ruleId": 127180,
      "name": "Хрономальный Мурчаль",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода получает +2/+2 . (Улучшается за каждый ваш «Боевой клич», сработавший в этом матче!)",
      "goldenText": "At the end of your turn, gain +4/+4. (Improved by each Battlecry you've triggered this game!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127180.png",
      "cardImage": "assets/timewarp/127180.png",
      "goldCardImage": "assets/timewarp/127180-gold.png",
      "goldenImage": "assets/timewarp/127180-gold.png",
      "portraitImage": "assets/timewarp/127180-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, gain +2/+2. (Improved by each Battlecry you've triggered this game!)",
      "goldTextEn": "At the end of your turn, gain +4/+4. (Improved by each Battlecry you've triggered this game!)",
      "rule": "buffSelfByBattlecriesThisGame",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_126514",
      "ruleId": 126514,
      "name": "Хрономальный Номи",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 10,
      "health": 10,
      "keywords": [],
      "text": "После того как вы разыгрываете элементаля, существа в таверне получают +4/+3 до конца матча.",
      "goldenText": "After you play an Elemental, give minions in the Tavern +8/+6 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126514.png",
      "cardImage": "assets/timewarp/126514.png",
      "goldCardImage": "assets/timewarp/126514-gold.png",
      "goldenImage": "assets/timewarp/126514-gold.png",
      "portraitImage": "assets/timewarp/126514-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play an Elemental, give minions in the Tavern +4/+3 this game.",
      "goldTextEn": "After you play an Elemental, give minions in the Tavern +8/+6 this game.",
      "rule": "improveTavernMinions",
      "triggers": [
        "playedElemental"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 8,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127182",
      "ruleId": 127182,
      "name": "Хрономальный Пэгл",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 8,
      "health": 6,
      "keywords": [],
      "text": "Один раз за бой, когда это существо атакует и убивает другое существо, вы получаете награду за триплет.",
      "goldenText": "Once per combat, when this attacks and kills a minion, get 2 Triple Rewards.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127182.png",
      "cardImage": "assets/timewarp/127182.png",
      "goldCardImage": "assets/timewarp/127182-gold.png",
      "goldenImage": "assets/timewarp/127182-gold.png",
      "portraitImage": "assets/timewarp/127182-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Once per combat, when this attacks and kills a minion, get a Triple Reward.",
      "goldTextEn": "Once per combat, when this attacks and kills a minion, get 2 Triple Rewards.",
      "rule": "getTripleReward",
      "triggers": [
        "selfAttacksAndKills"
      ],
      "normalParams": {
        "limitPerCombat": 1
      },
      "goldParams": {
        "limitPerCombat": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127246",
      "ruleId": 127246,
      "name": "Хрономальный Рагнарос",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: наносит урон, равный своей атаке, существу противника с самым высоким здоровьем.",
      "goldenText": "Start of Combat: Deal double this minion's Attack to the highest-Health enemy minion.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127246.png",
      "cardImage": "assets/timewarp/127246.png",
      "goldCardImage": "assets/timewarp/127246-gold.png",
      "goldenImage": "assets/timewarp/127246-gold.png",
      "portraitImage": "assets/timewarp/127246-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Deal this minion's Attack to the highest-Health enemy minion.",
      "goldTextEn": "Start of Combat: Deal double this minion's Attack to the highest-Health enemy minion.",
      "rule": "damageHighestHealthEnemy",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "damage": "selfAttack"
      },
      "goldParams": {
        "damage": "selfAttack",
        "damageMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127769",
      "ruleId": 127769,
      "name": "Хрономальный Тамузо",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "После того как вы призываете существо во время боя, его характеристики удваиваются.",
      "goldenText": "After you summon a minion in combat, triple its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127769.png",
      "cardImage": "assets/timewarp/127769.png",
      "goldCardImage": "assets/timewarp/127769-gold.png",
      "goldenImage": "assets/timewarp/127769-gold.png",
      "portraitImage": "assets/timewarp/127769-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you summon a minion in combat, double its stats.",
      "goldTextEn": "After you summon a minion in combat, triple its stats.",
      "rule": "doubleEventMinionStats",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 3
      },
      "condition": {
        "phase": "combat"
      }
    },
    {
      "id": "timewarp_128175",
      "ruleId": 128175,
      "name": "Хрономальный Топчущий Ужас",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [],
      "text": "После того как вы призываете существо, ваши существа навсегда получают +4 к атаке.",
      "goldenText": "After you summon a minion, give your minions +8 Attack permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128175.png",
      "cardImage": "assets/timewarp/128175.png",
      "goldCardImage": "assets/timewarp/128175-gold.png",
      "goldenImage": "assets/timewarp/128175-gold.png",
      "portraitImage": "assets/timewarp/128175-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you summon a minion, give your minions +4 Attack permanently.",
      "goldTextEn": "After you summon a minion, give your minions +8 Attack permanently.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {
        "attack": 4,
        "health": 0,
        "permanent": true
      },
      "goldParams": {
        "attack": 8,
        "health": 0,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127735",
      "ruleId": 127735,
      "name": "Хрономальный Тухлопуз",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 7,
      "health": 3,
      "keywords": [],
      "text": "Предсмертный хрип: призывает и добавляет в руку создание из двух случайных доступных нежитей с предсмертным хрипом. (Локальное правило.)",
      "goldenText": "Предсмертный хрип: дважды призывает и добавляет в руку такое создание. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127735.png",
      "cardImage": "assets/timewarp/127735.png",
      "goldCardImage": "assets/timewarp/127735-gold.png",
      "goldenImage": "assets/timewarp/127735-gold.png",
      "portraitImage": "assets/timewarp/127735-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Summon and get a random Undead Creation.",
      "goldTextEn": "Deathrattle: Summon and get 2 random Undead Creations.",
      "rule": "summonAndGetRandomUndeadCreation",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {},
      "adapted": true
    },
    {
      "id": "timewarp_126351",
      "ruleId": 126351,
      "name": "Хрономальный Чистый Плавник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 7,
      "health": 7,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: случайное существо в вашей руке получает +7/+7 . Призывает его до конца боя.",
      "goldenText": "Taunt. Deathrattle: Give a random minion in your hand +14/+14 and summon it for this combat only.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126351.png",
      "cardImage": "assets/timewarp/126351.png",
      "goldCardImage": "assets/timewarp/126351-gold.png",
      "goldenImage": "assets/timewarp/126351-gold.png",
      "portraitImage": "assets/timewarp/126351-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt. Deathrattle: Give a random minion in your hand +7/+7 and summon it for this combat only.",
      "goldTextEn": "Taunt. Deathrattle: Give a random minion in your hand +14/+14 and summon it for this combat only.",
      "rule": "buffAndSummonRandomHandMinion",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 7,
        "health": 7,
        "combatOnly": true,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "attack": 14,
        "health": 14,
        "combatOnly": true,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126558",
      "ruleId": 126558,
      "name": "Хрономальный архидемон",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 7,
      "health": 13,
      "keywords": [],
      "text": "После того как вы покупаете карту, ваши демоны получают +4/+4 .",
      "goldenText": "After you buy a card, give your Demons +8/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126558.png",
      "cardImage": "assets/timewarp/126558.png",
      "goldCardImage": "assets/timewarp/126558-gold.png",
      "goldenImage": "assets/timewarp/126558-gold.png",
      "portraitImage": "assets/timewarp/126558-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you buy a card, give your Demons +4/+4.",
      "goldTextEn": "After you buy a card, give your Demons +8/+8.",
      "rule": "buffFriendlyDemons",
      "triggers": [
        "boughtCard"
      ],
      "normalParams": {
        "attack": 4,
        "health": 4
      },
      "goldParams": {
        "attack": 8,
        "health": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_127446",
      "ruleId": 127446,
      "name": "Хрономальный бальзамировщик",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 10,
      "health": 10,
      "keywords": [],
      "text": "Даёт «Перерождение» первым 1 существам, призванным вами за ход.",
      "goldenText": "Даёт «Перерождение» первым 2 существам, призванным вами за ход.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127446.png",
      "cardImage": "assets/timewarp/127446.png",
      "goldCardImage": "assets/timewarp/127446-gold.png",
      "goldenImage": "assets/timewarp/127446-gold.png",
      "portraitImage": "assets/timewarp/127446-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "One minion you summon each turn gains Reborn. (1 left!)",
      "goldTextEn": "Two minions you summon each turn gain Reborn. (2 left!)",
      "rule": "grantReborn",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {
        "limitPerTurn": 1
      },
      "goldParams": {
        "limitPerTurn": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127868",
      "ruleId": 127868,
      "name": "Хрономальный бандит",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 7,
      "health": 13,
      "keywords": [],
      "text": "В начале вашего хода вы сбрасываете заклинание, чтобы применить 4 кровавых самоцветов ко всем вашим существам.",
      "goldenText": "At the start of your turn, discard a spell for this to play 8 Blood Gems on all your minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127868.png",
      "cardImage": "assets/timewarp/127868.png",
      "goldCardImage": "assets/timewarp/127868-gold.png",
      "goldenImage": "assets/timewarp/127868-gold.png",
      "portraitImage": "assets/timewarp/127868-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, discard a spell for this to play 4 Blood Gems on all your minions.",
      "goldTextEn": "At the start of your turn, discard a spell for this to play 8 Blood Gems on all your minions.",
      "rule": "discardSpellAndGemBoard",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "gems": 4
      },
      "goldParams": {
        "gems": 8
      },
      "condition": {
        "mustDiscardSpell": true
      }
    },
    {
      "id": "timewarp_127128",
      "ruleId": 127128,
      "name": "Хрономальный басожабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 7,
      "health": 4,
      "keywords": [],
      "text": "Предсмертный хрип: призывает существо с самым высоким здоровьем из вашей руки и дает ему «Божественный щит» до конца боя.",
      "goldenText": "Deathrattle: Summon the 2 highest-Health minions from your hand and give them Divine Shield for this combat only.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127128.png",
      "cardImage": "assets/timewarp/127128.png",
      "goldCardImage": "assets/timewarp/127128-gold.png",
      "goldenImage": "assets/timewarp/127128-gold.png",
      "portraitImage": "assets/timewarp/127128-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon the highest-Health minion from your hand and give it Divine Shield for this combat only.",
      "goldTextEn": "Deathrattle: Summon the 2 highest-Health minions from your hand and give them Divine Shield for this combat only.",
      "rule": "summonHighestHealthHandMinion",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "shield": true,
        "combatOnly": true
      },
      "goldParams": {
        "shield": true,
        "combatOnly": true,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126974",
      "ruleId": 126974,
      "name": "Хрономальный бдыщер",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 7,
      "health": 14,
      "keywords": [
        "windfury"
      ],
      "text": "Неистовство ветра. Боевой раж: навсегда применяет по 2 кровавых самоцветов к другим вашим существам.",
      "goldenText": "Windfury Rally: This plays 4 permanent Blood Gems on all your other minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/126974.png",
      "cardImage": "assets/timewarp/126974.png",
      "goldCardImage": "assets/timewarp/126974-gold.png",
      "goldenImage": "assets/timewarp/126974-gold.png",
      "portraitImage": "assets/timewarp/126974-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Windfury Rally: This plays 2 permanent Blood Gems on all your other minions.",
      "goldTextEn": "Windfury Rally: This plays 4 permanent Blood Gems on all your other minions.",
      "rule": "gemOtherFriendlyMinions",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "gems": 2,
        "permanent": true,
        "keywords": [
          "windfury"
        ]
      },
      "goldParams": {
        "gems": 4,
        "permanent": true,
        "keywords": [
          "windfury"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126560",
      "ruleId": 126560,
      "name": "Хрономальный бес-лазутчик",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 13,
      "health": 7,
      "keywords": [],
      "text": "После того как вы тратите 8 золота, существа в таверне получают +3/+3 до конца матча.",
      "goldenText": "After you spend 8 Gold, give minions in the Tavern +6/+6 this game. (8 Gold left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126560.png",
      "cardImage": "assets/timewarp/126560.png",
      "goldCardImage": "assets/timewarp/126560-gold.png",
      "goldenImage": "assets/timewarp/126560-gold.png",
      "portraitImage": "assets/timewarp/126560-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you spend 8 Gold, give minions in the Tavern +3/+3 this game. (8 Gold left!)",
      "goldTextEn": "After you spend 8 Gold, give minions in the Tavern +6/+6 this game. (8 Gold left!)",
      "rule": "improveTavernMinions",
      "triggers": [
        "goldSpent"
      ],
      "normalParams": {
        "threshold": 8,
        "attack": 3,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "threshold": 8,
        "attack": 6,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127773",
      "ruleId": 127773,
      "name": "Хрономальный бессмертный",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: получает характеристики находящихся по обе стороны существ.",
      "goldenText": "Start of Combat: Gain double the stats of adjacent minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127773.png",
      "cardImage": "assets/timewarp/127773.png",
      "goldCardImage": "assets/timewarp/127773-gold.png",
      "goldenImage": "assets/timewarp/127773-gold.png",
      "portraitImage": "assets/timewarp/127773-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of adjacent minions.",
      "goldTextEn": "Start of Combat: Gain double the stats of adjacent minions.",
      "rule": "gainAdjacentMinionsStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126565",
      "ruleId": 126565,
      "name": "Хрономальный бликозмей",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 8,
      "health": 12,
      "keywords": [],
      "text": "Месть (2): вы получаете «Азеритовое усиление».",
      "goldenText": "Avenge (2): Get 2 Azerite Empowerments.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126565.png",
      "cardImage": "assets/timewarp/126565.png",
      "goldCardImage": "assets/timewarp/126565-gold.png",
      "goldenImage": "assets/timewarp/126565-gold.png",
      "portraitImage": "assets/timewarp/126565-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (2): Get an Azerite Empowerment.",
      "goldTextEn": "Avenge (2): Get 2 Azerite Empowerments.",
      "rule": "getAzeriteEmpowerment",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 2
      },
      "goldParams": {
        "threshold": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127443",
      "ruleId": 127443,
      "name": "Хрономальный боевой вурдалак",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 9,
      "health": 3,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: активирует «Предсмертный хрип» соседнего существа (кроме хрономального боевого вурдалака).",
      "goldenText": "Taunt. Deathrattle: Trigger adjacent minions' Deathrattles (except Timewarped Warghoul).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127443.png",
      "cardImage": "assets/timewarp/127443.png",
      "goldCardImage": "assets/timewarp/127443-gold.png",
      "goldenImage": "assets/timewarp/127443-gold.png",
      "portraitImage": "assets/timewarp/127443-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt. Deathrattle: Trigger an adjacent minion's Deathrattle (except Timewarped Warghoul).",
      "goldTextEn": "Taunt. Deathrattle: Trigger adjacent minions' Deathrattles (except Timewarped Warghoul).",
      "rule": "triggerAdjacentDeathrattle",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "exclude": "Timewarped Warghoul",
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "exclude": "Timewarped Warghoul",
        "keywords": [
          "taunt"
        ],
        "target": "adjacentDeathrattleMinions",
        "bothNeighbors": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129109",
      "ruleId": 129109,
      "name": "Хрономальный боекостюм",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [
        "magnetic"
      ],
      "text": "Магнетизм. После того как вы примагничиваете это существо, удваивает характеристики цели.",
      "goldenText": "Magnetic After you Magnetize this, triple the target's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129109.png",
      "cardImage": "assets/timewarp/129109.png",
      "goldCardImage": "assets/timewarp/129109-gold.png",
      "goldenImage": "assets/timewarp/129109-gold.png",
      "portraitImage": "assets/timewarp/129109-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Magnetic After you Magnetize this, double the target's stats.",
      "goldTextEn": "Magnetic After you Magnetize this, triple the target's stats.",
      "rule": "doubleTargetStats",
      "triggers": [
        "magnetizedSelf"
      ],
      "normalParams": {
        "keywords": [
          "magnetic"
        ]
      },
      "goldParams": {
        "keywords": [
          "magnetic"
        ],
        "statsMultiplier": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_127767",
      "ruleId": 127767,
      "name": "Хрономальный ботани",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 8,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода вы кладете в руку случайное существо из таверны вашего уровня.",
      "goldenText": "At the end of your turn, get two random minions of your Tier.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127767.png",
      "cardImage": "assets/timewarp/127767.png",
      "goldCardImage": "assets/timewarp/127767-gold.png",
      "goldenImage": "assets/timewarp/127767-gold.png",
      "portraitImage": "assets/timewarp/127767-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, get a random minion of your Tier.",
      "goldTextEn": "At the end of your turn, get two random minions of your Tier.",
      "rule": "getRandomMinion",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "tier": "yourTavernTier"
      },
      "goldParams": {
        "tier": "yourTavernTier",
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126343",
      "ruleId": 126343,
      "name": "Хрономальный бродячий кот",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "В конце вашего хода призывает домашнюю кошку с характеристиками этого существа.",
      "goldenText": "At the end of your turn, summon 2 Tabbycats with this minion's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126343.png",
      "cardImage": "assets/timewarp/126343.png",
      "goldCardImage": "assets/timewarp/126343-gold.png",
      "goldenImage": "assets/timewarp/126343-gold.png",
      "portraitImage": "assets/timewarp/126343-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, summon a Tabbycat with this minion's stats.",
      "goldTextEn": "At the end of your turn, summon 2 Tabbycats with this minion's stats.",
      "rule": "summonStatsToken",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "token": "Tabbycat",
        "stats": "self"
      },
      "goldParams": {
        "token": "Tabbycat",
        "stats": "self",
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127097",
      "ruleId": 127097,
      "name": "Хрономальный вепрь",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "За каждого третьего вашего погибшего хрономального вепря вы получаете случайного золотого зверя.",
      "goldenText": "Whenever every third friendly Timewarped Boar dies, get 2 random Golden Beasts. (0 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127097.png",
      "cardImage": "assets/timewarp/127097.png",
      "goldCardImage": "assets/timewarp/127097-gold.png",
      "goldenImage": "assets/timewarp/127097-gold.png",
      "portraitImage": "assets/timewarp/127097-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever every third friendly Timewarped Boar dies, get a random Golden Beast. (0 left!)",
      "goldTextEn": "Whenever every third friendly Timewarped Boar dies, get 2 random Golden Beasts. (0 left!)",
      "rule": "getGoldenBeast",
      "triggers": [
        "friendlyTimewarpedBoarDeath"
      ],
      "normalParams": {
        "threshold": 3,
        "count": 1,
        "persistentCounter": true
      },
      "goldParams": {
        "threshold": 3,
        "count": 2,
        "persistentCounter": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129105",
      "ruleId": 129105,
      "name": "Хрономальный вихрень",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 9,
      "health": 9,
      "keywords": [],
      "text": "Ваши элементали дают еще +3/+3 до конца матча.",
      "goldenText": "Your Elementals give an extra +6/+6 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129105.png",
      "cardImage": "assets/timewarp/129105.png",
      "goldCardImage": "assets/timewarp/129105-gold.png",
      "goldenImage": "assets/timewarp/129105-gold.png",
      "portraitImage": "assets/timewarp/129105-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Your Elementals give an extra +3/+3 this game.",
      "goldTextEn": "Your Elementals give an extra +6/+6 this game.",
      "rule": "improveElementalsStatEffects",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127778",
      "ruleId": 127778,
      "name": "Хрономальный вихретрон",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 7,
      "health": 5,
      "keywords": [],
      "text": "Начало боя: копирует два крайних левых «Предсмертных хрипа» (кроме других вихретронов).",
      "goldenText": "Start of Combat: Copy your two left-most Deathrattles twice (except other Whirl-O-Trons).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127778.png",
      "cardImage": "assets/timewarp/127778.png",
      "goldCardImage": "assets/timewarp/127778-gold.png",
      "goldenImage": "assets/timewarp/127778-gold.png",
      "portraitImage": "assets/timewarp/127778-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Copy your two left-most Deathrattles (except other Whirl-O-Trons).",
      "goldTextEn": "Start of Combat: Copy your two left-most Deathrattles twice (except other Whirl-O-Trons).",
      "rule": "copyTwoLeftmostDeathrattles",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "count": 2,
        "exclude": "other Whirl-O-Trons"
      },
      "goldParams": {
        "count": 2,
        "exclude": "other Whirl-O-Trons",
        "copiesEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127096",
      "ruleId": 127096,
      "name": "Хрономальный волынщик",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 2,
      "health": 8,
      "keywords": [],
      "text": "Получив урон, навсегда улучшает атаку ваших самоцветов на 1. Не более 3 раз за бой.",
      "goldenText": "Получив урон, навсегда улучшает атаку ваших самоцветов на 2. Не более 3 раз за бой.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127096.png",
      "cardImage": "assets/timewarp/127096.png",
      "goldCardImage": "assets/timewarp/127096-gold.png",
      "goldenImage": "assets/timewarp/127096-gold.png",
      "portraitImage": "assets/timewarp/127096-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever this takes damage, your Blood Gems give an extra +1 Attack this game. (3 times per combat.)",
      "goldTextEn": "Whenever this takes damage, your Blood Gems give an extra +2 Attack this game. (3 times per combat.)",
      "rule": "improveBloodGems",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 1,
        "health": 0,
        "limitPerCombat": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 2,
        "health": 0,
        "limitPerCombat": 3,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127133",
      "ruleId": 127133,
      "name": "Хрономальный выставочный дракон",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: ваши существа получают +5/+5 . Улучшается в конце вашего хода.",
      "goldenText": "Start of Combat: Give your minions +10/+10. At the end of your turn, improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127133.png",
      "cardImage": "assets/timewarp/127133.png",
      "goldCardImage": "assets/timewarp/127133-gold.png",
      "goldenImage": "assets/timewarp/127133-gold.png",
      "portraitImage": "assets/timewarp/127133-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Give your minions +5/+5. At the end of your turn, improve this.",
      "goldTextEn": "Start of Combat: Give your minions +10/+10. At the end of your turn, improve this.",
      "rule": "buffFriendlyBoardAndImproveEndTurn",
      "triggers": [
        "combatStart",
        "turnEnd"
      ],
      "normalParams": {
        "attack": 5,
        "health": 5
      },
      "goldParams": {
        "attack": 10,
        "health": 10
      },
      "condition": {}
    },
    {
      "id": "timewarp_127430",
      "ruleId": 127430,
      "name": "Хрономальный геомант",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 2,
      "health": 9,
      "keywords": [],
      "text": "Месть (5): вы получаете кровавый самоцвет. До конца матча ваши кровавые самоцветы дают еще +1/+1.",
      "goldenText": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +2/+2 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127430.png",
      "cardImage": "assets/timewarp/127430.png",
      "goldCardImage": "assets/timewarp/127430-gold.png",
      "goldenImage": "assets/timewarp/127430-gold.png",
      "portraitImage": "assets/timewarp/127430-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +1/+1 this game.",
      "goldTextEn": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +2/+2 this game.",
      "rule": "getAndImproveBloodGems",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 5,
        "count": 1,
        "attack": 1,
        "health": 1,
        "persistent": true
      },
      "goldParams": {
        "threshold": 5,
        "count": 1,
        "attack": 2,
        "health": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129578",
      "ruleId": 129578,
      "name": "Хрономальный гнездовой роевик",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Боевой клич, предсмертный хрип и боевой раж: ваши жуки получают +2/+2 до конца матча. Призывает жука 2/2.",
      "goldenText": "Battlecry, Deathrattle, and Rally: Your Beetles have +4/+4 this game. Summon two 2/2 Beetles.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/129578.png",
      "cardImage": "assets/timewarp/129578.png",
      "goldCardImage": "assets/timewarp/129578-gold.png",
      "goldenImage": "assets/timewarp/129578-gold.png",
      "portraitImage": "assets/timewarp/129578-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Battlecry, Deathrattle, and Rally: Your Beetles have +2/+2 this game. Summon a 2/2 Beetle.",
      "goldTextEn": "Battlecry, Deathrattle, and Rally: Your Beetles have +4/+4 this game. Summon two 2/2 Beetles.",
      "rule": "improveAndSummonBeetle",
      "triggers": [
        "battlecry",
        "deathrattle",
        "rally"
      ],
      "normalParams": {
        "auraAttack": 2,
        "auraHealth": 2,
        "tokenAttack": 2,
        "tokenHealth": 2
      },
      "goldParams": {
        "auraAttack": 4,
        "auraHealth": 4,
        "tokenAttack": 2,
        "tokenHealth": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127431",
      "ruleId": 127431,
      "name": "Хрономальный джазист",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "Предсмертный хрип: до конца матча ваши кровавые самоцветы дают еще +2 к здоровью.",
      "goldenText": "Deathrattle: Your Blood Gems give an extra +4 Health this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127431.png",
      "cardImage": "assets/timewarp/127431.png",
      "goldCardImage": "assets/timewarp/127431-gold.png",
      "goldenImage": "assets/timewarp/127431-gold.png",
      "portraitImage": "assets/timewarp/127431-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Your Blood Gems give an extra +2 Health this game.",
      "goldTextEn": "Deathrattle: Your Blood Gems give an extra +4 Health this game.",
      "rule": "improveBloodGems",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 0,
        "health": 2,
        "persistent": true
      },
      "goldParams": {
        "attack": 0,
        "health": 4,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127539",
      "ruleId": 127539,
      "name": "Хрономальный дирижер",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [],
      "text": "После того как ваш герой получает урон, этот урон отменяется, а ваши демоны получают +1 к здоровью.",
      "goldenText": "After your hero takes damage, rewind it and give your Demons +2 Health.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127539.png",
      "cardImage": "assets/timewarp/127539.png",
      "goldCardImage": "assets/timewarp/127539-gold.png",
      "goldenImage": "assets/timewarp/127539-gold.png",
      "portraitImage": "assets/timewarp/127539-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After your hero takes damage, rewind it and give your Demons +1 Health.",
      "goldTextEn": "After your hero takes damage, rewind it and give your Demons +2 Health.",
      "rule": "rewindHeroDamageAndBuffDemons",
      "triggers": [
        "heroDamaged"
      ],
      "normalParams": {
        "health": 1
      },
      "goldParams": {
        "health": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126511",
      "ruleId": 126511,
      "name": "Хрономальный дракончик",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 3,
      "health": 3,
      "keywords": [],
      "text": "Начало боя: это существо и существа по обе стороны получают характеристики, равные вашему уровню.",
      "goldenText": "Start of Combat: Give this minion and its neighbors stats equal to twice your Tier.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126511.png",
      "cardImage": "assets/timewarp/126511.png",
      "goldCardImage": "assets/timewarp/126511-gold.png",
      "goldenImage": "assets/timewarp/126511-gold.png",
      "portraitImage": "assets/timewarp/126511-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Give this minion and its neighbors stats equal to your Tier.",
      "goldTextEn": "Start of Combat: Give this minion and its neighbors stats equal to twice your Tier.",
      "rule": "buffSelfAndNeighbors",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "stats": "yourTavernTier"
      },
      "goldParams": {
        "stats": "yourTavernTier",
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127126",
      "ruleId": 127126,
      "name": "Хрономальный завролиск",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "После того как вы вызываете срабатывание «Предсмертного хрипа», навсегда получает +3/+2 .",
      "goldenText": "After you trigger a Deathrattle, gain +6/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127126.png",
      "cardImage": "assets/timewarp/127126.png",
      "goldCardImage": "assets/timewarp/127126-gold.png",
      "goldenImage": "assets/timewarp/127126-gold.png",
      "portraitImage": "assets/timewarp/127126-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you trigger a Deathrattle, gain +3/+2 permanently.",
      "goldTextEn": "After you trigger a Deathrattle, gain +6/+4 permanently.",
      "rule": "buffSelf",
      "triggers": [
        "friendlyDeathrattleTriggered"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_130290",
      "ruleId": 130290,
      "name": "Хрономальный звездожабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Пока эта карта у вас в руке, получает +3/+2 , после того как другой ваш мурлок получает прибавку к характеристикам.",
      "goldenText": "While this is in your hand, after a different friendly Murloc gains stats, gain +6/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/130290.png",
      "cardImage": "assets/timewarp/130290.png",
      "goldCardImage": "assets/timewarp/130290-gold.png",
      "goldenImage": "assets/timewarp/130290-gold.png",
      "portraitImage": "assets/timewarp/130290-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "While this is in your hand, after a different friendly Murloc gains stats, gain +3/+2.",
      "goldTextEn": "While this is in your hand, after a different friendly Murloc gains stats, gain +6/+4.",
      "rule": "buffSelfInHand",
      "triggers": [
        "differentFriendlyMurlocBuffed"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 6,
        "health": 4
      },
      "condition": {
        "location": "hand"
      }
    },
    {
      "id": "timewarp_127710",
      "ruleId": 127710,
      "name": "Хрономальный исполин",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 9,
      "health": 11,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация. После того как вы покупаете элементаля, получает его характеристики.",
      "goldenText": "Taunt After you buy an Elemental, gain double its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127710.png",
      "cardImage": "assets/timewarp/127710.png",
      "goldCardImage": "assets/timewarp/127710-gold.png",
      "goldenImage": "assets/timewarp/127710-gold.png",
      "portraitImage": "assets/timewarp/127710-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt After you buy an Elemental, gain its stats.",
      "goldTextEn": "Taunt After you buy an Elemental, gain double its stats.",
      "rule": "gainEventMinionStats",
      "triggers": [
        "boughtElemental"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127562",
      "ruleId": 127562,
      "name": "Хрономальный иссушитель",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 10,
      "health": 6,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете «Сюрприз Злобной Чешуи».",
      "goldenText": "Taunt Deathrattle: Get 2 Spitescale Specials.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127562.png",
      "cardImage": "assets/timewarp/127562.png",
      "goldCardImage": "assets/timewarp/127562-gold.png",
      "goldenImage": "assets/timewarp/127562-gold.png",
      "portraitImage": "assets/timewarp/127562-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a Spitescale Special.",
      "goldTextEn": "Taunt Deathrattle: Get 2 Spitescale Specials.",
      "rule": "getSpitescaleSpecial",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127976",
      "ruleId": 127976,
      "name": "Хрономальный каллиграф",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 12,
      "health": 14,
      "keywords": [],
      "text": "Боевой клич, предсмертный хрип и боевой раж: вы получаете случайное заклинание таверны.",
      "goldenText": "Battlecry, Deathrattle, and Rally: Get 2 random Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127976.png",
      "cardImage": "assets/timewarp/127976.png",
      "goldCardImage": "assets/timewarp/127976-gold.png",
      "goldenImage": "assets/timewarp/127976-gold.png",
      "portraitImage": "assets/timewarp/127976-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry, Deathrattle, and Rally: Get a random Tavern spell.",
      "goldTextEn": "Battlecry, Deathrattle, and Rally: Get 2 random Tavern spells.",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "battlecry",
        "deathrattle",
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129098",
      "ruleId": 129098,
      "name": "Хрономальный каменный дракон",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: получает характеристики всех существ, которых вы продали на этом ходу.",
      "goldenText": "Start of Combat: Gain double the stats of all the minions you sold this turn. (0/0)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129098.png",
      "cardImage": "assets/timewarp/129098.png",
      "goldCardImage": "assets/timewarp/129098-gold.png",
      "goldenImage": "assets/timewarp/129098-gold.png",
      "portraitImage": "assets/timewarp/129098-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of all the minions you sold this turn. (0/0)",
      "goldTextEn": "Start of Combat: Gain double the stats of all the minions you sold this turn. (0/0)",
      "rule": "gainSoldMinionsStatsThisTurn",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129114",
      "ruleId": 129114,
      "name": "Хрономальный коллекционер",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Также наносит урон существам рядом с целью. Боевой раж: если у вас под контролем есть 4 золотых существа, получает «Божественный щит».",
      "goldenText": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/129114.png",
      "cardImage": "assets/timewarp/129114.png",
      "goldCardImage": "assets/timewarp/129114-gold.png",
      "goldenImage": "assets/timewarp/129114-gold.png",
      "portraitImage": "assets/timewarp/129114-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "goldTextEn": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "rule": "gainShield",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "cleave": true
      },
      "goldParams": {
        "cleave": true
      },
      "condition": {
        "friendlyGoldenCountAtLeast": 4
      }
    },
    {
      "id": "timewarp_127247",
      "ruleId": 127247,
      "name": "Хрономальный командир",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Чародейство: дает существу +2/+2 за каждую вашу нагу.",
      "goldenText": "Spellcraft: Give a minion +4/+4 for each friendly Naga.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127247.png",
      "cardImage": "assets/timewarp/127247.png",
      "goldCardImage": "assets/timewarp/127247-gold.png",
      "goldenImage": "assets/timewarp/127247-gold.png",
      "portraitImage": "assets/timewarp/127247-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Spellcraft: Give a minion +2/+2 for each friendly Naga.",
      "goldTextEn": "Spellcraft: Give a minion +4/+4 for each friendly Naga.",
      "rule": "buffByFriendlyNagaCount",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "attackPer": 2,
        "healthPer": 2,
        "temporary": true,
        "target": "minion"
      },
      "goldParams": {
        "attackPer": 4,
        "healthPer": 4,
        "temporary": true,
        "target": "minion"
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127248",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127424"
    },
    {
      "id": "timewarp_127517",
      "ruleId": 127517,
      "name": "Хрономальный коптер",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Месть (3): вы получаете случайный механизм.",
      "goldenText": "Divine Shield Avenge (3): Get 2 random Mechs.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127517.png",
      "cardImage": "assets/timewarp/127517.png",
      "goldCardImage": "assets/timewarp/127517-gold.png",
      "goldenImage": "assets/timewarp/127517-gold.png",
      "portraitImage": "assets/timewarp/127517-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Divine Shield Avenge (3): Get a random Mech.",
      "goldTextEn": "Divine Shield Avenge (3): Get 2 random Mechs.",
      "rule": "getRandomMech",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 3,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "threshold": 3,
        "keywords": [
          "shield"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127776",
      "ruleId": 127776,
      "name": "Хрономальный корабль",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Месть (4): вы получаете случайное существо-протосса.",
      "goldenText": "Avenge (4): Get 2 random Protoss minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127776.png",
      "cardImage": "assets/timewarp/127776.png",
      "goldCardImage": "assets/timewarp/127776-gold.png",
      "goldenImage": "assets/timewarp/127776-gold.png",
      "portraitImage": "assets/timewarp/127776-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (4): Get a random Protoss minion.",
      "goldTextEn": "Avenge (4): Get 2 random Protoss minions.",
      "rule": "getRandomProtoss",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4
      },
      "goldParams": {
        "threshold": 4,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127556",
      "ruleId": 127556,
      "name": "Хрономальный корабль Нелли",
      "tribe": "beast",
      "tribes": [
        "beast",
        "pirate"
      ],
      "tier": 3,
      "attack": 2,
      "health": 6,
      "keywords": [],
      "text": "В начале каждого хода вы раскапываете пирата в команду корабля. Предсмертный хрип: призывает этого пирата и дает его копию.",
      "goldenText": "At the start of each turn, Discover 2 Pirates to crew the ship. Deathrattle: Summon and get those Pirates.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127556.png",
      "cardImage": "assets/timewarp/127556.png",
      "goldCardImage": "assets/timewarp/127556-gold.png",
      "goldenImage": "assets/timewarp/127556-gold.png",
      "portraitImage": "assets/timewarp/127556-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of each turn, Discover a Pirate to crew the ship. Deathrattle: Summon and get that Pirate.",
      "goldTextEn": "At the start of each turn, Discover 2 Pirates to crew the ship. Deathrattle: Summon and get those Pirates.",
      "rule": "discoverPirateThenSummonAndGetCrew",
      "triggers": [
        "turnStart",
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "discoverCount": 2,
        "crewSlots": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126548",
      "ruleId": 126548,
      "name": "Хрономальный король джунглей",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 8,
      "health": 12,
      "keywords": [
        "stealth"
      ],
      "text": "Маскировка. После того как вы призываете зверя, он получает +4/+3 . Улучшается, когда вы применяете заклинание.",
      "goldenText": "Stealth After you summon a Beast, give it +8/+6. Improves after you cast a spell.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126548.png",
      "cardImage": "assets/timewarp/126548.png",
      "goldCardImage": "assets/timewarp/126548-gold.png",
      "goldenImage": "assets/timewarp/126548-gold.png",
      "portraitImage": "assets/timewarp/126548-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Stealth After you summon a Beast, give it +4/+3. Improves after you cast a spell.",
      "goldTextEn": "Stealth After you summon a Beast, give it +8/+6. Improves after you cast a spell.",
      "rule": "buffSummonedBeastAndImproveOnSpell",
      "triggers": [
        "summonedBeast",
        "castSpell"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3,
        "keywords": [
          "stealth"
        ]
      },
      "goldParams": {
        "attack": 8,
        "health": 6,
        "keywords": [
          "stealth"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127515",
      "ruleId": 127515,
      "name": "Хрономальный красный дракончик",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: наносит 3 ед. урона двум случайным существам противника. (Улучшается после того, как вы разыгрываете дракона!)",
      "goldenText": "Start of Combat: Deal 2 damage to four random enemy minions. (Improves after you play a Dragon!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127515.png",
      "cardImage": "assets/timewarp/127515.png",
      "goldCardImage": "assets/timewarp/127515-gold.png",
      "goldenImage": "assets/timewarp/127515-gold.png",
      "portraitImage": "assets/timewarp/127515-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Deal 3 damage to two random enemy minions. (Improves after you play a Dragon!)",
      "goldTextEn": "Start of Combat: Deal 2 damage to four random enemy minions. (Improves after you play a Dragon!)",
      "rule": "damageRandomEnemiesAndImproveOnDragon",
      "triggers": [
        "combatStart",
        "playedDragon"
      ],
      "normalParams": {
        "damage": 3,
        "count": 2
      },
      "goldParams": {
        "damage": 2,
        "count": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_126583",
      "ruleId": 126583,
      "name": "Хрономальный кровоплет",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "В начале хода вы получаете 5 кровавых самоцветов. Они также считаются заклинаниями таверны.",
      "goldenText": "At the start of your turn, get 10 Blood Gems. They also count as Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126583.png",
      "cardImage": "assets/timewarp/126583.png",
      "goldCardImage": "assets/timewarp/126583-gold.png",
      "goldenImage": "assets/timewarp/126583-gold.png",
      "portraitImage": "assets/timewarp/126583-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, get 5 Blood Gems. They also count as Tavern spells.",
      "goldTextEn": "At the start of your turn, get 10 Blood Gems. They also count as Tavern spells.",
      "rule": "getTavernBloodGems",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "count": 5,
        "countAsTavernSpell": true
      },
      "goldParams": {
        "count": 10,
        "countAsTavernSpell": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_128211",
      "ruleId": 128211,
      "name": "Хрономальный крылобег",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 8,
      "health": 4,
      "keywords": [],
      "text": "Начало боя: вызывает срабатывание всех ваших «Предсмертных хрипов».",
      "goldenText": "Start of Combat: Trigger all friendly Deathrattles twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128211.png",
      "cardImage": "assets/timewarp/128211.png",
      "goldCardImage": "assets/timewarp/128211-gold.png",
      "goldenImage": "assets/timewarp/128211-gold.png",
      "portraitImage": "assets/timewarp/128211-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Trigger all friendly Deathrattles.",
      "goldTextEn": "Start of Combat: Trigger all friendly Deathrattles twice.",
      "rule": "triggerAllFriendlyDeathrattles",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129103",
      "ruleId": 129103,
      "name": "Хрономальный лавовый скрытень",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 8,
      "health": 9,
      "keywords": [],
      "text": "Когда вы применяете чародейство из руки, применяет его к себе 1 раз. Не более 2 раз за ход.",
      "goldenText": "Когда вы применяете чародейство из руки, применяет его к себе 1 раз. Не более 2 раз за ход.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129103.png",
      "cardImage": "assets/timewarp/129103.png",
      "goldCardImage": "assets/timewarp/129103-gold.png",
      "goldenImage": "assets/timewarp/129103-gold.png",
      "portraitImage": "assets/timewarp/129103-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast a Spellcraft spell from hand on a minion, also cast a permanent copy on this. (Twice per turn.)",
      "goldTextEn": "After you cast a Spellcraft spell from hand on a minion, also cast 2 permanent copies on this. (Twice per turn.)",
      "rule": "copyPermanentSpellcraftOnSelf",
      "triggers": [
        "castSpellcraftFromHandOnMinion"
      ],
      "normalParams": {
        "limitPerTurn": 2
      },
      "goldParams": {
        "limitPerTurn": 2,
        "copiesEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129083",
      "ruleId": 129083,
      "name": "Хрономальный мерзкий бес",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 2 бесов с максимальными характеристиками этого существа.",
      "goldenText": "Deathrattle: Summon 4 Imps with this minion's maximum stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129083.png",
      "cardImage": "assets/timewarp/129083.png",
      "goldCardImage": "assets/timewarp/129083-gold.png",
      "goldenImage": "assets/timewarp/129083-gold.png",
      "portraitImage": "assets/timewarp/129083-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon 2 Imps with this minion's maximum stats.",
      "goldTextEn": "Deathrattle: Summon 4 Imps with this minion's maximum stats.",
      "rule": "summonImpStatsTokens",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 2,
        "stats": "selfMaximumStats"
      },
      "goldParams": {
        "count": 4,
        "stats": "selfMaximumStats"
      },
      "condition": {}
    },
    {
      "id": "timewarp_127801",
      "ruleId": 127801,
      "name": "Хрономальный мистик",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "После того как вы продаете 3 мурлоков, ваши заклинания таверны начинают давать еще +2/+1 до конца матча.",
      "goldenText": "After you sell 3 Murlocs, your Tavern spells give an extra +4/+2 this game. (3 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127801.png",
      "cardImage": "assets/timewarp/127801.png",
      "goldCardImage": "assets/timewarp/127801-gold.png",
      "goldenImage": "assets/timewarp/127801-gold.png",
      "portraitImage": "assets/timewarp/127801-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you sell 3 Murlocs, your Tavern spells give an extra +2/+1 this game. (3 left!)",
      "goldTextEn": "After you sell 3 Murlocs, your Tavern spells give an extra +4/+2 this game. (3 left!)",
      "rule": "improveTavernSpells",
      "triggers": [
        "soldMurloc"
      ],
      "normalParams": {
        "threshold": 3,
        "attack": 2,
        "health": 1,
        "persistent": true
      },
      "goldParams": {
        "threshold": 3,
        "attack": 4,
        "health": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127733",
      "ruleId": 127733,
      "name": "Хрономальный моряк",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит После обновления в таверне всегда появляется дополнительный пират.",
      "goldenText": "Divine Shield The Tavern offers 2 extra Pirates whenever it is Refreshed.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127733.png",
      "cardImage": "assets/timewarp/127733.png",
      "goldCardImage": "assets/timewarp/127733-gold.png",
      "goldenImage": "assets/timewarp/127733-gold.png",
      "portraitImage": "assets/timewarp/127733-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield The Tavern offers an extra Pirate whenever it is Refreshed.",
      "goldTextEn": "Divine Shield The Tavern offers 2 extra Pirates whenever it is Refreshed.",
      "rule": "offerExtraPirate",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126235",
      "ruleId": 126235,
      "name": "Хрономальный музыкант",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 4,
      "health": 2,
      "keywords": [],
      "text": "Боевой клич и предсмертный хрип: вы получаете 1 золота на следующем ходу.",
      "goldenText": "Battlecry and Deathrattle: Gain 2 Gold next turn.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126235.png",
      "cardImage": "assets/timewarp/126235.png",
      "goldCardImage": "assets/timewarp/126235-gold.png",
      "goldenImage": "assets/timewarp/126235-gold.png",
      "portraitImage": "assets/timewarp/126235-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry and Deathrattle: Gain 1 Gold next turn.",
      "goldTextEn": "Battlecry and Deathrattle: Gain 2 Gold next turn.",
      "rule": "gainGoldNextTurn",
      "triggers": [
        "battlecry",
        "deathrattle"
      ],
      "normalParams": {
        "gold": 1
      },
      "goldParams": {
        "gold": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126578",
      "ruleId": 126578,
      "name": "Хрономальный налетчик",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 14,
      "health": 6,
      "keywords": [],
      "text": "Когда вы разыгрываете карту 4-го уровня или выше, ваши пираты получают +3/+2 .",
      "goldenText": "After you play a card from Tier 4 or above, give your Pirates +3/+2 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126578.png",
      "cardImage": "assets/timewarp/126578.png",
      "goldCardImage": "assets/timewarp/126578-gold.png",
      "goldenImage": "assets/timewarp/126578-gold.png",
      "portraitImage": "assets/timewarp/126578-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play a card from Tier 4 or above, give your Pirates +3/+2.",
      "goldTextEn": "After you play a card from Tier 4 or above, give your Pirates +3/+2 twice.",
      "rule": "buffFriendlyPirates",
      "triggers": [
        "playedCardTierAtLeast4"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 3,
        "health": 2,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126524",
      "ruleId": 126524,
      "name": "Хрономальный озеленитель",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 9,
      "keywords": [],
      "text": "Боевой раж: активирует крайний правый «Боевой клич» и «Предсмертный хрип».",
      "goldenText": "Rally: Trigger your right-most Battlecry and Deathrattle twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/126524.png",
      "cardImage": "assets/timewarp/126524.png",
      "goldCardImage": "assets/timewarp/126524-gold.png",
      "goldenImage": "assets/timewarp/126524-gold.png",
      "portraitImage": "assets/timewarp/126524-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Rally: Trigger your right-most Battlecry and Deathrattle.",
      "goldTextEn": "Rally: Trigger your right-most Battlecry and Deathrattle twice.",
      "rule": "triggerRightmostBattlecryAndDeathrattle",
      "triggers": [
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127760",
      "ruleId": 127760,
      "name": "Хрономальный первооткрыватель",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 4,
      "health": 13,
      "keywords": [],
      "text": "После того как вы обновляете таверну 3 раз, вы получаете случайное чародейское заклинание.",
      "goldenText": "After you Refresh 3 times, get two random Spellcraft spells. (3 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127760.png",
      "cardImage": "assets/timewarp/127760.png",
      "goldCardImage": "assets/timewarp/127760-gold.png",
      "goldenImage": "assets/timewarp/127760-gold.png",
      "portraitImage": "assets/timewarp/127760-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you Refresh 3 times, get a random Spellcraft spell. (3 left!)",
      "goldTextEn": "After you Refresh 3 times, get two random Spellcraft spells. (3 left!)",
      "rule": "getRandomSpellcraft",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "threshold": 3
      },
      "goldParams": {
        "threshold": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127739",
      "ruleId": 127739,
      "name": "Хрономальный переводчик",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Когда вы разыгрываете или примагничиваете механизм, ваши механизмы получают +3/+3 .",
      "goldenText": "Whenever you play or Magnetize a Mech, give your Mechs +6/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127739.png",
      "cardImage": "assets/timewarp/127739.png",
      "goldCardImage": "assets/timewarp/127739-gold.png",
      "goldenImage": "assets/timewarp/127739-gold.png",
      "portraitImage": "assets/timewarp/127739-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you play or Magnetize a Mech, give your Mechs +3/+3.",
      "goldTextEn": "Whenever you play or Magnetize a Mech, give your Mechs +6/+6.",
      "rule": "buffFriendlyMechs",
      "triggers": [
        "playedMech",
        "magnetizedMech"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_127765",
      "ruleId": 127765,
      "name": "Хрономальный подручный",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Когда вы убиваете второе существо в каждом бою, вы кладете в руку его простую копию.",
      "goldenText": "After you kill a second minion each combat, get 2 plain copies of it.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127765.png",
      "cardImage": "assets/timewarp/127765.png",
      "goldCardImage": "assets/timewarp/127765-gold.png",
      "goldenImage": "assets/timewarp/127765-gold.png",
      "portraitImage": "assets/timewarp/127765-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you kill a second minion each combat, get a plain copy of it.",
      "goldTextEn": "After you kill a second minion each combat, get 2 plain copies of it.",
      "rule": "getPlainCopyEventVictim",
      "triggers": [
        "secondEnemyMinionKilled"
      ],
      "normalParams": {
        "limitPerCombat": 1
      },
      "goldParams": {
        "limitPerCombat": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127721",
      "ruleId": 127721,
      "name": "Хрономальный пожиратель",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В начале вашего хода поглощает демона справа, получает его характеристики и дает 3 золота.",
      "goldenText": "At the start of your turn, consume the Demon to the right to gain twice its stats and 6 Gold.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127721.png",
      "cardImage": "assets/timewarp/127721.png",
      "goldCardImage": "assets/timewarp/127721-gold.png",
      "goldenImage": "assets/timewarp/127721-gold.png",
      "portraitImage": "assets/timewarp/127721-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, consume the Demon to the right to gain its stats and 3 Gold.",
      "goldTextEn": "At the start of your turn, consume the Demon to the right to gain twice its stats and 6 Gold.",
      "rule": "consumeDemonRightAndGainGold",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "gainStats": true,
        "gold": 3
      },
      "goldParams": {
        "gainStats": true,
        "gold": 6,
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127761",
      "ruleId": 127761,
      "name": "Хрономальный послушник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "В начале хода вы крутите колесо Йогг-Сарона.",
      "goldenText": "At the start of your turn, spin the Wheel of Yogg-Saron and double its effect.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127761.png",
      "cardImage": "assets/timewarp/127761.png",
      "goldCardImage": "assets/timewarp/127761-gold.png",
      "goldenImage": "assets/timewarp/127761-gold.png",
      "portraitImage": "assets/timewarp/127761-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, spin the Wheel of Yogg-Saron.",
      "goldTextEn": "At the start of your turn, spin the Wheel of Yogg-Saron and double its effect.",
      "rule": "spinYoggWheel",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {},
      "goldParams": {
        "effectMultiplier": 2,
        "spinCount": 1
      },
      "condition": {}
    },
    {
      "id": "timewarp_127441",
      "ruleId": 127441,
      "name": "Хрономальный поэт",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 7,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Ваши драконы сохраняют бонусные свойства и прибавки к характеристикам, полученные в бою.",
      "goldenText": "Divine Shield All your Dragons keep Bonus Keywords and double stats gained in combat.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127441.png",
      "cardImage": "assets/timewarp/127441.png",
      "goldCardImage": "assets/timewarp/127441-gold.png",
      "goldenImage": "assets/timewarp/127441-gold.png",
      "portraitImage": "assets/timewarp/127441-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield All your Dragons keep Bonus Keywords and stats gained in combat.",
      "goldTextEn": "Divine Shield All your Dragons keep Bonus Keywords and double stats gained in combat.",
      "rule": "dragonsKeepCombatStatsAndKeywords",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ],
        "combatStatsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126756",
      "ruleId": 126756,
      "name": "Хрономальный пресноменталь",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "pirate"
      ],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Добавляет в таверну еще 1 заклинаний таверны. Ваши заклинания таверны дают еще +1/+1.",
      "goldenText": "The Tavern always offers 2 extra Tavern spells. Your Tavern spells give an extra +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126756.png",
      "cardImage": "assets/timewarp/126756.png",
      "goldCardImage": "assets/timewarp/126756-gold.png",
      "goldenImage": "assets/timewarp/126756-gold.png",
      "portraitImage": "assets/timewarp/126756-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "The Tavern always offers 1 extra Tavern spell. Your Tavern spells give an extra +1/+1.",
      "goldTextEn": "The Tavern always offers 2 extra Tavern spells. Your Tavern spells give an extra +2/+2.",
      "rule": "extraTavernSpellAndSpellBuff",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "extraSpellSlots": 1,
        "spellAttack": 1,
        "spellHealth": 1
      },
      "goldParams": {
        "extraSpellSlots": 2,
        "spellAttack": 2,
        "spellHealth": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126522",
      "ruleId": 126522,
      "name": "Хрономальный призер",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [
        "stealth"
      ],
      "text": "Маскировка. В начале вашего хода, если это существо выжило в прошлом бою, вы получаете награду за триплет.",
      "goldenText": "Stealth At the start of your turn, if this minion survived last combat, get 2 Triple Rewards.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126522.png",
      "cardImage": "assets/timewarp/126522.png",
      "goldCardImage": "assets/timewarp/126522-gold.png",
      "goldenImage": "assets/timewarp/126522-gold.png",
      "portraitImage": "assets/timewarp/126522-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Stealth At the start of your turn, if this minion survived last combat, get a Triple Reward.",
      "goldTextEn": "Stealth At the start of your turn, if this minion survived last combat, get 2 Triple Rewards.",
      "rule": "getTripleReward",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "keywords": [
          "stealth"
        ]
      },
      "goldParams": {
        "keywords": [
          "stealth"
        ],
        "count": 2
      },
      "condition": {
        "survivedLastCombat": true
      }
    },
    {
      "id": "timewarp_126757",
      "ruleId": 126757,
      "name": "Хрономальный продажементаль",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "В конце вашего хода вы получаете продажементаля.",
      "goldenText": "At the end of your turn, get 2 Sellementals.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126757.png",
      "cardImage": "assets/timewarp/126757.png",
      "goldCardImage": "assets/timewarp/126757-gold.png",
      "goldenImage": "assets/timewarp/126757-gold.png",
      "portraitImage": "assets/timewarp/126757-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the end of your turn, get a Sellemental.",
      "goldTextEn": "At the end of your turn, get 2 Sellementals.",
      "rule": "getSellemental",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127962",
      "ruleId": 127962,
      "name": "Хрономальный путешественник",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 4,
      "health": 8,
      "keywords": [],
      "text": "Месть (4): вы получаете случайную карту за (1) из малой хрономалии.",
      "goldenText": "Avenge (4): Get two random 1-Cost cards from the Minor Timewarp.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127962.png",
      "cardImage": "assets/timewarp/127962.png",
      "goldCardImage": "assets/timewarp/127962-gold.png",
      "goldenImage": "assets/timewarp/127962-gold.png",
      "portraitImage": "assets/timewarp/127962-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (4): Get a random 1-Cost card from the Minor Timewarp.",
      "goldTextEn": "Avenge (4): Get two random 1-Cost cards from the Minor Timewarp.",
      "rule": "getRandomMinorTimewarpCard",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "cost": 1
      },
      "goldParams": {
        "threshold": 4,
        "cost": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127510",
      "ruleId": 127510,
      "name": "Хрономальный разведчик",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы получаете 1 случайных существ 7-го уровня. (Улучшается каждый ход!)",
      "goldenText": "When you sell this, get 2 random minions from Tier 7. (Improves each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127510.png",
      "cardImage": "assets/timewarp/127510.png",
      "goldCardImage": "assets/timewarp/127510-gold.png",
      "goldenImage": "assets/timewarp/127510-gold.png",
      "portraitImage": "assets/timewarp/127510-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "When you sell this, get 1 random minion from Tier 7. (Improves each turn!)",
      "goldTextEn": "When you sell this, get 2 random minions from Tier 7. (Improves each turn!)",
      "rule": "getRandomTier7OnSaleAndImprove",
      "triggers": [
        "soldSelf",
        "turnStart"
      ],
      "normalParams": {
        "count": 1,
        "tier": 7
      },
      "goldParams": {
        "count": 2,
        "tier": 7
      },
      "condition": {}
    },
    {
      "id": "timewarp_126239",
      "ruleId": 126239,
      "name": "Хрономальный раздражатор",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [
        "shield",
        "reborn",
        "taunt"
      ],
      "text": "Провокация Божественный щит Перерождение",
      "goldenText": "Taunt Divine Shield Reborn",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126239.png",
      "cardImage": "assets/timewarp/126239.png",
      "goldCardImage": "assets/timewarp/126239-gold.png",
      "goldenImage": "assets/timewarp/126239-gold.png",
      "portraitImage": "assets/timewarp/126239-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Divine Shield Reborn",
      "goldTextEn": "Taunt Divine Shield Reborn",
      "rule": "keywords",
      "triggers": [
        "intrinsic"
      ],
      "normalParams": {
        "keywords": [
          "taunt",
          "shield",
          "reborn"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt",
          "shield",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126285",
      "ruleId": 126285,
      "name": "Хрономальный раскаленный валун",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Когда вы разыгрываете элементаля, получает +1/+1 , а этот эффект улучшается.",
      "goldenText": "After you play an Elemental, gain +2/+2 and improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126285.png",
      "cardImage": "assets/timewarp/126285.png",
      "goldCardImage": "assets/timewarp/126285-gold.png",
      "goldenImage": "assets/timewarp/126285-gold.png",
      "portraitImage": "assets/timewarp/126285-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you play an Elemental, gain +1/+1 and improve this.",
      "goldTextEn": "After you play an Elemental, gain +2/+2 and improve this.",
      "rule": "buffSelfAndImprove",
      "triggers": [
        "playedElemental"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126580",
      "ruleId": 126580,
      "name": "Хрономальный расхититель",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 15,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: увеличивает максимальное количество золота на .",
      "goldenText": "Deathrattle: Increase your maximum Gold by 4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126580.png",
      "cardImage": "assets/timewarp/126580.png",
      "goldCardImage": "assets/timewarp/126580-gold.png",
      "goldenImage": "assets/timewarp/126580-gold.png",
      "portraitImage": "assets/timewarp/126580-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Increase your maximum Gold by 2.",
      "goldTextEn": "Deathrattle: Increase your maximum Gold by 4.",
      "rule": "increaseMaxGold",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "amount": 2
      },
      "goldParams": {
        "amount": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_127132",
      "ruleId": 127132,
      "name": "Хрономальный расхититель",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 4,
      "health": 3,
      "keywords": [
        "reborn",
        "taunt"
      ],
      "text": "Провокация. Перерождение. Предсмертный хрип: вы получаете монетку таверны.",
      "goldenText": "Taunt, Reborn Deathrattle: Get 2 Tavern Coins.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127132.png",
      "cardImage": "assets/timewarp/127132.png",
      "goldCardImage": "assets/timewarp/127132-gold.png",
      "goldenImage": "assets/timewarp/127132-gold.png",
      "portraitImage": "assets/timewarp/127132-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt, Reborn Deathrattle: Get a Tavern Coin.",
      "goldTextEn": "Taunt, Reborn Deathrattle: Get 2 Tavern Coins.",
      "rule": "getTavernCoin",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "taunt",
          "reborn"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "taunt",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_128117",
      "ruleId": 128117,
      "name": "Хрономальный расщепитель самоцветов",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 5,
      "health": 10,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. После того как ваше существо теряет «Божественный щит», ваши кровавые самоцветы начинают давать еще +1 к атаке до конца матча.",
      "goldenText": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +2 Attack this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128117.png",
      "cardImage": "assets/timewarp/128117.png",
      "goldCardImage": "assets/timewarp/128117-gold.png",
      "goldenImage": "assets/timewarp/128117-gold.png",
      "portraitImage": "assets/timewarp/128117-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +1 Attack this game.",
      "goldTextEn": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +2 Attack this game.",
      "rule": "improveBloodGems",
      "triggers": [
        "friendlyShieldLost"
      ],
      "normalParams": {
        "attack": 1,
        "health": 0,
        "persistent": true,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "attack": 2,
        "health": 0,
        "persistent": true,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127877",
      "ruleId": 127877,
      "name": "Хрономальный свинобразик",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [
        "reborn"
      ],
      "text": "Перерождение Предсмертный хрип: применяет 3 кровавых самоцветов ко всем вашим свинобразам.",
      "goldenText": "Reborn Deathrattle: This plays 6 Blood Gems on all your Quilboar.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127877.png",
      "cardImage": "assets/timewarp/127877.png",
      "goldCardImage": "assets/timewarp/127877-gold.png",
      "goldenImage": "assets/timewarp/127877-gold.png",
      "portraitImage": "assets/timewarp/127877-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Reborn Deathrattle: This plays 3 Blood Gems on all your Quilboar.",
      "goldTextEn": "Reborn Deathrattle: This plays 6 Blood Gems on all your Quilboar.",
      "rule": "gemFriendlyQuilboar",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "gems": 3,
        "keywords": [
          "reborn"
        ]
      },
      "goldParams": {
        "gems": 6,
        "keywords": [
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127807",
      "ruleId": 127807,
      "name": "Хрономальный секретарь",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 5,
      "health": 11,
      "keywords": [],
      "text": "После того как вы применяете 2 чародейских заклинаний, вы получаете случайное заклинание таверны.",
      "goldenText": "After you cast 2 Spellcraft spells, get two random Tavern spells. (2 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127807.png",
      "cardImage": "assets/timewarp/127807.png",
      "goldCardImage": "assets/timewarp/127807-gold.png",
      "goldenImage": "assets/timewarp/127807-gold.png",
      "portraitImage": "assets/timewarp/127807-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast 2 Spellcraft spells, get a random Tavern spell. (2 left!)",
      "goldTextEn": "After you cast 2 Spellcraft spells, get two random Tavern spells. (2 left!)",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "castSpellcraft"
      ],
      "normalParams": {
        "threshold": 2
      },
      "goldParams": {
        "threshold": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127245",
      "ruleId": 127245,
      "name": "Хрономальный сенсей",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода дает механизмам по обе стороны +3/+3 .",
      "goldenText": "At the end of your turn, give adjacent Mechs +6/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127245.png",
      "cardImage": "assets/timewarp/127245.png",
      "goldCardImage": "assets/timewarp/127245-gold.png",
      "goldenImage": "assets/timewarp/127245-gold.png",
      "portraitImage": "assets/timewarp/127245-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, give adjacent Mechs +3/+3.",
      "goldTextEn": "At the end of your turn, give adjacent Mechs +6/+6.",
      "rule": "buffAdjacentMechs",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_127129",
      "ruleId": 127129,
      "name": "Хрономальный скакун",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 5,
      "health": 6,
      "keywords": [],
      "text": "После того как вы продаете существо 2-го уровня, вы получаете случайное существо 1-го уровня.",
      "goldenText": "After you sell a Tier 2 minion, get two random Tier 1 minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127129.png",
      "cardImage": "assets/timewarp/127129.png",
      "goldCardImage": "assets/timewarp/127129-gold.png",
      "goldenImage": "assets/timewarp/127129-gold.png",
      "portraitImage": "assets/timewarp/127129-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you sell a Tier 2 minion, get a random Tier 1 minion.",
      "goldTextEn": "After you sell a Tier 2 minion, get two random Tier 1 minions.",
      "rule": "getRandomTier1Minion",
      "triggers": [
        "soldTier2Minion"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126761",
      "ruleId": 126761,
      "name": "Хрономальный смертороевик",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 1,
      "health": 9,
      "keywords": [],
      "text": "Когда это существо получает урон, ваша нежить получает +1 к атаке до конца матча (где бы она ни находилась).",
      "goldenText": "Whenever this takes damage, your Undead have +2 Attack this game (wherever they are).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126761.png",
      "cardImage": "assets/timewarp/126761.png",
      "goldCardImage": "assets/timewarp/126761-gold.png",
      "goldenImage": "assets/timewarp/126761-gold.png",
      "portraitImage": "assets/timewarp/126761-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever this takes damage, your Undead have +1 Attack this game (wherever they are).",
      "goldTextEn": "Whenever this takes damage, your Undead have +2 Attack this game (wherever they are).",
      "rule": "undeadAttackAura",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 1,
        "persistent": true
      },
      "goldParams": {
        "attack": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127727",
      "ruleId": 127727,
      "name": "Хрономальный снежный элементаль",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "Добавляет в таверну еще одного замороженного элементаля после обновления.",
      "goldenText": "The Tavern offers 2 extra Frozen Elementals whenever it is Refreshed.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127727.png",
      "cardImage": "assets/timewarp/127727.png",
      "goldCardImage": "assets/timewarp/127727-gold.png",
      "goldenImage": "assets/timewarp/127727-gold.png",
      "portraitImage": "assets/timewarp/127727-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "The Tavern offers an extra Frozen Elemental whenever it is Refreshed.",
      "goldTextEn": "The Tavern offers 2 extra Frozen Elementals whenever it is Refreshed.",
      "rule": "offerExtraFrozenElemental",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127719",
      "ruleId": 127719,
      "name": "Хрономальный спороскат",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 9,
      "health": 2,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете случайное заклинание таверны стоимостью (2) или больше.",
      "goldenText": "Taunt Deathrattle: Get 2 random Tavern spells that cost (2) or more.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127719.png",
      "cardImage": "assets/timewarp/127719.png",
      "goldCardImage": "assets/timewarp/127719-gold.png",
      "goldenImage": "assets/timewarp/127719-gold.png",
      "portraitImage": "assets/timewarp/127719-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a random Tavern spell that costs (2) or more.",
      "goldTextEn": "Taunt Deathrattle: Get 2 random Tavern spells that cost (2) or more.",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "minGoldCost": 2,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "minGoldCost": 2,
        "keywords": [
          "taunt"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127647",
      "ruleId": 127647,
      "name": "Хрономальный субстрат",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. В конце вашего хода вы получаете «Температурный сдвиг».",
      "goldenText": "Divine Shield At the end of your turn, get 2 Temperature Shifts.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127647.png",
      "cardImage": "assets/timewarp/127647.png",
      "goldCardImage": "assets/timewarp/127647-gold.png",
      "goldenImage": "assets/timewarp/127647-gold.png",
      "portraitImage": "assets/timewarp/127647-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Divine Shield At the end of your turn, get a Temperature Shift.",
      "goldTextEn": "Divine Shield At the end of your turn, get 2 Temperature Shifts.",
      "rule": "getTemperatureShift",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129101",
      "ruleId": 129101,
      "name": "Хрономальный трубач",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 8,
      "keywords": [],
      "text": "После того как вы продаете 5 элементалей, вы получаете случайного элементаля.",
      "goldenText": "After you sell 5 Elementals, get two random Elementals. (5 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129101.png",
      "cardImage": "assets/timewarp/129101.png",
      "goldCardImage": "assets/timewarp/129101-gold.png",
      "goldenImage": "assets/timewarp/129101-gold.png",
      "portraitImage": "assets/timewarp/129101-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you sell 5 Elementals, get a random Elemental. (5 left!)",
      "goldTextEn": "After you sell 5 Elementals, get two random Elementals. (5 left!)",
      "rule": "getRandomElemental",
      "triggers": [
        "soldElemental"
      ],
      "normalParams": {
        "threshold": 5
      },
      "goldParams": {
        "threshold": 5,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126516",
      "ruleId": 126516,
      "name": "Хрономальный упырь",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 10,
      "health": 6,
      "keywords": [],
      "text": "Предсмертный хрип: ваши заклинания таверны дают еще +2/+2 до конца матча.",
      "goldenText": "Deathrattle: Your Tavern spells give an extra +4/+4 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126516.png",
      "cardImage": "assets/timewarp/126516.png",
      "goldCardImage": "assets/timewarp/126516-gold.png",
      "goldenImage": "assets/timewarp/126516-gold.png",
      "portraitImage": "assets/timewarp/126516-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Your Tavern spells give an extra +2/+2 this game.",
      "goldTextEn": "Deathrattle: Your Tavern spells give an extra +4/+4 this game.",
      "rule": "improveTavernSpells",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "persistent": true
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_126762",
      "ruleId": 126762,
      "name": "Хрономальный утилизатор",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 2,
      "health": 7,
      "keywords": [],
      "text": "Месть (4): увеличивает максимальное количество золота на ( ).",
      "goldenText": "Avenge (4): Increase your maximum Gold by (2).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126762.png",
      "cardImage": "assets/timewarp/126762.png",
      "goldCardImage": "assets/timewarp/126762-gold.png",
      "goldenImage": "assets/timewarp/126762-gold.png",
      "portraitImage": "assets/timewarp/126762-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (4): Increase your maximum Gold by (1).",
      "goldTextEn": "Avenge (4): Increase your maximum Gold by (2).",
      "rule": "increaseMaxGold",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "amount": 1
      },
      "goldParams": {
        "threshold": 4,
        "amount": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126525",
      "ruleId": 126525,
      "name": "Хрономальный хамелеон",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 15,
      "keywords": [],
      "text": "Начало боя: превращается в копию существа слева.",
      "goldenText": "Start of Combat: Transform into a Golden copy of the minion to the left of this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126525.png",
      "cardImage": "assets/timewarp/126525.png",
      "goldCardImage": "assets/timewarp/126525-gold.png",
      "goldenImage": "assets/timewarp/126525-gold.png",
      "portraitImage": "assets/timewarp/126525-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Transform into a copy of the minion to the left of this.",
      "goldTextEn": "Start of Combat: Transform into a Golden copy of the minion to the left of this.",
      "rule": "transformCopyLeftNeighbor",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "goldenCopy": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127800",
      "ruleId": 127800,
      "name": "Хрономальный художник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 4,
      "health": 9,
      "keywords": [],
      "text": "В конце вашего хода дает соседним существам +3/+2 . После того как вы разыгрываете карту 3-го или более низкого уровня, эффект улучшается.",
      "goldenText": "At the end of your turn, give adjacent minions +6/+4. After you play a card from Tier 3 or below, improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127800.png",
      "cardImage": "assets/timewarp/127800.png",
      "goldCardImage": "assets/timewarp/127800-gold.png",
      "goldenImage": "assets/timewarp/127800-gold.png",
      "portraitImage": "assets/timewarp/127800-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the end of your turn, give adjacent minions +3/+2. After you play a card from Tier 3 or below, improve this.",
      "goldTextEn": "At the end of your turn, give adjacent minions +6/+4. After you play a card from Tier 3 or below, improve this.",
      "rule": "buffAdjacentAndImproveOnLowTierCard",
      "triggers": [
        "turnEnd",
        "playedCardTierAtMost3"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 6,
        "health": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_127293",
      "ruleId": 127293,
      "name": "Хрономальный центурион",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Когда вы применяете заклинание таверны, вы получаете его дополнительную копию. ( 1 раз за ход.) Когда вы применяете заклинание таверны, вы получаете его дополнительную копию.",
      "goldenText": "After you cast a Tavern spell, get 2 extra copies of it. (3 times per turn.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127293.png",
      "cardImage": "assets/timewarp/127293.png",
      "goldCardImage": "assets/timewarp/127293-gold.png",
      "goldenImage": "assets/timewarp/127293-gold.png",
      "portraitImage": "assets/timewarp/127293-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast a Tavern spell, get an extra copy of it. (3 times per turn.)",
      "goldTextEn": "After you cast a Tavern spell, get 2 extra copies of it. (3 times per turn.)",
      "rule": "copyEventSpellToHand",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "limitPerTurn": 3
      },
      "goldParams": {
        "limitPerTurn": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126346",
      "ruleId": 126346,
      "name": "Хрономальный циклон",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 6,
      "health": 1,
      "keywords": [
        "shield",
        "reborn",
        "windfury"
      ],
      "text": "Божественный щит Неистовство ветра Перерождение",
      "goldenText": "Divine Shield Windfury Reborn",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126346.png",
      "cardImage": "assets/timewarp/126346.png",
      "goldCardImage": "assets/timewarp/126346-gold.png",
      "goldenImage": "assets/timewarp/126346-gold.png",
      "portraitImage": "assets/timewarp/126346-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Windfury Reborn",
      "goldTextEn": "Divine Shield Windfury Reborn",
      "rule": "keywords",
      "triggers": [
        "intrinsic"
      ],
      "normalParams": {
        "keywords": [
          "shield",
          "windfury",
          "reborn"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield",
          "windfury",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126574",
      "ruleId": 126574,
      "name": "Хрономальный шкваложабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Когда вы разыгрываете мурлока, существа в вашей руке и на поле боя получают +2/+2 .",
      "goldenText": "After you play a Murloc, give minions in your hand and board +4/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126574.png",
      "cardImage": "assets/timewarp/126574.png",
      "goldCardImage": "assets/timewarp/126574-gold.png",
      "goldenImage": "assets/timewarp/126574-gold.png",
      "portraitImage": "assets/timewarp/126574-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play a Murloc, give minions in your hand and board +2/+2.",
      "goldTextEn": "After you play a Murloc, give minions in your hand and board +4/+4.",
      "rule": "buffBoardAndHandMinions",
      "triggers": [
        "playedMurloc"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "condition": {}
    },
    {
      "id": "season_119758",
      "ruleId": 119758,
      "name": "Колосс",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [],
      "text": "Rally: Deal 2 damage to the target's neighbors. (Improves when you spend Gold!)",
      "goldenText": "Rally: Deal 4 damage to the target's neighbors. (Improves when you spend Gold!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/season-related/119758-full.png",
      "cardImage": "assets/season-related/119758-full.png",
      "goldCardImage": "assets/season-related/119758-full.png",
      "goldenImage": "assets/season-related/119758-full.png",
      "portraitImage": "assets/season-related/119758-crop.jpg",
      "rule": "damageTargetNeighbors",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "damage": 2
      },
      "goldParams": {
        "damage": 4
      },
      "protoss": true,
      "zerg": false
    },
    {
      "id": "season_119760",
      "ruleId": 119760,
      "name": "Авианосец",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 4,
      "health": 12,
      "keywords": [],
      "text": "Avenge (4): Summon a 7/7 Interceptor. Then improve this permanently.",
      "goldenText": "Avenge (4): Summon a 14/14 Interceptor. Then improve this permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/119760-full.png",
      "cardImage": "assets/season-related/119760-full.png",
      "goldCardImage": "assets/season-related/119760-full.png",
      "goldenImage": "assets/season-related/119760-full.png",
      "portraitImage": "assets/season-related/119760-crop.jpg",
      "rule": "summonImprovingInterceptor",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "attack": 7,
        "health": 7,
        "tokenAttack": 7,
        "tokenHealth": 7
      },
      "goldParams": {
        "threshold": 4,
        "attack": 7,
        "health": 7,
        "tokenAttack": 14,
        "tokenHealth": 14
      },
      "protoss": true,
      "zerg": false
    },
    {
      "id": "season_119768",
      "ruleId": 119768,
      "name": "Бессмертный",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Start of Combat: Gain the stats of adjacent minions.",
      "goldenText": "Start of Combat: Gain double the stats of adjacent minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/119768-full.png",
      "cardImage": "assets/season-related/119768-full.png",
      "goldCardImage": "assets/season-related/119768-full.png",
      "goldenImage": "assets/season-related/119768-full.png",
      "portraitImage": "assets/season-related/119768-crop.jpg",
      "rule": "gainAdjacentMinionsStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "statsMultiplier": 1
      },
      "goldParams": {
        "statsMultiplier": 2
      },
      "protoss": true,
      "zerg": false
    },
    {
      "id": "season_119770",
      "ruleId": 119770,
      "name": "Излучатель Пустоты",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 7,
      "health": 1,
      "keywords": [
        "shield"
      ],
      "text": "Divine Shield. Whenever a friendly minion attacks, give it and this minion +5 Attack permanently.",
      "goldenText": "Divine Shield. Whenever a friendly minion attacks, give it and this minion +10 Attack permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/119770-full.png",
      "cardImage": "assets/season-related/119770-full.png",
      "goldCardImage": "assets/season-related/119770-full.png",
      "goldenImage": "assets/season-related/119770-full.png",
      "portraitImage": "assets/season-related/119770-crop.jpg",
      "rule": "buffAttackerAndSelfAttack",
      "triggers": [
        "friendlyAttack"
      ],
      "normalParams": {
        "attack": 5,
        "permanent": true,
        "health": 0,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "attack": 10,
        "permanent": true,
        "health": 0,
        "keywords": [
          "shield"
        ]
      },
      "protoss": true,
      "zerg": false
    },
    {
      "id": "season_119960",
      "ruleId": 119960,
      "name": "Материнский корабль",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Avenge (4): Get a random Protoss minion.",
      "goldenText": "Avenge (4): Get 2 random Protoss minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/119960-full.png",
      "cardImage": "assets/season-related/119960-full.png",
      "goldCardImage": "assets/season-related/119960-full.png",
      "goldenImage": "assets/season-related/119960-full.png",
      "portraitImage": "assets/season-related/119960-crop.jpg",
      "rule": "getRandomProtoss",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "count": 1
      },
      "goldParams": {
        "threshold": 4,
        "count": 2
      },
      "protoss": true,
      "zerg": false
    },
    {
      "id": "season_120365",
      "ruleId": 120365,
      "name": "Зерглинг",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Start of Combat: Summon a copy of this minion. (Morphs each turn!)",
      "goldenText": "Start of Combat: Summon 2 copies of this minion. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120365-full.png",
      "cardImage": "assets/season-related/120365-full.png",
      "goldCardImage": "assets/season-related/120365-full.png",
      "goldenImage": "assets/season-related/120365-full.png",
      "portraitImage": "assets/season-related/120365-crop.jpg",
      "rule": "summonSelfCopies",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120367",
      "ruleId": 120367,
      "name": "Таракан",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 2,
      "health": 2,
      "keywords": [
        "taunt"
      ],
      "text": "Taunt At the end of your turn, gain Health equal to your Tier. (Morphs each turn!)",
      "goldenText": "Taunt. At the end of your turn, gain Health equal to twice your Tier. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120367-full.png",
      "cardImage": "assets/season-related/120367-full.png",
      "goldCardImage": "assets/season-related/120367-full.png",
      "goldenImage": "assets/season-related/120367-full.png",
      "portraitImage": "assets/season-related/120367-crop.jpg",
      "rule": "buffSelfByTier",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "health": true,
        "multiplier": 1,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "health": true,
        "multiplier": 2,
        "keywords": [
          "taunt"
        ]
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120370",
      "ruleId": 120370,
      "name": "Гидралиск",
      "tribe": "neutral",
      "tribes": [],
      "tier": 1,
      "attack": 2,
      "health": 2,
      "keywords": [
        "windfury"
      ],
      "text": "Windfury Rally: Gain Attack equal to your Tier permanently. (Morphs each turn!)",
      "goldenText": "Windfury Rally: Gain Attack equal to twice your Tier permanently. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/season-related/120370-full.png",
      "cardImage": "assets/season-related/120370-full.png",
      "goldCardImage": "assets/season-related/120370-full.png",
      "goldenImage": "assets/season-related/120370-full.png",
      "portraitImage": "assets/season-related/120370-crop.jpg",
      "rule": "buffSelfByTier",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "attack": true,
        "permanent": true,
        "multiplier": 1,
        "keywords": [
          "windfury"
        ]
      },
      "goldParams": {
        "attack": true,
        "permanent": true,
        "multiplier": 2,
        "keywords": [
          "windfury"
        ]
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120373",
      "ruleId": 120373,
      "name": "Гиблинг",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Deathrattle: Deal damage equal to this minion's Attack to a random enemy minion. (Morphs each turn!)",
      "goldenText": "Deathrattle: Deal damage equal to this minion's Attack to a random enemy minion, twice. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120373-full.png",
      "cardImage": "assets/season-related/120373-full.png",
      "goldCardImage": "assets/season-related/120373-full.png",
      "goldenImage": "assets/season-related/120373-full.png",
      "portraitImage": "assets/season-related/120373-crop.jpg",
      "rule": "damageRandomEnemyByAttack",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "repeats": 1
      },
      "goldParams": {
        "repeats": 2
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120375",
      "ruleId": 120375,
      "name": "Муталиск",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "After a friendly minion kills an enemy, gain +3 Attack permanently. (Morphs each turn!)",
      "goldenText": "After a friendly minion kills an enemy, gain +6 Attack permanently. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120375-full.png",
      "cardImage": "assets/season-related/120375-full.png",
      "goldCardImage": "assets/season-related/120375-full.png",
      "goldenImage": "assets/season-related/120375-full.png",
      "portraitImage": "assets/season-related/120375-crop.jpg",
      "rule": "buffSelf",
      "triggers": [
        "friendlyKill"
      ],
      "normalParams": {
        "attack": 3,
        "health": 0,
        "permanent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 0,
        "permanent": true
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120378",
      "ruleId": 120378,
      "name": "Скрытень",
      "tribe": "neutral",
      "tribes": [],
      "tier": 2,
      "attack": 2,
      "health": 2,
      "keywords": [
        "stealth"
      ],
      "text": "Stealth. Avenge (1): Gain +1/+1 permanently. (Morphs each turn!)",
      "goldenText": "Stealth. Avenge (1): Gain +2/+2 permanently. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120378-full.png",
      "cardImage": "assets/season-related/120378-full.png",
      "goldCardImage": "assets/season-related/120378-full.png",
      "goldenImage": "assets/season-related/120378-full.png",
      "portraitImage": "assets/season-related/120378-crop.jpg",
      "rule": "buffSelf",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 1,
        "attack": 1,
        "health": 1,
        "permanent": true,
        "keywords": [
          "stealth"
        ]
      },
      "goldParams": {
        "threshold": 1,
        "attack": 2,
        "health": 2,
        "permanent": true,
        "keywords": [
          "stealth"
        ]
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120381",
      "ruleId": 120381,
      "name": "Стрекоза",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 2,
      "health": 2,
      "keywords": [
        "venom"
      ],
      "text": "Venomous Immune while attacking. (Morphs each turn!)",
      "goldenText": "Venomous Immune while attacking. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120381-full.png",
      "cardImage": "assets/season-related/120381-full.png",
      "goldCardImage": "assets/season-related/120381-full.png",
      "goldenImage": "assets/season-related/120381-full.png",
      "portraitImage": "assets/season-related/120381-crop.jpg",
      "rule": "keywords",
      "triggers": [
        "intrinsic"
      ],
      "normalParams": {
        "keywords": [
          "venomous",
          "immuneWhileAttacking"
        ]
      },
      "goldParams": {
        "keywords": [
          "venomous",
          "immuneWhileAttacking"
        ]
      },
      "protoss": false,
      "zerg": true,
      "immuneWhileAttacking": true
    },
    {
      "id": "season_120383",
      "ruleId": 120383,
      "name": "Заразитель",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Whenever you play a card, give your minions +1/+1. (Morphs each turn!)0Whenever you play a card, give your minions +1/+1.",
      "goldenText": "Whenever you play a card, give your minions +2/+2. (Morphs each turn!)0Whenever you play a card, give your minions +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120383-full.png",
      "cardImage": "assets/season-related/120383-full.png",
      "goldCardImage": "assets/season-related/120383-full.png",
      "goldenImage": "assets/season-related/120383-full.png",
      "portraitImage": "assets/season-related/120383-crop.jpg",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "playedMinion"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_120386",
      "ruleId": 120386,
      "name": "Ультралиск",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 2,
      "health": 2,
      "keywords": [
        "cleave"
      ],
      "text": "Also damages adjacent minions. Start of Combat: Double this minion's stats. (Morphs each turn!)",
      "goldenText": "Also damages adjacent minions. Start of Combat: Triple this minion's stats. (Morphs each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/120386-full.png",
      "cardImage": "assets/season-related/120386-full.png",
      "goldCardImage": "assets/season-related/120386-full.png",
      "goldenImage": "assets/season-related/120386-full.png",
      "portraitImage": "assets/season-related/120386-crop.jpg",
      "rule": "doubleSelfStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "limitPerCombat": 1,
        "multiplier": 2,
        "cleave": true
      },
      "goldParams": {
        "limitPerCombat": 1,
        "multiplier": 3,
        "cleave": true
      },
      "protoss": false,
      "zerg": true
    },
    {
      "id": "season_116736",
      "ruleId": 116736,
      "name": "Огнеметатель",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 2,
      "attack": 4,
      "health": 3,
      "keywords": [],
      "text": "When you sell this, give your minions +1 Attack. Improve your future Ballers.",
      "goldenText": "When you sell this, give your minions +2 Attack. Improve your future Ballers.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/116736-full.png",
      "cardImage": "assets/season-related/116736-full.png",
      "goldCardImage": "assets/season-related/116736-full.png",
      "goldenImage": "assets/season-related/116736-full.png",
      "portraitImage": "assets/season-related/116736-crop.jpg",
      "rule": "fireBaller",
      "triggers": [
        "soldSelf"
      ],
      "normalParams": {},
      "goldParams": {}
    },
    {
      "id": "season_117667",
      "ruleId": 117667,
      "name": "Хладометатель",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 2,
      "attack": 3,
      "health": 4,
      "keywords": [],
      "text": "When you sell this, give your minions +1 Health. Improve your future Ballers.",
      "goldenText": "When you sell this, give your minions +2 Health. Improve your future Ballers.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/season-related/117667-full.png",
      "cardImage": "assets/season-related/117667-full.png",
      "goldCardImage": "assets/season-related/117667-full.png",
      "goldenImage": "assets/season-related/117667-full.png",
      "portraitImage": "assets/season-related/117667-crop.jpg",
      "rule": "snowBaller",
      "triggers": [
        "soldSelf"
      ],
      "normalParams": {},
      "goldParams": {}
    }
  ],
  "spells": [
    {
      "id": "timewarp_126237",
      "ruleId": 126237,
      "name": "Сила Ал'акира",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Назойливые мухи».",
      "textEn": "Casts When Bought Make 'Swatting Insects' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "alakir",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126237.png",
      "cardImage": "assets/timewarp/126237.png",
      "goldCardImage": "assets/timewarp/126237.png",
      "goldenImage": "assets/timewarp/126237.png",
      "portraitImage": "assets/timewarp/126237-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "alakir",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126276",
      "ruleId": 126276,
      "name": "Сила Гаффа",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Равновесие природы».",
      "textEn": "Casts When Bought Make 'Natural Balance' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "guff-runetotem",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126276.png",
      "cardImage": "assets/timewarp/126276.png",
      "goldCardImage": "assets/timewarp/126276.png",
      "goldenImage": "assets/timewarp/126276.png",
      "portraitImage": "assets/timewarp/126276-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "guff-runetotem",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126267",
      "ruleId": 126267,
      "name": "Сила Джоржа",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Дар Света».",
      "textEn": "Casts When Bought Make 'Boon of Light' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "george-the-fallen",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126267.png",
      "cardImage": "assets/timewarp/126267.png",
      "goldCardImage": "assets/timewarp/126267.png",
      "goldenImage": "assets/timewarp/126267.png",
      "portraitImage": "assets/timewarp/126267-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "george-the-fallen",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126269",
      "ruleId": 126269,
      "name": "Сила Дрыжеглота",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Злопастность».",
      "textEn": "Casts When Bought Make 'Snicker-Snack' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "shudderwock",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126269.png",
      "cardImage": "assets/timewarp/126269.png",
      "goldCardImage": "assets/timewarp/126269.png",
      "goldenImage": "assets/timewarp/126269.png",
      "portraitImage": "assets/timewarp/126269-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "shudderwock",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126273",
      "ruleId": 126273,
      "name": "Сила Зефриса",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Три желания».",
      "textEn": "Casts When Bought Make 'Three Wishes' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "zephrys-the-great",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126273.png",
      "cardImage": "assets/timewarp/126273.png",
      "goldCardImage": "assets/timewarp/126273.png",
      "goldenImage": "assets/timewarp/126273.png",
      "portraitImage": "assets/timewarp/126273-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "zephrys-the-great",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126271",
      "ruleId": 126271,
      "name": "Сила Короля-лича",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Ритуал перерождения».",
      "textEn": "Casts When Bought Make 'Reborn Rites' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "the-lich-king",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126271.png",
      "cardImage": "assets/timewarp/126271.png",
      "goldCardImage": "assets/timewarp/126271.png",
      "goldenImage": "assets/timewarp/126271.png",
      "portraitImage": "assets/timewarp/126271-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "the-lich-king",
      "castWhenBought": true
    },
    {
      "id": "timewarp_127401",
      "ruleId": 127401,
      "name": "Сила Сильваны",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Возвращенные души».",
      "textEn": "Casts When Bought Make 'Reclaimed Souls' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "sylvanas-windrunner",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/127401.png",
      "cardImage": "assets/timewarp/127401.png",
      "goldCardImage": "assets/timewarp/127401.png",
      "goldenImage": "assets/timewarp/127401.png",
      "portraitImage": "assets/timewarp/127401-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "sylvanas-windrunner",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126270",
      "ruleId": 126270,
      "name": "Сила Терона",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Быстрое воскрешение».",
      "textEn": "Casts When Bought Make 'Rapid Reanimation' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "teron-gorefiend",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126270.png",
      "cardImage": "assets/timewarp/126270.png",
      "goldCardImage": "assets/timewarp/126270.png",
      "goldenImage": "assets/timewarp/126270.png",
      "portraitImage": "assets/timewarp/126270-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "teron-gorefiend",
      "castWhenBought": true
    },
    {
      "id": "timewarp_127400",
      "ruleId": 127400,
      "name": "Сила Флургла",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Рыбалка».",
      "textEn": "Casts When Bought Make 'Gone Fishing' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "fungalmancer-flurgl",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/127400.png",
      "cardImage": "assets/timewarp/127400.png",
      "goldCardImage": "assets/timewarp/127400.png",
      "goldenImage": "assets/timewarp/127400.png",
      "portraitImage": "assets/timewarp/127400-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "fungalmancer-flurgl",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126266",
      "ruleId": 126266,
      "name": "Сила Элизы",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Ведущая исследовательница».",
      "textEn": "Casts When Bought Make 'Lead Explorer' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "elise-starseeker",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126266.png",
      "cardImage": "assets/timewarp/126266.png",
      "goldCardImage": "assets/timewarp/126266.png",
      "goldenImage": "assets/timewarp/126266.png",
      "portraitImage": "assets/timewarp/126266-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "elise-starseeker",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126157",
      "ruleId": 126157,
      "name": "Хрономалия «За счет заведения»",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете 3 существ текущего уровня таверны.",
      "textEn": "Discover 3 minions from your Tier.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "count": 3,
        "tier": "yourTavernTier"
      },
      "condition": {},
      "image": "assets/timewarp/126157.png",
      "cardImage": "assets/timewarp/126157.png",
      "goldCardImage": "assets/timewarp/126157.png",
      "goldenImage": "assets/timewarp/126157.png",
      "portraitImage": "assets/timewarp/126157-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126159",
      "ruleId": 126159,
      "name": "Хрономальная крыса в клетке",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Существо получает +2/+2. Затем характеристики этого существа удваиваются.",
      "textEn": "Give a minion +2/+2, then double its stats.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "buffThenDouble",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126159.png",
      "cardImage": "assets/timewarp/126159.png",
      "goldCardImage": "assets/timewarp/126159.png",
      "goldenImage": "assets/timewarp/126159.png",
      "portraitImage": "assets/timewarp/126159-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127706",
      "ruleId": 127706,
      "name": "Хрономальная раковина",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Выберите вашего мурлока. Вы призываете его точную копию.",
      "textEn": "Choose a friendly Murloc. Summon an exact copy of it.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "summonExactCopy",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "friendlyMurloc"
      },
      "condition": {},
      "image": "assets/timewarp/127706.png",
      "cardImage": "assets/timewarp/127706.png",
      "goldCardImage": "assets/timewarp/127706.png",
      "goldenImage": "assets/timewarp/127706.png",
      "portraitImage": "assets/timewarp/127706-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "powerHero": null,
      "castWhenBought": false,
      "targetTribe": "murloc"
    },
    {
      "id": "timewarp_126398",
      "ruleId": 126398,
      "name": "Хрономальная эволюция",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы выбираете существо и раскапываете существо 6-го уровня, которое его заменит. Его характеристики становятся равны 30/30.",
      "textEn": "Choose a minion. Discover a Tier 6 minion to transform it into. Set its stats to 30/30.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "transformDiscoveredMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tier": 6,
        "attack": 30,
        "health": 30,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126398.png",
      "cardImage": "assets/timewarp/126398.png",
      "goldCardImage": "assets/timewarp/126398.png",
      "goldenImage": "assets/timewarp/126398.png",
      "portraitImage": "assets/timewarp/126398-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126154",
      "ruleId": 126154,
      "name": "Хрономальная эволюция таверны",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Эволюцию таверны». Эффект повторяется в начале каждого хода.",
      "textEn": "Get an Evolving Tavern. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Evolving Tavern",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/126154.png",
      "cardImage": "assets/timewarp/126154.png",
      "goldCardImage": "assets/timewarp/126154.png",
      "goldenImage": "assets/timewarp/126154.png",
      "portraitImage": "assets/timewarp/126154-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127513",
      "ruleId": 127513,
      "name": "Хрономальное блюдо дня",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Заполняет вашу руку случайными чародейскими заклинаниями.",
      "textEn": "Fill your hand with random Spellcraft spells.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "fillHandRandomSpellcraft",
      "triggers": [
        "spell"
      ],
      "normalParams": {},
      "condition": {},
      "image": "assets/timewarp/127513.png",
      "cardImage": "assets/timewarp/127513.png",
      "goldCardImage": "assets/timewarp/127513.png",
      "goldenImage": "assets/timewarp/127513.png",
      "portraitImage": "assets/timewarp/127513-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127968",
      "ruleId": 127968,
      "name": "Хрономальное кольцо",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Блестящее кольцо». Эффект повторяется в начале каждого хода.",
      "textEn": "Get a Shiny Ring. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Shiny Ring",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127968.png",
      "cardImage": "assets/timewarp/127968.png",
      "goldCardImage": "assets/timewarp/127968.png",
      "goldenImage": "assets/timewarp/127968.png",
      "portraitImage": "assets/timewarp/127968-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127970",
      "ruleId": 127970,
      "name": "Хрономальное лассо",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Зачарованное лассо». Эффект повторяется в начале каждого хода.",
      "textEn": "Get an Enchanted Lasso. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Enchanted Lasso",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127970.png",
      "cardImage": "assets/timewarp/127970.png",
      "goldCardImage": "assets/timewarp/127970.png",
      "goldenImage": "assets/timewarp/127970.png",
      "portraitImage": "assets/timewarp/127970-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127709",
      "ruleId": 127709,
      "name": "Хрономальное откровение",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо за (1) и существо за (2) из малой хрономалии.",
      "textEn": "Discover a 1-Cost and 2-Cost minion from the Minor Timewarp.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverTimewarpMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "stage": "minor",
        "costs": [
          1,
          2
        ],
        "countEach": 1
      },
      "condition": {},
      "image": "assets/timewarp/127709.png",
      "cardImage": "assets/timewarp/127709.png",
      "goldCardImage": "assets/timewarp/127709.png",
      "goldenImage": "assets/timewarp/127709.png",
      "portraitImage": "assets/timewarp/127709-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127965",
      "ruleId": 127965,
      "name": "Хрономальное полное превосходство!",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете приз Новолуния 3-го уровня. Этот эффект повторяется в начале каждого третьего хода.",
      "textEn": "Discover a Tier 3 Darkmoon Prize. Repeat at the start of every three turns.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverDarkmoonPrize",
      "triggers": [
        "spell",
        "everyNTurnStartsRecurring"
      ],
      "normalParams": {
        "tier": 3,
        "interval": 3,
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127965.png",
      "cardImage": "assets/timewarp/127965.png",
      "goldCardImage": "assets/timewarp/127965.png",
      "goldenImage": "assets/timewarp/127965.png",
      "portraitImage": "assets/timewarp/127965-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126165",
      "ruleId": 126165,
      "name": "Хрономальные БАНАНЫ",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Заполняет вашу руку «Бананами в меню». Ваши заклинания таверны дают еще +3/+3 до конца матча.",
      "textEn": "Fill your hand with Tavern Dish Bananas. Your Tavern spells give an extra +3/+3 this game.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "fillHandAndImproveSpells",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "spellName": "Tavern Dish Bananas",
        "spellAttack": 3,
        "spellHealth": 3
      },
      "condition": {},
      "image": "assets/timewarp/126165.png",
      "cardImage": "assets/timewarp/126165.png",
      "goldCardImage": "assets/timewarp/126165.png",
      "goldenImage": "assets/timewarp/126165.png",
      "portraitImage": "assets/timewarp/126165-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127324",
      "ruleId": 127324,
      "name": "Хрономальный бобовый стебель",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете карту за (1) из ключевой хрономалии. Она блокируется в вашей руке на 1 ход.",
      "textEn": "Discover a 1-Cost card from the Major Timewarp. Lock it in your hand for 1 turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverTimewarpCard",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "stage": "major",
        "cost": 1,
        "count": 1,
        "lockTurns": 1
      },
      "condition": {},
      "image": "assets/timewarp/127324.png",
      "cardImage": "assets/timewarp/127324.png",
      "goldCardImage": "assets/timewarp/127324.png",
      "goldenImage": "assets/timewarp/127324.png",
      "portraitImage": "assets/timewarp/127324-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_128015",
      "ruleId": 128015,
      "name": "Хрономальный вор",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо из вашей армии из предыдущего матча! Его характеристики становятся равны 20/20.",
      "textEn": "Discover a minion from your warband last game! Set its stats to 20/20.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverPreviousGameMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 20,
        "health": 20,
        "count": 1
      },
      "condition": {
        "priorWarbandAtLeast": 6
      },
      "image": "assets/timewarp/128015.png",
      "cardImage": "assets/timewarp/128015.png",
      "goldCardImage": "assets/timewarp/128015.png",
      "goldenImage": "assets/timewarp/128015.png",
      "portraitImage": "assets/timewarp/128015-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126404",
      "ruleId": 126404,
      "name": "Хрономальный выбор шеф-повара",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Выберите существо. Вы получаете по одному случайному существу 4-го, 5-го и 6-го уровня того же типа.",
      "textEn": "Choose a minion. Get a random minion of the same type from Tiers 4, 5, and 6.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSameTypeMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tiers": [
          4,
          5,
          6
        ],
        "countEach": 1,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126404.png",
      "cardImage": "assets/timewarp/126404.png",
      "goldCardImage": "assets/timewarp/126404.png",
      "goldenImage": "assets/timewarp/126404.png",
      "portraitImage": "assets/timewarp/126404-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127423",
      "ruleId": 127423,
      "name": "Хрономальный клонирователь",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Выберите ваше существо. Вы призываете его точную копию.",
      "textEn": "Choose a friendly minion. Summon an exact copy of it.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "summonExactCopy",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "friendlyMinion"
      },
      "condition": {},
      "image": "assets/timewarp/127423.png",
      "cardImage": "assets/timewarp/127423.png",
      "goldCardImage": "assets/timewarp/127423.png",
      "goldenImage": "assets/timewarp/127423.png",
      "portraitImage": "assets/timewarp/127423-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126397",
      "ruleId": 126397,
      "name": "Хрономальный нефтяной фонтан",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Увеличивает максимальное количество золота на 4. Вы получаете 4 золотых.",
      "textEn": "Increase your maximum Gold by 4. Gain 4 Gold.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "increaseMaxGoldAndGainGold",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "maxGold": 4,
        "gold": 4
      },
      "condition": {},
      "image": "assets/timewarp/126397.png",
      "cardImage": "assets/timewarp/126397.png",
      "goldCardImage": "assets/timewarp/126397.png",
      "goldenImage": "assets/timewarp/126397.png",
      "portraitImage": "assets/timewarp/126397-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127967",
      "ruleId": 127967,
      "name": "Хрономальный новобранец",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете по одному случайному существу 1-го, 2-го и 3-го уровня.",
      "textEn": "Get a random minion each from Tiers 1, 2, and 3.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getRandomMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tiers": [
          1,
          2,
          3
        ],
        "countEach": 1
      },
      "condition": {},
      "image": "assets/timewarp/127967.png",
      "cardImage": "assets/timewarp/127967.png",
      "goldCardImage": "assets/timewarp/127967.png",
      "goldenImage": "assets/timewarp/127967.png",
      "portraitImage": "assets/timewarp/127967-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127865",
      "ruleId": 127865,
      "name": "Хрономальный озолотитель",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Выберите существо. Оно становится золотым.",
      "textEn": "Choose a minion. Make it Golden.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "makeGolden",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/127865.png",
      "cardImage": "assets/timewarp/127865.png",
      "goldCardImage": "assets/timewarp/127865.png",
      "goldenImage": "assets/timewarp/127865.png",
      "portraitImage": "assets/timewarp/127865-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126262",
      "ruleId": 126262,
      "name": "Хрономальный рекрут",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Существа в таверне получают +2/+2 до конца матча. В таверне всегда 7 карт до конца матча.",
      "textEn": "Give minions in the Tavern +2/+2 this game. The Tavern always has 7 cards this game.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "tavernBuffAndSlots",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "totalCards": 7
      },
      "condition": {},
      "image": "assets/timewarp/126262.png",
      "cardImage": "assets/timewarp/126262.png",
      "goldCardImage": "assets/timewarp/126262.png",
      "goldenImage": "assets/timewarp/126262.png",
      "portraitImage": "assets/timewarp/126262-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127774",
      "ruleId": 127774,
      "name": "Хрономальный ритуал",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете двух существ 7-го уровня.",
      "textEn": "Discover two Tier 7 minions.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "count": 2,
        "tier": 7
      },
      "condition": {},
      "image": "assets/timewarp/127774.png",
      "cardImage": "assets/timewarp/127774.png",
      "goldCardImage": "assets/timewarp/127774.png",
      "goldenImage": "assets/timewarp/127774.png",
      "portraitImage": "assets/timewarp/127774-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127972",
      "ruleId": 127972,
      "name": "Хрономальный свиток",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Находясь в руке, каждый ход превращается в случайную карту за (2) из малой хрономалии.",
      "textEn": "Each turn this is in your hand, transform into a random 2-Cost card from the Minor Timewarp.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "transformRandomTimewarpCard",
      "triggers": [
        "turnStartInHand"
      ],
      "normalParams": {
        "stage": "minor",
        "cost": 2
      },
      "condition": {},
      "image": "assets/timewarp/127972.png",
      "cardImage": "assets/timewarp/127972.png",
      "goldCardImage": "assets/timewarp/127972.png",
      "goldenImage": "assets/timewarp/127972.png",
      "portraitImage": "assets/timewarp/127972-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false,
      "unplayable": true
    },
    {
      "id": "timewarp_126399",
      "ruleId": 126399,
      "name": "Хрономальный склад доспехов",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете +10 к броне.",
      "textEn": "Casts When Bought Gain 10 Armor.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "gainArmor",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "armor": 10
      },
      "condition": {},
      "image": "assets/timewarp/126399.png",
      "cardImage": "assets/timewarp/126399.png",
      "goldCardImage": "assets/timewarp/126399.png",
      "goldenImage": "assets/timewarp/126399.png",
      "portraitImage": "assets/timewarp/126399-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": true
    },
    {
      "id": "timewarp_126401",
      "ruleId": 126401,
      "name": "Хрономальный труп",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо с «Предсмертным хрипом» 5-го уровня или выше. Оно получает «Перерождение».",
      "textEn": "Discover a Deathrattle minion from Tier 5 or higher. Give it Reborn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverDeathrattleMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "minTier": 5,
        "reborn": true,
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/126401.png",
      "cardImage": "assets/timewarp/126401.png",
      "goldCardImage": "assets/timewarp/126401.png",
      "goldenImage": "assets/timewarp/126401.png",
      "portraitImage": "assets/timewarp/126401-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "season_spellcraft_126518",
      "ruleId": 126518,
      "name": "Timewarped Crown",
      "text": "Give a minion Divine Shield.",
      "textEn": "Give a minion Divine Shield.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 0,
      "h": 0,
      "timewarpRelated": 126517,
      "image": "assets/timewarp/126517.png",
      "cardImage": "assets/timewarp/126517.png",
      "scale": 1
    },
    {
      "id": "season_spellcraft_128719",
      "ruleId": 128719,
      "name": "Timewarped Crown",
      "text": "Give a minion Divine Shield.",
      "textEn": "Give a minion Divine Shield.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 0,
      "h": 0,
      "timewarpRelated": 126517,
      "image": "assets/timewarp/126517.png",
      "cardImage": "assets/timewarp/126517.png",
      "scale": 2
    },
    {
      "id": "season_spellcraft_127251",
      "ruleId": 127251,
      "name": "Timewarped Eelectrify",
      "text": "Give a minion +12 Attack.",
      "textEn": "Give a minion +12 Attack.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "buff",
      "a": 12,
      "h": 0,
      "timewarpRelated": 127250,
      "image": "assets/timewarp/127250.png",
      "cardImage": "assets/timewarp/127250.png",
      "scale": 1
    },
    {
      "id": "season_spellcraft_127425",
      "ruleId": 127425,
      "name": "Timewarped Eelectrify",
      "text": "Give a minion +24 Attack.",
      "textEn": "Give a minion +24 Attack.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "buff",
      "a": 24,
      "h": 0,
      "timewarpRelated": 127250,
      "image": "assets/timewarp/127250.png",
      "cardImage": "assets/timewarp/127250.png",
      "scale": 2
    },
    {
      "id": "season_spellcraft_127851",
      "ruleId": 127851,
      "name": "Timewarped Summoning",
      "text": "Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "textEn": "Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 0,
      "h": 0,
      "timewarpRelated": 127830,
      "image": "assets/timewarp/127830.png",
      "cardImage": "assets/timewarp/127830.png",
      "scale": 1
    },
    {
      "id": "season_spellcraft_127873",
      "ruleId": 127873,
      "name": "Timewarped Summoning",
      "text": "Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "textEn": "Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 0,
      "h": 0,
      "timewarpRelated": 127830,
      "image": "assets/timewarp/127830.png",
      "cardImage": "assets/timewarp/127830.png",
      "scale": 2
    },
    {
      "id": "season_spellcraft_127248",
      "ruleId": 127248,
      "name": "Timewarped Shoal",
      "text": "Give a minion +2/+2 for each friendly Naga.",
      "textEn": "Give a minion +2/+2 for each friendly Naga.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 2,
      "h": 2,
      "timewarpRelated": 127247,
      "image": "assets/timewarp/127247.png",
      "cardImage": "assets/timewarp/127247.png",
      "scale": 1
    },
    {
      "id": "season_spellcraft_127424",
      "ruleId": 127424,
      "name": "Timewarped Shoal",
      "text": "Give a minion +4/+4 for each friendly Naga.",
      "textEn": "Give a minion +4/+4 for each friendly Naga.",
      "kind": "spell",
      "subtype": "spellcraft",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "target": "friendly",
      "spellEffect": "timewarp",
      "a": 4,
      "h": 4,
      "timewarpRelated": 127247,
      "image": "assets/timewarp/127247.png",
      "cardImage": "assets/timewarp/127247.png",
      "scale": 2
    },
    {
      "id": "prize_65236",
      "ruleId": 65236,
      "name": "Случайный подарок",
      "nameEn": "Случайный подарок",
      "text": "Вы раскапываете существо 1-го уровня.",
      "textEn": "Discover a Tier 1 minion.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65238",
      "ruleId": 65238,
      "name": "Эволюция таверны",
      "nameEn": "Эволюция таверны",
      "text": "Заменяет все карты в таверне на карты уровнем выше.",
      "textEn": "Replace all cards in the Tavern with ones of a Tier higher.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65246",
      "ruleId": 65246,
      "name": "Величие Груула",
      "nameEn": "Величие Груула",
      "text": "Ваше существо получает эффект: «В конце вашего хода получает +4/+4».",
      "textEn": "Give a friendly minion \"At the end of your turn, gain +4/+4.\"",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65248",
      "ruleId": 65248,
      "name": "Похититель времени",
      "nameEn": "Похититель времени",
      "text": "Вы раскапываете существо из армии предыдущего противника.",
      "textEn": "Discover a minion from your last opponent's warband.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65249",
      "ruleId": 65249,
      "name": "Тренировка",
      "nameEn": "Тренировка",
      "text": "Вы раскапываете новую силу героя.",
      "textEn": "Discover a new Hero Power.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65250",
      "ruleId": 65250,
      "name": "За счет заведения",
      "nameEn": "За счет заведения",
      "text": "Вы раскапываете существо вашего уровня.",
      "textEn": "Discover a minion of your Tier.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65254",
      "ruleId": 65254,
      "name": "Хорошо пошла",
      "nameEn": "Хорошо пошла",
      "text": "Существа в таверне получают +1/+1 до конца матча.",
      "textEn": "Give minions in the Tavern +1/+1 this game.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65256",
      "ruleId": 65256,
      "name": "Бесконечная монетка",
      "nameEn": "Бесконечная монетка",
      "text": "Вы получаете 1 золотой. Возвращается в руку в конце хода.",
      "textEn": "Gain 1 Gold. Return this to your hand at end of turn.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65259",
      "ruleId": 65259,
      "name": "Именем Света",
      "nameEn": "Именем Света",
      "text": "Ваше существо получает +10 к атаке и «Божественный щит».",
      "textEn": "Give a friendly minion +10 Attack and Divine Shield.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65260",
      "ruleId": 65260,
      "name": "Высокие ставки",
      "nameEn": "Высокие ставки",
      "text": "Ваше существо становится золотым и возвращается в руку.",
      "textEn": "Make a friendly minion Golden and return it to your hand.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65262",
      "ruleId": 65262,
      "name": "Я лишь крыса в клетке",
      "nameEn": "Я лишь крыса в клетке",
      "text": "Дает существу +2 к атаке, а затем удваивает атаку этого существа.",
      "textEn": "Give a minion +2 Attack, then double its Attack.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65264",
      "ruleId": 65264,
      "name": "БАНАНЫ",
      "nameEn": "БАНАНЫ",
      "text": "Заполняет руку «Бананами в меню».",
      "textEn": "Fill your hand with Tavern Dish Bananas.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65265",
      "ruleId": 65265,
      "name": "Верхняя полка",
      "nameEn": "Верхняя полка",
      "text": "Вы раскапываете существо на уровень выше (до 7-го уровня).",
      "textEn": "Discover a minion from a Tier higher (up to Tier 7).",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65270",
      "ruleId": 65270,
      "name": "Скидка для друзей и родни",
      "nameEn": "Скидка для друзей и родни",
      "text": "До конца матча существа в таверне стоят (2).",
      "textEn": "Minions in the Tavern cost (2) this game.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65277",
      "ruleId": 65277,
      "name": "Открытый бар",
      "nameEn": "Открытый бар",
      "text": "Вы получаете 5 |4(бесплатное обновление,бесплатных обновления,бесплатных обновлений). В начале каждого хода вы получаете еще 5.",
      "textEn": "Gain 5 free Refreshes. At the start of each turn, gain 5 more.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65274",
      "ruleId": 65274,
      "name": "Новый счет",
      "nameEn": "Новый счет",
      "text": "Вы получаете 12 золотых.",
      "textEn": "Gain 12 Gold.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_65380",
      "ruleId": 65380,
      "name": "Вышибала",
      "nameEn": "Вышибала",
      "text": "Ваше существо получает «Провокацию», а его здоровье удваивается.",
      "textEn": "Give a friendly minion Taunt, then double its Health.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66424",
      "ruleId": 66424,
      "name": "Кость для собаки",
      "nameEn": "Кость для собаки",
      "text": "Ваше существо получает «Божественный щит», «Неистовство ветра» и +15/+15.",
      "textEn": "Give a friendly minion Divine Shield, Windfury, and +15/+15.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66427",
      "ruleId": 66427,
      "name": "Раскачка",
      "nameEn": "Раскачка",
      "text": "Вы получаете одно бесплатное обновление в начале каждого хода до конца матча.",
      "textEn": "For the rest of the game, gain 1 free Refresh at the start of each turn.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66458",
      "ruleId": 66458,
      "name": "Ставка Бранна",
      "nameEn": "Ставка Бранна",
      "text": "Ваши «Боевые кличи» срабатывают еще раз до конца хода.",
      "textEn": "Your Battlecries trigger an extra time this turn.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66460",
      "ruleId": 66460,
      "name": "Полное превосходство!",
      "nameEn": "Полное превосходство!",
      "text": "Вы раскапываете по призу ярмарки Новолуния за каждый из предыдущих призовых уровней.",
      "textEn": "Discover a Darkmoon Prize from each of the previous Prize Tiers.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66463",
      "ruleId": 66463,
      "name": "Рекрут",
      "nameEn": "Рекрут",
      "text": "До конца матча в таверне есть еще одно существо с +2/+2.",
      "textEn": "The Tavern offers an extra minion with +2/+2 this game.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66495",
      "ruleId": 66495,
      "name": "Завсегдатай",
      "nameEn": "Завсегдатай",
      "text": "Вы возвращаете в руку ваше выбранное незолотое существо. Оно получает +6/+6.",
      "textEn": "Return a friendly non-Golden minion to your hand. Give it +6/+6.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_66947",
      "ruleId": 66947,
      "name": "Все, что блестит",
      "nameEn": "Все, что блестит",
      "text": "Делает случайное существо в таверне золотым.",
      "textEn": "Make a random minion in the Tavern Golden.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_92336",
      "ruleId": 92336,
      "name": "Очки пожирателя разума",
      "nameEn": "Очки пожирателя разума",
      "text": "Крадет все карты из таверны, затем обновляет ее.",
      "textEn": "Steal all cards from the Tavern, then Refresh it.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_92337",
      "ruleId": 92337,
      "name": "Гроздь бананов",
      "nameEn": "Гроздь бананов",
      "text": "Вы получаете 2 «Банана в меню».",
      "textEn": "Get 2 Tavern Dish Bananas.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_129192",
      "ruleId": 129192,
      "name": "Развернутый кодекс",
      "nameEn": "Развернутый кодекс",
      "text": "Вы получаете случайное заклинание таверны стоимостью (2) или больше.",
      "textEn": "Get a random Tavern spell that costs (2) or more.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_129193",
      "ruleId": 129193,
      "name": "Цветок магорозы",
      "nameEn": "Цветок магорозы",
      "text": "Вы раскапываете заклинание таверны вашего уровня.",
      "textEn": "Discover a Tavern spell of your Tier.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 2,
      "shopEligible": false,
      "tier": 2,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_129198",
      "ruleId": 129198,
      "name": "Отправные цены",
      "nameEn": "Отправные цены",
      "text": "На этом ходу заклинания таверны стоят на (1) меньше.",
      "textEn": "Tavern spells cost (1) less this turn.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 3,
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_129197",
      "ruleId": 129197,
      "name": "Красивый кубок",
      "nameEn": "Красивый кубок",
      "text": "Заполняет вашу руку случайными заклинаниями таверны.",
      "textEn": "Fill your hand with random Tavern spells.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 4,
      "shopEligible": false,
      "tier": 4,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "prize_129551",
      "ruleId": 129551,
      "name": "Кристаллизация",
      "nameEn": "Кристаллизация",
      "text": "Заклинания таверны дают еще +1/+1 до конца матча.",
      "textEn": "Your Tavern spells give an extra +1/+1 this game.",
      "kind": "spell",
      "subtype": "prize",
      "darkmoonPrize": true,
      "prizeTier": 1,
      "shopEligible": false,
      "tier": 1,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "image": "assets/spells/triple-reward.svg"
    },
    {
      "id": "season_spell_105276",
      "ruleId": 105276,
      "name": "Посох изобилия",
      "nameEn": "Staff of Enrichment",
      "text": "Give minions in the Tavern +2/+2 this game.",
      "textEn": "Give minions in the Tavern +2/+2 this game.",
      "kind": "spell",
      "subtype": "tavern",
      "shopEligible": false,
      "tier": 3,
      "cost": 2,
      "spellEffect": "timewarp",
      "rule": "improveShop",
      "image": "assets/season-related/105276-full.png",
      "cardImage": "assets/season-related/105276-full.png",
      "goldCardImage": "assets/season-related/105276-full.png",
      "goldenImage": "assets/season-related/105276-full.png",
      "portraitImage": "assets/season-related/105276-crop.jpg"
    },
    {
      "id": "season_spell_110406",
      "ruleId": 110406,
      "name": "Сюрприз Злобной Чешуи",
      "nameEn": "Spitescale Special",
      "text": "Get 3 random Spellcraft spells.",
      "textEn": "Get 3 random Spellcraft spells.",
      "kind": "spell",
      "subtype": "tavern",
      "shopEligible": false,
      "tier": 4,
      "cost": 2,
      "spellEffect": "timewarp",
      "rule": "getThreeSpellcraft",
      "image": "assets/season-related/110406-full.png",
      "cardImage": "assets/season-related/110406-full.png",
      "goldCardImage": "assets/season-related/110406-full.png",
      "goldenImage": "assets/season-related/110406-full.png",
      "portraitImage": "assets/season-related/110406-crop.jpg"
    },
    {
      "id": "season_spell_117670",
      "ruleId": 117670,
      "name": "Температурный сдвиг",
      "nameEn": "Temperature Shift",
      "text": "Get a Fire Baller and a Snow Baller.",
      "textEn": "Get a Fire Baller and a Snow Baller.",
      "kind": "spell",
      "subtype": "tavern",
      "shopEligible": false,
      "tier": 4,
      "cost": 4,
      "spellEffect": "timewarp",
      "rule": "getBallers",
      "image": "assets/season-related/117670-full.png",
      "cardImage": "assets/season-related/117670-full.png",
      "goldCardImage": "assets/season-related/117670-full.png",
      "goldenImage": "assets/season-related/117670-full.png",
      "portraitImage": "assets/season-related/117670-crop.jpg"
    }
  ],
  "timewarps": [
    {
      "id": "timewarp_126237",
      "ruleId": 126237,
      "name": "Сила Ал'акира",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Назойливые мухи».",
      "textEn": "Casts When Bought Make 'Swatting Insects' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "alakir",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126237.png",
      "cardImage": "assets/timewarp/126237.png",
      "goldCardImage": "assets/timewarp/126237.png",
      "goldenImage": "assets/timewarp/126237.png",
      "portraitImage": "assets/timewarp/126237-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "alakir",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126276",
      "ruleId": 126276,
      "name": "Сила Гаффа",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Равновесие природы».",
      "textEn": "Casts When Bought Make 'Natural Balance' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "guff-runetotem",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126276.png",
      "cardImage": "assets/timewarp/126276.png",
      "goldCardImage": "assets/timewarp/126276.png",
      "goldenImage": "assets/timewarp/126276.png",
      "portraitImage": "assets/timewarp/126276-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "guff-runetotem",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126267",
      "ruleId": 126267,
      "name": "Сила Джоржа",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Дар Света».",
      "textEn": "Casts When Bought Make 'Boon of Light' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "george-the-fallen",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126267.png",
      "cardImage": "assets/timewarp/126267.png",
      "goldCardImage": "assets/timewarp/126267.png",
      "goldenImage": "assets/timewarp/126267.png",
      "portraitImage": "assets/timewarp/126267-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "george-the-fallen",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126269",
      "ruleId": 126269,
      "name": "Сила Дрыжеглота",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Злопастность».",
      "textEn": "Casts When Bought Make 'Snicker-Snack' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "shudderwock",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126269.png",
      "cardImage": "assets/timewarp/126269.png",
      "goldCardImage": "assets/timewarp/126269.png",
      "goldenImage": "assets/timewarp/126269.png",
      "portraitImage": "assets/timewarp/126269-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "shudderwock",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126273",
      "ruleId": 126273,
      "name": "Сила Зефриса",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Три желания».",
      "textEn": "Casts When Bought Make 'Three Wishes' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "zephrys-the-great",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126273.png",
      "cardImage": "assets/timewarp/126273.png",
      "goldCardImage": "assets/timewarp/126273.png",
      "goldenImage": "assets/timewarp/126273.png",
      "portraitImage": "assets/timewarp/126273-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "zephrys-the-great",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126271",
      "ruleId": 126271,
      "name": "Сила Короля-лича",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Ритуал перерождения».",
      "textEn": "Casts When Bought Make 'Reborn Rites' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "the-lich-king",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126271.png",
      "cardImage": "assets/timewarp/126271.png",
      "goldCardImage": "assets/timewarp/126271.png",
      "goldenImage": "assets/timewarp/126271.png",
      "portraitImage": "assets/timewarp/126271-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "the-lich-king",
      "castWhenBought": true
    },
    {
      "id": "timewarp_127401",
      "ruleId": 127401,
      "name": "Сила Сильваны",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Возвращенные души».",
      "textEn": "Casts When Bought Make 'Reclaimed Souls' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "sylvanas-windrunner",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/127401.png",
      "cardImage": "assets/timewarp/127401.png",
      "goldCardImage": "assets/timewarp/127401.png",
      "goldenImage": "assets/timewarp/127401.png",
      "portraitImage": "assets/timewarp/127401-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "sylvanas-windrunner",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126270",
      "ruleId": 126270,
      "name": "Сила Терона",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Быстрое воскрешение».",
      "textEn": "Casts When Bought Make 'Rapid Reanimation' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "teron-gorefiend",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126270.png",
      "cardImage": "assets/timewarp/126270.png",
      "goldCardImage": "assets/timewarp/126270.png",
      "goldenImage": "assets/timewarp/126270.png",
      "portraitImage": "assets/timewarp/126270-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "teron-gorefiend",
      "castWhenBought": true
    },
    {
      "id": "timewarp_127400",
      "ruleId": 127400,
      "name": "Сила Флургла",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Рыбалка».",
      "textEn": "Casts When Bought Make 'Gone Fishing' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "fungalmancer-flurgl",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/127400.png",
      "cardImage": "assets/timewarp/127400.png",
      "goldCardImage": "assets/timewarp/127400.png",
      "goldenImage": "assets/timewarp/127400.png",
      "portraitImage": "assets/timewarp/127400-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "fungalmancer-flurgl",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126266",
      "ruleId": 126266,
      "name": "Сила Элизы",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете вторую силу героя: «Ведущая исследовательница».",
      "textEn": "Casts When Bought Make 'Lead Explorer' your second Hero Power.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "addSecondHeroPower",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "heroId": "elise-starseeker",
        "maxHeroPowers": 2
      },
      "condition": {
        "mustNotAlreadyOwnPower": true
      },
      "image": "assets/timewarp/126266.png",
      "cardImage": "assets/timewarp/126266.png",
      "goldCardImage": "assets/timewarp/126266.png",
      "goldenImage": "assets/timewarp/126266.png",
      "portraitImage": "assets/timewarp/126266-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": "elise-starseeker",
      "castWhenBought": true
    },
    {
      "id": "timewarp_126157",
      "ruleId": 126157,
      "name": "Хрономалия «За счет заведения»",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете 3 существ текущего уровня таверны.",
      "textEn": "Discover 3 minions from your Tier.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "count": 3,
        "tier": "yourTavernTier"
      },
      "condition": {},
      "image": "assets/timewarp/126157.png",
      "cardImage": "assets/timewarp/126157.png",
      "goldCardImage": "assets/timewarp/126157.png",
      "goldenImage": "assets/timewarp/126157.png",
      "portraitImage": "assets/timewarp/126157-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127568",
      "ruleId": 127568,
      "name": "Хрономальная «Стрела прилива»",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 4 случайных пиратов и добавляет их копии в руку.",
      "goldenText": "Предсмертный хрип: призывает 8 случайных пиратов и добавляет их копии в руку.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127568.png",
      "cardImage": "assets/timewarp/127568.png",
      "goldCardImage": "assets/timewarp/127568-gold.png",
      "goldenImage": "assets/timewarp/127568-gold.png",
      "portraitImage": "assets/timewarp/127568-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon and get 4 random Pirates.",
      "goldTextEn": "Deathrattle: Summon and get 8 random Pirates.",
      "rule": "summonAndGetRandomPirates",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 4
      },
      "goldParams": {
        "count": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_126523",
      "ruleId": 126523,
      "name": "Хрономальная Гнойрон",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 4,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Когда вы разыгрываете существо, оно получает «Божественный щит».",
      "goldenText": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126523.png",
      "cardImage": "assets/timewarp/126523.png",
      "goldCardImage": "assets/timewarp/126523-gold.png",
      "goldenImage": "assets/timewarp/126523-gold.png",
      "portraitImage": "assets/timewarp/126523-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "goldTextEn": "Divine Shield Whenever you play a minion, give it Divine Shield.",
      "rule": "grantShieldToEventMinion",
      "triggers": [
        "playedMinion"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126349",
      "ruleId": 126349,
      "name": "Хрономальная Крюкохвост",
      "tribe": "dragon",
      "tribes": [
        "dragon",
        "pirate"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [],
      "text": "Когда вы применяете заклинание таверны, ваши существа получают +2/+2 .",
      "goldenText": "Whenever you cast a Tavern spell, give your minions +2/+2 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126349.png",
      "cardImage": "assets/timewarp/126349.png",
      "goldCardImage": "assets/timewarp/126349-gold.png",
      "goldenImage": "assets/timewarp/126349-gold.png",
      "portraitImage": "assets/timewarp/126349-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you cast a Tavern spell, give your minions +2/+2.",
      "goldTextEn": "Whenever you cast a Tavern spell, give your minions +2/+2 twice.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 2,
        "health": 2,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127168",
      "ruleId": 127168,
      "name": "Хрономальная Налаа",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Когда вы применяете заклинание, одно ваше существо каждого типа получает +4/+3 .",
      "goldenText": "Whenever you cast a spell, give a friendly minion of each type +8/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127168.png",
      "cardImage": "assets/timewarp/127168.png",
      "goldCardImage": "assets/timewarp/127168-gold.png",
      "goldenImage": "assets/timewarp/127168-gold.png",
      "portraitImage": "assets/timewarp/127168-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you cast a spell, give a friendly minion of each type +4/+3.",
      "goldTextEn": "Whenever you cast a spell, give a friendly minion of each type +8/+6.",
      "rule": "buffOneFriendlyEachType",
      "triggers": [
        "castSpell"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3
      },
      "goldParams": {
        "attack": 8,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_126563",
      "ruleId": 126563,
      "name": "Хрономальная Пасть Сумрака",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Месть (1): ваши драконы получают +6/+4 .",
      "goldenText": "Avenge (1): Give your Dragons +12/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126563.png",
      "cardImage": "assets/timewarp/126563.png",
      "goldCardImage": "assets/timewarp/126563-gold.png",
      "goldenImage": "assets/timewarp/126563-gold.png",
      "portraitImage": "assets/timewarp/126563-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (1): Give your Dragons +6/+4.",
      "goldTextEn": "Avenge (1): Give your Dragons +12/+8.",
      "rule": "buffFriendlyDragons",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 1,
        "attack": 6,
        "health": 4
      },
      "goldParams": {
        "threshold": 1,
        "attack": 12,
        "health": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_127249",
      "ruleId": 127249,
      "name": "Хрономальная Пашмар",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 9,
      "health": 10,
      "keywords": [],
      "text": "Месть (3): вы получаете случайное чародейское заклинание и случайное заклинание таверны.",
      "goldenText": "Avenge (3): Get 2 random Spellcraft spells and Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127249.png",
      "cardImage": "assets/timewarp/127249.png",
      "goldCardImage": "assets/timewarp/127249-gold.png",
      "goldenImage": "assets/timewarp/127249-gold.png",
      "portraitImage": "assets/timewarp/127249-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (3): Get a random Spellcraft spell and Tavern spell.",
      "goldTextEn": "Avenge (3): Get 2 random Spellcraft spells and Tavern spells.",
      "rule": "getSpellcraftAndTavernSpell",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 3,
        "countEach": 1
      },
      "goldParams": {
        "threshold": 3,
        "countEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127508",
      "ruleId": 127508,
      "name": "Хрономальная Пегги",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 9,
      "health": 5,
      "keywords": [],
      "text": "Когда вы кладете карту в руку, ваши пираты получают +1/+1 .",
      "goldenText": "Whenever a card is added to your hand, give your Pirates +1/+1 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127508.png",
      "cardImage": "assets/timewarp/127508.png",
      "goldCardImage": "assets/timewarp/127508-gold.png",
      "goldenImage": "assets/timewarp/127508-gold.png",
      "portraitImage": "assets/timewarp/127508-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a card is added to your hand, give your Pirates +1/+1.",
      "goldTextEn": "Whenever a card is added to your hand, give your Pirates +1/+1 twice.",
      "rule": "buffFriendlyPirates",
      "triggers": [
        "cardAddedToHand"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 1,
        "health": 1,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126517",
      "ruleId": 126517,
      "name": "Хрономальная Светящаяся Чешуя",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация. Чародейство: существо получает «Божественный щит».",
      "goldenText": "Taunt Spellcraft: Give a minion Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126517.png",
      "cardImage": "assets/timewarp/126517.png",
      "goldCardImage": "assets/timewarp/126517-gold.png",
      "goldenImage": "assets/timewarp/126517-gold.png",
      "portraitImage": "assets/timewarp/126517-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Spellcraft: Give a minion Divine Shield.",
      "goldTextEn": "Taunt Spellcraft: Give a minion Divine Shield.",
      "rule": "grantShield",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "target": "minion",
        "temporary": true,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "target": "minion",
        "temporary": true,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_126518",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_128719"
    },
    {
      "id": "timewarp_126521",
      "ruleId": 126521,
      "name": "Хрономальная Элиза",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 7,
      "keywords": [],
      "text": "После того как вы обновляете таверну 5 раз, существо самого высокого уровня в таверне становится золотым.",
      "goldenText": "After you Refresh 5 times, make the two highest-Tier minions in the Tavern Golden. (5 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126521.png",
      "cardImage": "assets/timewarp/126521.png",
      "goldCardImage": "assets/timewarp/126521-gold.png",
      "goldenImage": "assets/timewarp/126521-gold.png",
      "portraitImage": "assets/timewarp/126521-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you Refresh 5 times, make the highest-Tier minion in the Tavern Golden. (5 left!)",
      "goldTextEn": "After you Refresh 5 times, make the two highest-Tier minions in the Tavern Golden. (5 left!)",
      "rule": "makeHighestTierTavernMinionGolden",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "threshold": 5
      },
      "goldParams": {
        "threshold": 5,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_128044",
      "ruleId": 128044,
      "name": "Хрономальная вурд-акабра",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 15,
      "keywords": [],
      "text": "Когда вы активируете «Предсмертный хрип», ваши существа навсегда получают +3/+2 .",
      "goldenText": "After you trigger a Deathrattle, give your minions +6/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128044.png",
      "cardImage": "assets/timewarp/128044.png",
      "goldCardImage": "assets/timewarp/128044-gold.png",
      "goldenImage": "assets/timewarp/128044-gold.png",
      "portraitImage": "assets/timewarp/128044-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you trigger a Deathrattle, give your minions +3/+2 permanently.",
      "goldTextEn": "After you trigger a Deathrattle, give your minions +6/+4 permanently.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "friendlyDeathrattleTriggered"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127714",
      "ruleId": 127714,
      "name": "Хрономальная гиена",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 3,
      "health": 5,
      "keywords": [],
      "text": "Навсегда получает +2/+2 , когда погибает ваш зверь.",
      "goldenText": "Whenever a friendly Beast dies, gain +4/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127714.png",
      "cardImage": "assets/timewarp/127714.png",
      "goldCardImage": "assets/timewarp/127714-gold.png",
      "goldenImage": "assets/timewarp/127714-gold.png",
      "portraitImage": "assets/timewarp/127714-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever a friendly Beast dies, gain +2/+2 permanently.",
      "goldTextEn": "Whenever a friendly Beast dies, gain +4/+4 permanently.",
      "rule": "buffSelf",
      "triggers": [
        "friendlyBeastDeath"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_126568",
      "ruleId": 126568,
      "name": "Хрономальная грозовая туча",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 11,
      "health": 9,
      "keywords": [],
      "text": "Предсмертный хрип и Месть (3): вы получаете бурю в таверне.",
      "goldenText": "Deathrattle and Avenge (3): Get 2 Tavern Tempests.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126568.png",
      "cardImage": "assets/timewarp/126568.png",
      "goldCardImage": "assets/timewarp/126568-gold.png",
      "goldenImage": "assets/timewarp/126568-gold.png",
      "portraitImage": "assets/timewarp/126568-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle and Avenge (3): Get a Tavern Tempest.",
      "goldTextEn": "Deathrattle and Avenge (3): Get 2 Tavern Tempests.",
      "rule": "getTavernTempest",
      "triggers": [
        "deathrattle",
        "avenge"
      ],
      "normalParams": {
        "threshold": 3
      },
      "goldParams": {
        "threshold": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126758",
      "ruleId": 126758,
      "name": "Хрономальная заклинательница шипов",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "Боевой клич и предсмертный хрип: вы получаете «Кровавый обстрел».",
      "goldenText": "Battlecry and Deathrattle: Get 2 Blood Gem Barrages.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126758.png",
      "cardImage": "assets/timewarp/126758.png",
      "goldCardImage": "assets/timewarp/126758-gold.png",
      "goldenImage": "assets/timewarp/126758-gold.png",
      "portraitImage": "assets/timewarp/126758-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry and Deathrattle: Get a Blood Gem Barrage.",
      "goldTextEn": "Battlecry and Deathrattle: Get 2 Blood Gem Barrages.",
      "rule": "getBloodGemBarrage",
      "triggers": [
        "battlecry",
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127447",
      "ruleId": 127447,
      "name": "Хрономальная звезда радио",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "Предсмертный хрип: вы получаете точную копию существа противника, убившего это существо, с полным здоровьем и чарами.",
      "goldenText": "Deathrattle: Get 2 copies of the enemy minion that killed this with full Health and enchantments.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127447.png",
      "cardImage": "assets/timewarp/127447.png",
      "goldCardImage": "assets/timewarp/127447-gold.png",
      "goldenImage": "assets/timewarp/127447-gold.png",
      "portraitImage": "assets/timewarp/127447-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Get a copy of the enemy minion that killed this with full Health and enchantments.",
      "goldTextEn": "Deathrattle: Get 2 copies of the enemy minion that killed this with full Health and enchantments.",
      "rule": "getExactKillerCopyFullHealth",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129119",
      "ruleId": 129119,
      "name": "Хрономальная карга",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: существо-нежить справа получает «Перерождение» и перерождается с максимальным здоровьем и всеми усилениями.",
      "goldenText": "Start of Combat: Give adjacent Undead Reborn and \"This is Reborn with full Health and enchantments\".",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129119.png",
      "cardImage": "assets/timewarp/129119.png",
      "goldCardImage": "assets/timewarp/129119-gold.png",
      "goldenImage": "assets/timewarp/129119-gold.png",
      "portraitImage": "assets/timewarp/129119-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Give the Undead to the right Reborn and \"This is Reborn with full Health and enchantments\".",
      "goldTextEn": "Start of Combat: Give adjacent Undead Reborn and \"This is Reborn with full Health and enchantments\".",
      "rule": "grantFullHealthEnchantedRebornToUndeadRight",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "target": "adjacentUndead",
        "bothNeighbors": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_126159",
      "ruleId": 126159,
      "name": "Хрономальная крыса в клетке",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Существо получает +2/+2. Затем характеристики этого существа удваиваются.",
      "textEn": "Give a minion +2/+2, then double its stats.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "buffThenDouble",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126159.png",
      "cardImage": "assets/timewarp/126159.png",
      "goldCardImage": "assets/timewarp/126159.png",
      "goldenImage": "assets/timewarp/126159.png",
      "portraitImage": "assets/timewarp/126159-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127250",
      "ruleId": 127250,
      "name": "Хрономальная лучница",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 4,
      "health": 9,
      "keywords": [],
      "text": "Чародейство: дает существу +12 к атаке.",
      "goldenText": "Spellcraft: Give a minion +24 Attack.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127250.png",
      "cardImage": "assets/timewarp/127250.png",
      "goldCardImage": "assets/timewarp/127250-gold.png",
      "goldenImage": "assets/timewarp/127250-gold.png",
      "portraitImage": "assets/timewarp/127250-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Spellcraft: Give a minion +12 Attack.",
      "goldTextEn": "Spellcraft: Give a minion +24 Attack.",
      "rule": "giveAttack",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "attack": 12,
        "target": "minion",
        "temporary": true
      },
      "goldParams": {
        "attack": 24,
        "target": "minion",
        "temporary": true
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127251",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127425"
    },
    {
      "id": "timewarp_127948",
      "ruleId": 127948,
      "name": "Хрономальная официантка",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Если в конце вашего хода у вас осталось неистраченное золото, увеличивает максимальное количество золота на 1.",
      "goldenText": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127948.png",
      "cardImage": "assets/timewarp/127948.png",
      "goldCardImage": "assets/timewarp/127948-gold.png",
      "goldenImage": "assets/timewarp/127948-gold.png",
      "portraitImage": "assets/timewarp/127948-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 1.",
      "goldTextEn": "If you have any unspent Gold at the end of your turn, increase your maximum Gold by 2.",
      "rule": "increaseMaxGold",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "amount": 1
      },
      "goldParams": {
        "amount": 2
      },
      "condition": {
        "unspentGoldAtLeast": 1
      }
    },
    {
      "id": "timewarp_128177",
      "ruleId": 128177,
      "name": "Хрономальная попечительница",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 5 скелетов 1/1. За каждого скелета, которому не хватило места, ваша нежить в этом матче получает +1 к атаке (где бы она ни находилась).",
      "goldenText": "Deathrattle: Summon ten 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128177.png",
      "cardImage": "assets/timewarp/128177.png",
      "goldCardImage": "assets/timewarp/128177-gold.png",
      "goldenImage": "assets/timewarp/128177-gold.png",
      "portraitImage": "assets/timewarp/128177-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Summon five 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "goldTextEn": "Deathrattle: Summon ten 1/1 Skeletons. Any that don't fit give your Undead +1 Attack this game (wherever they are).",
      "rule": "summonSkeletonsAndOverflowUndeadAttack",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 5,
        "attack": 1,
        "health": 1,
        "overflowAttack": 1,
        "persistentAura": true
      },
      "goldParams": {
        "count": 10,
        "attack": 1,
        "health": 1,
        "overflowAttack": 1,
        "persistentAura": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127830",
      "ruleId": 127830,
      "name": "Хрономальная призывательница",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 9,
      "keywords": [],
      "text": "Чародейство: выберите существо. Все существа в таверне превращаются в существ того же типа, сохраняя свой уровень.",
      "goldenText": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127830.png",
      "cardImage": "assets/timewarp/127830.png",
      "goldCardImage": "assets/timewarp/127830-gold.png",
      "goldenImage": "assets/timewarp/127830-gold.png",
      "portraitImage": "assets/timewarp/127830-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "goldTextEn": "Spellcraft: Choose a minion. Transform all minions in the Tavern into ones of its type, keeping Tiers.",
      "rule": "transformTavernToTargetTypeKeepingTiers",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "target": "minion"
      },
      "goldParams": {
        "target": "minion"
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127851",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127873"
    },
    {
      "id": "timewarp_127706",
      "ruleId": 127706,
      "name": "Хрономальная раковина",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Выберите вашего мурлока. Вы призываете его точную копию.",
      "textEn": "Choose a friendly Murloc. Summon an exact copy of it.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "summonExactCopy",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "friendlyMurloc"
      },
      "condition": {},
      "image": "assets/timewarp/127706.png",
      "cardImage": "assets/timewarp/127706.png",
      "goldCardImage": "assets/timewarp/127706.png",
      "goldenImage": "assets/timewarp/127706.png",
      "portraitImage": "assets/timewarp/127706-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "powerHero": null,
      "castWhenBought": false,
      "targetTribe": "murloc"
    },
    {
      "id": "timewarp_126577",
      "ruleId": 126577,
      "name": "Хрономальная сирена",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Когда вы разыгрываете нагу, ваши наги получают +6/+10 .",
      "goldenText": "After you play a Naga, give all your Naga +12/+20.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126577.png",
      "cardImage": "assets/timewarp/126577.png",
      "goldCardImage": "assets/timewarp/126577-gold.png",
      "goldenImage": "assets/timewarp/126577-gold.png",
      "portraitImage": "assets/timewarp/126577-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you play a Naga, give all your Naga +6/+10.",
      "goldTextEn": "After you play a Naga, give all your Naga +12/+20.",
      "rule": "buffFriendlyNaga",
      "triggers": [
        "playedNaga"
      ],
      "normalParams": {
        "attack": 6,
        "health": 10
      },
      "goldParams": {
        "attack": 12,
        "health": 20
      },
      "condition": {}
    },
    {
      "id": "timewarp_128003",
      "ruleId": 128003,
      "name": "Хрономальная теневая танцовщица",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 6,
      "health": 5,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация В конце вашего хода применяет «Посох изобилия».",
      "goldenText": "Taunt At the end of your turn, cast Staff of Enrichment twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128003.png",
      "cardImage": "assets/timewarp/128003.png",
      "goldCardImage": "assets/timewarp/128003-gold.png",
      "goldenImage": "assets/timewarp/128003-gold.png",
      "portraitImage": "assets/timewarp/128003-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt At the end of your turn, cast Staff of Enrichment.",
      "goldTextEn": "Taunt At the end of your turn, cast Staff of Enrichment twice.",
      "rule": "castStaffOfEnrichment",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127875",
      "ruleId": 127875,
      "name": "Хрономальная терзательница",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 13,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: вы получаете копию предыдущего разыгранного вами заклинания таверны.",
      "goldenText": "Deathrattle: Get 2 copies of the last Tavern spell you cast.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127875.png",
      "cardImage": "assets/timewarp/127875.png",
      "goldCardImage": "assets/timewarp/127875-gold.png",
      "goldenImage": "assets/timewarp/127875-gold.png",
      "portraitImage": "assets/timewarp/127875-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Get a copy of the last Tavern spell you cast.",
      "goldTextEn": "Deathrattle: Get 2 copies of the last Tavern spell you cast.",
      "rule": "getLastCastTavernSpellCopy",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126754",
      "ruleId": 126754,
      "name": "Хрономальная торговка",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 3,
      "health": 8,
      "keywords": [],
      "text": "Когда ваше существо получает бонус к атаке, дает ему +3 к здоровью.",
      "goldenText": "Whenever a friendly minion gains Attack, give it +6 Health.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126754.png",
      "cardImage": "assets/timewarp/126754.png",
      "goldCardImage": "assets/timewarp/126754-gold.png",
      "goldenImage": "assets/timewarp/126754-gold.png",
      "portraitImage": "assets/timewarp/126754-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a friendly minion gains Attack, give it +3 Health.",
      "goldTextEn": "Whenever a friendly minion gains Attack, give it +6 Health.",
      "rule": "giveEventMinionHealth",
      "triggers": [
        "friendlyMinionAttackIncreased"
      ],
      "normalParams": {
        "health": 3
      },
      "goldParams": {
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_129428",
      "ruleId": 129428,
      "name": "Хрономальная химера",
      "tribe": "all",
      "tribes": [
        "all"
      ],
      "tier": 3,
      "attack": 1,
      "health": 8,
      "keywords": [],
      "text": "Когда это существо получает урон, одно ваше существо каждого типа навсегда получает +2/+1 .",
      "goldenText": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently, twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129428.png",
      "cardImage": "assets/timewarp/129428.png",
      "goldCardImage": "assets/timewarp/129428-gold.png",
      "goldenImage": "assets/timewarp/129428-gold.png",
      "portraitImage": "assets/timewarp/129428-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently.",
      "goldTextEn": "Whenever this takes damage, give a friendly minion of each type +2/+1 permanently, twice.",
      "rule": "buffOneFriendlyEachType",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 2,
        "health": 1,
        "permanent": true
      },
      "goldParams": {
        "attack": 2,
        "health": 1,
        "permanent": true,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127567",
      "ruleId": 127567,
      "name": "Хрономальная шиварра",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 4,
      "health": 2,
      "keywords": [],
      "text": "Когда любое другое существо поглощают, это существо получает его характеристики.",
      "goldenText": "Whenever a minion is consumed, this gains double its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127567.png",
      "cardImage": "assets/timewarp/127567.png",
      "goldCardImage": "assets/timewarp/127567-gold.png",
      "goldenImage": "assets/timewarp/127567-gold.png",
      "portraitImage": "assets/timewarp/127567-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever a minion is consumed, this gains its stats.",
      "goldTextEn": "Whenever a minion is consumed, this gains double its stats.",
      "rule": "gainConsumedMinionStats",
      "triggers": [
        "minionConsumed"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126398",
      "ruleId": 126398,
      "name": "Хрономальная эволюция",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы выбираете существо и раскапываете существо 6-го уровня, которое его заменит. Его характеристики становятся равны 30/30.",
      "textEn": "Choose a minion. Discover a Tier 6 minion to transform it into. Set its stats to 30/30.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "transformDiscoveredMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tier": 6,
        "attack": 30,
        "health": 30,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126398.png",
      "cardImage": "assets/timewarp/126398.png",
      "goldCardImage": "assets/timewarp/126398.png",
      "goldenImage": "assets/timewarp/126398.png",
      "portraitImage": "assets/timewarp/126398-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126154",
      "ruleId": 126154,
      "name": "Хрономальная эволюция таверны",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Эволюцию таверны». Эффект повторяется в начале каждого хода.",
      "textEn": "Get an Evolving Tavern. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Evolving Tavern",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/126154.png",
      "cardImage": "assets/timewarp/126154.png",
      "goldCardImage": "assets/timewarp/126154.png",
      "goldenImage": "assets/timewarp/126154.png",
      "portraitImage": "assets/timewarp/126154-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127513",
      "ruleId": 127513,
      "name": "Хрономальное блюдо дня",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Заполняет вашу руку случайными чародейскими заклинаниями.",
      "textEn": "Fill your hand with random Spellcraft spells.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "fillHandRandomSpellcraft",
      "triggers": [
        "spell"
      ],
      "normalParams": {},
      "condition": {},
      "image": "assets/timewarp/127513.png",
      "cardImage": "assets/timewarp/127513.png",
      "goldCardImage": "assets/timewarp/127513.png",
      "goldenImage": "assets/timewarp/127513.png",
      "portraitImage": "assets/timewarp/127513-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127968",
      "ruleId": 127968,
      "name": "Хрономальное кольцо",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Блестящее кольцо». Эффект повторяется в начале каждого хода.",
      "textEn": "Get a Shiny Ring. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Shiny Ring",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127968.png",
      "cardImage": "assets/timewarp/127968.png",
      "goldCardImage": "assets/timewarp/127968.png",
      "goldenImage": "assets/timewarp/127968.png",
      "portraitImage": "assets/timewarp/127968-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127970",
      "ruleId": 127970,
      "name": "Хрономальное лассо",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете «Зачарованное лассо». Эффект повторяется в начале каждого хода.",
      "textEn": "Get an Enchanted Lasso. Repeat at the start of each turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSpell",
      "triggers": [
        "spell",
        "turnStartRecurring"
      ],
      "normalParams": {
        "spellName": "Enchanted Lasso",
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127970.png",
      "cardImage": "assets/timewarp/127970.png",
      "goldCardImage": "assets/timewarp/127970.png",
      "goldenImage": "assets/timewarp/127970.png",
      "portraitImage": "assets/timewarp/127970-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127167",
      "ruleId": 127167,
      "name": "Хрономальное морское стеклышко",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 10,
      "health": 8,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. Боевой раж: удваивает характеристики. Не более 2 раз за бой.",
      "goldenText": "Божественный щит. Боевой раж: утраивает характеристики. Не более 2 раз за бой.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127167.png",
      "cardImage": "assets/timewarp/127167.png",
      "goldCardImage": "assets/timewarp/127167-gold.png",
      "goldenImage": "assets/timewarp/127167-gold.png",
      "portraitImage": "assets/timewarp/127167-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Rally: Double this minion's stats. (2 times per combat.)",
      "goldTextEn": "Divine Shield Rally: Triple this minion's stats. (2 times per combat.)",
      "rule": "doubleSelfStats",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "limitPerCombat": 2,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "limitPerCombat": 2,
        "keywords": [
          "shield"
        ],
        "statsMultiplier": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_127709",
      "ruleId": 127709,
      "name": "Хрономальное откровение",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо за (1) и существо за (2) из малой хрономалии.",
      "textEn": "Discover a 1-Cost and 2-Cost minion from the Minor Timewarp.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverTimewarpMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "stage": "minor",
        "costs": [
          1,
          2
        ],
        "countEach": 1
      },
      "condition": {},
      "image": "assets/timewarp/127709.png",
      "cardImage": "assets/timewarp/127709.png",
      "goldCardImage": "assets/timewarp/127709.png",
      "goldenImage": "assets/timewarp/127709.png",
      "portraitImage": "assets/timewarp/127709-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127965",
      "ruleId": 127965,
      "name": "Хрономальное полное превосходство!",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете приз Новолуния 3-го уровня. Этот эффект повторяется в начале каждого третьего хода.",
      "textEn": "Discover a Tier 3 Darkmoon Prize. Repeat at the start of every three turns.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverDarkmoonPrize",
      "triggers": [
        "spell",
        "everyNTurnStartsRecurring"
      ],
      "normalParams": {
        "tier": 3,
        "interval": 3,
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/127965.png",
      "cardImage": "assets/timewarp/127965.png",
      "goldCardImage": "assets/timewarp/127965.png",
      "goldenImage": "assets/timewarp/127965.png",
      "portraitImage": "assets/timewarp/127965-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_129124",
      "ruleId": 129124,
      "name": "Хрономальное яйцо удачи",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 2,
      "health": 2,
      "keywords": [],
      "text": "Через два хода превратится в одно из трех золотых существ 7-го уровня по вашему выбору.",
      "goldenText": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129124.png",
      "cardImage": "assets/timewarp/129124.png",
      "goldCardImage": "assets/timewarp/129124-gold.png",
      "goldenImage": "assets/timewarp/129124-gold.png",
      "portraitImage": "assets/timewarp/129124-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "goldTextEn": "In two turns, choose from three Golden Tier 7 minions to transform into. (2 turns left!)",
      "rule": "chooseGoldenTier7Transformation",
      "triggers": [
        "turnStartCountdown"
      ],
      "normalParams": {
        "turns": 2,
        "offers": 3
      },
      "goldParams": {
        "turns": 2,
        "offers": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_126165",
      "ruleId": 126165,
      "name": "Хрономальные БАНАНЫ",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Заполняет вашу руку «Бананами в меню». Ваши заклинания таверны дают еще +3/+3 до конца матча.",
      "textEn": "Fill your hand with Tavern Dish Bananas. Your Tavern spells give an extra +3/+3 this game.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "fillHandAndImproveSpells",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "spellName": "Tavern Dish Bananas",
        "spellAttack": 3,
        "spellHealth": 3
      },
      "condition": {},
      "image": "assets/timewarp/126165.png",
      "cardImage": "assets/timewarp/126165.png",
      "goldCardImage": "assets/timewarp/126165.png",
      "goldenImage": "assets/timewarp/126165.png",
      "portraitImage": "assets/timewarp/126165-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127794",
      "ruleId": 127794,
      "name": "Хрономальные девять лягушек",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "После того как вы вербуете существо, вы получаете случайное заклинание таверны того же уровня. Не более 9 раз за матч.",
      "goldenText": "After you buy a minion, get 2 random Tavern spells from the same Tier. (9 left!) Не более 9 раз за матч.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127794.png",
      "cardImage": "assets/timewarp/127794.png",
      "goldCardImage": "assets/timewarp/127794-gold.png",
      "goldenImage": "assets/timewarp/127794-gold.png",
      "portraitImage": "assets/timewarp/127794-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you buy a minion, get a random Tavern spell from the same Tier. (9 left!)",
      "goldTextEn": "After you buy a minion, get 2 random Tavern spells from the same Tier. (9 left!)",
      "rule": "getRandomTavernSpellSameTier",
      "triggers": [
        "boughtMinion"
      ],
      "normalParams": {
        "limitGame": 9
      },
      "goldParams": {
        "limitGame": 9,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127498",
      "ruleId": 127498,
      "name": "Хрономальный «мрррглр»",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: дает соседним мурлокам характеристики всех существ в вашей руке.",
      "goldenText": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127498.png",
      "cardImage": "assets/timewarp/127498.png",
      "goldCardImage": "assets/timewarp/127498-gold.png",
      "goldenImage": "assets/timewarp/127498-gold.png",
      "portraitImage": "assets/timewarp/127498-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand.",
      "goldTextEn": "Start of Combat: Give adjacent Murlocs the stats of all the minions in your hand twice.",
      "rule": "giveAdjacentMurlocsHandMinionStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126584",
      "ruleId": 126584,
      "name": "Хрономальный Ануб'арак",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "Когда вы разыгрываете нежить, ваша нежить получает еще +3 к атаке до конца матча.",
      "goldenText": "After you play an Undead, your Undead have an extra +6 Attack this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126584.png",
      "cardImage": "assets/timewarp/126584.png",
      "goldCardImage": "assets/timewarp/126584-gold.png",
      "goldenImage": "assets/timewarp/126584-gold.png",
      "portraitImage": "assets/timewarp/126584-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play an Undead, your Undead have an extra +3 Attack this game.",
      "goldTextEn": "After you play an Undead, your Undead have an extra +6 Attack this game.",
      "rule": "undeadAttackAura",
      "triggers": [
        "playedUndead"
      ],
      "normalParams": {
        "attack": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127771",
      "ruleId": 127771,
      "name": "Хрономальный Архимонд",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "После того как ваш герой получает урон, этот урон отменяется, а стоимость следующего заклинания таверны уменьшается на (1).",
      "goldenText": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (2).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127771.png",
      "cardImage": "assets/timewarp/127771.png",
      "goldCardImage": "assets/timewarp/127771-gold.png",
      "goldenImage": "assets/timewarp/127771-gold.png",
      "portraitImage": "assets/timewarp/127771-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (1).",
      "goldTextEn": "After your hero takes damage, rewind it and reduce the Cost of your next Tavern spell by (2).",
      "rule": "rewindHeroDamageAndSpellDiscount",
      "triggers": [
        "heroDamaged"
      ],
      "normalParams": {
        "spellDiscount": 1
      },
      "goldParams": {
        "spellDiscount": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127725",
      "ruleId": 127725,
      "name": "Хрономальный Валестраз",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Боевой раж: вы получаете случайного дракона.",
      "goldenText": "Rally: Get 2 random Dragons.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127725.png",
      "cardImage": "assets/timewarp/127725.png",
      "goldCardImage": "assets/timewarp/127725-gold.png",
      "goldenImage": "assets/timewarp/127725-gold.png",
      "portraitImage": "assets/timewarp/127725-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Rally: Get a random Dragon.",
      "goldTextEn": "Rally: Get 2 random Dragons.",
      "rule": "getRandomDragon",
      "triggers": [
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_128917",
      "ruleId": 128917,
      "name": "Хрономальный Зерус",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Один раз за ход вы можете превратить это существо в одно из двух малых хрономальных существ. Характеристики этого существа при этом сохраняются.",
      "goldenText": "Once per turn, choose from 2 Golden Minor Timewarped minions to transform into. Keep this minion's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128917.png",
      "cardImage": "assets/timewarp/128917.png",
      "goldCardImage": "assets/timewarp/128917-gold.png",
      "goldenImage": "assets/timewarp/128917-gold.png",
      "portraitImage": "assets/timewarp/128917-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Once per turn, choose from 2 Minor Timewarped minions to transform into. Keep this minion's stats.",
      "goldTextEn": "Once per turn, choose from 2 Golden Minor Timewarped minions to transform into. Keep this minion's stats.",
      "rule": "chooseMinorTimewarpTransformation",
      "triggers": [
        "oncePerTurn"
      ],
      "normalParams": {
        "offers": 2,
        "keepStats": true
      },
      "goldParams": {
        "offers": 2,
        "keepStats": true,
        "goldenChoices": true
      },
      "condition": {},
      "activationCost": 0
    },
    {
      "id": "timewarp_127780",
      "ruleId": 127780,
      "name": "Хрономальный Кил'джеден",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "После каждого обновления в таверне появляются еще два демона с +7/+7 . (Улучшается каждый ход!)",
      "goldenText": "The Tavern offers two extra Demons with +14/+14 whenever it is Refreshed. (Upgrades each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127780.png",
      "cardImage": "assets/timewarp/127780.png",
      "goldCardImage": "assets/timewarp/127780-gold.png",
      "goldenImage": "assets/timewarp/127780-gold.png",
      "portraitImage": "assets/timewarp/127780-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "The Tavern offers two extra Demons with +7/+7 whenever it is Refreshed. (Upgrades each turn!)",
      "goldTextEn": "The Tavern offers two extra Demons with +14/+14 whenever it is Refreshed. (Upgrades each turn!)",
      "rule": "offerExtraBuffedDemons",
      "triggers": [
        "refresh",
        "turnStart"
      ],
      "normalParams": {
        "count": 2,
        "attack": 7,
        "health": 7
      },
      "goldParams": {
        "count": 2,
        "attack": 14,
        "health": 14
      },
      "condition": {}
    },
    {
      "id": "timewarp_127723",
      "ruleId": 127723,
      "name": "Хрономальный Кил'рек",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 4,
      "health": 7,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете случайного демона.",
      "goldenText": "Taunt Deathrattle: Get 2 random Demons.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127723.png",
      "cardImage": "assets/timewarp/127723.png",
      "goldCardImage": "assets/timewarp/127723-gold.png",
      "goldenImage": "assets/timewarp/127723-gold.png",
      "portraitImage": "assets/timewarp/127723-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a random Demon.",
      "goldTextEn": "Taunt Deathrattle: Get 2 random Demons.",
      "rule": "getRandomDemon",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127790",
      "ruleId": 127790,
      "name": "Хрономальный Лэй",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 3,
      "health": 5,
      "keywords": [],
      "text": "В начале хода вы получаете компаньона, связанного с силой героя.",
      "goldenText": "At the start of your turn, get 2 copies of the Buddy of your Hero Power.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127790.png",
      "cardImage": "assets/timewarp/127790.png",
      "goldCardImage": "assets/timewarp/127790-gold.png",
      "goldenImage": "assets/timewarp/127790-gold.png",
      "portraitImage": "assets/timewarp/127790-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the start of your turn, get the Buddy of your Hero Power.",
      "goldTextEn": "At the start of your turn, get 2 copies of the Buddy of your Hero Power.",
      "rule": "getBuddyOfHeroPower",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {
        "heroMustHaveBuddy": true,
        "excludedPowers": [
          "skycapn-kragg"
        ]
      }
    },
    {
      "id": "timewarp_129128",
      "ruleId": 129128,
      "name": "Хрономальный Митракс",
      "tribe": "all",
      "tribes": [
        "all"
      ],
      "tier": 5,
      "attack": 8,
      "health": 9,
      "keywords": [],
      "text": "Начало боя: получает характеристики трех ваших существ разных типов (кроме хрономального Митракса).",
      "goldenText": "Start of Combat: Gain twice the stats of 3 friendly minions of different types. (except Timewarped Mythrax).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129128.png",
      "cardImage": "assets/timewarp/129128.png",
      "goldCardImage": "assets/timewarp/129128-gold.png",
      "goldenImage": "assets/timewarp/129128-gold.png",
      "portraitImage": "assets/timewarp/129128-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of 3 friendly minions of different types (except Timewarped Mythrax).",
      "goldTextEn": "Start of Combat: Gain twice the stats of 3 friendly minions of different types. (except Timewarped Mythrax).",
      "rule": "gainStatsDifferentTypedMinions",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "count": 3,
        "excluded": "Timewarped Mythrax",
        "race": "all"
      },
      "goldParams": {
        "count": 3,
        "excluded": "Timewarped Mythrax",
        "race": "all",
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127799",
      "ruleId": 127799,
      "name": "Хрономальный Мрачноглаз",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 12,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода вызывает срабатывание всех ваших «Боевых кличей».",
      "goldenText": "At the end of your turn, trigger all friendly Battlecries twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127799.png",
      "cardImage": "assets/timewarp/127799.png",
      "goldCardImage": "assets/timewarp/127799-gold.png",
      "goldenImage": "assets/timewarp/127799-gold.png",
      "portraitImage": "assets/timewarp/127799-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, trigger all friendly Battlecries.",
      "goldTextEn": "At the end of your turn, trigger all friendly Battlecries twice.",
      "rule": "triggerAllFriendlyBattlecries",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127181",
      "ruleId": 127181,
      "name": "Хрономальный Муркулес",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 10,
      "health": 5,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. Когда это существо убивает другое существо, крайнее левое существо в вашей руке получает +4/+4 .",
      "goldenText": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +8/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127181.png",
      "cardImage": "assets/timewarp/127181.png",
      "goldCardImage": "assets/timewarp/127181-gold.png",
      "goldenImage": "assets/timewarp/127181-gold.png",
      "portraitImage": "assets/timewarp/127181-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +4/+4.",
      "goldTextEn": "Divine Shield Whenever this kills a minion, give the left-most minion in your hand +8/+8.",
      "rule": "buffLeftmostHandMinion",
      "triggers": [
        "selfKillsMinion"
      ],
      "normalParams": {
        "attack": 4,
        "health": 4,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "attack": 8,
        "health": 8,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127180",
      "ruleId": 127180,
      "name": "Хрономальный Мурчаль",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В конце вашего хода получает +2/+2 . (Улучшается за каждый ваш «Боевой клич», сработавший в этом матче!)",
      "goldenText": "At the end of your turn, gain +4/+4. (Improved by each Battlecry you've triggered this game!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127180.png",
      "cardImage": "assets/timewarp/127180.png",
      "goldCardImage": "assets/timewarp/127180-gold.png",
      "goldenImage": "assets/timewarp/127180-gold.png",
      "portraitImage": "assets/timewarp/127180-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, gain +2/+2. (Improved by each Battlecry you've triggered this game!)",
      "goldTextEn": "At the end of your turn, gain +4/+4. (Improved by each Battlecry you've triggered this game!)",
      "rule": "buffSelfByBattlecriesThisGame",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_126514",
      "ruleId": 126514,
      "name": "Хрономальный Номи",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 10,
      "health": 10,
      "keywords": [],
      "text": "После того как вы разыгрываете элементаля, существа в таверне получают +4/+3 до конца матча.",
      "goldenText": "After you play an Elemental, give minions in the Tavern +8/+6 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126514.png",
      "cardImage": "assets/timewarp/126514.png",
      "goldCardImage": "assets/timewarp/126514-gold.png",
      "goldenImage": "assets/timewarp/126514-gold.png",
      "portraitImage": "assets/timewarp/126514-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play an Elemental, give minions in the Tavern +4/+3 this game.",
      "goldTextEn": "After you play an Elemental, give minions in the Tavern +8/+6 this game.",
      "rule": "improveTavernMinions",
      "triggers": [
        "playedElemental"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 8,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127182",
      "ruleId": 127182,
      "name": "Хрономальный Пэгл",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 8,
      "health": 6,
      "keywords": [],
      "text": "Один раз за бой, когда это существо атакует и убивает другое существо, вы получаете награду за триплет.",
      "goldenText": "Once per combat, when this attacks and kills a minion, get 2 Triple Rewards.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127182.png",
      "cardImage": "assets/timewarp/127182.png",
      "goldCardImage": "assets/timewarp/127182-gold.png",
      "goldenImage": "assets/timewarp/127182-gold.png",
      "portraitImage": "assets/timewarp/127182-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Once per combat, when this attacks and kills a minion, get a Triple Reward.",
      "goldTextEn": "Once per combat, when this attacks and kills a minion, get 2 Triple Rewards.",
      "rule": "getTripleReward",
      "triggers": [
        "selfAttacksAndKills"
      ],
      "normalParams": {
        "limitPerCombat": 1
      },
      "goldParams": {
        "limitPerCombat": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127246",
      "ruleId": 127246,
      "name": "Хрономальный Рагнарос",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: наносит урон, равный своей атаке, существу противника с самым высоким здоровьем.",
      "goldenText": "Start of Combat: Deal double this minion's Attack to the highest-Health enemy minion.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127246.png",
      "cardImage": "assets/timewarp/127246.png",
      "goldCardImage": "assets/timewarp/127246-gold.png",
      "goldenImage": "assets/timewarp/127246-gold.png",
      "portraitImage": "assets/timewarp/127246-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Deal this minion's Attack to the highest-Health enemy minion.",
      "goldTextEn": "Start of Combat: Deal double this minion's Attack to the highest-Health enemy minion.",
      "rule": "damageHighestHealthEnemy",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "damage": "selfAttack"
      },
      "goldParams": {
        "damage": "selfAttack",
        "damageMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127769",
      "ruleId": 127769,
      "name": "Хрономальный Тамузо",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "После того как вы призываете существо во время боя, его характеристики удваиваются.",
      "goldenText": "After you summon a minion in combat, triple its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127769.png",
      "cardImage": "assets/timewarp/127769.png",
      "goldCardImage": "assets/timewarp/127769-gold.png",
      "goldenImage": "assets/timewarp/127769-gold.png",
      "portraitImage": "assets/timewarp/127769-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you summon a minion in combat, double its stats.",
      "goldTextEn": "After you summon a minion in combat, triple its stats.",
      "rule": "doubleEventMinionStats",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 3
      },
      "condition": {
        "phase": "combat"
      }
    },
    {
      "id": "timewarp_128175",
      "ruleId": 128175,
      "name": "Хрономальный Топчущий Ужас",
      "tribe": "undead",
      "tribes": [
        "undead",
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 12,
      "keywords": [],
      "text": "После того как вы призываете существо, ваши существа навсегда получают +4 к атаке.",
      "goldenText": "After you summon a minion, give your minions +8 Attack permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128175.png",
      "cardImage": "assets/timewarp/128175.png",
      "goldCardImage": "assets/timewarp/128175-gold.png",
      "goldenImage": "assets/timewarp/128175-gold.png",
      "portraitImage": "assets/timewarp/128175-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you summon a minion, give your minions +4 Attack permanently.",
      "goldTextEn": "After you summon a minion, give your minions +8 Attack permanently.",
      "rule": "buffFriendlyBoard",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {
        "attack": 4,
        "health": 0,
        "permanent": true
      },
      "goldParams": {
        "attack": 8,
        "health": 0,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127735",
      "ruleId": 127735,
      "name": "Хрономальный Тухлопуз",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 7,
      "health": 3,
      "keywords": [],
      "text": "Предсмертный хрип: призывает и добавляет в руку создание из двух случайных доступных нежитей с предсмертным хрипом. (Локальное правило.)",
      "goldenText": "Предсмертный хрип: дважды призывает и добавляет в руку такое создание. (Локальное правило.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127735.png",
      "cardImage": "assets/timewarp/127735.png",
      "goldCardImage": "assets/timewarp/127735-gold.png",
      "goldenImage": "assets/timewarp/127735-gold.png",
      "portraitImage": "assets/timewarp/127735-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Summon and get a random Undead Creation.",
      "goldTextEn": "Deathrattle: Summon and get 2 random Undead Creations.",
      "rule": "summonAndGetRandomUndeadCreation",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {},
      "adapted": true
    },
    {
      "id": "timewarp_126351",
      "ruleId": 126351,
      "name": "Хрономальный Чистый Плавник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 7,
      "health": 7,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: случайное существо в вашей руке получает +7/+7 . Призывает его до конца боя.",
      "goldenText": "Taunt. Deathrattle: Give a random minion in your hand +14/+14 and summon it for this combat only.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126351.png",
      "cardImage": "assets/timewarp/126351.png",
      "goldCardImage": "assets/timewarp/126351-gold.png",
      "goldenImage": "assets/timewarp/126351-gold.png",
      "portraitImage": "assets/timewarp/126351-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt. Deathrattle: Give a random minion in your hand +7/+7 and summon it for this combat only.",
      "goldTextEn": "Taunt. Deathrattle: Give a random minion in your hand +14/+14 and summon it for this combat only.",
      "rule": "buffAndSummonRandomHandMinion",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 7,
        "health": 7,
        "combatOnly": true,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "attack": 14,
        "health": 14,
        "combatOnly": true,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126558",
      "ruleId": 126558,
      "name": "Хрономальный архидемон",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 7,
      "health": 13,
      "keywords": [],
      "text": "После того как вы покупаете карту, ваши демоны получают +4/+4 .",
      "goldenText": "After you buy a card, give your Demons +8/+8.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126558.png",
      "cardImage": "assets/timewarp/126558.png",
      "goldCardImage": "assets/timewarp/126558-gold.png",
      "goldenImage": "assets/timewarp/126558-gold.png",
      "portraitImage": "assets/timewarp/126558-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you buy a card, give your Demons +4/+4.",
      "goldTextEn": "After you buy a card, give your Demons +8/+8.",
      "rule": "buffFriendlyDemons",
      "triggers": [
        "boughtCard"
      ],
      "normalParams": {
        "attack": 4,
        "health": 4
      },
      "goldParams": {
        "attack": 8,
        "health": 8
      },
      "condition": {}
    },
    {
      "id": "timewarp_127446",
      "ruleId": 127446,
      "name": "Хрономальный бальзамировщик",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 10,
      "health": 10,
      "keywords": [],
      "text": "Даёт «Перерождение» первым 1 существам, призванным вами за ход.",
      "goldenText": "Даёт «Перерождение» первым 2 существам, призванным вами за ход.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127446.png",
      "cardImage": "assets/timewarp/127446.png",
      "goldCardImage": "assets/timewarp/127446-gold.png",
      "goldenImage": "assets/timewarp/127446-gold.png",
      "portraitImage": "assets/timewarp/127446-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "One minion you summon each turn gains Reborn. (1 left!)",
      "goldTextEn": "Two minions you summon each turn gain Reborn. (2 left!)",
      "rule": "grantReborn",
      "triggers": [
        "summonedFriendlyMinion"
      ],
      "normalParams": {
        "limitPerTurn": 1
      },
      "goldParams": {
        "limitPerTurn": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127868",
      "ruleId": 127868,
      "name": "Хрономальный бандит",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 7,
      "health": 13,
      "keywords": [],
      "text": "В начале вашего хода вы сбрасываете заклинание, чтобы применить 4 кровавых самоцветов ко всем вашим существам.",
      "goldenText": "At the start of your turn, discard a spell for this to play 8 Blood Gems on all your minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127868.png",
      "cardImage": "assets/timewarp/127868.png",
      "goldCardImage": "assets/timewarp/127868-gold.png",
      "goldenImage": "assets/timewarp/127868-gold.png",
      "portraitImage": "assets/timewarp/127868-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, discard a spell for this to play 4 Blood Gems on all your minions.",
      "goldTextEn": "At the start of your turn, discard a spell for this to play 8 Blood Gems on all your minions.",
      "rule": "discardSpellAndGemBoard",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "gems": 4
      },
      "goldParams": {
        "gems": 8
      },
      "condition": {
        "mustDiscardSpell": true
      }
    },
    {
      "id": "timewarp_127128",
      "ruleId": 127128,
      "name": "Хрономальный басожабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 7,
      "health": 4,
      "keywords": [],
      "text": "Предсмертный хрип: призывает существо с самым высоким здоровьем из вашей руки и дает ему «Божественный щит» до конца боя.",
      "goldenText": "Deathrattle: Summon the 2 highest-Health minions from your hand and give them Divine Shield for this combat only.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127128.png",
      "cardImage": "assets/timewarp/127128.png",
      "goldCardImage": "assets/timewarp/127128-gold.png",
      "goldenImage": "assets/timewarp/127128-gold.png",
      "portraitImage": "assets/timewarp/127128-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon the highest-Health minion from your hand and give it Divine Shield for this combat only.",
      "goldTextEn": "Deathrattle: Summon the 2 highest-Health minions from your hand and give them Divine Shield for this combat only.",
      "rule": "summonHighestHealthHandMinion",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "shield": true,
        "combatOnly": true
      },
      "goldParams": {
        "shield": true,
        "combatOnly": true,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126974",
      "ruleId": 126974,
      "name": "Хрономальный бдыщер",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 7,
      "health": 14,
      "keywords": [
        "windfury"
      ],
      "text": "Неистовство ветра. Боевой раж: навсегда применяет по 2 кровавых самоцветов к другим вашим существам.",
      "goldenText": "Windfury Rally: This plays 4 permanent Blood Gems on all your other minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/126974.png",
      "cardImage": "assets/timewarp/126974.png",
      "goldCardImage": "assets/timewarp/126974-gold.png",
      "goldenImage": "assets/timewarp/126974-gold.png",
      "portraitImage": "assets/timewarp/126974-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Windfury Rally: This plays 2 permanent Blood Gems on all your other minions.",
      "goldTextEn": "Windfury Rally: This plays 4 permanent Blood Gems on all your other minions.",
      "rule": "gemOtherFriendlyMinions",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "gems": 2,
        "permanent": true,
        "keywords": [
          "windfury"
        ]
      },
      "goldParams": {
        "gems": 4,
        "permanent": true,
        "keywords": [
          "windfury"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126560",
      "ruleId": 126560,
      "name": "Хрономальный бес-лазутчик",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 13,
      "health": 7,
      "keywords": [],
      "text": "После того как вы тратите 8 золота, существа в таверне получают +3/+3 до конца матча.",
      "goldenText": "After you spend 8 Gold, give minions in the Tavern +6/+6 this game. (8 Gold left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126560.png",
      "cardImage": "assets/timewarp/126560.png",
      "goldCardImage": "assets/timewarp/126560-gold.png",
      "goldenImage": "assets/timewarp/126560-gold.png",
      "portraitImage": "assets/timewarp/126560-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you spend 8 Gold, give minions in the Tavern +3/+3 this game. (8 Gold left!)",
      "goldTextEn": "After you spend 8 Gold, give minions in the Tavern +6/+6 this game. (8 Gold left!)",
      "rule": "improveTavernMinions",
      "triggers": [
        "goldSpent"
      ],
      "normalParams": {
        "threshold": 8,
        "attack": 3,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "threshold": 8,
        "attack": 6,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127773",
      "ruleId": 127773,
      "name": "Хрономальный бессмертный",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Начало боя: получает характеристики находящихся по обе стороны существ.",
      "goldenText": "Start of Combat: Gain double the stats of adjacent minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127773.png",
      "cardImage": "assets/timewarp/127773.png",
      "goldCardImage": "assets/timewarp/127773-gold.png",
      "goldenImage": "assets/timewarp/127773-gold.png",
      "portraitImage": "assets/timewarp/127773-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of adjacent minions.",
      "goldTextEn": "Start of Combat: Gain double the stats of adjacent minions.",
      "rule": "gainAdjacentMinionsStats",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126565",
      "ruleId": 126565,
      "name": "Хрономальный бликозмей",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 8,
      "health": 12,
      "keywords": [],
      "text": "Месть (2): вы получаете «Азеритовое усиление».",
      "goldenText": "Avenge (2): Get 2 Azerite Empowerments.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126565.png",
      "cardImage": "assets/timewarp/126565.png",
      "goldCardImage": "assets/timewarp/126565-gold.png",
      "goldenImage": "assets/timewarp/126565-gold.png",
      "portraitImage": "assets/timewarp/126565-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (2): Get an Azerite Empowerment.",
      "goldTextEn": "Avenge (2): Get 2 Azerite Empowerments.",
      "rule": "getAzeriteEmpowerment",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 2
      },
      "goldParams": {
        "threshold": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127324",
      "ruleId": 127324,
      "name": "Хрономальный бобовый стебель",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете карту за (1) из ключевой хрономалии. Она блокируется в вашей руке на 1 ход.",
      "textEn": "Discover a 1-Cost card from the Major Timewarp. Lock it in your hand for 1 turn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverTimewarpCard",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "stage": "major",
        "cost": 1,
        "count": 1,
        "lockTurns": 1
      },
      "condition": {},
      "image": "assets/timewarp/127324.png",
      "cardImage": "assets/timewarp/127324.png",
      "goldCardImage": "assets/timewarp/127324.png",
      "goldenImage": "assets/timewarp/127324.png",
      "portraitImage": "assets/timewarp/127324-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127443",
      "ruleId": 127443,
      "name": "Хрономальный боевой вурдалак",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 9,
      "health": 3,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: активирует «Предсмертный хрип» соседнего существа (кроме хрономального боевого вурдалака).",
      "goldenText": "Taunt. Deathrattle: Trigger adjacent minions' Deathrattles (except Timewarped Warghoul).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127443.png",
      "cardImage": "assets/timewarp/127443.png",
      "goldCardImage": "assets/timewarp/127443-gold.png",
      "goldenImage": "assets/timewarp/127443-gold.png",
      "portraitImage": "assets/timewarp/127443-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt. Deathrattle: Trigger an adjacent minion's Deathrattle (except Timewarped Warghoul).",
      "goldTextEn": "Taunt. Deathrattle: Trigger adjacent minions' Deathrattles (except Timewarped Warghoul).",
      "rule": "triggerAdjacentDeathrattle",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "exclude": "Timewarped Warghoul",
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "exclude": "Timewarped Warghoul",
        "keywords": [
          "taunt"
        ],
        "target": "adjacentDeathrattleMinions",
        "bothNeighbors": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129109",
      "ruleId": 129109,
      "name": "Хрономальный боекостюм",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [
        "magnetic"
      ],
      "text": "Магнетизм. После того как вы примагничиваете это существо, удваивает характеристики цели.",
      "goldenText": "Magnetic After you Magnetize this, triple the target's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129109.png",
      "cardImage": "assets/timewarp/129109.png",
      "goldCardImage": "assets/timewarp/129109-gold.png",
      "goldenImage": "assets/timewarp/129109-gold.png",
      "portraitImage": "assets/timewarp/129109-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Magnetic After you Magnetize this, double the target's stats.",
      "goldTextEn": "Magnetic After you Magnetize this, triple the target's stats.",
      "rule": "doubleTargetStats",
      "triggers": [
        "magnetizedSelf"
      ],
      "normalParams": {
        "keywords": [
          "magnetic"
        ]
      },
      "goldParams": {
        "keywords": [
          "magnetic"
        ],
        "statsMultiplier": 3
      },
      "condition": {}
    },
    {
      "id": "timewarp_127767",
      "ruleId": 127767,
      "name": "Хрономальный ботани",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 8,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода вы кладете в руку случайное существо из таверны вашего уровня.",
      "goldenText": "At the end of your turn, get two random minions of your Tier.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127767.png",
      "cardImage": "assets/timewarp/127767.png",
      "goldCardImage": "assets/timewarp/127767-gold.png",
      "goldenImage": "assets/timewarp/127767-gold.png",
      "portraitImage": "assets/timewarp/127767-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, get a random minion of your Tier.",
      "goldTextEn": "At the end of your turn, get two random minions of your Tier.",
      "rule": "getRandomMinion",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "tier": "yourTavernTier"
      },
      "goldParams": {
        "tier": "yourTavernTier",
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126343",
      "ruleId": 126343,
      "name": "Хрономальный бродячий кот",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "В конце вашего хода призывает домашнюю кошку с характеристиками этого существа.",
      "goldenText": "At the end of your turn, summon 2 Tabbycats with this minion's stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126343.png",
      "cardImage": "assets/timewarp/126343.png",
      "goldCardImage": "assets/timewarp/126343-gold.png",
      "goldenImage": "assets/timewarp/126343-gold.png",
      "portraitImage": "assets/timewarp/126343-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, summon a Tabbycat with this minion's stats.",
      "goldTextEn": "At the end of your turn, summon 2 Tabbycats with this minion's stats.",
      "rule": "summonStatsToken",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "token": "Tabbycat",
        "stats": "self"
      },
      "goldParams": {
        "token": "Tabbycat",
        "stats": "self",
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127097",
      "ruleId": 127097,
      "name": "Хрономальный вепрь",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 1,
      "health": 1,
      "keywords": [],
      "text": "За каждого третьего вашего погибшего хрономального вепря вы получаете случайного золотого зверя.",
      "goldenText": "Whenever every third friendly Timewarped Boar dies, get 2 random Golden Beasts. (0 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127097.png",
      "cardImage": "assets/timewarp/127097.png",
      "goldCardImage": "assets/timewarp/127097-gold.png",
      "goldenImage": "assets/timewarp/127097-gold.png",
      "portraitImage": "assets/timewarp/127097-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever every third friendly Timewarped Boar dies, get a random Golden Beast. (0 left!)",
      "goldTextEn": "Whenever every third friendly Timewarped Boar dies, get 2 random Golden Beasts. (0 left!)",
      "rule": "getGoldenBeast",
      "triggers": [
        "friendlyTimewarpedBoarDeath"
      ],
      "normalParams": {
        "threshold": 3,
        "count": 1,
        "persistentCounter": true
      },
      "goldParams": {
        "threshold": 3,
        "count": 2,
        "persistentCounter": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129105",
      "ruleId": 129105,
      "name": "Хрономальный вихрень",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 9,
      "health": 9,
      "keywords": [],
      "text": "Ваши элементали дают еще +3/+3 до конца матча.",
      "goldenText": "Your Elementals give an extra +6/+6 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129105.png",
      "cardImage": "assets/timewarp/129105.png",
      "goldCardImage": "assets/timewarp/129105-gold.png",
      "goldenImage": "assets/timewarp/129105-gold.png",
      "portraitImage": "assets/timewarp/129105-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Your Elementals give an extra +3/+3 this game.",
      "goldTextEn": "Your Elementals give an extra +6/+6 this game.",
      "rule": "improveElementalsStatEffects",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 6,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127778",
      "ruleId": 127778,
      "name": "Хрономальный вихретрон",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 7,
      "health": 5,
      "keywords": [],
      "text": "Начало боя: копирует два крайних левых «Предсмертных хрипа» (кроме других вихретронов).",
      "goldenText": "Start of Combat: Copy your two left-most Deathrattles twice (except other Whirl-O-Trons).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127778.png",
      "cardImage": "assets/timewarp/127778.png",
      "goldCardImage": "assets/timewarp/127778-gold.png",
      "goldenImage": "assets/timewarp/127778-gold.png",
      "portraitImage": "assets/timewarp/127778-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Copy your two left-most Deathrattles (except other Whirl-O-Trons).",
      "goldTextEn": "Start of Combat: Copy your two left-most Deathrattles twice (except other Whirl-O-Trons).",
      "rule": "copyTwoLeftmostDeathrattles",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "count": 2,
        "exclude": "other Whirl-O-Trons"
      },
      "goldParams": {
        "count": 2,
        "exclude": "other Whirl-O-Trons",
        "copiesEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127096",
      "ruleId": 127096,
      "name": "Хрономальный волынщик",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 2,
      "health": 8,
      "keywords": [],
      "text": "Получив урон, навсегда улучшает атаку ваших самоцветов на 1. Не более 3 раз за бой.",
      "goldenText": "Получив урон, навсегда улучшает атаку ваших самоцветов на 2. Не более 3 раз за бой.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127096.png",
      "cardImage": "assets/timewarp/127096.png",
      "goldCardImage": "assets/timewarp/127096-gold.png",
      "goldenImage": "assets/timewarp/127096-gold.png",
      "portraitImage": "assets/timewarp/127096-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever this takes damage, your Blood Gems give an extra +1 Attack this game. (3 times per combat.)",
      "goldTextEn": "Whenever this takes damage, your Blood Gems give an extra +2 Attack this game. (3 times per combat.)",
      "rule": "improveBloodGems",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 1,
        "health": 0,
        "limitPerCombat": 3,
        "persistent": true
      },
      "goldParams": {
        "attack": 2,
        "health": 0,
        "limitPerCombat": 3,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_128015",
      "ruleId": 128015,
      "name": "Хрономальный вор",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо из вашей армии из предыдущего матча! Его характеристики становятся равны 20/20.",
      "textEn": "Discover a minion from your warband last game! Set its stats to 20/20.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverPreviousGameMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 20,
        "health": 20,
        "count": 1
      },
      "condition": {
        "priorWarbandAtLeast": 6
      },
      "image": "assets/timewarp/128015.png",
      "cardImage": "assets/timewarp/128015.png",
      "goldCardImage": "assets/timewarp/128015.png",
      "goldenImage": "assets/timewarp/128015.png",
      "portraitImage": "assets/timewarp/128015-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126404",
      "ruleId": 126404,
      "name": "Хрономальный выбор шеф-повара",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Выберите существо. Вы получаете по одному случайному существу 4-го, 5-го и 6-го уровня того же типа.",
      "textEn": "Choose a minion. Get a random minion of the same type from Tiers 4, 5, and 6.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getSameTypeMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tiers": [
          4,
          5,
          6
        ],
        "countEach": 1,
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/126404.png",
      "cardImage": "assets/timewarp/126404.png",
      "goldCardImage": "assets/timewarp/126404.png",
      "goldenImage": "assets/timewarp/126404.png",
      "portraitImage": "assets/timewarp/126404-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127133",
      "ruleId": 127133,
      "name": "Хрономальный выставочный дракон",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: ваши существа получают +5/+5 . Улучшается в конце вашего хода.",
      "goldenText": "Start of Combat: Give your minions +10/+10. At the end of your turn, improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127133.png",
      "cardImage": "assets/timewarp/127133.png",
      "goldCardImage": "assets/timewarp/127133-gold.png",
      "goldenImage": "assets/timewarp/127133-gold.png",
      "portraitImage": "assets/timewarp/127133-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Give your minions +5/+5. At the end of your turn, improve this.",
      "goldTextEn": "Start of Combat: Give your minions +10/+10. At the end of your turn, improve this.",
      "rule": "buffFriendlyBoardAndImproveEndTurn",
      "triggers": [
        "combatStart",
        "turnEnd"
      ],
      "normalParams": {
        "attack": 5,
        "health": 5
      },
      "goldParams": {
        "attack": 10,
        "health": 10
      },
      "condition": {}
    },
    {
      "id": "timewarp_127430",
      "ruleId": 127430,
      "name": "Хрономальный геомант",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 2,
      "health": 9,
      "keywords": [],
      "text": "Месть (5): вы получаете кровавый самоцвет. До конца матча ваши кровавые самоцветы дают еще +1/+1.",
      "goldenText": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +2/+2 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127430.png",
      "cardImage": "assets/timewarp/127430.png",
      "goldCardImage": "assets/timewarp/127430-gold.png",
      "goldenImage": "assets/timewarp/127430-gold.png",
      "portraitImage": "assets/timewarp/127430-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +1/+1 this game.",
      "goldTextEn": "Avenge (5): Get a Blood Gem. Your Blood Gems give an extra +2/+2 this game.",
      "rule": "getAndImproveBloodGems",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 5,
        "count": 1,
        "attack": 1,
        "health": 1,
        "persistent": true
      },
      "goldParams": {
        "threshold": 5,
        "count": 1,
        "attack": 2,
        "health": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_129578",
      "ruleId": 129578,
      "name": "Хрономальный гнездовой роевик",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Боевой клич, предсмертный хрип и боевой раж: ваши жуки получают +2/+2 до конца матча. Призывает жука 2/2.",
      "goldenText": "Battlecry, Deathrattle, and Rally: Your Beetles have +4/+4 this game. Summon two 2/2 Beetles.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/129578.png",
      "cardImage": "assets/timewarp/129578.png",
      "goldCardImage": "assets/timewarp/129578-gold.png",
      "goldenImage": "assets/timewarp/129578-gold.png",
      "portraitImage": "assets/timewarp/129578-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Battlecry, Deathrattle, and Rally: Your Beetles have +2/+2 this game. Summon a 2/2 Beetle.",
      "goldTextEn": "Battlecry, Deathrattle, and Rally: Your Beetles have +4/+4 this game. Summon two 2/2 Beetles.",
      "rule": "improveAndSummonBeetle",
      "triggers": [
        "battlecry",
        "deathrattle",
        "rally"
      ],
      "normalParams": {
        "auraAttack": 2,
        "auraHealth": 2,
        "tokenAttack": 2,
        "tokenHealth": 2
      },
      "goldParams": {
        "auraAttack": 4,
        "auraHealth": 4,
        "tokenAttack": 2,
        "tokenHealth": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127431",
      "ruleId": 127431,
      "name": "Хрономальный джазист",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 3,
      "attack": 5,
      "health": 3,
      "keywords": [],
      "text": "Предсмертный хрип: до конца матча ваши кровавые самоцветы дают еще +2 к здоровью.",
      "goldenText": "Deathrattle: Your Blood Gems give an extra +4 Health this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127431.png",
      "cardImage": "assets/timewarp/127431.png",
      "goldCardImage": "assets/timewarp/127431-gold.png",
      "goldenImage": "assets/timewarp/127431-gold.png",
      "portraitImage": "assets/timewarp/127431-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Your Blood Gems give an extra +2 Health this game.",
      "goldTextEn": "Deathrattle: Your Blood Gems give an extra +4 Health this game.",
      "rule": "improveBloodGems",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 0,
        "health": 2,
        "persistent": true
      },
      "goldParams": {
        "attack": 0,
        "health": 4,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127539",
      "ruleId": 127539,
      "name": "Хрономальный дирижер",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [],
      "text": "После того как ваш герой получает урон, этот урон отменяется, а ваши демоны получают +1 к здоровью.",
      "goldenText": "After your hero takes damage, rewind it and give your Demons +2 Health.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127539.png",
      "cardImage": "assets/timewarp/127539.png",
      "goldCardImage": "assets/timewarp/127539-gold.png",
      "goldenImage": "assets/timewarp/127539-gold.png",
      "portraitImage": "assets/timewarp/127539-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After your hero takes damage, rewind it and give your Demons +1 Health.",
      "goldTextEn": "After your hero takes damage, rewind it and give your Demons +2 Health.",
      "rule": "rewindHeroDamageAndBuffDemons",
      "triggers": [
        "heroDamaged"
      ],
      "normalParams": {
        "health": 1
      },
      "goldParams": {
        "health": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126511",
      "ruleId": 126511,
      "name": "Хрономальный дракончик",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 3,
      "health": 3,
      "keywords": [],
      "text": "Начало боя: это существо и существа по обе стороны получают характеристики, равные вашему уровню.",
      "goldenText": "Start of Combat: Give this minion and its neighbors stats equal to twice your Tier.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126511.png",
      "cardImage": "assets/timewarp/126511.png",
      "goldCardImage": "assets/timewarp/126511-gold.png",
      "goldenImage": "assets/timewarp/126511-gold.png",
      "portraitImage": "assets/timewarp/126511-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Give this minion and its neighbors stats equal to your Tier.",
      "goldTextEn": "Start of Combat: Give this minion and its neighbors stats equal to twice your Tier.",
      "rule": "buffSelfAndNeighbors",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {
        "stats": "yourTavernTier"
      },
      "goldParams": {
        "stats": "yourTavernTier",
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127126",
      "ruleId": 127126,
      "name": "Хрономальный завролиск",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 4,
      "health": 4,
      "keywords": [],
      "text": "После того как вы вызываете срабатывание «Предсмертного хрипа», навсегда получает +3/+2 .",
      "goldenText": "After you trigger a Deathrattle, gain +6/+4 permanently.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127126.png",
      "cardImage": "assets/timewarp/127126.png",
      "goldCardImage": "assets/timewarp/127126-gold.png",
      "goldenImage": "assets/timewarp/127126-gold.png",
      "portraitImage": "assets/timewarp/127126-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you trigger a Deathrattle, gain +3/+2 permanently.",
      "goldTextEn": "After you trigger a Deathrattle, gain +6/+4 permanently.",
      "rule": "buffSelf",
      "triggers": [
        "friendlyDeathrattleTriggered"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2,
        "permanent": true
      },
      "goldParams": {
        "attack": 6,
        "health": 4,
        "permanent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_130290",
      "ruleId": 130290,
      "name": "Хрономальный звездожабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Пока эта карта у вас в руке, получает +3/+2 , после того как другой ваш мурлок получает прибавку к характеристикам.",
      "goldenText": "While this is in your hand, after a different friendly Murloc gains stats, gain +6/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/130290.png",
      "cardImage": "assets/timewarp/130290.png",
      "goldCardImage": "assets/timewarp/130290-gold.png",
      "goldenImage": "assets/timewarp/130290-gold.png",
      "portraitImage": "assets/timewarp/130290-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "While this is in your hand, after a different friendly Murloc gains stats, gain +3/+2.",
      "goldTextEn": "While this is in your hand, after a different friendly Murloc gains stats, gain +6/+4.",
      "rule": "buffSelfInHand",
      "triggers": [
        "differentFriendlyMurlocBuffed"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 6,
        "health": 4
      },
      "condition": {
        "location": "hand"
      }
    },
    {
      "id": "timewarp_127710",
      "ruleId": 127710,
      "name": "Хрономальный исполин",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 9,
      "health": 11,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация. После того как вы покупаете элементаля, получает его характеристики.",
      "goldenText": "Taunt After you buy an Elemental, gain double its stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127710.png",
      "cardImage": "assets/timewarp/127710.png",
      "goldCardImage": "assets/timewarp/127710-gold.png",
      "goldenImage": "assets/timewarp/127710-gold.png",
      "portraitImage": "assets/timewarp/127710-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt After you buy an Elemental, gain its stats.",
      "goldTextEn": "Taunt After you buy an Elemental, gain double its stats.",
      "rule": "gainEventMinionStats",
      "triggers": [
        "boughtElemental"
      ],
      "normalParams": {
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt"
        ],
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127562",
      "ruleId": 127562,
      "name": "Хрономальный иссушитель",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 10,
      "health": 6,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете «Сюрприз Злобной Чешуи».",
      "goldenText": "Taunt Deathrattle: Get 2 Spitescale Specials.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127562.png",
      "cardImage": "assets/timewarp/127562.png",
      "goldCardImage": "assets/timewarp/127562-gold.png",
      "goldenImage": "assets/timewarp/127562-gold.png",
      "portraitImage": "assets/timewarp/127562-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a Spitescale Special.",
      "goldTextEn": "Taunt Deathrattle: Get 2 Spitescale Specials.",
      "rule": "getSpitescaleSpecial",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "taunt"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127976",
      "ruleId": 127976,
      "name": "Хрономальный каллиграф",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 12,
      "health": 14,
      "keywords": [],
      "text": "Боевой клич, предсмертный хрип и боевой раж: вы получаете случайное заклинание таверны.",
      "goldenText": "Battlecry, Deathrattle, and Rally: Get 2 random Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/127976.png",
      "cardImage": "assets/timewarp/127976.png",
      "goldCardImage": "assets/timewarp/127976-gold.png",
      "goldenImage": "assets/timewarp/127976-gold.png",
      "portraitImage": "assets/timewarp/127976-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry, Deathrattle, and Rally: Get a random Tavern spell.",
      "goldTextEn": "Battlecry, Deathrattle, and Rally: Get 2 random Tavern spells.",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "battlecry",
        "deathrattle",
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129098",
      "ruleId": 129098,
      "name": "Хрономальный каменный дракон",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: получает характеристики всех существ, которых вы продали на этом ходу.",
      "goldenText": "Start of Combat: Gain double the stats of all the minions you sold this turn. (0/0)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129098.png",
      "cardImage": "assets/timewarp/129098.png",
      "goldCardImage": "assets/timewarp/129098-gold.png",
      "goldenImage": "assets/timewarp/129098-gold.png",
      "portraitImage": "assets/timewarp/129098-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Gain the stats of all the minions you sold this turn. (0/0)",
      "goldTextEn": "Start of Combat: Gain double the stats of all the minions you sold this turn. (0/0)",
      "rule": "gainSoldMinionsStatsThisTurn",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127423",
      "ruleId": 127423,
      "name": "Хрономальный клонирователь",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Выберите ваше существо. Вы призываете его точную копию.",
      "textEn": "Choose a friendly minion. Summon an exact copy of it.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "summonExactCopy",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "friendlyMinion"
      },
      "condition": {},
      "image": "assets/timewarp/127423.png",
      "cardImage": "assets/timewarp/127423.png",
      "goldCardImage": "assets/timewarp/127423.png",
      "goldenImage": "assets/timewarp/127423.png",
      "portraitImage": "assets/timewarp/127423-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "board",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_129114",
      "ruleId": 129114,
      "name": "Хрономальный коллекционер",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Также наносит урон существам рядом с целью. Боевой раж: если у вас под контролем есть 4 золотых существа, получает «Божественный щит».",
      "goldenText": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/129114.png",
      "cardImage": "assets/timewarp/129114.png",
      "goldCardImage": "assets/timewarp/129114-gold.png",
      "goldenImage": "assets/timewarp/129114-gold.png",
      "portraitImage": "assets/timewarp/129114-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "goldTextEn": "Also damages adjacent minions. Rally: If you control 4 Golden minions, gain Divine Shield.",
      "rule": "gainShield",
      "triggers": [
        "rally"
      ],
      "normalParams": {
        "cleave": true
      },
      "goldParams": {
        "cleave": true
      },
      "condition": {
        "friendlyGoldenCountAtLeast": 4
      }
    },
    {
      "id": "timewarp_127247",
      "ruleId": 127247,
      "name": "Хрономальный командир",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 3,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "Чародейство: дает существу +2/+2 за каждую вашу нагу.",
      "goldenText": "Spellcraft: Give a minion +4/+4 for each friendly Naga.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127247.png",
      "cardImage": "assets/timewarp/127247.png",
      "goldCardImage": "assets/timewarp/127247-gold.png",
      "goldenImage": "assets/timewarp/127247-gold.png",
      "portraitImage": "assets/timewarp/127247-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Spellcraft: Give a minion +2/+2 for each friendly Naga.",
      "goldTextEn": "Spellcraft: Give a minion +4/+4 for each friendly Naga.",
      "rule": "buffByFriendlyNagaCount",
      "triggers": [
        "spellcraft"
      ],
      "normalParams": {
        "attackPer": 2,
        "healthPer": 2,
        "temporary": true,
        "target": "minion"
      },
      "goldParams": {
        "attackPer": 4,
        "healthPer": 4,
        "temporary": true,
        "target": "minion"
      },
      "condition": {},
      "spellcraftId": "season_spellcraft_127248",
      "spellcraft": true,
      "goldSpellcraftId": "season_spellcraft_127424"
    },
    {
      "id": "timewarp_127517",
      "ruleId": 127517,
      "name": "Хрономальный коптер",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Месть (3): вы получаете случайный механизм.",
      "goldenText": "Divine Shield Avenge (3): Get 2 random Mechs.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127517.png",
      "cardImage": "assets/timewarp/127517.png",
      "goldCardImage": "assets/timewarp/127517-gold.png",
      "goldenImage": "assets/timewarp/127517-gold.png",
      "portraitImage": "assets/timewarp/127517-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Divine Shield Avenge (3): Get a random Mech.",
      "goldTextEn": "Divine Shield Avenge (3): Get 2 random Mechs.",
      "rule": "getRandomMech",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 3,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "threshold": 3,
        "keywords": [
          "shield"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127776",
      "ruleId": 127776,
      "name": "Хрономальный корабль",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Месть (4): вы получаете случайное существо-протосса.",
      "goldenText": "Avenge (4): Get 2 random Protoss minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127776.png",
      "cardImage": "assets/timewarp/127776.png",
      "goldCardImage": "assets/timewarp/127776-gold.png",
      "goldenImage": "assets/timewarp/127776-gold.png",
      "portraitImage": "assets/timewarp/127776-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (4): Get a random Protoss minion.",
      "goldTextEn": "Avenge (4): Get 2 random Protoss minions.",
      "rule": "getRandomProtoss",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4
      },
      "goldParams": {
        "threshold": 4,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127556",
      "ruleId": 127556,
      "name": "Хрономальный корабль Нелли",
      "tribe": "beast",
      "tribes": [
        "beast",
        "pirate"
      ],
      "tier": 3,
      "attack": 2,
      "health": 6,
      "keywords": [],
      "text": "В начале каждого хода вы раскапываете пирата в команду корабля. Предсмертный хрип: призывает этого пирата и дает его копию.",
      "goldenText": "At the start of each turn, Discover 2 Pirates to crew the ship. Deathrattle: Summon and get those Pirates.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127556.png",
      "cardImage": "assets/timewarp/127556.png",
      "goldCardImage": "assets/timewarp/127556-gold.png",
      "goldenImage": "assets/timewarp/127556-gold.png",
      "portraitImage": "assets/timewarp/127556-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of each turn, Discover a Pirate to crew the ship. Deathrattle: Summon and get that Pirate.",
      "goldTextEn": "At the start of each turn, Discover 2 Pirates to crew the ship. Deathrattle: Summon and get those Pirates.",
      "rule": "discoverPirateThenSummonAndGetCrew",
      "triggers": [
        "turnStart",
        "deathrattle"
      ],
      "normalParams": {},
      "goldParams": {
        "discoverCount": 2,
        "crewSlots": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126548",
      "ruleId": 126548,
      "name": "Хрономальный король джунглей",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 8,
      "health": 12,
      "keywords": [
        "stealth"
      ],
      "text": "Маскировка. После того как вы призываете зверя, он получает +4/+3 . Улучшается, когда вы применяете заклинание.",
      "goldenText": "Stealth After you summon a Beast, give it +8/+6. Improves after you cast a spell.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126548.png",
      "cardImage": "assets/timewarp/126548.png",
      "goldCardImage": "assets/timewarp/126548-gold.png",
      "goldenImage": "assets/timewarp/126548-gold.png",
      "portraitImage": "assets/timewarp/126548-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Stealth After you summon a Beast, give it +4/+3. Improves after you cast a spell.",
      "goldTextEn": "Stealth After you summon a Beast, give it +8/+6. Improves after you cast a spell.",
      "rule": "buffSummonedBeastAndImproveOnSpell",
      "triggers": [
        "summonedBeast",
        "castSpell"
      ],
      "normalParams": {
        "attack": 4,
        "health": 3,
        "keywords": [
          "stealth"
        ]
      },
      "goldParams": {
        "attack": 8,
        "health": 6,
        "keywords": [
          "stealth"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127515",
      "ruleId": 127515,
      "name": "Хрономальный красный дракончик",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "Начало боя: наносит 3 ед. урона двум случайным существам противника. (Улучшается после того, как вы разыгрываете дракона!)",
      "goldenText": "Start of Combat: Deal 2 damage to four random enemy minions. (Improves after you play a Dragon!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127515.png",
      "cardImage": "assets/timewarp/127515.png",
      "goldCardImage": "assets/timewarp/127515-gold.png",
      "goldenImage": "assets/timewarp/127515-gold.png",
      "portraitImage": "assets/timewarp/127515-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Start of Combat: Deal 3 damage to two random enemy minions. (Improves after you play a Dragon!)",
      "goldTextEn": "Start of Combat: Deal 2 damage to four random enemy minions. (Improves after you play a Dragon!)",
      "rule": "damageRandomEnemiesAndImproveOnDragon",
      "triggers": [
        "combatStart",
        "playedDragon"
      ],
      "normalParams": {
        "damage": 3,
        "count": 2
      },
      "goldParams": {
        "damage": 2,
        "count": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_126583",
      "ruleId": 126583,
      "name": "Хрономальный кровоплет",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 12,
      "health": 8,
      "keywords": [],
      "text": "В начале хода вы получаете 5 кровавых самоцветов. Они также считаются заклинаниями таверны.",
      "goldenText": "At the start of your turn, get 10 Blood Gems. They also count as Tavern spells.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126583.png",
      "cardImage": "assets/timewarp/126583.png",
      "goldCardImage": "assets/timewarp/126583-gold.png",
      "goldenImage": "assets/timewarp/126583-gold.png",
      "portraitImage": "assets/timewarp/126583-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, get 5 Blood Gems. They also count as Tavern spells.",
      "goldTextEn": "At the start of your turn, get 10 Blood Gems. They also count as Tavern spells.",
      "rule": "getTavernBloodGems",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "count": 5,
        "countAsTavernSpell": true
      },
      "goldParams": {
        "count": 10,
        "countAsTavernSpell": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_128211",
      "ruleId": 128211,
      "name": "Хрономальный крылобег",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 8,
      "health": 4,
      "keywords": [],
      "text": "Начало боя: вызывает срабатывание всех ваших «Предсмертных хрипов».",
      "goldenText": "Start of Combat: Trigger all friendly Deathrattles twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128211.png",
      "cardImage": "assets/timewarp/128211.png",
      "goldCardImage": "assets/timewarp/128211-gold.png",
      "goldenImage": "assets/timewarp/128211-gold.png",
      "portraitImage": "assets/timewarp/128211-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Trigger all friendly Deathrattles.",
      "goldTextEn": "Start of Combat: Trigger all friendly Deathrattles twice.",
      "rule": "triggerAllFriendlyDeathrattles",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129103",
      "ruleId": 129103,
      "name": "Хрономальный лавовый скрытень",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 8,
      "health": 9,
      "keywords": [],
      "text": "Когда вы применяете чародейство из руки, применяет его к себе 1 раз. Не более 2 раз за ход.",
      "goldenText": "Когда вы применяете чародейство из руки, применяет его к себе 1 раз. Не более 2 раз за ход.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129103.png",
      "cardImage": "assets/timewarp/129103.png",
      "goldCardImage": "assets/timewarp/129103-gold.png",
      "goldenImage": "assets/timewarp/129103-gold.png",
      "portraitImage": "assets/timewarp/129103-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast a Spellcraft spell from hand on a minion, also cast a permanent copy on this. (Twice per turn.)",
      "goldTextEn": "After you cast a Spellcraft spell from hand on a minion, also cast 2 permanent copies on this. (Twice per turn.)",
      "rule": "copyPermanentSpellcraftOnSelf",
      "triggers": [
        "castSpellcraftFromHandOnMinion"
      ],
      "normalParams": {
        "limitPerTurn": 2
      },
      "goldParams": {
        "limitPerTurn": 2,
        "copiesEach": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129083",
      "ruleId": 129083,
      "name": "Хрономальный мерзкий бес",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 5,
      "attack": 12,
      "health": 12,
      "keywords": [],
      "text": "Предсмертный хрип: призывает 2 бесов с максимальными характеристиками этого существа.",
      "goldenText": "Deathrattle: Summon 4 Imps with this minion's maximum stats.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129083.png",
      "cardImage": "assets/timewarp/129083.png",
      "goldCardImage": "assets/timewarp/129083-gold.png",
      "goldenImage": "assets/timewarp/129083-gold.png",
      "portraitImage": "assets/timewarp/129083-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Summon 2 Imps with this minion's maximum stats.",
      "goldTextEn": "Deathrattle: Summon 4 Imps with this minion's maximum stats.",
      "rule": "summonImpStatsTokens",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 2,
        "stats": "selfMaximumStats"
      },
      "goldParams": {
        "count": 4,
        "stats": "selfMaximumStats"
      },
      "condition": {}
    },
    {
      "id": "timewarp_127801",
      "ruleId": 127801,
      "name": "Хрономальный мистик",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "После того как вы продаете 3 мурлоков, ваши заклинания таверны начинают давать еще +2/+1 до конца матча.",
      "goldenText": "After you sell 3 Murlocs, your Tavern spells give an extra +4/+2 this game. (3 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127801.png",
      "cardImage": "assets/timewarp/127801.png",
      "goldCardImage": "assets/timewarp/127801-gold.png",
      "goldenImage": "assets/timewarp/127801-gold.png",
      "portraitImage": "assets/timewarp/127801-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you sell 3 Murlocs, your Tavern spells give an extra +2/+1 this game. (3 left!)",
      "goldTextEn": "After you sell 3 Murlocs, your Tavern spells give an extra +4/+2 this game. (3 left!)",
      "rule": "improveTavernSpells",
      "triggers": [
        "soldMurloc"
      ],
      "normalParams": {
        "threshold": 3,
        "attack": 2,
        "health": 1,
        "persistent": true
      },
      "goldParams": {
        "threshold": 3,
        "attack": 4,
        "health": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127733",
      "ruleId": 127733,
      "name": "Хрономальный моряк",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 5,
      "health": 4,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит После обновления в таверне всегда появляется дополнительный пират.",
      "goldenText": "Divine Shield The Tavern offers 2 extra Pirates whenever it is Refreshed.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127733.png",
      "cardImage": "assets/timewarp/127733.png",
      "goldCardImage": "assets/timewarp/127733-gold.png",
      "goldenImage": "assets/timewarp/127733-gold.png",
      "portraitImage": "assets/timewarp/127733-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield The Tavern offers an extra Pirate whenever it is Refreshed.",
      "goldTextEn": "Divine Shield The Tavern offers 2 extra Pirates whenever it is Refreshed.",
      "rule": "offerExtraPirate",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126235",
      "ruleId": 126235,
      "name": "Хрономальный музыкант",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 3,
      "attack": 4,
      "health": 2,
      "keywords": [],
      "text": "Боевой клич и предсмертный хрип: вы получаете 1 золота на следующем ходу.",
      "goldenText": "Battlecry and Deathrattle: Gain 2 Gold next turn.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": true,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126235.png",
      "cardImage": "assets/timewarp/126235.png",
      "goldCardImage": "assets/timewarp/126235-gold.png",
      "goldenImage": "assets/timewarp/126235-gold.png",
      "portraitImage": "assets/timewarp/126235-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Battlecry and Deathrattle: Gain 1 Gold next turn.",
      "goldTextEn": "Battlecry and Deathrattle: Gain 2 Gold next turn.",
      "rule": "gainGoldNextTurn",
      "triggers": [
        "battlecry",
        "deathrattle"
      ],
      "normalParams": {
        "gold": 1
      },
      "goldParams": {
        "gold": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126578",
      "ruleId": 126578,
      "name": "Хрономальный налетчик",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 14,
      "health": 6,
      "keywords": [],
      "text": "Когда вы разыгрываете карту 4-го уровня или выше, ваши пираты получают +3/+2 .",
      "goldenText": "After you play a card from Tier 4 or above, give your Pirates +3/+2 twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126578.png",
      "cardImage": "assets/timewarp/126578.png",
      "goldCardImage": "assets/timewarp/126578-gold.png",
      "goldenImage": "assets/timewarp/126578-gold.png",
      "portraitImage": "assets/timewarp/126578-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play a card from Tier 4 or above, give your Pirates +3/+2.",
      "goldTextEn": "After you play a card from Tier 4 or above, give your Pirates +3/+2 twice.",
      "rule": "buffFriendlyPirates",
      "triggers": [
        "playedCardTierAtLeast4"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 3,
        "health": 2,
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126397",
      "ruleId": 126397,
      "name": "Хрономальный нефтяной фонтан",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Увеличивает максимальное количество золота на 4. Вы получаете 4 золотых.",
      "textEn": "Increase your maximum Gold by 4. Gain 4 Gold.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "increaseMaxGoldAndGainGold",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "maxGold": 4,
        "gold": 4
      },
      "condition": {},
      "image": "assets/timewarp/126397.png",
      "cardImage": "assets/timewarp/126397.png",
      "goldCardImage": "assets/timewarp/126397.png",
      "goldenImage": "assets/timewarp/126397.png",
      "portraitImage": "assets/timewarp/126397-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127967",
      "ruleId": 127967,
      "name": "Хрономальный новобранец",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы получаете по одному случайному существу 1-го, 2-го и 3-го уровня.",
      "textEn": "Get a random minion each from Tiers 1, 2, and 3.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "getRandomMinions",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "tiers": [
          1,
          2,
          3
        ],
        "countEach": 1
      },
      "condition": {},
      "image": "assets/timewarp/127967.png",
      "cardImage": "assets/timewarp/127967.png",
      "goldCardImage": "assets/timewarp/127967.png",
      "goldenImage": "assets/timewarp/127967.png",
      "portraitImage": "assets/timewarp/127967-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126524",
      "ruleId": 126524,
      "name": "Хрономальный озеленитель",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 9,
      "keywords": [],
      "text": "Боевой раж: активирует крайний правый «Боевой клич» и «Предсмертный хрип».",
      "goldenText": "Rally: Trigger your right-most Battlecry and Deathrattle twice.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": true,
      "icon": "⧖",
      "image": "assets/timewarp/126524.png",
      "cardImage": "assets/timewarp/126524.png",
      "goldCardImage": "assets/timewarp/126524-gold.png",
      "goldenImage": "assets/timewarp/126524-gold.png",
      "portraitImage": "assets/timewarp/126524-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Rally: Trigger your right-most Battlecry and Deathrattle.",
      "goldTextEn": "Rally: Trigger your right-most Battlecry and Deathrattle twice.",
      "rule": "triggerRightmostBattlecryAndDeathrattle",
      "triggers": [
        "rally"
      ],
      "normalParams": {},
      "goldParams": {
        "repeats": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127865",
      "ruleId": 127865,
      "name": "Хрономальный озолотитель",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Выберите существо. Оно становится золотым.",
      "textEn": "Choose a minion. Make it Golden.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "makeGolden",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "target": "minion"
      },
      "condition": {},
      "image": "assets/timewarp/127865.png",
      "cardImage": "assets/timewarp/127865.png",
      "goldCardImage": "assets/timewarp/127865.png",
      "goldenImage": "assets/timewarp/127865.png",
      "portraitImage": "assets/timewarp/127865-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": "friendly",
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127760",
      "ruleId": 127760,
      "name": "Хрономальный первооткрыватель",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 4,
      "health": 13,
      "keywords": [],
      "text": "После того как вы обновляете таверну 3 раз, вы получаете случайное чародейское заклинание.",
      "goldenText": "After you Refresh 3 times, get two random Spellcraft spells. (3 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127760.png",
      "cardImage": "assets/timewarp/127760.png",
      "goldCardImage": "assets/timewarp/127760-gold.png",
      "goldenImage": "assets/timewarp/127760-gold.png",
      "portraitImage": "assets/timewarp/127760-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you Refresh 3 times, get a random Spellcraft spell. (3 left!)",
      "goldTextEn": "After you Refresh 3 times, get two random Spellcraft spells. (3 left!)",
      "rule": "getRandomSpellcraft",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "threshold": 3
      },
      "goldParams": {
        "threshold": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127739",
      "ruleId": 127739,
      "name": "Хрономальный переводчик",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 5,
      "attack": 6,
      "health": 8,
      "keywords": [],
      "text": "Когда вы разыгрываете или примагничиваете механизм, ваши механизмы получают +3/+3 .",
      "goldenText": "Whenever you play or Magnetize a Mech, give your Mechs +6/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127739.png",
      "cardImage": "assets/timewarp/127739.png",
      "goldCardImage": "assets/timewarp/127739-gold.png",
      "goldenImage": "assets/timewarp/127739-gold.png",
      "portraitImage": "assets/timewarp/127739-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Whenever you play or Magnetize a Mech, give your Mechs +3/+3.",
      "goldTextEn": "Whenever you play or Magnetize a Mech, give your Mechs +6/+6.",
      "rule": "buffFriendlyMechs",
      "triggers": [
        "playedMech",
        "magnetizedMech"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_127765",
      "ruleId": 127765,
      "name": "Хрономальный подручный",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Когда вы убиваете второе существо в каждом бою, вы кладете в руку его простую копию.",
      "goldenText": "After you kill a second minion each combat, get 2 plain copies of it.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127765.png",
      "cardImage": "assets/timewarp/127765.png",
      "goldCardImage": "assets/timewarp/127765-gold.png",
      "goldenImage": "assets/timewarp/127765-gold.png",
      "portraitImage": "assets/timewarp/127765-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you kill a second minion each combat, get a plain copy of it.",
      "goldTextEn": "After you kill a second minion each combat, get 2 plain copies of it.",
      "rule": "getPlainCopyEventVictim",
      "triggers": [
        "secondEnemyMinionKilled"
      ],
      "normalParams": {
        "limitPerCombat": 1
      },
      "goldParams": {
        "limitPerCombat": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127721",
      "ruleId": 127721,
      "name": "Хрономальный пожиратель",
      "tribe": "demon",
      "tribes": [
        "demon"
      ],
      "tier": 3,
      "attack": 5,
      "health": 5,
      "keywords": [],
      "text": "В начале вашего хода поглощает демона справа, получает его характеристики и дает 3 золота.",
      "goldenText": "At the start of your turn, consume the Demon to the right to gain twice its stats and 6 Gold.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127721.png",
      "cardImage": "assets/timewarp/127721.png",
      "goldCardImage": "assets/timewarp/127721-gold.png",
      "goldenImage": "assets/timewarp/127721-gold.png",
      "portraitImage": "assets/timewarp/127721-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, consume the Demon to the right to gain its stats and 3 Gold.",
      "goldTextEn": "At the start of your turn, consume the Demon to the right to gain twice its stats and 6 Gold.",
      "rule": "consumeDemonRightAndGainGold",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "gainStats": true,
        "gold": 3
      },
      "goldParams": {
        "gainStats": true,
        "gold": 6,
        "statsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127761",
      "ruleId": 127761,
      "name": "Хрономальный послушник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 4,
      "health": 6,
      "keywords": [],
      "text": "В начале хода вы крутите колесо Йогг-Сарона.",
      "goldenText": "At the start of your turn, spin the Wheel of Yogg-Saron and double its effect.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127761.png",
      "cardImage": "assets/timewarp/127761.png",
      "goldCardImage": "assets/timewarp/127761-gold.png",
      "goldenImage": "assets/timewarp/127761-gold.png",
      "portraitImage": "assets/timewarp/127761-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the start of your turn, spin the Wheel of Yogg-Saron.",
      "goldTextEn": "At the start of your turn, spin the Wheel of Yogg-Saron and double its effect.",
      "rule": "spinYoggWheel",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {},
      "goldParams": {
        "effectMultiplier": 2,
        "spinCount": 1
      },
      "condition": {}
    },
    {
      "id": "timewarp_127441",
      "ruleId": 127441,
      "name": "Хрономальный поэт",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 6,
      "health": 7,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит Ваши драконы сохраняют бонусные свойства и прибавки к характеристикам, полученные в бою.",
      "goldenText": "Divine Shield All your Dragons keep Bonus Keywords and double stats gained in combat.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127441.png",
      "cardImage": "assets/timewarp/127441.png",
      "goldCardImage": "assets/timewarp/127441-gold.png",
      "goldenImage": "assets/timewarp/127441-gold.png",
      "portraitImage": "assets/timewarp/127441-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield All your Dragons keep Bonus Keywords and stats gained in combat.",
      "goldTextEn": "Divine Shield All your Dragons keep Bonus Keywords and double stats gained in combat.",
      "rule": "dragonsKeepCombatStatsAndKeywords",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ],
        "combatStatsMultiplier": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126756",
      "ruleId": 126756,
      "name": "Хрономальный пресноменталь",
      "tribe": "elemental",
      "tribes": [
        "elemental",
        "pirate"
      ],
      "tier": 3,
      "attack": 5,
      "health": 7,
      "keywords": [],
      "text": "Добавляет в таверну еще 1 заклинаний таверны. Ваши заклинания таверны дают еще +1/+1.",
      "goldenText": "The Tavern always offers 2 extra Tavern spells. Your Tavern spells give an extra +2/+2.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126756.png",
      "cardImage": "assets/timewarp/126756.png",
      "goldCardImage": "assets/timewarp/126756-gold.png",
      "goldenImage": "assets/timewarp/126756-gold.png",
      "portraitImage": "assets/timewarp/126756-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "The Tavern always offers 1 extra Tavern spell. Your Tavern spells give an extra +1/+1.",
      "goldTextEn": "The Tavern always offers 2 extra Tavern spells. Your Tavern spells give an extra +2/+2.",
      "rule": "extraTavernSpellAndSpellBuff",
      "triggers": [
        "aura"
      ],
      "normalParams": {
        "extraSpellSlots": 1,
        "spellAttack": 1,
        "spellHealth": 1
      },
      "goldParams": {
        "extraSpellSlots": 2,
        "spellAttack": 2,
        "spellHealth": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126522",
      "ruleId": 126522,
      "name": "Хрономальный призер",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [
        "stealth"
      ],
      "text": "Маскировка. В начале вашего хода, если это существо выжило в прошлом бою, вы получаете награду за триплет.",
      "goldenText": "Stealth At the start of your turn, if this minion survived last combat, get 2 Triple Rewards.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126522.png",
      "cardImage": "assets/timewarp/126522.png",
      "goldCardImage": "assets/timewarp/126522-gold.png",
      "goldenImage": "assets/timewarp/126522-gold.png",
      "portraitImage": "assets/timewarp/126522-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Stealth At the start of your turn, if this minion survived last combat, get a Triple Reward.",
      "goldTextEn": "Stealth At the start of your turn, if this minion survived last combat, get 2 Triple Rewards.",
      "rule": "getTripleReward",
      "triggers": [
        "turnStart"
      ],
      "normalParams": {
        "keywords": [
          "stealth"
        ]
      },
      "goldParams": {
        "keywords": [
          "stealth"
        ],
        "count": 2
      },
      "condition": {
        "survivedLastCombat": true
      }
    },
    {
      "id": "timewarp_126757",
      "ruleId": 126757,
      "name": "Хрономальный продажементаль",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "В конце вашего хода вы получаете продажементаля.",
      "goldenText": "At the end of your turn, get 2 Sellementals.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126757.png",
      "cardImage": "assets/timewarp/126757.png",
      "goldCardImage": "assets/timewarp/126757-gold.png",
      "goldenImage": "assets/timewarp/126757-gold.png",
      "portraitImage": "assets/timewarp/126757-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the end of your turn, get a Sellemental.",
      "goldTextEn": "At the end of your turn, get 2 Sellementals.",
      "rule": "getSellemental",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127962",
      "ruleId": 127962,
      "name": "Хрономальный путешественник",
      "tribe": "neutral",
      "tribes": [],
      "tier": 3,
      "attack": 4,
      "health": 8,
      "keywords": [],
      "text": "Месть (4): вы получаете случайную карту за (1) из малой хрономалии.",
      "goldenText": "Avenge (4): Get two random 1-Cost cards from the Minor Timewarp.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127962.png",
      "cardImage": "assets/timewarp/127962.png",
      "goldCardImage": "assets/timewarp/127962-gold.png",
      "goldenImage": "assets/timewarp/127962-gold.png",
      "portraitImage": "assets/timewarp/127962-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Avenge (4): Get a random 1-Cost card from the Minor Timewarp.",
      "goldTextEn": "Avenge (4): Get two random 1-Cost cards from the Minor Timewarp.",
      "rule": "getRandomMinorTimewarpCard",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "cost": 1
      },
      "goldParams": {
        "threshold": 4,
        "cost": 1,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127510",
      "ruleId": 127510,
      "name": "Хрономальный разведчик",
      "tribe": "neutral",
      "tribes": [],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Когда вы продаете это существо, вы получаете 1 случайных существ 7-го уровня. (Улучшается каждый ход!)",
      "goldenText": "When you sell this, get 2 random minions from Tier 7. (Improves each turn!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127510.png",
      "cardImage": "assets/timewarp/127510.png",
      "goldCardImage": "assets/timewarp/127510-gold.png",
      "goldenImage": "assets/timewarp/127510-gold.png",
      "portraitImage": "assets/timewarp/127510-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "When you sell this, get 1 random minion from Tier 7. (Improves each turn!)",
      "goldTextEn": "When you sell this, get 2 random minions from Tier 7. (Improves each turn!)",
      "rule": "getRandomTier7OnSaleAndImprove",
      "triggers": [
        "soldSelf",
        "turnStart"
      ],
      "normalParams": {
        "count": 1,
        "tier": 7
      },
      "goldParams": {
        "count": 2,
        "tier": 7
      },
      "condition": {}
    },
    {
      "id": "timewarp_126239",
      "ruleId": 126239,
      "name": "Хрономальный раздражатор",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [
        "shield",
        "reborn",
        "taunt"
      ],
      "text": "Провокация Божественный щит Перерождение",
      "goldenText": "Taunt Divine Shield Reborn",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126239.png",
      "cardImage": "assets/timewarp/126239.png",
      "goldCardImage": "assets/timewarp/126239-gold.png",
      "goldenImage": "assets/timewarp/126239-gold.png",
      "portraitImage": "assets/timewarp/126239-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Taunt Divine Shield Reborn",
      "goldTextEn": "Taunt Divine Shield Reborn",
      "rule": "keywords",
      "triggers": [
        "intrinsic"
      ],
      "normalParams": {
        "keywords": [
          "taunt",
          "shield",
          "reborn"
        ]
      },
      "goldParams": {
        "keywords": [
          "taunt",
          "shield",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126285",
      "ruleId": 126285,
      "name": "Хрономальный раскаленный валун",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 7,
      "keywords": [],
      "text": "Когда вы разыгрываете элементаля, получает +1/+1 , а этот эффект улучшается.",
      "goldenText": "After you play an Elemental, gain +2/+2 and improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126285.png",
      "cardImage": "assets/timewarp/126285.png",
      "goldCardImage": "assets/timewarp/126285-gold.png",
      "goldenImage": "assets/timewarp/126285-gold.png",
      "portraitImage": "assets/timewarp/126285-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you play an Elemental, gain +1/+1 and improve this.",
      "goldTextEn": "After you play an Elemental, gain +2/+2 and improve this.",
      "rule": "buffSelfAndImprove",
      "triggers": [
        "playedElemental"
      ],
      "normalParams": {
        "attack": 1,
        "health": 1
      },
      "goldParams": {
        "attack": 2,
        "health": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126580",
      "ruleId": 126580,
      "name": "Хрономальный расхититель",
      "tribe": "pirate",
      "tribes": [
        "pirate"
      ],
      "tier": 5,
      "attack": 15,
      "health": 5,
      "keywords": [],
      "text": "Предсмертный хрип: увеличивает максимальное количество золота на .",
      "goldenText": "Deathrattle: Increase your maximum Gold by 4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126580.png",
      "cardImage": "assets/timewarp/126580.png",
      "goldCardImage": "assets/timewarp/126580-gold.png",
      "goldenImage": "assets/timewarp/126580-gold.png",
      "portraitImage": "assets/timewarp/126580-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Deathrattle: Increase your maximum Gold by 2.",
      "goldTextEn": "Deathrattle: Increase your maximum Gold by 4.",
      "rule": "increaseMaxGold",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "amount": 2
      },
      "goldParams": {
        "amount": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_127132",
      "ruleId": 127132,
      "name": "Хрономальный расхититель",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 4,
      "health": 3,
      "keywords": [
        "reborn",
        "taunt"
      ],
      "text": "Провокация. Перерождение. Предсмертный хрип: вы получаете монетку таверны.",
      "goldenText": "Taunt, Reborn Deathrattle: Get 2 Tavern Coins.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127132.png",
      "cardImage": "assets/timewarp/127132.png",
      "goldCardImage": "assets/timewarp/127132-gold.png",
      "goldenImage": "assets/timewarp/127132-gold.png",
      "portraitImage": "assets/timewarp/127132-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt, Reborn Deathrattle: Get a Tavern Coin.",
      "goldTextEn": "Taunt, Reborn Deathrattle: Get 2 Tavern Coins.",
      "rule": "getTavernCoin",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "count": 1,
        "keywords": [
          "taunt",
          "reborn"
        ]
      },
      "goldParams": {
        "count": 2,
        "keywords": [
          "taunt",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_128117",
      "ruleId": 128117,
      "name": "Хрономальный расщепитель самоцветов",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 5,
      "health": 10,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. После того как ваше существо теряет «Божественный щит», ваши кровавые самоцветы начинают давать еще +1 к атаке до конца матча.",
      "goldenText": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +2 Attack this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/128117.png",
      "cardImage": "assets/timewarp/128117.png",
      "goldCardImage": "assets/timewarp/128117-gold.png",
      "goldenImage": "assets/timewarp/128117-gold.png",
      "portraitImage": "assets/timewarp/128117-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +1 Attack this game.",
      "goldTextEn": "Divine Shield. After a friendly minion loses Divine Shield, your Blood Gems give an extra +2 Attack this game.",
      "rule": "improveBloodGems",
      "triggers": [
        "friendlyShieldLost"
      ],
      "normalParams": {
        "attack": 1,
        "health": 0,
        "persistent": true,
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "attack": 2,
        "health": 0,
        "persistent": true,
        "keywords": [
          "shield"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126262",
      "ruleId": 126262,
      "name": "Хрономальный рекрут",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Существа в таверне получают +2/+2 до конца матча. В таверне всегда 7 карт до конца матча.",
      "textEn": "Give minions in the Tavern +2/+2 this game. The Tavern always has 7 cards this game.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "tavernBuffAndSlots",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "totalCards": 7
      },
      "condition": {},
      "image": "assets/timewarp/126262.png",
      "cardImage": "assets/timewarp/126262.png",
      "goldCardImage": "assets/timewarp/126262.png",
      "goldenImage": "assets/timewarp/126262.png",
      "portraitImage": "assets/timewarp/126262-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127774",
      "ruleId": 127774,
      "name": "Хрономальный ритуал",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "text": "Вы раскапываете двух существ 7-го уровня.",
      "textEn": "Discover two Tier 7 minions.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "count": 2,
        "tier": 7
      },
      "condition": {},
      "image": "assets/timewarp/127774.png",
      "cardImage": "assets/timewarp/127774.png",
      "goldCardImage": "assets/timewarp/127774.png",
      "goldenImage": "assets/timewarp/127774.png",
      "portraitImage": "assets/timewarp/127774-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_127877",
      "ruleId": 127877,
      "name": "Хрономальный свинобразик",
      "tribe": "quilboar",
      "tribes": [
        "quilboar"
      ],
      "tier": 5,
      "attack": 5,
      "health": 5,
      "keywords": [
        "reborn"
      ],
      "text": "Перерождение Предсмертный хрип: применяет 3 кровавых самоцветов ко всем вашим свинобразам.",
      "goldenText": "Reborn Deathrattle: This plays 6 Blood Gems on all your Quilboar.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127877.png",
      "cardImage": "assets/timewarp/127877.png",
      "goldCardImage": "assets/timewarp/127877-gold.png",
      "goldenImage": "assets/timewarp/127877-gold.png",
      "portraitImage": "assets/timewarp/127877-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Reborn Deathrattle: This plays 3 Blood Gems on all your Quilboar.",
      "goldTextEn": "Reborn Deathrattle: This plays 6 Blood Gems on all your Quilboar.",
      "rule": "gemFriendlyQuilboar",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "gems": 3,
        "keywords": [
          "reborn"
        ]
      },
      "goldParams": {
        "gems": 6,
        "keywords": [
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_127972",
      "ruleId": 127972,
      "name": "Хрономальный свиток",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Находясь в руке, каждый ход превращается в случайную карту за (2) из малой хрономалии.",
      "textEn": "Each turn this is in your hand, transform into a random 2-Cost card from the Minor Timewarp.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "transformRandomTimewarpCard",
      "triggers": [
        "turnStartInHand"
      ],
      "normalParams": {
        "stage": "minor",
        "cost": 2
      },
      "condition": {},
      "image": "assets/timewarp/127972.png",
      "cardImage": "assets/timewarp/127972.png",
      "goldCardImage": "assets/timewarp/127972.png",
      "goldenImage": "assets/timewarp/127972.png",
      "portraitImage": "assets/timewarp/127972-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 3,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false,
      "unplayable": true
    },
    {
      "id": "timewarp_127807",
      "ruleId": 127807,
      "name": "Хрономальный секретарь",
      "tribe": "naga",
      "tribes": [
        "naga"
      ],
      "tier": 5,
      "attack": 5,
      "health": 11,
      "keywords": [],
      "text": "После того как вы применяете 2 чародейских заклинаний, вы получаете случайное заклинание таверны.",
      "goldenText": "After you cast 2 Spellcraft spells, get two random Tavern spells. (2 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127807.png",
      "cardImage": "assets/timewarp/127807.png",
      "goldCardImage": "assets/timewarp/127807-gold.png",
      "goldenImage": "assets/timewarp/127807-gold.png",
      "portraitImage": "assets/timewarp/127807-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast 2 Spellcraft spells, get a random Tavern spell. (2 left!)",
      "goldTextEn": "After you cast 2 Spellcraft spells, get two random Tavern spells. (2 left!)",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "castSpellcraft"
      ],
      "normalParams": {
        "threshold": 2
      },
      "goldParams": {
        "threshold": 2,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127245",
      "ruleId": 127245,
      "name": "Хрономальный сенсей",
      "tribe": "mech",
      "tribes": [
        "mech"
      ],
      "tier": 3,
      "attack": 6,
      "health": 6,
      "keywords": [],
      "text": "В конце вашего хода дает механизмам по обе стороны +3/+3 .",
      "goldenText": "At the end of your turn, give adjacent Mechs +6/+6.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127245.png",
      "cardImage": "assets/timewarp/127245.png",
      "goldCardImage": "assets/timewarp/127245-gold.png",
      "goldenImage": "assets/timewarp/127245-gold.png",
      "portraitImage": "assets/timewarp/127245-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "At the end of your turn, give adjacent Mechs +3/+3.",
      "goldTextEn": "At the end of your turn, give adjacent Mechs +6/+6.",
      "rule": "buffAdjacentMechs",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "attack": 3,
        "health": 3
      },
      "goldParams": {
        "attack": 6,
        "health": 6
      },
      "condition": {}
    },
    {
      "id": "timewarp_127129",
      "ruleId": 127129,
      "name": "Хрономальный скакун",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 3,
      "attack": 5,
      "health": 6,
      "keywords": [],
      "text": "После того как вы продаете существо 2-го уровня, вы получаете случайное существо 1-го уровня.",
      "goldenText": "After you sell a Tier 2 minion, get two random Tier 1 minions.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127129.png",
      "cardImage": "assets/timewarp/127129.png",
      "goldCardImage": "assets/timewarp/127129-gold.png",
      "goldenImage": "assets/timewarp/127129-gold.png",
      "portraitImage": "assets/timewarp/127129-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you sell a Tier 2 minion, get a random Tier 1 minion.",
      "goldTextEn": "After you sell a Tier 2 minion, get two random Tier 1 minions.",
      "rule": "getRandomTier1Minion",
      "triggers": [
        "soldTier2Minion"
      ],
      "normalParams": {},
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126399",
      "ruleId": 126399,
      "name": "Хрономальный склад доспехов",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "При покупке вы получаете +10 к броне.",
      "textEn": "Casts When Bought Gain 10 Armor.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "gainArmor",
      "triggers": [
        "bought"
      ],
      "normalParams": {
        "armor": 10
      },
      "condition": {},
      "image": "assets/timewarp/126399.png",
      "cardImage": "assets/timewarp/126399.png",
      "goldCardImage": "assets/timewarp/126399.png",
      "goldenImage": "assets/timewarp/126399.png",
      "portraitImage": "assets/timewarp/126399-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": true
    },
    {
      "id": "timewarp_126761",
      "ruleId": 126761,
      "name": "Хрономальный смертороевик",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 1,
      "health": 9,
      "keywords": [],
      "text": "Когда это существо получает урон, ваша нежить получает +1 к атаке до конца матча (где бы она ни находилась).",
      "goldenText": "Whenever this takes damage, your Undead have +2 Attack this game (wherever they are).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126761.png",
      "cardImage": "assets/timewarp/126761.png",
      "goldCardImage": "assets/timewarp/126761-gold.png",
      "goldenImage": "assets/timewarp/126761-gold.png",
      "portraitImage": "assets/timewarp/126761-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Whenever this takes damage, your Undead have +1 Attack this game (wherever they are).",
      "goldTextEn": "Whenever this takes damage, your Undead have +2 Attack this game (wherever they are).",
      "rule": "undeadAttackAura",
      "triggers": [
        "selfDamaged"
      ],
      "normalParams": {
        "attack": 1,
        "persistent": true
      },
      "goldParams": {
        "attack": 2,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127727",
      "ruleId": 127727,
      "name": "Хрономальный снежный элементаль",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 6,
      "health": 5,
      "keywords": [],
      "text": "Добавляет в таверну еще одного замороженного элементаля после обновления.",
      "goldenText": "The Tavern offers 2 extra Frozen Elementals whenever it is Refreshed.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127727.png",
      "cardImage": "assets/timewarp/127727.png",
      "goldCardImage": "assets/timewarp/127727-gold.png",
      "goldenImage": "assets/timewarp/127727-gold.png",
      "portraitImage": "assets/timewarp/127727-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "The Tavern offers an extra Frozen Elemental whenever it is Refreshed.",
      "goldTextEn": "The Tavern offers 2 extra Frozen Elementals whenever it is Refreshed.",
      "rule": "offerExtraFrozenElemental",
      "triggers": [
        "refresh"
      ],
      "normalParams": {
        "count": 1
      },
      "goldParams": {
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127719",
      "ruleId": 127719,
      "name": "Хрономальный спороскат",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 3,
      "attack": 9,
      "health": 2,
      "keywords": [
        "taunt"
      ],
      "text": "Провокация Предсмертный хрип: вы получаете случайное заклинание таверны стоимостью (2) или больше.",
      "goldenText": "Taunt Deathrattle: Get 2 random Tavern spells that cost (2) or more.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127719.png",
      "cardImage": "assets/timewarp/127719.png",
      "goldCardImage": "assets/timewarp/127719-gold.png",
      "goldenImage": "assets/timewarp/127719-gold.png",
      "portraitImage": "assets/timewarp/127719-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Taunt Deathrattle: Get a random Tavern spell that costs (2) or more.",
      "goldTextEn": "Taunt Deathrattle: Get 2 random Tavern spells that cost (2) or more.",
      "rule": "getRandomTavernSpell",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "minGoldCost": 2,
        "keywords": [
          "taunt"
        ]
      },
      "goldParams": {
        "minGoldCost": 2,
        "keywords": [
          "taunt"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_127647",
      "ruleId": 127647,
      "name": "Хрономальный субстрат",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [
        "shield"
      ],
      "text": "Божественный щит. В конце вашего хода вы получаете «Температурный сдвиг».",
      "goldenText": "Divine Shield At the end of your turn, get 2 Temperature Shifts.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127647.png",
      "cardImage": "assets/timewarp/127647.png",
      "goldCardImage": "assets/timewarp/127647-gold.png",
      "goldenImage": "assets/timewarp/127647-gold.png",
      "portraitImage": "assets/timewarp/127647-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Divine Shield At the end of your turn, get a Temperature Shift.",
      "goldTextEn": "Divine Shield At the end of your turn, get 2 Temperature Shifts.",
      "rule": "getTemperatureShift",
      "triggers": [
        "turnEnd"
      ],
      "normalParams": {
        "keywords": [
          "shield"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield"
        ],
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_129101",
      "ruleId": 129101,
      "name": "Хрономальный трубач",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 5,
      "attack": 7,
      "health": 8,
      "keywords": [],
      "text": "После того как вы продаете 5 элементалей, вы получаете случайного элементаля.",
      "goldenText": "After you sell 5 Elementals, get two random Elementals. (5 left!)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/129101.png",
      "cardImage": "assets/timewarp/129101.png",
      "goldCardImage": "assets/timewarp/129101-gold.png",
      "goldenImage": "assets/timewarp/129101-gold.png",
      "portraitImage": "assets/timewarp/129101-crop.jpg",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "After you sell 5 Elementals, get a random Elemental. (5 left!)",
      "goldTextEn": "After you sell 5 Elementals, get two random Elementals. (5 left!)",
      "rule": "getRandomElemental",
      "triggers": [
        "soldElemental"
      ],
      "normalParams": {
        "threshold": 5
      },
      "goldParams": {
        "threshold": 5,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126401",
      "ruleId": 126401,
      "name": "Хрономальный труп",
      "stage": "greater",
      "chronumCost": 1,
      "timewarp": true,
      "text": "Вы раскапываете существо с «Предсмертным хрипом» 5-го уровня или выше. Оно получает «Перерождение».",
      "textEn": "Discover a Deathrattle minion from Tier 5 or higher. Give it Reborn.",
      "goldenText": "",
      "goldTextEn": "",
      "rule": "discoverDeathrattleMinion",
      "triggers": [
        "spell"
      ],
      "normalParams": {
        "minTier": 5,
        "reborn": true,
        "count": 1
      },
      "condition": {},
      "image": "assets/timewarp/126401.png",
      "cardImage": "assets/timewarp/126401.png",
      "goldCardImage": "assets/timewarp/126401.png",
      "goldenImage": "assets/timewarp/126401.png",
      "portraitImage": "assets/timewarp/126401-crop.jpg",
      "kind": "spell",
      "subtype": "timewarp",
      "shopEligible": false,
      "tier": 5,
      "cost": 0,
      "spellEffect": "timewarp",
      "target": null,
      "powerHero": null,
      "castWhenBought": false
    },
    {
      "id": "timewarp_126516",
      "ruleId": 126516,
      "name": "Хрономальный упырь",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 5,
      "attack": 10,
      "health": 6,
      "keywords": [],
      "text": "Предсмертный хрип: ваши заклинания таверны дают еще +2/+2 до конца матча.",
      "goldenText": "Deathrattle: Your Tavern spells give an extra +4/+4 this game.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": true,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126516.png",
      "cardImage": "assets/timewarp/126516.png",
      "goldCardImage": "assets/timewarp/126516-gold.png",
      "goldenImage": "assets/timewarp/126516-gold.png",
      "portraitImage": "assets/timewarp/126516-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Deathrattle: Your Tavern spells give an extra +2/+2 this game.",
      "goldTextEn": "Deathrattle: Your Tavern spells give an extra +4/+4 this game.",
      "rule": "improveTavernSpells",
      "triggers": [
        "deathrattle"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2,
        "persistent": true
      },
      "goldParams": {
        "attack": 4,
        "health": 4,
        "persistent": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_126762",
      "ruleId": 126762,
      "name": "Хрономальный утилизатор",
      "tribe": "undead",
      "tribes": [
        "undead"
      ],
      "tier": 3,
      "attack": 2,
      "health": 7,
      "keywords": [],
      "text": "Месть (4): увеличивает максимальное количество золота на ( ).",
      "goldenText": "Avenge (4): Increase your maximum Gold by (2).",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126762.png",
      "cardImage": "assets/timewarp/126762.png",
      "goldCardImage": "assets/timewarp/126762-gold.png",
      "goldenImage": "assets/timewarp/126762-gold.png",
      "portraitImage": "assets/timewarp/126762-crop.jpg",
      "stage": "lesser",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Avenge (4): Increase your maximum Gold by (1).",
      "goldTextEn": "Avenge (4): Increase your maximum Gold by (2).",
      "rule": "increaseMaxGold",
      "triggers": [
        "avenge"
      ],
      "normalParams": {
        "threshold": 4,
        "amount": 1
      },
      "goldParams": {
        "threshold": 4,
        "amount": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126525",
      "ruleId": 126525,
      "name": "Хрономальный хамелеон",
      "tribe": "beast",
      "tribes": [
        "beast"
      ],
      "tier": 5,
      "attack": 6,
      "health": 15,
      "keywords": [],
      "text": "Начало боя: превращается в копию существа слева.",
      "goldenText": "Start of Combat: Transform into a Golden copy of the minion to the left of this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126525.png",
      "cardImage": "assets/timewarp/126525.png",
      "goldCardImage": "assets/timewarp/126525-gold.png",
      "goldenImage": "assets/timewarp/126525-gold.png",
      "portraitImage": "assets/timewarp/126525-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "Start of Combat: Transform into a copy of the minion to the left of this.",
      "goldTextEn": "Start of Combat: Transform into a Golden copy of the minion to the left of this.",
      "rule": "transformCopyLeftNeighbor",
      "triggers": [
        "combatStart"
      ],
      "normalParams": {},
      "goldParams": {
        "goldenCopy": true
      },
      "condition": {}
    },
    {
      "id": "timewarp_127800",
      "ruleId": 127800,
      "name": "Хрономальный художник",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 4,
      "health": 9,
      "keywords": [],
      "text": "В конце вашего хода дает соседним существам +3/+2 . После того как вы разыгрываете карту 3-го или более низкого уровня, эффект улучшается.",
      "goldenText": "At the end of your turn, give adjacent minions +6/+4. After you play a card from Tier 3 or below, improve this.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127800.png",
      "cardImage": "assets/timewarp/127800.png",
      "goldCardImage": "assets/timewarp/127800-gold.png",
      "goldenImage": "assets/timewarp/127800-gold.png",
      "portraitImage": "assets/timewarp/127800-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "At the end of your turn, give adjacent minions +3/+2. After you play a card from Tier 3 or below, improve this.",
      "goldTextEn": "At the end of your turn, give adjacent minions +6/+4. After you play a card from Tier 3 or below, improve this.",
      "rule": "buffAdjacentAndImproveOnLowTierCard",
      "triggers": [
        "turnEnd",
        "playedCardTierAtMost3"
      ],
      "normalParams": {
        "attack": 3,
        "health": 2
      },
      "goldParams": {
        "attack": 6,
        "health": 4
      },
      "condition": {}
    },
    {
      "id": "timewarp_127293",
      "ruleId": 127293,
      "name": "Хрономальный центурион",
      "tribe": "dragon",
      "tribes": [
        "dragon"
      ],
      "tier": 5,
      "attack": 8,
      "health": 8,
      "keywords": [],
      "text": "Когда вы применяете заклинание таверны, вы получаете его дополнительную копию. ( 1 раз за ход.) Когда вы применяете заклинание таверны, вы получаете его дополнительную копию.",
      "goldenText": "After you cast a Tavern spell, get 2 extra copies of it. (3 times per turn.)",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/127293.png",
      "cardImage": "assets/timewarp/127293.png",
      "goldCardImage": "assets/timewarp/127293-gold.png",
      "goldenImage": "assets/timewarp/127293-gold.png",
      "portraitImage": "assets/timewarp/127293-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you cast a Tavern spell, get an extra copy of it. (3 times per turn.)",
      "goldTextEn": "After you cast a Tavern spell, get 2 extra copies of it. (3 times per turn.)",
      "rule": "copyEventSpellToHand",
      "triggers": [
        "castTavernSpell"
      ],
      "normalParams": {
        "limitPerTurn": 3
      },
      "goldParams": {
        "limitPerTurn": 3,
        "count": 2
      },
      "condition": {}
    },
    {
      "id": "timewarp_126346",
      "ruleId": 126346,
      "name": "Хрономальный циклон",
      "tribe": "elemental",
      "tribes": [
        "elemental"
      ],
      "tier": 3,
      "attack": 6,
      "health": 1,
      "keywords": [
        "shield",
        "reborn",
        "windfury"
      ],
      "text": "Божественный щит Неистовство ветра Перерождение",
      "goldenText": "Divine Shield Windfury Reborn",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126346.png",
      "cardImage": "assets/timewarp/126346.png",
      "goldCardImage": "assets/timewarp/126346-gold.png",
      "goldenImage": "assets/timewarp/126346-gold.png",
      "portraitImage": "assets/timewarp/126346-crop.jpg",
      "stage": "lesser",
      "chronumCost": 1,
      "timewarp": true,
      "textEn": "Divine Shield Windfury Reborn",
      "goldTextEn": "Divine Shield Windfury Reborn",
      "rule": "keywords",
      "triggers": [
        "intrinsic"
      ],
      "normalParams": {
        "keywords": [
          "shield",
          "windfury",
          "reborn"
        ]
      },
      "goldParams": {
        "keywords": [
          "shield",
          "windfury",
          "reborn"
        ]
      },
      "condition": {}
    },
    {
      "id": "timewarp_126574",
      "ruleId": 126574,
      "name": "Хрономальный шкваложабр",
      "tribe": "murloc",
      "tribes": [
        "murloc"
      ],
      "tier": 5,
      "attack": 6,
      "health": 14,
      "keywords": [],
      "text": "Когда вы разыгрываете мурлока, существа в вашей руке и на поле боя получают +2/+2 .",
      "goldenText": "After you play a Murloc, give minions in your hand and board +4/+4.",
      "effect": "season",
      "seasonCard": true,
      "official": true,
      "battlecry": false,
      "deathrattle": false,
      "rally": false,
      "icon": "⧖",
      "image": "assets/timewarp/126574.png",
      "cardImage": "assets/timewarp/126574.png",
      "goldCardImage": "assets/timewarp/126574-gold.png",
      "goldenImage": "assets/timewarp/126574-gold.png",
      "portraitImage": "assets/timewarp/126574-crop.jpg",
      "stage": "greater",
      "chronumCost": 2,
      "timewarp": true,
      "textEn": "After you play a Murloc, give minions in your hand and board +2/+2.",
      "goldTextEn": "After you play a Murloc, give minions in your hand and board +4/+4.",
      "rule": "buffBoardAndHandMinions",
      "triggers": [
        "playedMurloc"
      ],
      "normalParams": {
        "attack": 2,
        "health": 2
      },
      "goldParams": {
        "attack": 4,
        "health": 4
      },
      "condition": {}
    }
  ],
  "buddies": {
    "a-f-kay": {
      "available": true,
      "id": "buddy_77774",
      "tier": 6,
      "name": "Торговец закусками",
      "heroId": "a-f-kay"
    },
    "alakir": {
      "available": true,
      "id": "buddy_77447",
      "tier": 1,
      "name": "Дух воздуха",
      "heroId": "alakir"
    },
    "alexstrasza": {
      "available": true,
      "id": "buddy_77448",
      "tier": 4,
      "name": "Валестраз",
      "heroId": "alexstrasza"
    },
    "aranna-starseeker": {
      "available": true,
      "id": "buddy_77468",
      "tier": 3,
      "name": "Охотник на демонов Склиб",
      "heroId": "aranna-starseeker"
    },
    "artanis": {
      "available": true,
      "id": "buddy_122329",
      "tier": 4,
      "name": "Пробиус",
      "heroId": "artanis"
    },
    "the-great-akazamzarak": {
      "available": true,
      "id": "buddy_77839",
      "tier": 2,
      "name": "Уличный маг",
      "heroId": "the-great-akazamzarak"
    },
    "the-nameless-one": {
      "available": true,
      "id": "buddy_113633",
      "tier": 4,
      "name": "Безликий",
      "heroId": "the-nameless-one"
    },
    "tickatus": {
      "available": true,
      "id": "buddy_77845",
      "tier": 4,
      "name": "Коллекционер купонов",
      "heroId": "tickatus"
    },
    "brukan": {
      "available": true,
      "id": "buddy_77882",
      "tier": 1,
      "name": "Дух ящера",
      "heroId": "brukan"
    },
    "galewing": {
      "available": true,
      "id": "buddy_77788",
      "tier": 1,
      "name": "Учитель полетов",
      "heroId": "galewing"
    },
    "vanndar-stormpike": {
      "available": true,
      "id": "buddy_77886",
      "tier": 4,
      "name": "Лейтенант Грозовой Вершины",
      "heroId": "vanndar-stormpike"
    },
    "varden-dawngrasp": {
      "available": true,
      "id": "buddy_77888",
      "tier": 1,
      "name": "Водевоин Вардена",
      "heroId": "varden-dawngrasp"
    },
    "death-speaker-blackthorn": {
      "available": true,
      "id": "buddy_77478",
      "tier": 3,
      "name": "Ведунья Мертвой Головы",
      "heroId": "death-speaker-blackthorn"
    },
    "infinite-toki": {
      "available": true,
      "id": "buddy_77507",
      "tier": 5,
      "name": "Механическая помощница",
      "heroId": "infinite-toki"
    },
    "overlord-saurfang": {
      "available": true,
      "id": "buddy_77813",
      "tier": 4,
      "name": "Дранош Саурфанг",
      "heroId": "overlord-saurfang"
    },
    "voljin": {
      "available": true,
      "id": "buddy_77849",
      "tier": 4,
      "name": "Мастер Гадрин",
      "heroId": "voljin"
    },
    "galakrond": {
      "available": true,
      "id": "buddy_77494",
      "tier": 2,
      "name": "Первосвященник Галакронда",
      "heroId": "galakrond"
    },
    "gall": {
      "available": true,
      "id": "buddy_113692",
      "tier": 4,
      "name": "Полтас Мудрый",
      "heroId": "gall"
    },
    "guff-runetotem": {
      "available": true,
      "id": "buddy_77790",
      "tier": 4,
      "name": "Детеныш кодо",
      "heroId": "guff-runetotem"
    },
    "mister-clocksworth": {
      "available": false
    },
    "fungalmancer-flurgl": {
      "available": true,
      "id": "buddy_77786",
      "tier": 2,
      "name": "Искрожабр-прорицатель",
      "heroId": "fungalmancer-flurgl"
    },
    "jandice-barov": {
      "available": true,
      "id": "buddy_77792",
      "tier": 5,
      "name": "Подмастерье Джандис",
      "heroId": "jandice-barov"
    },
    "jim-raynor": {
      "available": true,
      "id": "buddy_122369",
      "tier": 3,
      "name": "Тайкус Финдли",
      "heroId": "jim-raynor"
    },
    "george-the-fallen": {
      "available": true,
      "id": "buddy_77495",
      "tier": 2,
      "name": "Карл Потерявшийся",
      "heroId": "george-the-fallen"
    },
    "doctor-hollidae": {
      "available": true,
      "id": "buddy_113631",
      "tier": 6,
      "name": "Девять лягушек",
      "heroId": "doctor-hollidae"
    },
    "murozond-unbounded": {
      "available": false
    },
    "drekthar": {
      "available": true,
      "id": "buddy_77884",
      "tier": 2,
      "name": "Командир Северного Волка",
      "heroId": "drekthar"
    },
    "shudderwock": {
      "available": true,
      "id": "buddy_77827",
      "tier": 4,
      "name": "Гряземетатель",
      "heroId": "shudderwock"
    },
    "zephrys-the-great": {
      "available": true,
      "id": "buddy_77859",
      "tier": 4,
      "name": "Фиреж",
      "heroId": "zephrys-the-great"
    },
    "xyrella": {
      "available": true,
      "id": "buddy_77851",
      "tier": 3,
      "name": "Детеныш элекка",
      "heroId": "xyrella"
    },
    "snake-eyes": {
      "available": true,
      "id": "buddy_113559",
      "tier": 4,
      "name": "Крытые вагоны",
      "heroId": "snake-eyes"
    },
    "yshaarj": {
      "available": true,
      "id": "buddy_77857",
      "tier": 3,
      "name": "Малыш И'Шарадж",
      "heroId": "yshaarj"
    },
    "ysera": {
      "available": true,
      "id": "buddy_77855",
      "tier": 1,
      "name": "Валитрия Сноходица",
      "heroId": "ysera"
    },
    "illidan-stormrage": {
      "available": true,
      "id": "buddy_77626",
      "tier": 2,
      "name": "Иллидари Затмения",
      "heroId": "illidan-stormrage"
    },
    "inge-the-iron-hymn": {
      "available": true,
      "id": "buddy_113627",
      "tier": 2,
      "name": "Импозантный трубадур",
      "heroId": "inge-the-iron-hymn"
    },
    "ini-stormcoil": {
      "available": true,
      "id": "buddy_82600",
      "tier": 3,
      "name": "Подводный полотер",
      "heroId": "ini-stormcoil"
    },
    "time-twister-chromie": {
      "available": false
    },
    "yogg-saron-hopes-end": {
      "available": true,
      "id": "buddy_77853",
      "tier": 5,
      "name": "Послушник Йогг-Сарона",
      "heroId": "yogg-saron-hopes-end"
    },
    "cthun": {
      "available": true,
      "id": "buddy_77475",
      "tier": 2,
      "name": "Щупальце К'Туна",
      "heroId": "cthun"
    },
    "capn-hoggarr": {
      "available": true,
      "id": "buddy_114598",
      "tier": 3,
      "name": "Блестящий моряк",
      "heroId": "capn-hoggarr"
    },
    "captain-hooktusk": {
      "available": true,
      "id": "buddy_77776",
      "tier": 6,
      "name": "Буйный претендент",
      "heroId": "captain-hooktusk"
    },
    "captain-eudora": {
      "available": true,
      "id": "buddy_77472",
      "tier": 2,
      "name": "Дагвик Липышка",
      "heroId": "captain-eudora"
    },
    "cariel-roame": {
      "available": true,
      "id": "buddy_77778",
      "tier": 2,
      "name": "Капитан Гордостанная",
      "heroId": "cariel-roame"
    },
    "kerrigan-queen-of-blades": {
      "available": true,
      "id": "buddy_122333",
      "tier": 6,
      "name": "Сломанный рог",
      "heroId": "kerrigan-queen-of-blades"
    },
    "zerek-master-cloner": {
      "available": true,
      "id": "buddy_122327",
      "tier": 2,
      "name": "Мини-Зерек",
      "heroId": "zerek-master-cloner"
    },
    "buttons": {
      "available": true,
      "id": "buddy_122325",
      "tier": 4,
      "name": "Застежок",
      "heroId": "buttons"
    },
    "cookie-the-cook": {
      "available": true,
      "id": "buddy_77872",
      "tier": 1,
      "name": "Су-шеф",
      "heroId": "cookie-the-cook"
    },
    "queen-azshara": {
      "available": true,
      "id": "buddy_77894",
      "tier": 3,
      "name": "Защитник империи",
      "heroId": "queen-azshara"
    },
    "queen-wagtoggle": {
      "available": true,
      "id": "buddy_77629",
      "tier": 4,
      "name": "Старейшина Тыгыдых",
      "heroId": "queen-wagtoggle"
    },
    "king-mukla": {
      "available": true,
      "id": "buddy_77508",
      "tier": 1,
      "name": "Бешеная мартышка",
      "heroId": "king-mukla"
    },
    "genn-worgen-king": {
      "available": false
    },
    "heistbaron-togwaggle": {
      "available": true,
      "id": "buddy_98650",
      "tier": 4,
      "name": "Воскожуть Оплывший",
      "heroId": "heistbaron-togwaggle"
    },
    "the-lich-king": {
      "available": true,
      "id": "buddy_77841",
      "tier": 2,
      "name": "Псартас",
      "heroId": "the-lich-king"
    },
    "skycapn-kragg": {
      "available": true,
      "id": "buddy_77833",
      "tier": 5,
      "name": "Живец",
      "heroId": "skycapn-kragg"
    },
    "the-rat-king": {
      "available": true,
      "id": "buddy_77843",
      "tier": 1,
      "name": "Владыка голубей",
      "heroId": "the-rat-king"
    },
    "kurtrus-ashfallen": {
      "available": true,
      "id": "buddy_77796",
      "tier": 2,
      "name": "Оживший кошмар",
      "heroId": "kurtrus-ashfallen"
    },
    "lady-vashj": {
      "available": true,
      "id": "buddy_101458",
      "tier": 1,
      "name": "Ветеран Кривого Клыка",
      "heroId": "lady-vashj"
    },
    "forest-lord-cenarius": {
      "available": true,
      "id": "buddy_122335",
      "tier": 3,
      "name": "Малорн",
      "heroId": "forest-lord-cenarius"
    },
    "lich-bazhial": {
      "available": true,
      "id": "buddy_77510",
      "tier": 1,
      "name": "Раскопанный прислужник",
      "heroId": "lich-bazhial"
    },
    "loh-the-living-legend": {
      "available": true,
      "id": "buddy_123075",
      "tier": 5,
      "name": "Панцирный камнестраж",
      "heroId": "loh-the-living-legend"
    },
    "lord-barov": {
      "available": true,
      "id": "buddy_77511",
      "tier": 4,
      "name": "Подмастерье Барова",
      "heroId": "lord-barov"
    },
    "lord-jaraxxus": {
      "available": true,
      "id": "buddy_77798",
      "tier": 3,
      "name": "Кил'рек",
      "heroId": "lord-jaraxxus"
    },
    "patchwerk": {
      "available": true,
      "id": "buddy_77817",
      "tier": 4,
      "name": "Поганчик",
      "heroId": "patchwerk"
    },
    "madam-goya": {
      "available": true,
      "id": "buddy_113635",
      "tier": 3,
      "name": "Мистер Чу",
      "heroId": "madam-goya"
    },
    "maiev-shadowsong": {
      "available": true,
      "id": "buddy_77800",
      "tier": 2,
      "name": "Темная стражница",
      "heroId": "maiev-shadowsong"
    },
    "malygos": {
      "available": true,
      "id": "buddy_77723",
      "tier": 3,
      "name": "Повелительница Нексуса",
      "heroId": "malygos"
    },
    "master-nguyen": {
      "available": true,
      "id": "buddy_77514",
      "tier": 4,
      "name": "Лэй Огненная Лапа",
      "heroId": "master-nguyen"
    },
    "marin-the-manager": {
      "available": true,
      "id": "buddy_122323",
      "tier": 5,
      "name": "Фантастический коридорный",
      "heroId": "marin-the-manager"
    },
    "enhance-o-mechano": {
      "available": true,
      "id": "buddy_101973",
      "tier": 1,
      "name": "Медусилятор",
      "heroId": "enhance-o-mechano"
    },
    "millificent-manastorm": {
      "available": true,
      "id": "buddy_77805",
      "tier": 4,
      "name": "Элементиевая бомбелка",
      "heroId": "millificent-manastorm"
    },
    "millhouse-manastorm": {
      "available": true,
      "id": "buddy_77803",
      "tier": 4,
      "name": "Магнус Манашторм",
      "heroId": "millhouse-manastorm"
    },
    "mr-bigglesworth": {
      "available": true,
      "id": "buddy_77807",
      "tier": 3,
      "name": "Коро'Тышка",
      "heroId": "mr-bigglesworth"
    },
    "morchie": {
      "available": false
    },
    "etc-band-manager": {
      "available": true,
      "id": "buddy_101349",
      "tier": 5,
      "name": "Разведчик талантов",
      "heroId": "etc-band-manager"
    },
    "murloc-holmes": {
      "available": true,
      "id": "buddy_98656",
      "tier": 2,
      "name": "Кватсон",
      "heroId": "murloc-holmes"
    },
    "mutanus-the-devourer": {
      "available": true,
      "id": "buddy_77809",
      "tier": 1,
      "name": "Эктоплазма кошмаров",
      "heroId": "mutanus-the-devourer"
    },
    "nzoth": {
      "available": true,
      "id": "buddy_77811",
      "tier": 4,
      "name": "Малыш Н'Зот",
      "heroId": "nzoth"
    },
    "chenvaala": {
      "available": true,
      "id": "buddy_77780",
      "tier": 3,
      "name": "Снежный элементаль",
      "heroId": "chenvaala"
    },
    "nozdormu": {
      "available": true,
      "id": "buddy_77512",
      "tier": 4,
      "name": "Хроми",
      "heroId": "nozdormu"
    },
    "ozumat": {
      "available": true,
      "id": "buddy_98635",
      "tier": 5,
      "name": "Тамузо",
      "heroId": "ozumat"
    },
    "onyxia": {
      "available": true,
      "id": "buddy_77890",
      "tier": 3,
      "name": "Туча дракончиков",
      "heroId": "onyxia"
    },
    "pyramad": {
      "available": true,
      "id": "buddy_77819",
      "tier": 3,
      "name": "Страж титанов",
      "heroId": "pyramad"
    },
    "patches-the-pirate": {
      "available": true,
      "id": "buddy_77815",
      "tier": 5,
      "name": "Клыкарр-налетчик",
      "heroId": "patches-the-pirate"
    },
    "nightmare-lord-xavius": {
      "available": false
    },
    "ambassador-faelin": {
      "available": true,
      "id": "buddy_82604",
      "tier": 5,
      "name": "Подводный шеф-повар",
      "heroId": "ambassador-faelin"
    },
    "farseer-nobundo": {
      "available": true,
      "id": "buddy_122331",
      "tier": 4,
      "name": "Солнцементаль Запределья",
      "heroId": "farseer-nobundo"
    },
    "trade-prince-gallywix": {
      "available": true,
      "id": "buddy_77847",
      "tier": 4,
      "name": "Шеф Трюмных Вод",
      "heroId": "trade-prince-gallywix"
    },
    "kaelthas-sunstrider": {
      "available": true,
      "id": "buddy_77794",
      "tier": 2,
      "name": "Центурион Багровой Длани",
      "heroId": "kaelthas-sunstrider"
    },
    "professor-putricide": {
      "available": true,
      "id": "buddy_101442",
      "tier": 4,
      "name": "Тухлопуз",
      "heroId": "professor-putricide"
    },
    "ragnaros-the-firelord": {
      "available": true,
      "id": "buddy_77821",
      "tier": 5,
      "name": "Люцифрон",
      "heroId": "ragnaros-the-firelord"
    },
    "rakanishu": {
      "available": true,
      "id": "buddy_77823",
      "tier": 4,
      "name": "Фонарщик",
      "heroId": "rakanishu"
    },
    "reno-jackson": {
      "available": true,
      "id": "buddy_77825",
      "tier": 1,
      "name": "Старший знаток гробниц",
      "heroId": "reno-jackson"
    },
    "rock-master-voone": {
      "available": true,
      "id": "buddy_113629",
      "tier": 3,
      "name": "Акали, рок-люторог",
      "heroId": "rock-master-voone"
    },
    "rokara": {
      "available": true,
      "id": "buddy_77876",
      "tier": 3,
      "name": "Могучий Ледорык",
      "heroId": "rokara"
    },
    "silas-darkmoon": {
      "available": true,
      "id": "buddy_77829",
      "tier": 4,
      "name": "Бурт",
      "heroId": "silas-darkmoon"
    },
    "greybough": {
      "available": true,
      "id": "buddy_77502",
      "tier": 4,
      "name": "Бродячий древень",
      "heroId": "greybough"
    },
    "sylvanas-windrunner": {
      "available": true,
      "id": "buddy_98660",
      "tier": 4,
      "name": "Натанос Гнилостень",
      "heroId": "sylvanas-windrunner"
    },
    "sindragosa": {
      "available": true,
      "id": "buddy_77724",
      "tier": 6,
      "name": "Оттаявший защитник",
      "heroId": "sindragosa"
    },
    "sire-denathrius": {
      "available": true,
      "id": "buddy_101435",
      "tier": 4,
      "name": "Скользкий аристократ",
      "heroId": "sire-denathrius"
    },
    "scabbs-cutterbutter": {
      "available": true,
      "id": "buddy_77870",
      "tier": 3,
      "name": "Тюремщик Телвотер",
      "heroId": "scabbs-cutterbutter"
    },
    "deathwing": {
      "available": true,
      "id": "buddy_77782",
      "tier": 2,
      "name": "Синестра",
      "heroId": "deathwing"
    },
    "the-curator": {
      "available": true,
      "id": "buddy_77837",
      "tier": 3,
      "name": "Месиво",
      "heroId": "the-curator"
    },
    "sneed": {
      "available": true,
      "id": "buddy_77874",
      "tier": 4,
      "name": "Пилотируемый вихретрон",
      "heroId": "sneed"
    },
    "forest-warden-omu": {
      "available": true,
      "id": "buddy_77493",
      "tier": 4,
      "name": "Вечнозеленый ботани",
      "heroId": "forest-warden-omu"
    },
    "arch-villain-rafaam": {
      "available": true,
      "id": "buddy_77470",
      "tier": 2,
      "name": "Верный подручный",
      "heroId": "arch-villain-rafaam"
    },
    "sir-finley-mrrgglton": {
      "available": true,
      "id": "buddy_77831",
      "tier": 4,
      "name": "Могучий скакун Максвелл",
      "heroId": "sir-finley-mrrgglton"
    },
    "tavish-stormpike": {
      "available": true,
      "id": "buddy_77880",
      "tier": 3,
      "name": "Крабби",
      "heroId": "tavish-stormpike"
    },
    "tamsin-roame": {
      "available": true,
      "id": "buddy_77878",
      "tier": 4,
      "name": "Чудовище",
      "heroId": "tamsin-roame"
    },
    "dancin-deryl": {
      "available": true,
      "id": "buddy_77477",
      "tier": 2,
      "name": "Эшер Галантерейщик",
      "heroId": "dancin-deryl"
    },
    "taethelan-bloodwatcher": {
      "available": true,
      "id": "buddy_113650",
      "tier": 3,
      "name": "Смотритель Реликвария",
      "heroId": "taethelan-bloodwatcher"
    },
    "teron-gorefiend": {
      "available": true,
      "id": "buddy_101459",
      "tier": 2,
      "name": "Темное создание",
      "heroId": "teron-gorefiend"
    },
    "tess-greymane": {
      "available": true,
      "id": "buddy_77835",
      "tier": 4,
      "name": "Старомодный охотник",
      "heroId": "tess-greymane"
    },
    "thorim-stormlord": {
      "available": true,
      "id": "buddy_113557",
      "tier": 2,
      "name": "Веранус, дракон владыки бури",
      "heroId": "thorim-stormlord"
    },
    "trastath-soul-parasite": {
      "available": false
    },
    "the-jailer": {
      "available": true,
      "id": "buddy_98690",
      "tier": 4,
      "name": "Хранитель душ Утробы",
      "heroId": "the-jailer"
    },
    "dinotamer-brann": {
      "available": true,
      "id": "buddy_77784",
      "tier": 3,
      "name": "Эпическое яйцо Бранна",
      "heroId": "dinotamer-brann"
    },
    "flobbidinous-floop": {
      "available": true,
      "id": "buddy_113637",
      "tier": 4,
      "name": "Шикарная жижа",
      "heroId": "flobbidinous-floop"
    },
    "cho": {
      "available": true,
      "id": "buddy_113690",
      "tier": 4,
      "name": "Полтас Могучий",
      "heroId": "cho"
    },
    "edwin-vancleef": {
      "available": true,
      "id": "buddy_77479",
      "tier": 1,
      "name": "Разведчица ШРУ",
      "heroId": "edwin-vancleef"
    },
    "exarch-othaar": {
      "available": true,
      "id": "buddy_122342",
      "tier": 1,
      "name": "«Небесный архив»",
      "heroId": "exarch-othaar"
    },
    "elise-starseeker": {
      "available": true,
      "id": "buddy_77484",
      "tier": 3,
      "name": "Младший навигатор",
      "heroId": "elise-starseeker"
    }
  }
};if(typeof module!=='undefined')module.exports=data;else root.SEASON_LIBRARY=data;})(typeof globalThis!=='undefined'?globalThis:this);
