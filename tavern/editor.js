'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const data = require('./public/data');
const {apply, catalogFields, abilityTriggers, abilityActions, rules, effectDefinition} = require('./public/game-settings');

const ruleLimits = {
  seconds: [10, 300], heroHealth: [1, 200], heroArmor: [0, 100],
  startingGold: [0, 30], maxGold: [1, 30], goldPerRound: [0, 10],
  buyCost: [0, 20], rollCost: [0, 20],
};
const limits = {attack: [0, 999], health: [1, 999], tier: [1, 7], armor: [0, 100], cost: [0, 30]};
const artDirectory = 'assets/editor-art/';
const artPattern = /^[a-f0-9]{64}\.(webp|jpg|png)$/;
const imageLimit = 1024 * 1024;
const groups = {
  cards: new Map([...data.cards, ...data.generatedMinions].map(entry => [entry.id, entry])),
  heroes: new Map(data.heroes.map(entry => [entry.id, entry])),
  spells: new Map(data.spells.map(entry => [entry.id, entry])),
};

function invalid(message) {
  throw new Error(message);
}

function integer(value, [min, max], field) {
  if (!Number.isInteger(value) || value < min || value > max) {
    invalid(`Поле «${field}» должно быть целым числом от ${min} до ${max}.`);
  }
  return value;
}

function editedRules(fields) {
  for (const key of Object.keys(fields)) if (!Object.hasOwn(rules, key)) invalid('Неизвестное правило.');
  const result = {...rules, ...fields};
  for (const [key, value] of Object.entries(result)) {
    if (value === null && rules[key] === null) continue;
    integer(value, ruleLimits[key], key);
  }
  if (result.startingGold > result.maxGold) invalid('Начальное золото превышает максимум.');
  return result;
}

function ability(value) {
  if (!value || !abilityTriggers.includes(value.trigger) || !abilityActions.includes(value.action)) invalid('Выберите событие и эффект.');
  const {trigger, action} = value;
  if (trigger === 'death' && action !== 'army') invalid('После гибели можно усилить выжившую армию.');
  return action === 'gold'
    ? {trigger, action, amount: integer(value.amount, [1, 20], 'золото')}
    : {trigger, action, attack: integer(value.attack, [0, 99], 'атака'), health: integer(value.health, [0, 99], 'здоровье')};
}

function editedEntry(group, fields, initial) {
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!catalogFields[group].includes(key)) invalid('Неизвестное поле каталога.');
    if (value === null) {
      result[key] = null;
    } else if (key === 'name' || key === 'editorText' || key === 'editorGoldenText') {
      if (typeof value !== 'string' || value.length > (key === 'name' ? 100 : 600) || (key === 'name' && !value.trim())) invalid('Проверьте длину текста.');
      result[key] = value.trim();
    } else if (key === 'tribe') {
      if (!['all', 'neutral', ...Object.keys(data.tribes)].includes(value)) invalid('Неизвестный тип существа.');
      result[key] = value;
    } else if (key === 'keywords') {
      if (!Array.isArray(value) || value.some(item => !Object.hasOwn(data.keywords, item))) invalid('Неизвестное боевое свойство.');
      result[key] = [...new Set(value)];
    } else if (key === 'season15Rotated') {
      if (typeof value !== 'boolean' || !data.cards.some(card => card.id === initial.id) || initial.pendingRule) invalid('Ротация доступна для карт с реализованными правилами.');
      result[key] = value;
    } else if (key === 'activationCost') {
      if (!Number.isInteger(initial.activationCost)) invalid('У карты отсутствует активируемая способность.');
      result[key] = integer(value, [0, 30], key);
    } else if (group === 'spells' && ['a','h','amount'].includes(key)) {
      if (!Number.isInteger(initial[key])) invalid('Этот параметр отсутствует у заклинания.');
      result[key] = integer(value, [Math.min(0,initial[key]),Math.max(99,initial[key])], key);
    } else if (['params', 'normalParams', 'goldParams'].includes(key)) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Некорректные параметры способности.');
      const original = initial[key] || {};
      result[key] = {...original};
      for (const [parameter, number] of Object.entries(value)) {
        const base = original[parameter];
        if (!Number.isInteger(base)) {
          if (JSON.stringify(number) !== JSON.stringify(base)) invalid('Этот параметр задаётся игровым движком.');
          continue;
        }
        result[key][parameter] = integer(number, [Math.min(0, base), Math.max(99, base)], parameter);
      }
    } else if (key === 'editorAbility') {
      result[key] = ability(value);
    } else {
      result[key] = integer(value, group === 'heroes' && key === 'health' ? ruleLimits.heroHealth : limits[key], key);
    }
  }
  return result;
}

