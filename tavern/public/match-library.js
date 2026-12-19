(function(root){const data={
  "anomalies": [
    {
      "id": 102046,
      "name": "Два по цене одного",
      "text": "Копия первой купленной карты на каждом ходу.",
      "requiresTribes": [],
      "image": "assets/match/102046.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/102046-double-header/",
      "localRule": false
    },
    {
      "id": 102083,
      "name": "Забитые прилавки",
      "text": "В таверне всегда 7 существ; заклинания предлагаются отдельно.",
      "requiresTribes": [],
      "image": "assets/match/102083.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/102083-packed-stands/",
      "localRule": true
    },
    {
      "id": 102085,
      "name": "Хваткий крюк титанов",
      "text": "Первое существо на каждом ходу покупается бесплатно.",
      "requiresTribes": [],
      "image": "assets/match/102085.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/102085-grapnel-of-the-titans/",
      "localRule": false
    },
    {
      "id": 118670,
      "name": "Конвейер",
      "text": "В конце каждого второго хода вы получаете простую копию крайнего левого существа.",
      "requiresTribes": [],
      "image": "assets/match/118670.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/118670-factory-line/",
      "localRule": false
    },
    {
      "id": 118680,
      "name": "Осмотр на месте",
      "text": "В каждом обычном обновлении таверны появляется дополнительное заклинание.",
      "requiresTribes": [],
      "image": "assets/match/118680.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/118680-lay-of-the-land/",
      "localRule": false
    },
    {
      "id": 118671,
      "name": "Расцвет волшебства",
      "text": "Начиная с 3-го хода, в начале каждого хода вы раскапываете заклинание таверны.",
      "requiresTribes": [],
      "image": "assets/match/118671.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/118671-mystical-blossom/",
      "localRule": false
    },
    {
      "id": 118688,
      "name": "Син'дорайское зеркало",
      "text": "Начиная с 5-го хода, вы получаете копию первого купленного на этом ходу заклинания таверны.",
      "requiresTribes": [],
      "image": "assets/match/118688.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/118688-sindorei-mirror/",
      "localRule": false
    },
    {
      "id": 119749,
      "name": "Мгновенный сбор",
      "text": "В начале матча вы получаете 3 разных существа 2-го уровня.",
      "requiresTribes": [],
      "image": "assets/match/119749.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/119749-instant-warband/",
      "localRule": false
    },
    {
      "id": 102455,
      "name": "Трофеи гладиатора",
      "text": "После победы раскопайте существо вашего уровня таверны. После поражения получите случайное существо уровнем ниже (минимум 1).",
      "requiresTribes": [],
      "image": "assets/match/102455.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/102455-gladiators-spoils/",
      "localRule": false
    },
    {
      "id": 119092,
      "name": "Честь разведчика",
      "text": "Вы начинаете матч с золотым Терпеливым разведчиком на поле.",
      "requiresTribes": [],
      "image": "assets/match/119092.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/119092-scouts-honor/",
      "localRule": false
    }
  ],
  "quests": [
    {
      "id": 89037,
      "name": "Пригласить гостей",
      "text": "Купите 6 существ.",
      "requiresTribes": [],
      "image": "assets/match/89037.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/89037-invite-the-guests/",
      "metric": "buys",
      "target": 6,
      "baseRequirement": true
    },
    {
      "id": 95940,
      "name": "Кому выгодно?",
      "text": "Потратьте 30 золотых.",
      "requiresTribes": [],
      "image": "assets/match/95940.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/95940-follow-the-money/",
      "metric": "spent",
      "target": 30,
      "baseRequirement": true
    },
    {
      "id": 110350,
      "name": "Наполнить котел",
      "text": "Примените 12 заклинаний.",
      "requiresTribes": [],
      "image": "assets/match/110350.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110350-fill-the-cauldron/",
      "metric": "spellsCast",
      "target": 12,
      "baseRequirement": true
    },
    {
      "id": 97743,
      "name": "Раскрыть дело",
      "text": "Совершите существами 15 атак.",
      "requiresTribes": [],
      "image": "assets/match/97743.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/97743-crack-the-case/",
      "metric": "attacks",
      "target": 15,
      "baseRequirement": true
    },
    {
      "id": 92549,
      "name": "Реконструкция убийства",
      "text": "Дождитесь гибели 18 ваших существ.",
      "requiresTribes": [],
      "image": "assets/match/92549.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/92549-reenact-the-murder/",
      "metric": "deaths",
      "target": 18,
      "baseRequirement": true
    },
    {
      "id": 104660,
      "name": "Арестовать подозреваемых",
      "text": "Уничтожьте 18 вражеских существ.",
      "requiresTribes": [],
      "image": "assets/match/104660.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/104660-round-up-the-suspects/",
      "metric": "kills",
      "target": 18,
      "baseRequirement": true
    },
    {
      "id": 89044,
      "name": "Снять отпечатки",
      "text": "Получите в руку 22 карты.",
      "requiresTribes": [],
      "image": "assets/match/89044.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/89044-dust-for-prints/",
      "metric": "cardsAdded",
      "target": 22,
      "baseRequirement": true
    },
    {
      "id": 89643,
      "name": "Собрать подозреваемых",
      "text": "Призовите 16 существ.",
      "requiresTribes": [],
      "image": "assets/match/89643.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/89643-assemble-a-lineup/",
      "metric": "summoned",
      "target": 16,
      "baseRequirement": true
    },
    {
      "id": 104661,
      "name": "Давление на власть",
      "text": "Достигните 35 суммарной атаки армии.",
      "requiresTribes": [],
      "image": "assets/match/104661.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/104661-pressure-the-authorities/",
      "metric": "totalAttack",
      "target": 35,
      "baseRequirement": true
    },
    {
      "id": 92548,
      "name": "Найти орудие убийства",
      "text": "Повысьте характеристики ваших существ 17 раз.",
      "requiresTribes": [],
      "image": "assets/match/92548.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/92548-find-the-murder-weapon/",
      "metric": "buffEvents",
      "target": 17,
      "baseRequirement": true
    }
  ],
  "rewards": [
    {
      "id": 110305,
      "name": "Двуглавая награда",
      "text": "Копия первой купленной на каждом ходу карты.",
      "requiresTribes": [],
      "image": "assets/match/110305.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110305-double-headed-reward/"
    },
    {
      "id": 104818,
      "name": "Окровавленный фолиант",
      "text": "Стоимость покупки существ в таверне равна 2.",
      "requiresTribes": [],
      "image": "assets/match/104818.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/104818-bloodsoaked-tome/"
    },
    {
      "id": 110298,
      "name": "По ту сторону миража",
      "text": "Заклинания таверны дешевле на 1 (минимум 0).",
      "requiresTribes": [],
      "image": "assets/match/110298.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110298-beyond-the-mirage/"
    },
    {
      "id": 110345,
      "name": "Тайник писца",
      "text": "В начале каждого хода вы получаете 3 случайных заклинания таверны.",
      "requiresTribes": [],
      "image": "assets/match/110345.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110345-stash-of-the-scribe/"
    },
    {
      "id": 90916,
      "name": "Тайный камень грехов",
      "text": "После каждой раскопки вы получаете дополнительную копию выбранной карты.",
      "requiresTribes": [],
      "image": "assets/match/90916.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/90916-secret-sinstone/"
    },
    {
      "id": 110299,
      "name": "Темпоральные манипуляции",
      "text": "Ваши заклинания таверны срабатывают ещё раз.",
      "requiresTribes": [],
      "image": "assets/match/110299.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110299-temporal-tampering/"
    },
    {
      "id": 93074,
      "name": "Призрак жертвы",
      "text": "После боя вы получаете простую копию вашего последнего погибшего существа.",
      "requiresTribes": [],
      "image": "assets/match/93074.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/93074-victims-specter/"
    },
    {
      "id": 121945,
      "name": "Невообразимые богатства",
      "text": "Вы получаете кошель с 5 золотыми. Максимум золота увеличивается на 5.",
      "requiresTribes": [],
      "image": "assets/match/121945.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/121945-untold-riches/"
    },
    {
      "id": 89481,
      "name": "Злой двойник",
      "text": "В начале боя призывает копию вашего существа с наибольшим здоровьем, если на поле есть место.",
      "requiresTribes": [],
      "image": "assets/match/89481.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/89481-evil-twin/"
    },
    {
      "id": 89473,
      "name": "Украденное золото",
      "text": "В начале боя крайние левое и правое существа становятся золотыми до конца боя.",
      "requiresTribes": [],
      "image": "assets/match/89473.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/89473-stolen-gold/"
    }
  ],
  "trinkets": [
    {
      "id": "amber_echo_charm",
      "name": "Амулет гулкой пещеры",
      "image": "assets/match/amber_echo_charm.webp",
      "text": "При первой атаке вашего зверя в бою срабатывает предсмертный хрип первого другого союзника с этой способностью.",
      "requiresTribes": ["beast"],
      "stage": "lesser",
      "cost": 2
    },
    {
      "id": 111609,
      "name": "Книга Медива",
      "text": "Сразу и в начале следующих ходов раскопайте заклинание таверны.",
      "requiresTribes": [],
      "image": "assets/match/111609.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/111609-book-of-medivh/",
      "stage": "lesser",
      "cost": 1
    },
    {
      "id": 112002,
      "name": "Разноцветный компас",
      "text": "Сразу и в начале следующих ходов получите существо выбранного типа.",
      "requiresTribes": [],
      "image": "assets/match/112002.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/112002-colorful-compass/",
      "stage": "lesser",
      "cost": 2
    },
    {
      "id": 110991,
      "name": "Мурлочий словарь",
      "text": "После розыгрыша существа крайнее левое существо в руке получает +3/+3.",
      "requiresTribes": [
        "murloc"
      ],
      "image": "assets/match/110991.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/110991-nerglish-phrasebook/",
      "stage": "lesser",
      "cost": 1
    },
    {
      "id": 112399,
      "name": "Уютный гроб",
      "text": "После заклинания таверны ваша нежить навсегда получает +1 к атаке, где бы ни находилась.",
      "requiresTribes": [
        "undead"
      ],
      "image": "assets/match/112399.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/112399-comfy-coffin/",
      "stage": "lesser",
      "cost": 1
    },
    {
      "id": 111448,
      "name": "Гоблинский кошель",
      "text": "В конце вашего хода максимум золота увеличивается на 1.",
      "requiresTribes": [],
      "image": "assets/match/111448.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/111448-goblin-wallet/",
      "stage": "lesser",
      "cost": 1
    },
    {
      "id": 113101,
      "name": "Боб-болванчик",
      "text": "Вы получаете 2 золота. В таверне больше не предлагаются существа 1–2-го уровней.",
      "requiresTribes": [],
      "image": "assets/match/113101.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/113101-bob-blehead/",
      "stage": "lesser",
      "cost": 0
    },
    {
      "id": 111999,
      "name": "Кружка хозяина таверны",
      "text": "После обновления таверны в ней появляется дополнительное существо на уровень выше (максимум 6).",
      "requiresTribes": [],
      "image": "assets/match/111999.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/111999-innkeepers-stein/",
      "stage": "lesser",
      "cost": 1
    },
    {
      "id": 112075,
      "name": "Потрепанная карта сокровищ",
      "text": "Через 2 хода вы получаете 10 золота.",
      "requiresTribes": [],
      "image": "assets/match/112075.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/112075-worn-treasure-map/",
      "stage": "lesser",
      "cost": 0
    },
    {
      "id": 115230,
      "name": "Книга Медива",
      "text": "Сразу и в начале следующих ходов дважды раскопайте заклинание таверны.",
      "requiresTribes": [],
      "image": "assets/match/115230.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/115230-book-of-medivh/",
      "stage": "greater",
      "cost": 2
    },
    {
      "id": 115250,
      "name": "Разноцветный компас",
      "text": "Сразу и в начале следующих ходов получите 2 существ выбранного типа.",
      "requiresTribes": [],
      "image": "assets/match/115250.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/115250-colorful-compass/",
      "stage": "greater",
      "cost": 2
    },
    {
      "id": 115237,
      "name": "Мурлочий словарь",
      "text": "После розыгрыша существа крайнее левое существо в руке получает +6/+6.",
      "requiresTribes": [
        "murloc"
      ],
      "image": "assets/match/115237.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/115237-nerglish-phrasebook/",
      "stage": "greater",
      "cost": 1
    },
    {
      "id": 115226,
      "name": "Уютный гроб",
      "text": "После заклинания таверны ваша нежить навсегда получает +2 к атаке, где бы ни находилась.",
      "requiresTribes": [
        "undead"
      ],
      "image": "assets/match/115226.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/115226-comfy-coffin/",
      "stage": "greater",
      "cost": 4
    },
    {
      "id": 111488,
      "name": "Стальгорнская наковальня",
      "text": "В начале боя характеристики ваших нейтральных существ утраиваются.",
      "requiresTribes": [],
      "image": "assets/match/111488.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/111488-ironforge-anvil/",
      "stage": "greater",
      "cost": 1
    },
    {
      "id": 112988,
      "name": "Чаевые Боба",
      "text": "Вы получаете 4 золота. Максимум золота увеличивается на 4.",
      "requiresTribes": [],
      "image": "assets/match/112988.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/112988-bobs-tip-jar/",
      "stage": "greater",
      "cost": 0
    },
    {
      "id": 120873,
      "name": "Устрашающая наклейка",
      "text": "Ваши эффекты конца хода срабатывают ещё один раз.",
      "requiresTribes": [],
      "image": "assets/match/120873.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/120873-ghastly-sticker/",
      "stage": "greater",
      "cost": 4
    },
    {
      "id": 130874,
      "name": "Вспыхнувшие угли",
      "text": "После обновления таверны удваивает характеристики существа с наибольшим здоровьем в таверне.",
      "requiresTribes": [
        "elemental"
      ],
      "image": "assets/match/130874.png",
      "source": "https://hearthstone.blizzard.com/ru-ru/battlegrounds/130874-upstart-embers/",
      "stage": "greater",
      "cost": 6
    }
  ]
};if(typeof module!=="undefined")module.exports=data;else root.MATCH_LIBRARY=data;})(typeof globalThis!=="undefined"?globalThis:this);
