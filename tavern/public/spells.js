(function(root){
  'use strict';
  const rows=[
    [105752,'Банан в меню',1,1,'buff','friendly','Дайте существу +2/+2.',{a:2,h:2}],
    [103793,'Вербовка новобранца',1,2,'recruit','','Получите случайное существо 1-го уровня.',{level:1}],
    [104502,'Зачарованное лассо',1,2,'lasso','','Получите случайное существо из таверны.'],
    [104436,'Монетка таверны',1,1,'coin','','Получите 1 золото.',{amount:1}],
    [103791,'Укрепление',1,1,'fortify','friendly','Дайте существу +3 здоровья и провокацию.'],
    [122864,'Новый росток',1,3,'discover','','Раскопайте существо 1-го уровня.',{level:1}],
    [105903,'Лови яблочко',1,1,'shopBuff','','Дайте существам в таверне +1/+1.',{a:1,h:1}],
    [105664,'Выбор шеф-повара',2,2,'tribeRecruit','friendly','Выберите существо. Получите случайное существо того же типа вашего уровня таверны или ниже.'],
    [127288,'Межвременной поиск',2,2,'discover','','Раскопайте существо вашего уровня таверны. Оно будет доступно со следующего раунда.',{lock:true}],
    [131152,'Мощь Штормграда',2,2,'stormwind','','Дайте четырём случайным вашим существам +2/+2.'],
    [104029,'Нефтяной фонтан',2,3,'maxGold','','Увеличьте ваш максимум золота на 1 до конца матча.'],
    [104446,'Пролистывание страниц',2,1,'refreshes','','Следующие два обновления таверны бесплатны.'],
    [109230,'Блестящее кольцо',3,2,'armyBuff','','Дайте вашей армии +1/+1.',{a:1,h:1}],
    [103779,'Обдуманная инвестиция',3,1,'investment','','Получите 2 дополнительных золота в следующем раунде.'],
    [105276,'Посох изобилия',3,2,'permanentShop','','Существа в таверне получают +1/+1 сейчас и при следующих обновлениях.'],
    [105267,'Самоуверенность',3,1,'confidence','','После следующего боя получите 3 золота за победу или 1 за ничью.'],
    [120940,'Морская похлебка',3,2,'chowder','friendly','Существо получает +1/+1. Повторяется за каждое уникальное бонусное свойство в вашей армии.'],
    [105667,'Хитрые карманы',3,1,'pockets','friendly','Дайте существу +2/+2. Добавьте или снимите провокацию.'],
    [133711,'Починка',3,2,'buff','friendly','Ваше существо получает +4/+8.',{a:4,h:8}],
    [104445,'Защитные обряды',4,2,'tauntBuff','','Дайте вашим существам с провокацией +3/+3.'],
    [110400,'Клонирующая раковина',4,4,'clone','board','Получите обычную копию вашего существа с его текущими характеристиками.'],
    [132995,'Могучее дыхание дракона',4,2,'dragonBuff','','Ваши существа получают +3/+2. Повторяется для ваших драконов и для ваших существ с божественным щитом.',{requiresTribe:'dragon'}],
    [133371,'Оружейная кузница',4,2,'armyBuff','','Дайте вашей армии +2 атаки.',{a:2,h:0}],
    [103785,'Склад доспехов',5,3,'armor','','Установите вашу броню на 5. Здоровье не меняется.'],
    [104560,'Перехват инициативы',5,3,'initiative','','В начале следующего боя установите здоровье случайного вражеского существа на 1.'],
    [127503,'Потомок Ноздорму',5,2,'doubleAttack','','Удвойте атаку вашего крайнего левого существа только на время следующего боя. В начале нового хода усиление исчезает.'],
    [104448,'Золотое прикосновение',5,5,'goldenShop','','Превратите случайное обычное существо в таверне в золотое.'],
    [110407,'Оскверненные пирожные',5,4,'demonConsume','board','Ваш демон поглощает трёх случайных существ из таверны и получает их характеристики.',{requiresTribe:'demon',targetTribe:'demon'}],
    [104494,'Гордость заведения',5,2,'spellShop','','Обновите таверну, заменив все предложения заклинаниями.'],
    [105264,'Охотник за головами',5,3,'battlecryDiscover','','Раскопайте существо с боевым кличем вашего уровня таверны или ниже.'],
    [104601,'Идеальное зрение',6,2,'setStats','friendly','Установите характеристики существа на 20/20.'],
    [109232,'Азеритовое усиление',6,4,'armyBuff','','Дайте вашей армии +8/+8.',{a:8,h:8}]
  ];
  const spells=rows.map(([officialId,name,tier,cost,spellEffect,target,text,params={}])=>({id:'spell_'+officialId,officialId,name,tier,cost,spellEffect,target,text,...params,kind:'spell',icon:'✧',keywords:[],attack:0,health:0,copies:0,image:'assets/spells/'+officialId+'.png'}));
  const generated=[["blood_gem","Кровавый самоцвет","gem","board","Ваше существо получает +1/+1.","bloodGem",{}],["craft_attack","Подводная сила","craft","friendly","Чародейство: +2 атаки до следующего хода.","spellcraft",{"a":2,"h":0}],["craft_taunt","Рыбное чутьё","craft","friendly","Чародейство: +2/+6 и провокация до следующего хода.","spellcraft",{"a":2,"h":6,"grant":"taunt"}],["craft_wind","Волна силы","craft","friendly","Чародейство: +2/+2. Нага также получает неистовство ветра до следующего хода.","spellcraft",{"a":2,"h":2,"grant":"windfury"}],["spell_132903","Методичное сумасшествие","consumeKeywords","board","Ваш демон поглощает 2 существа таверны и получает их характеристики и бонусные свойства.","tavern",{"targetTribe":"demon","officialId":132903,"tier":4,"cost":2}],["spell_110642","Конфискация самоцветов","stealGems","board","Применяет два кровавых самоцвета к существу. Оно крадет все кровавые самоцветы у соседних существ.","tavern",{"officialId":110642,"tier":4,"cost":1}],["spell_104472","Врожденный дар","naturalBlessing","friendly","Все существа выбранного типа получают +2/+1.","tavern",{"officialId":104472,"tier":4,"cost":2}],["spell_110412","Разделка туши","butchery","board","Уничтожает вашу нежить. Ваша нежить получает +3 атаки до конца матча, где бы она ни находилась.","tavern",{"officialId":110412,"tier":5,"cost":2,"targetTribe":"undead"}],["spell_122186","Богатое вознаграждение","coin","","Вы получаете 2 золотых.","tavern",{"officialId":122186,"tier":3,"cost":2,"amount":2,"bounty":true}],["spell_122183","Враждебное вознаграждение","bountyBuff","","Четыре ваших существа получают +4 атаки.","tavern",{"officialId":122183,"tier":3,"cost":2,"a":4,"h":0,"bounty":true}],["spell_122182","Полезное вознаграждение","bountyBuff","","Четыре ваших существа получают +4 здоровья.","tavern",{"officialId":122182,"tier":3,"cost":2,"a":0,"h":4,"bounty":true}],["spell_122184","Эгоистичное вознаграждение","bountyLeft","","Ваше крайнее левое существо получает +6/+6.","tavern",{"officialId":122184,"tier":3,"cost":2,"a":6,"h":6,"bounty":true}],["spell_122185","Дружеское вознаграждение","bountyTribe","","Вы получаете существо самого распространенного типа в вашей армии.","tavern",{"officialId":122185,"tier":3,"cost":2,"bounty":true}]];
  for(const [id,name,spellEffect,target,text,subtype,params] of generated){spells.push({id,name,spellEffect,target,text,subtype,generated:true,shopEligible:subtype==='tavern',kind:'spell',tier:1,cost:0,keywords:[],attack:0,health:0,copies:0,...params,image:id==='blood_gem'?'assets/related/70136.png':params.officialId?'assets/spells/'+params.officialId+'.png':'',englishArt:id==='blood_gem',icon:subtype==='bloodGem'?'◆':'✦'});}
  for(const s of [{"id":"lockbox","name":"Сейф","spellEffect":"lockbox","subtype":"special","target":"","text":"Нельзя разыграть. Через 5 ходов можно открыть и получить случайное золотое существо с типом.","image":"assets/related/132766.png"},{"id":"gem_day","name":"День самоцветов","spellEffect":"gemDay","subtype":"special","target":"","text":"Выберите эффект: ваши кровавые самоцветы дают еще +1 атаки или +1 здоровья до конца матча.","image":"assets/related/116596.png","playChoices":["Самоцветы: +1 атаки","Самоцветы: +1 здоровья"]},{"id":"spell_130310","name":"Поджигание","spellEffect":"conflagration","subtype":"tavern","target":"friendly","text":"Существо получает +4/+4. Усиливается за каждого разыгранного вами элементаля на этом ходу.","cost":2,"image":"assets/related/130310.png"},{"id":"spell_126676","name":"Кровавый обстрел","spellEffect":"barrage","subtype":"tavern","target":"","text":"После обновления таверны в этом матче существа в ней получают +2/+2 от кровавых самоцветов.","tier":4,"cost":1,"image":"assets/spells/126676.png"}])spells.push({tier:1,cost:0,kind:'spell',keywords:[],attack:0,health:0,copies:0,generated:true,shopEligible:s.id==='spell_126676',...s,englishArt:s.image?.includes('assets/related/')});
  spells.push({id:'triple_reward',name:'Награда за триплет',spellEffect:'tripleReward',subtype:'reward',target:'',text:'Раскопайте существо на уровень выше вашей таверны (максимум 6).',image:'assets/spells/triple-reward.svg',tier:2,cost:0,kind:'spell',keywords:[],attack:0,health:0,copies:0,generated:true,shopEligible:false});
  spells.push({id:'quest_purse',name:'Кошель с золотом',spellEffect:'coin',subtype:'reward',target:'',text:'Получите 5 золотых.',amount:5,tier:1,cost:0,kind:'spell',keywords:[],attack:0,health:0,copies:0,generated:true,shopEligible:false,icon:'🪙',image:''});
  if(typeof module!=='undefined')module.exports=spells;else root.SPELL_LIBRARY=spells;
})(typeof globalThis!=='undefined'?globalThis:this);
