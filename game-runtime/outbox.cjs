'use strict';

const {randomUUID} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

// One immutable batch in transit, one accumulator. Never accept event text
// from clients. Bounds depend only on this vocabulary, not on polling delays.
const kinds = new Set([
  'Создание комнаты', 'Закрытие комнаты', 'Начало матча', 'Завершение матча',
  'Лимит комнат', 'Лимит игроков',
  'Подключение', 'Отключение игрока', 'Ошибка записи', 'Сбой', 'Зависание',
]);

function validCounts(counts) {
  return counts && typeof counts === 'object' && !Array.isArray(counts) &&
    Object.entries(counts).every(([name, count]) =>
      kinds.has(name) && Number.isSafeInteger(count) && count > 0);
}

class Outbox {
  constructor(file) {
    this.file = file;
    this.pending = null;
    this.next = {};
    this.failed = false;
    if (!file) return;
    try {
      const {pending, next} = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!validCounts(next) || (pending !== null && (
        !/^[a-f0-9-]{36}$/.test(pending.id) || !validCounts(pending.counts)
      ))) throw Error('Invalid event batch');
      this.pending = pending;
      this.next = next;
    } catch (error) {
      if (error.code !== 'ENOENT') this.failed = true;
    }
  }

  persist() {
    if (!this.file) return;
    const tmp = this.file + '.tmp';
    try {
      fs.mkdirSync(path.dirname(this.file), {recursive:true, mode:0o700});
      fs.writeFileSync(tmp, JSON.stringify({pending:this.pending, next:this.next}), {mode:0o600});
      fs.renameSync(tmp, this.file);
    } catch {
      // A broken volume must not block a game. Keep retrying the same
      // in-memory batch and report the failure through the private channel.
      this.failed = true;
    }
  }

  notice(name, count=1) {
    if (!kinds.has(name) || !Number.isSafeInteger(count) || count < 1) return;
    this.next[name] = Math.min(Number.MAX_SAFE_INTEGER, (this.next[name] || 0) + count);
    this.persist();
  }

  poll(ack) {
    let changed = false;
    if (this.pending && this.pending.id === ack) {
      this.pending = null;
      changed = true;
    }
    if (this.failed) {
      this.next['Ошибка записи'] = 1;
      this.failed = false;
      changed = true;
    }
    if (!this.pending && Object.keys(this.next).length) {
      this.pending = {id: randomUUID(), counts:this.next};
      this.next = {};
      changed = true;
    }
    if (changed) this.persist();
    return this.pending;
  }
}

module.exports = {Outbox};
