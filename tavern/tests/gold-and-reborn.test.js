'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const engine = require('../engine');

function prepareMatch(hero) {
  const room = engine.room('TEST', 75, () => .5, {anomalies: false, quests: false});
  const player = engine.player('Игрок');
  const opponent = engine.player('Соперник');
  player.hero = hero;
  room.players.push(player, opponent);
  room.activeTribes = ['undead', 'beast', 'mech', 'murloc', 'dragon'];
  engine.nextRecruit(room);
  return {room, player, opponent};
}

test('«Потомок Ноздорму» удваивает атаку на один бой даже у Таресгосы', () => {
  const {room, player, opponent} = prepareMatch('forest-lord-cenarius');
  const definition = Object.values(engine.catalog).find(card => card.ruleId === 72062);
  const minion = engine.unit(room, definition.id);
  const baseAttack = minion.attack;
  player.board = [minion];
  opponent.board = [engine.token(room, 'beast', 0, 1)];
  const spell = engine.spellUnit(room, 'spell_127503');
  player.hand.push(spell);
  engine.action(room, player, 'cast', {uid: spell.uid});

  assert.equal(minion.attack, baseAttack);
  const combat = engine.combat(room, player, opponent);
  assert.equal(combat.frames[0].teams[0][0].attack, baseAttack * 2);
  assert.equal(minion.attack, baseAttack);

  engine.nextRecruit(room);
  const nextCombat = engine.combat(room, player, opponent);
  assert.equal(nextCombat.frames[0].teams[0][0].attack, baseAttack);
  assert.equal(minion.attack, baseAttack);
});

test('Кенарий получает постоянную прибавку уже в следующем раунде', () => {
  const {room, player, opponent} = prepareMatch('forest-lord-cenarius');
  assert.equal(player.gold, 3);
  engine.action(room, player, 'power');
  assert.equal(player.gold, 0);
  assert.equal(engine.view(room, player).me.maxGold, 11);

  engine.nextRecruit(room);
  assert.equal(player.gold, 5);
  assert.equal(opponent.gold, 4);
  assert.equal(engine.view(room, player).me.roundGold, 5);
  engine.action(room, player, 'power');
  engine.nextRecruit(room);
  assert.equal(player.gold, 7);
  while (room.round < 10) engine.nextRecruit(room);
  assert.equal(player.gold, 12);
  assert.equal(opponent.gold, 10);
});

test('Тюремщик сначала запускает хрип и затем перерождение', () => {
  const {room, player} = prepareMatch('the-jailer');
  player.tier = 2;
  const summoner = engine.unit(room, 'undead_lich');
  player.board.push(summoner);
  engine.action(room, player, 'power', {uid: summoner.uid});

  const [revived, knight] = player.board;
  assert.equal(player.board.length, 2);
  assert.equal(knight.ruleId, 95261);
  assert.equal(revived.id, summoner.id);
  assert.notEqual(revived.uid, summoner.uid);
  assert.equal(revived.health, 1);
  assert.equal(revived.keywords.includes('reborn'), false);
  assert.equal(revived.deathrattle, true);
  assert.equal(player.stats.deaths, 1);
  assert.equal(player.hs.deathrattles, 1);
});

test('«Разделка туши» возвращает нежить без хрипа и сохраняет усиление атаки', () => {
  const {room, player} = prepareMatch('forest-lord-cenarius');
  const rider = engine.unit(room, 'undead_abomination');
  const spell = engine.spellUnit(room, 'spell_110412');
  player.board.push(rider);
  player.hand.push(spell);
  engine.action(room, player, 'cast', {uid: spell.uid, target: rider.uid});

  const [revived] = player.board;
  assert.equal(player.board.length, 1);
  assert.equal(revived.attack, rider.attack + 3);
  assert.equal(revived.health, 1);
  assert.equal(revived.keywords.includes('reborn'), false);
  assert.equal(player.hs.deathrattles || 0, 0);
});

test('хрип, заполнивший поле, занимает место перед перерождением', () => {
  const {room, player} = prepareMatch('the-jailer');
  player.tier = 2;
  const summoner = engine.unit(room, 'undead_lich');
  player.board = [summoner, ...Array.from({length: 6}, () => engine.token(room, 'beast', 1, 1))];
  engine.action(room, player, 'power', {uid: summoner.uid});

  assert.equal(player.board.length, 7);
  assert.equal(player.board.some(unit => unit.ruleId === 95261), true);
  assert.equal(player.board.some(unit => unit.id === summoner.id), false);
  assert.equal(player.hs.deathrattles, 1);
});

test('удвоение хрипов призывает двух рыцарей и возвращает одну призывательницу', () => {
  const {room, player} = prepareMatch('the-jailer');
  player.tier = 2;
  const titus = Object.values(engine.catalog).find(card => card.ruleId === 97408);
  const summoner = engine.unit(room, 'undead_lich');
  player.board = [summoner, engine.unit(room, titus.id)];
  engine.action(room, player, 'power', {uid: summoner.uid});

  assert.equal(player.board.filter(unit => unit.ruleId === 95261).length, 2);
  assert.equal(player.board.filter(unit => unit.id === summoner.id).length, 1);
  assert.equal(player.stats.deaths, 1);
  assert.equal(player.hs.deathrattles, 2);
});

test('в бою перерождение без хрипа имеет собственную запись', () => {
  const {room, player, opponent} = prepareMatch('forest-lord-cenarius');
  player.board = [engine.unit(room, 'undead_abomination')];
  opponent.board = [engine.token(room, 'beast', 5, 1)];
  const {frames} = engine.combat(room, player, opponent);
  const event = frames.find(frame => frame.text === 'Перерождение');
  assert.ok(event);
  assert.equal(event.teams[0][0].health, 1);
  assert.equal(event.teams[0][0].keywords.includes('reborn'), false);
  assert.equal(player.hs.deathrattles || 0, 0);
});
