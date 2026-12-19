(function(root){
"use strict";
const records={
  "blood_gem": {
    "art": "assets/spell-art/blood_gem.jpg",
    "name": "Кровавый самоцвет"
  },
  "craft_attack": {
    "art": "assets/spell-art/craft_attack.jpg",
    "name": "Мини-трезубец"
  },
  "craft_meditation": {
    "art": "assets/spell-art/craft_meditation.jpg",
    "name": "Медитация"
  },
  "craft_rimescale": {
    "art": "assets/spell-art/craft_rimescale.jpg",
    "name": "Морозные чары"
  },
  "craft_shield": {
    "art": "assets/spell-art/craft_shield.jpg",
    "name": "Светящийся гребень"
  },
  "craft_siren": {
    "art": "assets/spell-art/craft_siren.jpg",
    "name": "Зов сирены"
  },
  "craft_strategy": {
    "art": "assets/spell-art/craft_strategy.jpg",
    "name": "Стратегия в развитии"
  },
  "craft_taunt": {
    "art": "assets/spell-art/craft_taunt.jpg",
    "name": "Приманка удильщика"
  },
  "craft_thaumaturgy": {
    "art": "assets/spell-art/craft_thaumaturgy.jpg",
    "name": "Тавматургия"
  },
  "craft_wind": {
    "art": "assets/spell-art/craft_wind.jpg",
    "name": "Подводный транспорт"
  },
  "gem_day": {
    "art": "assets/spell-art/gem_day.jpg",
    "name": "День самоцветов"
  },
  "hero_spell_120259": {
    "art": "assets/spell-art/hero_spell_120259.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +6 к атаке."
  },
  "hero_spell_120260": {
    "art": "assets/spell-art/hero_spell_120260.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +6 к здоровью."
  },
  "hero_spell_120261": {
    "art": "assets/spell-art/hero_spell_120261.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 3 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120262": {
    "art": "assets/spell-art/hero_spell_120262.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +2 к атаке."
  },
  "hero_spell_120263": {
    "art": "assets/spell-art/hero_spell_120263.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +1/+1»."
  },
  "hero_spell_120265": {
    "art": "assets/spell-art/hero_spell_120265.jpg",
    "name": "Ускоренное строительство",
    "text": "Ваш крейсер получает свойство: «Одно улучшение крейсера на каждом ходу можно приобрести бесплатно»."
  },
  "hero_spell_120272": {
    "art": "assets/spell-art/hero_spell_120272.jpg",
    "name": "Укрепленный бункер",
    "text": "Ваш крейсер получает свойство: «В конце вашего хода вы получаете случайный механизм с «Магнетизмом»."
  },
  "hero_spell_120275": {
    "art": "assets/spell-art/hero_spell_120275.jpg",
    "name": "Ракетный модуль",
    "text": "Орудие «Ямато» вашего крейсера срабатывает дважды."
  },
  "hero_spell_120277": {
    "art": "assets/spell-art/hero_spell_120277.jpg",
    "name": "Ультраконденсатор",
    "text": "Ваш крейсер получает «Перерождение» и перерождается с максимальным здоровьем и всеми усилениями."
  },
  "hero_spell_120285": {
    "art": "assets/spell-art/hero_spell_120285.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +8 к атаке."
  },
  "hero_spell_120286": {
    "art": "assets/spell-art/hero_spell_120286.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +11 к атаке."
  },
  "hero_spell_120287": {
    "art": "assets/spell-art/hero_spell_120287.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +15 к атаке."
  },
  "hero_spell_120288": {
    "art": "assets/spell-art/hero_spell_120288.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +20 к атаке."
  },
  "hero_spell_120289": {
    "art": "assets/spell-art/hero_spell_120289.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +28 к атаке."
  },
  "hero_spell_120290": {
    "art": "assets/spell-art/hero_spell_120290.jpg",
    "name": "Усиленные несущие винты",
    "text": "Ваш крейсер получает +40 к атаке."
  },
  "hero_spell_120291": {
    "art": "assets/spell-art/hero_spell_120291.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +8 к здоровью."
  },
  "hero_spell_120292": {
    "art": "assets/spell-art/hero_spell_120292.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +11 к здоровью."
  },
  "hero_spell_120293": {
    "art": "assets/spell-art/hero_spell_120293.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +15 к здоровью."
  },
  "hero_spell_120294": {
    "art": "assets/spell-art/hero_spell_120294.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +20 к здоровью."
  },
  "hero_spell_120295": {
    "art": "assets/spell-art/hero_spell_120295.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +28 к здоровью."
  },
  "hero_spell_120296": {
    "art": "assets/spell-art/hero_spell_120296.jpg",
    "name": "Универсальные приводы",
    "text": "Ваш крейсер получает +40 к здоровью."
  },
  "hero_spell_120297": {
    "art": "assets/spell-art/hero_spell_120297.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 6 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120298": {
    "art": "assets/spell-art/hero_spell_120298.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 9 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120309": {
    "art": "assets/spell-art/hero_spell_120309.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 18 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120310": {
    "art": "assets/spell-art/hero_spell_120310.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 24 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120311": {
    "art": "assets/spell-art/hero_spell_120311.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 30 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120312": {
    "art": "assets/spell-art/hero_spell_120312.jpg",
    "name": "Орудие «Ямато»",
    "text": "Ваш крейсер получает свойство: «Начало боя: наносит 40 ед. урона существу противника с самым высоким здоровьем»."
  },
  "hero_spell_120313": {
    "art": "assets/spell-art/hero_spell_120313.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +3 к атаке."
  },
  "hero_spell_120314": {
    "art": "assets/spell-art/hero_spell_120314.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +4 к атаке."
  },
  "hero_spell_120315": {
    "art": "assets/spell-art/hero_spell_120315.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +5 к атаке."
  },
  "hero_spell_120316": {
    "art": "assets/spell-art/hero_spell_120316.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +6 к атаке."
  },
  "hero_spell_120317": {
    "art": "assets/spell-art/hero_spell_120317.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +8 к атаке."
  },
  "hero_spell_120318": {
    "art": "assets/spell-art/hero_spell_120318.jpg",
    "name": "Дальнобойные орудия",
    "text": "Ваш крейсер получает «Боевой раж»: другие ваши существа получают +10 к атаке."
  },
  "hero_spell_120319": {
    "art": "assets/spell-art/hero_spell_120319.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +2/+2»."
  },
  "hero_spell_120320": {
    "art": "assets/spell-art/hero_spell_120320.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +4/+4»."
  },
  "hero_spell_120321": {
    "art": "assets/spell-art/hero_spell_120321.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +7/+7»."
  },
  "hero_spell_120322": {
    "art": "assets/spell-art/hero_spell_120322.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +10/+10»."
  },
  "hero_spell_120323": {
    "art": "assets/spell-art/hero_spell_120323.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +15/+15»."
  },
  "hero_spell_120324": {
    "art": "assets/spell-art/hero_spell_120324.jpg",
    "name": "Реактор «Кадуцей»",
    "text": "Ваш крейсер получает свойство: «Предсмертный хрип: ваше крайнее левое существо получает +25/+25»."
  },
  "hero_spell_120325": {
    "art": "assets/spell-art/hero_spell_120325.jpg",
    "name": "Ускоренное строительство",
    "text": "Ваш крейсер получает свойство: «Одно улучшение крейсера на каждом ходу можно приобрести бесплатно»."
  },
  "hero_spell_120326": {
    "art": "assets/spell-art/hero_spell_120326.jpg",
    "name": "Ускоренное строительство",
    "text": "Ваш крейсер получает свойство: «Одно улучшение крейсера на каждом ходу можно приобрести бесплатно»."
  },
  "hero_spell_120327": {
    "art": "assets/spell-art/hero_spell_120327.jpg",
    "name": "Ускоренное строительство",
    "text": "Ваш крейсер получает свойство: «Одно улучшение крейсера на каждом ходу можно приобрести бесплатно»."
  },
  "hero_spell_120331": {
    "art": "assets/spell-art/hero_spell_120331.jpg",
    "name": "Укрепленный бункер",
    "text": "Ваш крейсер получает свойство: «В конце вашего хода вы получаете случайный механизм с «Магнетизмом»."
  },
  "hero_spell_120332": {
    "art": "assets/spell-art/hero_spell_120332.jpg",
    "name": "Укрепленный бункер",
    "text": "Ваш крейсер получает свойство: «В конце вашего хода вы получаете случайный механизм с «Магнетизмом»."
  },
  "hero_spell_120333": {
    "art": "assets/spell-art/hero_spell_120333.jpg",
    "name": "Ракетный модуль",
    "text": "Орудие «Ямато» вашего крейсера срабатывает дважды."
  },
  "hero_spell_120334": {
    "art": "assets/spell-art/hero_spell_120334.jpg",
    "name": "Ультраконденсатор",
    "text": "Ваш крейсер получает «Перерождение» и перерождается с максимальным здоровьем и всеми усилениями."
  },
  "hero_spell_122906": {
    "art": "assets/spell-art/hero_spell_122906.jpg",
    "name": "Бананы"
  },
  "hero_spell_122908": {
    "art": "assets/spell-art/hero_spell_122908.jpg",
    "name": "Большой банан"
  },
  "lockbox": {
    "art": "assets/spell-art/lockbox.jpg",
    "name": "Сейф"
  },
  "prize_129192": {
    "art": "assets/spell-art/prize_129192.jpg",
    "name": "Развернутый кодекс"
  },
  "prize_129193": {
    "art": "assets/spell-art/prize_129193.jpg",
    "name": "Цветок магорозы"
  },
  "prize_129197": {
    "art": "assets/spell-art/prize_129197.jpg",
    "name": "Красивый кубок"
  },
  "prize_129198": {
    "art": "assets/spell-art/prize_129198.jpg",
    "name": "Отправные цены"
  },
  "prize_129551": {
    "art": "assets/spell-art/prize_129551.jpg",
    "name": "Кристаллизация"
  },
  "prize_65236": {
    "art": "assets/spell-art/prize_65236.jpg",
    "name": "Случайный подарок"
  },
  "prize_65238": {
    "art": "assets/spell-art/prize_65238.jpg",
    "name": "Эволюция таверны"
  },
  "prize_65246": {
    "art": "assets/spell-art/prize_65246.jpg",
    "name": "Величие Груула"
  },
  "prize_65248": {
    "art": "assets/spell-art/prize_65248.jpg",
    "name": "Похититель времени"
  },
  "prize_65249": {
    "art": "assets/spell-art/prize_65249.jpg",
    "name": "Тренировка"
  },
  "prize_65250": {
    "art": "assets/spell-art/prize_65250.jpg",
    "name": "За счет заведения"
  },
  "prize_65254": {
    "art": "assets/spell-art/prize_65254.jpg",
    "name": "Хорошо пошла"
  },
  "prize_65256": {
    "art": "assets/spell-art/prize_65256.jpg",
    "name": "Бесконечная монетка"
  },
  "prize_65259": {
    "art": "assets/spell-art/prize_65259.jpg",
    "name": "Именем Света"
  },
  "prize_65260": {
    "art": "assets/spell-art/prize_65260.jpg",
    "name": "Высокие ставки"
  },
  "prize_65262": {
    "art": "assets/spell-art/prize_65262.jpg",
    "name": "Я лишь крыса в клетке"
  },
  "prize_65264": {
    "art": "assets/spell-art/prize_65264.jpg",
    "name": "БАНАНЫ"
  },
  "prize_65265": {
    "art": "assets/spell-art/prize_65265.jpg",
    "name": "Верхняя полка"
  },
  "prize_65270": {
    "art": "assets/spell-art/prize_65270.jpg",
    "name": "Скидка для друзей и родни"
  },
  "prize_65274": {
    "art": "assets/spell-art/prize_65274.jpg",
    "name": "Новый счет"
  },
  "prize_65277": {
    "art": "assets/spell-art/prize_65277.jpg",
    "name": "Открытый бар"
  },
  "prize_65380": {
    "art": "assets/spell-art/prize_65380.jpg",
    "name": "Вышибала"
  },
  "prize_66424": {
    "art": "assets/spell-art/prize_66424.jpg",
    "name": "Кость для собаки"
  },
  "prize_66427": {
    "art": "assets/spell-art/prize_66427.jpg",
    "name": "Раскачка"
  },
  "prize_66458": {
    "art": "assets/spell-art/prize_66458.jpg",
    "name": "Ставка Бранна"
  },
  "prize_66460": {
    "art": "assets/spell-art/prize_66460.jpg",
    "name": "Полное превосходство!"
  },
  "prize_66463": {
    "art": "assets/spell-art/prize_66463.jpg",
    "name": "Рекрут"
  },
  "prize_66495": {
    "art": "assets/spell-art/prize_66495.jpg",
    "name": "Завсегдатай"
  },
  "prize_66947": {
    "art": "assets/spell-art/prize_66947.jpg",
    "name": "Все, что блестит"
  },
  "prize_92336": {
    "art": "assets/spell-art/prize_92336.jpg",
    "name": "Очки пожирателя разума"
  },
  "prize_92337": {
    "art": "assets/spell-art/prize_92337.jpg",
    "name": "Гроздь бананов"
  },
  "quest_purse": {
    "art": "assets/spell-art/quest_purse.jpg",
    "name": "Кошель с золотом"
  },
  "season_spell_105276": {
    "art": "assets/spell-art/season_spell_105276.jpg",
    "name": "Посох изобилия",
    "text": "Существа в таверне получают +2/+2 до конца матча."
  },
  "season_spell_110406": {
    "art": "assets/spell-art/season_spell_110406.jpg",
    "name": "Сюрприз Злобной Чешуи",
    "text": "Вы получаете 3 случайных чародейских заклинания."
  },
  "season_spell_117670": {
    "art": "assets/spell-art/season_spell_117670.jpg",
    "name": "Температурный сдвиг",
    "text": "Вы получаете огнеметателя и хладометателя."
  },
  "season_spellcraft_126518": {
    "art": "assets/spell-art/season_spellcraft_126518.jpg",
    "name": "Хрономальный гребень",
    "text": "Существо получает «Божественный щит»."
  },
  "season_spellcraft_127248": {
    "art": "assets/spell-art/season_spellcraft_127248.jpg",
    "name": "Хрономальная стая",
    "text": "Дает существу +2/+2 за каждую вашу нагу."
  },
  "season_spellcraft_127251": {
    "art": "assets/spell-art/season_spellcraft_127251.jpg",
    "name": "Хрономальная электризация",
    "text": "Дает существу +12 к атаке."
  },
  "season_spellcraft_127424": {
    "art": "assets/spell-art/season_spellcraft_127424.jpg",
    "name": "Хрономальная стая",
    "text": "Дает существу +4/+4 за каждую вашу нагу."
  },
  "season_spellcraft_127425": {
    "art": "assets/spell-art/season_spellcraft_127425.jpg",
    "name": "Хрономальная электризация",
    "text": "Дает существу +24 к атаке."
  },
  "season_spellcraft_127851": {
    "art": "assets/spell-art/season_spellcraft_127851.jpg",
    "name": "Хрономальный призыв",
    "text": "Выберите существо. Все существа в таверне превращаются в существ того же типа, сохраняя свой уровень."
  },
  "season_spellcraft_127873": {
    "art": "assets/spell-art/season_spellcraft_127873.jpg",
    "name": "Хрономальный призыв",
    "text": "Выберите существо. Все существа в таверне превращаются в существ того же типа, сохраняя свой уровень."
  },
  "season_spellcraft_128719": {
    "art": "assets/spell-art/season_spellcraft_128719.jpg",
    "name": "Хрономальный гребень",
    "text": "Существо получает «Божественный щит»."
  },
  "spell_103779": {
    "art": "assets/spell-art/spell_103779.jpg",
    "name": "Обдуманная инвестиция"
  },
  "spell_103785": {
    "art": "assets/spell-art/spell_103785.jpg",
    "name": "Склад доспехов"
  },
  "spell_103791": {
    "art": "assets/spell-art/spell_103791.jpg",
    "name": "Укрепление"
  },
  "spell_103793": {
    "art": "assets/spell-art/spell_103793.jpg",
    "name": "Вербовка новобранца"
  },
  "spell_104029": {
    "art": "assets/spell-art/spell_104029.jpg",
    "name": "Нефтяной фонтан"
  },
  "spell_104436": {
    "art": "assets/spell-art/spell_104436.jpg",
    "name": "Монетка таверны"
  },
  "spell_104445": {
    "art": "assets/spell-art/spell_104445.jpg",
    "name": "Защитные обряды"
  },
  "spell_104446": {
    "art": "assets/spell-art/spell_104446.jpg",
    "name": "Пролистывание страниц"
  },
  "spell_104448": {
    "art": "assets/spell-art/spell_104448.jpg",
    "name": "Золотое прикосновение"
  },
  "spell_104472": {
    "art": "assets/spell-art/spell_104472.jpg",
    "name": "Врожденный дар"
  },
  "spell_104494": {
    "art": "assets/spell-art/spell_104494.jpg",
    "name": "Гордость заведения"
  },
  "spell_104502": {
    "art": "assets/spell-art/spell_104502.jpg",
    "name": "Зачарованное лассо"
  },
  "spell_104560": {
    "art": "assets/spell-art/spell_104560.jpg",
    "name": "Перехват инициативы"
  },
  "spell_104601": {
    "art": "assets/spell-art/spell_104601.jpg",
    "name": "Идеальное зрение"
  },
  "spell_105264": {
    "art": "assets/spell-art/spell_105264.jpg",
    "name": "Охотник за головами"
  },
  "spell_105267": {
    "art": "assets/spell-art/spell_105267.jpg",
    "name": "Самоуверенность"
  },
  "spell_105271": {
    "art": "assets/spell-art/spell_105271.jpg",
    "name": "Пропавший чайный сервиз"
  },
  "spell_105276": {
    "art": "assets/spell-art/spell_105276.jpg",
    "name": "Посох изобилия"
  },
  "spell_105664": {
    "art": "assets/spell-art/spell_105664.jpg",
    "name": "Выбор шеф-повара"
  },
  "spell_105667": {
    "art": "assets/spell-art/spell_105667.jpg",
    "name": "Хитрые карманы"
  },
  "spell_105752": {
    "art": "assets/spell-art/spell_105752.jpg",
    "name": "Банан в меню"
  },
  "spell_105903": {
    "art": "assets/spell-art/spell_105903.jpg",
    "name": "Лови яблочко"
  },
  "spell_109230": {
    "art": "assets/spell-art/spell_109230.jpg",
    "name": "Блестящее кольцо"
  },
  "spell_109232": {
    "art": "assets/spell-art/spell_109232.jpg",
    "name": "Азеритовое усиление"
  },
  "spell_110400": {
    "art": "assets/spell-art/spell_110400.jpg",
    "name": "Клонирующая раковина"
  },
  "spell_110407": {
    "art": "assets/spell-art/spell_110407.jpg",
    "name": "Оскверненные пирожные"
  },
  "spell_110412": {
    "art": "assets/spell-art/spell_110412.jpg",
    "name": "Разделка туши"
  },
  "spell_110642": {
    "art": "assets/spell-art/spell_110642.jpg",
    "name": "Конфискация самоцветов"
  },
  "spell_120940": {
    "art": "assets/spell-art/spell_120940.jpg",
    "name": "Морская похлебка"
  },
  "spell_122182": {
    "art": "assets/spell-art/spell_122182.jpg",
    "name": "Полезное вознаграждение"
  },
  "spell_122183": {
    "art": "assets/spell-art/spell_122183.jpg",
    "name": "Враждебное вознаграждение"
  },
  "spell_122184": {
    "art": "assets/spell-art/spell_122184.jpg",
    "name": "Эгоистичное вознаграждение"
  },
  "spell_122185": {
    "art": "assets/spell-art/spell_122185.jpg",
    "name": "Дружеское вознаграждение"
  },
  "spell_122186": {
    "art": "assets/spell-art/spell_122186.jpg",
    "name": "Богатое вознаграждение"
  },
  "spell_122864": {
    "art": "assets/spell-art/spell_122864.jpg",
    "name": "Новый росток"
  },
  "spell_126676": {
    "art": "assets/spell-art/spell_126676.jpg",
    "name": "Кровавый обстрел"
  },
  "spell_126909": {
    "art": "assets/spell-art/spell_126909.jpg",
    "name": "Восточные ветра"
  },
  "spell_127288": {
    "art": "assets/spell-art/spell_127288.jpg",
    "name": "Межвременной поиск"
  },
  "spell_127503": {
    "art": "assets/spell-art/spell_127503.jpg",
    "name": "Потомок Ноздорму"
  },
  "spell_130310": {
    "art": "assets/spell-art/spell_130310.jpg",
    "name": "Поджигание"
  },
  "spell_130311": {
    "art": "assets/spell-art/spell_130311.jpg",
    "name": "Поглощение чар"
  },
  "spell_131152": {
    "art": "assets/spell-art/spell_131152.jpg",
    "name": "Мощь Штормграда"
  },
  "spell_132140": {
    "art": "assets/spell-art/spell_132140.jpg",
    "name": "Разъедающая жижа"
  },
  "spell_132153": {
    "art": "assets/spell-art/spell_132153.jpg",
    "name": "Осквернённая монета"
  },
  "spell_132903": {
    "art": "assets/spell-art/spell_132903.jpg",
    "name": "Методичное сумасшествие"
  },
  "spell_132995": {
    "art": "assets/spell-art/spell_132995.jpg",
    "name": "Могучее дыхание дракона"
  },
  "spell_133371": {
    "art": "assets/spell-art/spell_133371.jpg",
    "name": "Оружейная кузница"
  },
  "spell_133711": {
    "art": "assets/spell-art/spell_133711.jpg",
    "name": "Починка"
  },
  "spell_134496": {
    "art": "assets/spell-art/spell_134496.jpg",
    "name": "Камера подпитки"
  },
  "timewarp_126154": {
    "art": "assets/spell-art/timewarp_126154.jpg",
    "name": "Хрономальная эволюция таверны"
  },
  "timewarp_126157": {
    "art": "assets/spell-art/timewarp_126157.jpg",
    "name": "Хрономалия «За счет заведения»"
  },
  "timewarp_126159": {
    "art": "assets/spell-art/timewarp_126159.jpg",
    "name": "Хрономальная крыса в клетке"
  },
  "timewarp_126165": {
    "art": "assets/spell-art/timewarp_126165.jpg",
    "name": "Хрономальные БАНАНЫ"
  },
  "timewarp_126237": {
    "art": "assets/spell-art/timewarp_126237.jpg",
    "name": "Сила Ал'акира"
  },
  "timewarp_126262": {
    "art": "assets/spell-art/timewarp_126262.jpg",
    "name": "Хрономальный рекрут"
  },
  "timewarp_126266": {
    "art": "assets/spell-art/timewarp_126266.jpg",
    "name": "Сила Элизы"
  },
  "timewarp_126267": {
    "art": "assets/spell-art/timewarp_126267.jpg",
    "name": "Сила Джоржа"
  },
  "timewarp_126269": {
    "art": "assets/spell-art/timewarp_126269.jpg",
    "name": "Сила Дрыжеглота"
  },
  "timewarp_126270": {
    "art": "assets/spell-art/timewarp_126270.jpg",
    "name": "Сила Терона"
  },
  "timewarp_126271": {
    "art": "assets/spell-art/timewarp_126271.jpg",
    "name": "Сила Короля-лича"
  },
  "timewarp_126273": {
    "art": "assets/spell-art/timewarp_126273.jpg",
    "name": "Сила Зефриса"
  },
  "timewarp_126276": {
    "art": "assets/spell-art/timewarp_126276.jpg",
    "name": "Сила Гаффа"
  },
  "timewarp_126397": {
    "art": "assets/spell-art/timewarp_126397.jpg",
    "name": "Хрономальный нефтяной фонтан"
  },
  "timewarp_126398": {
    "art": "assets/spell-art/timewarp_126398.jpg",
    "name": "Хрономальная эволюция"
  },
  "timewarp_126399": {
    "art": "assets/spell-art/timewarp_126399.jpg",
    "name": "Хрономальный склад доспехов"
  },
  "timewarp_126401": {
    "art": "assets/spell-art/timewarp_126401.jpg",
    "name": "Хрономальный труп"
  },
  "timewarp_126404": {
    "art": "assets/spell-art/timewarp_126404.jpg",
    "name": "Хрономальный выбор шеф-повара"
  },
  "timewarp_127324": {
    "art": "assets/spell-art/timewarp_127324.jpg",
    "name": "Хрономальный бобовый стебель"
  },
  "timewarp_127400": {
    "art": "assets/spell-art/timewarp_127400.jpg",
    "name": "Сила Флургла"
  },
  "timewarp_127401": {
    "art": "assets/spell-art/timewarp_127401.jpg",
    "name": "Сила Сильваны"
  },
  "timewarp_127423": {
    "art": "assets/spell-art/timewarp_127423.jpg",
    "name": "Хрономальный клонирователь"
  },
  "timewarp_127513": {
    "art": "assets/spell-art/timewarp_127513.jpg",
    "name": "Хрономальное блюдо дня"
  },
  "timewarp_127706": {
    "art": "assets/spell-art/timewarp_127706.jpg",
    "name": "Хрономальная раковина"
  },
  "timewarp_127709": {
    "art": "assets/spell-art/timewarp_127709.jpg",
    "name": "Хрономальное откровение"
  },
  "timewarp_127774": {
    "art": "assets/spell-art/timewarp_127774.jpg",
    "name": "Хрономальный ритуал"
  },
  "timewarp_127865": {
    "art": "assets/spell-art/timewarp_127865.jpg",
    "name": "Хрономальный озолотитель"
  },
  "timewarp_127965": {
    "art": "assets/spell-art/timewarp_127965.jpg",
    "name": "Хрономальное полное превосходство!"
  },
  "timewarp_127967": {
    "art": "assets/spell-art/timewarp_127967.jpg",
    "name": "Хрономальный новобранец"
  },
  "timewarp_127968": {
    "art": "assets/spell-art/timewarp_127968.jpg",
    "name": "Хрономальное кольцо"
  },
  "timewarp_127970": {
    "art": "assets/spell-art/timewarp_127970.jpg",
    "name": "Хрономальное лассо"
  },
  "timewarp_127972": {
    "art": "assets/spell-art/timewarp_127972.jpg",
    "name": "Хрономальный свиток"
  },
  "timewarp_128015": {
    "art": "assets/spell-art/timewarp_128015.jpg",
    "name": "Хрономальный вор"
  },
  "triple_reward": {
    "art": "assets/spell-art/triple_reward.jpg",
    "name": "Награда за триплет"
  }
};
function localize(spell){if(spell?.kind!=='spell')return spell;const record=records[spell.id];return record?{...spell,...record,name:spell.editorName||record.name||spell.name}:spell;}
function enrich(spells){for(const spell of spells)Object.assign(spell,localize(spell));}
function presentation(spell){
 const u=localize(spell),kind=u.subtype||'tavern',tavern=kind==='tavern',chronum=kind==='timewarp'&&Number.isFinite(u.chronumCost),gold=tavern||kind==='battlecruiserUpgrade';
 const currency=chronum?'chronum':gold?'gold':null;
 const labels={tavern:'Таверна',bloodGem:'Кровавый самоцвет',spellcraft:'Чародейство',prize:'Приз Новолуния',timewarp:'Хрономалия',battlecruiserUpgrade:'Улучшение',hero:'Заклинание',reward:'Награда',special:'Заклинание'};
 return {art:records[u.id]?.art||u.art||null,title:u.name,category:labels[kind]||'Заклинание',currency,cost:chronum?u.chronumCost:(u.buyPrice??u.cost??0),showTier:tavern||kind==='battlecruiserUpgrade',frame:'assets/spells/hs-spell-frame.svg'};
}
const api={localize,enrich,presentation,records};
if(typeof module==='object'&&module.exports)module.exports=api;else root.TAVERN_SPELL_CARDS=api;

})(typeof globalThis!=="undefined"?globalThis:this);