function image(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9+/]+={0,2}$/.test(value)) invalid('Некорректный файл изображения.');
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length > imageLimit || bytes.toString('base64') !== value) invalid('Допустимый размер файла — до 1 МБ.');
  const ascii = (start, end) => bytes.toString('ascii', start, end);
  let extension;
  if (bytes.length >= 24 && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' && ascii(12, 16) === 'IHDR') extension = 'png';
  if (bytes.length >= 12 && bytes.subarray(0, 3).toString('hex') === 'ffd8ff' && bytes.subarray(-2).toString('hex') === 'ffd9') extension = 'jpg';
  if (bytes.length >= 20 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP' && bytes.readUInt32LE(4) === bytes.length - 8) extension = 'webp';
  if (!extension) invalid('Выберите файл PNG, JPEG или WebP.');
  return {bytes, filename: createHash('sha256').update(bytes).digest('hex') + '.' + extension};
}

function artwork(group, entry) {
  if (group === 'cards') return data.creatureArt[entry.id] || entry.portraitImage || entry.image;
  if (group === 'heroes') return entry.image;
  return data.spellArt[entry.id] || entry.art;
}

function create(directory) {
  const configPath = path.join(directory, 'configuration.json');
  const imagesPath = path.join(directory, 'images');
  const defaults = Object.fromEntries(Object.entries(groups).map(([group, entries]) =>
    [group, new Map([...entries].map(([id, entry]) => [id, structuredClone(entry)]))]));
  const defaultArt = Object.fromEntries(['creatureArt', 'goldenCreatureArt', 'deityArt', 'spellArt'].map(key => [key, {...data[key]}]));
  let config = {revision: 0};
  try {
    config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  function applyConfig(next, previous = {}) {
    for (const [group, entries] of Object.entries(groups)) {
      for (const id of new Set([...Object.keys(previous[group] || {}), ...Object.keys(next[group] || {})])) {
        const entry = entries.get(id), initial = defaults[group].get(id);
        if (!entry || !initial) continue;
        const fields = [...catalogFields[group], 'tribes', 'image', 'cardImage', 'editorName', 'editorGeneratedText', 'editorGeneratedGoldenText'];
        for (const field of fields) {
          if (Object.hasOwn(initial, field)) entry[field] = structuredClone(initial[field]);
          else delete entry[field];
        }
      }
    }
    for (const hero of data.heroes) {
      const initial = defaults.heroes.get(hero.id);
      hero.health = initial.health;
      hero.armor = initial.armor;
    }
    for (const [key, values] of Object.entries(defaultArt)) {
      for (const id of Object.keys(data[key])) delete data[key][id];
      Object.assign(data[key], values);
    }
    apply(data, next);
  }
  applyConfig(config);

  function catalog(group) {
    if (!Object.hasOwn(groups, group)) invalid('Неизвестный раздел каталога.');
    const stock = new Set(data.cards.map(card => card.id));
    return [...groups[group].values()].map(entry => {
      const fields = Object.fromEntries(catalogFields[group].map(field => [field, entry[field]]));
      return {
        id: entry.id, ...fields, art: artwork(group, entry),
        baseEffect: group === 'cards' ? effectDefinition(defaults[group].get(entry.id)) : undefined,
        goldenArt: group === 'cards' ? data.goldenCreatureArt[entry.id] : undefined,
        originalGoldenArt: group === 'cards' ? defaultArt.goldenCreatureArt[entry.id] : undefined,
        text: entry.text, active: group !== 'cards' || stock.has(entry.id) && !entry.season15Rotated && !entry.pendingRule,
        canRotate: group === 'cards' && stock.has(entry.id) && !entry.pendingRule,
        subtype: entry.subtype, powerTitle: entry.title, passive: entry.passive, tribes: entry.tribes, goldenText: entry.goldenText,
        originalArt: group === 'cards' ? defaultArt.creatureArt[entry.id] || defaults[group].get(entry.id).portraitImage || defaults[group].get(entry.id).image :
          group === 'heroes' ? defaults[group].get(entry.id).image : defaultArt.spellArt[entry.id] || defaults[group].get(entry.id).art,
        overrides: config[group]?.[entry.id] || {},
      };
    });
  }

  function save(request) {
    if (request.revision !== config.revision) {
      const error = new Error('Настройки уже изменились. Обновите редактор.');
      error.status = 409;
      throw error;
    }
    const {group, id, fields = {}, art} = request;
    let upload;
    const next = {...config, revision: config.revision + 1};
    if (group === 'rules') {
      next.rules = request.reset ? {...rules} : editedRules({...config.rules, ...fields});
    } else {
      if (!Object.hasOwn(groups, group) || !groups[group].has(id)) invalid('Запись каталога не найдена.');
      const changes = {...config[group]?.[id], ...editedEntry(group, fields, defaults[group].get(id))};
      if (art === null) delete changes.art;
      if (art && !request.reset) {
        upload = image(art);
        changes.art = artDirectory + upload.filename;
      }
      for (const [key, value] of Object.entries(changes)) if (value === null) delete changes[key];
      next[group] = {...config[group]};
      if (request.reset || !Object.keys(changes).length) delete next[group][id];
      else next[group][id] = changes;
    }
    fs.mkdirSync(directory, {recursive: true});
    if (upload) {
      fs.mkdirSync(imagesPath, {recursive: true});
      const target = path.join(imagesPath, upload.filename);
      if (!fs.existsSync(target)) {
        const temporary = target + '.' + randomUUID() + '.tmp';
        try {
          fs.writeFileSync(temporary, upload.bytes, {flag: 'wx'});
          fs.renameSync(temporary, target);
        } finally {
          fs.rmSync(temporary, {force: true});
        }
      }
    }
    const temporary = configPath + '.' + randomUUID() + '.tmp';
    try {
      fs.writeFileSync(temporary, JSON.stringify(next), {flag: 'wx'});
      fs.renameSync(temporary, configPath);
    } finally {
      fs.rmSync(temporary, {force: true});
    }
    applyConfig(next, config);
    config = next;
    return read(group);
  }

  function read(group) {
    return {
      revision: config.revision, rules: {...data.rules},
      ...(group === 'rules' ? {} : {entries: catalog(group)}),
      ...(group === 'cards' ? {tribes: data.tribes, keywords: data.keywords} : {}),
    };
  }

  return {
    read, save, configuration: () => config,
    artPath: name => name.startsWith(artDirectory) && artPattern.test(name.slice(artDirectory.length))
      ? path.join(imagesPath, name.slice(artDirectory.length)) : null,
  };
}

module.exports = {create};
