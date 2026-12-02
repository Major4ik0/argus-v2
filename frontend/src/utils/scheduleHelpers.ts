import type { ScheduleEvent } from '../types/schedule'

export const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]

export const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']

export const PALETTE = [
  '#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#8b5cf6',
  '#14b8a6', '#f43f5e', '#3b82f6', '#84cc16', '#a855f7', '#eab308',
]

export const getTeacherColor = (id: number): string => PALETTE[id % PALETTE.length]

export const getEventPairIndex = (e: ScheduleEvent): number => {
  if (typeof e.pair_index === 'number' && e.pair_index >= 0 && e.pair_index <= 3) {
    return e.pair_index
  }
  if (typeof e.pair_number === 'number' && e.pair_number >= 1 && e.pair_number <= 4) {
    return e.pair_number - 1
  }
  if (typeof e.period_number === 'number' && e.period_number >= 1 && e.period_number <= 4) {
    return e.period_number - 1
  }
  if (e.period_name) {
    if (e.period_name.includes('1-2') || e.period_name.includes('1-я')) return 0
    if (e.period_name.includes('3-4') || e.period_name.includes('2-я')) return 1
    if (e.period_name.includes('5-6') || e.period_name.includes('3-я')) return 2
    if (e.period_name.includes('7-8') || e.period_name.includes('4-я')) return 3
  }
  if (typeof e.period_id === 'number' && e.period_id >= 1 && e.period_id <= 4) {
    return e.period_id - 1
  }
  return 0
}
