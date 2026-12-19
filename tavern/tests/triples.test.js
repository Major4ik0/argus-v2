'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const engine = require('../engine');

function prepareTavern() {
  const room = engine.room('TEST', 75, () => .5, {anomalies: false, quests: false});
  const player = engine.player('Игрок');
  room.players.push(player, engine.player('Соперник'));
  engine.nextRecruit(room);
  return {room, player};
}

test('золочение в таверне даёт награду только после покупки и первого розыгрыша', () => {
  const {room, player} = prepareTavern();
  const minion = engine.unit(room, 'undead_skeleton');
  const spell = engine.spellUnit(room, 'spell_104448');
  player.shop = [minion];
  player.hand.push(spell);
  engine.action(room, player, 'cast', {uid: spell.uid});
  assert.equal(minion.golden, true);
  assert.equal(player.hand.length, 0);

  engine.action(room, player, 'buy', {uid: minion.uid});
  assert.deepEqual(player.hand, [minion]);
  engine.action(room, player, 'play', {uid: minion.uid});
  assert.equal(player.hand.filter(card => card.id === 'triple_reward').length, 1);
  assert.equal(player.hand[0].level, 2);

  player.hand.push(player.board.pop());
  engine.action(room, player, 'play', {uid: minion.uid});
  assert.equal(player.hand.filter(card => card.id === 'triple_reward').length, 1);
});

test('золочение уже разыгранной карты сохраняет прежнее правило', () => {
  const {room, player} = prepareTavern();
  const minion = engine.unit(room, 'undead_skeleton');
  player.board.push(minion);
  engine.season().golden(room, player, minion);
  player.hand.push(player.board.pop());
  engine.action(room, player, 'play', {uid: minion.uid});
  assert.equal(player.hand.length, 0);
});

test('после хрипа из четырёх скелетов три уходят в золотую карту, один остаётся на поле', () => {
  const {room, player} = prepareTavern();
  const minion = engine.unit(room, 'undead_skeleton', true);
  const butchery = engine.spellUnit(room, 'spell_110412');
  player.board.push(minion);
  player.hand.push(butchery);
  engine.action(room, player, 'cast', {uid: butchery.uid, target: minion.uid});

  assert.equal(player.board.length, 1);
  assert.equal(player.board[0].name, 'Скелет');
  assert.equal(player.board[0].golden, false);
  assert.equal(player.board[0].attack, 4);
  const [golden] = player.hand;
  assert.equal(golden.name, 'Скелет');
  assert.equal(golden.golden, true);
  assert.deepEqual([golden.attack, golden.health, golden.copies], [5, 2, 0]);

  engine.action(room, player, 'play', {uid: golden.uid});
  assert.equal(player.hand.filter(card => card.id === 'triple_reward').length, 1);
});

test('скелеты ждут свободного места в руке и не смешиваются с другими жетонами нежити', () => {
  const {room, player} = prepareTavern();
  const skeletons = Array.from({length: 3}, () => engine.token(room, 'undead'));
  const hand = {...engine.token(room, 'undead', 2, 1), name: 'Рука Отрекшейся'};
  player.board.push(...skeletons, hand);
  player.hand = Array.from({length: 10}, () => engine.spellUnit(room, 'spell_104448'));
  engine.mergeTriples(room, player);
  assert.deepEqual(player.board, [...skeletons, hand]);

  player.hand.pop();
  engine.mergeTriples(room, player);
  assert.deepEqual(player.board, [hand]);
  assert.equal(player.hand.at(-1).golden, true);
});
