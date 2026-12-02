import type { DepartmentFacultyLegend, TeacherWeeklyLesson } from '../types/schedule'

export const DEFAULT_FACULTIES: DepartmentFacultyLegend[] = [
  { name: 'АСУ, РЭС', color: '#FFAAFF' },
  { name: 'ПиПК', color: '#FFFF00' },
  { name: 'СФ', color: '#AAFF00' },
  { name: 'ВВОТП', color: '#95E7FF' },
]

export const BASE_DAYS = [
  { id: 1, name: 'Понедельник', short: 'ПН', isWeekend: false },
  { id: 2, name: 'Вторник', short: 'ВТ', isWeekend: false },
  { id: 3, name: 'Среда', short: 'СР', isWeekend: false },
  { id: 4, name: 'Четверг', short: 'ЧТ', isWeekend: false },
  { id: 5, name: 'Пятница', short: 'ПТ', isWeekend: false },
  { id: 6, name: 'Суббота', short: 'СБ', isWeekend: false },
  { id: 7, name: 'Воскресенье', short: 'ВС', isWeekend: true },
]

export const PAIR_ROWS = [
  { num: 1, name: '1-2', time: '09:00 - 10:35' },
  { num: 2, name: '3-4', time: '10:45 - 12:20' },
  { num: 3, name: '5-6', time: '13:00 - 14:35' },
  { num: 4, name: '7-8', time: '14:45 - 16:20' },
]

export const findLesson = (
  lessons: TeacherWeeklyLesson[] | undefined,
  dayId: number,
  periodNum: number,
  dayDateDdMm?: string,
  orderedDateSet?: Set<string>
): TeacherWeeklyLesson | undefined => {
  if (!lessons || !Array.isArray(lessons)) return undefined
  if (
    dayDateDdMm &&
    orderedDateSet &&
    lessons.some((l: any) => l.date_str && orderedDateSet.has(String(l.date_str).slice(0, 5)))
  ) {
    const byDate = lessons.find((l: any) => {
      const lDate = l.date_str ? String(l.date_str).slice(0, 5) : ''
      const lPair = Number(l.pair_number ?? l.period_num ?? l.pair)
      return lDate === dayDateDdMm && lPair === periodNum
    })
    if (byDate) return byDate
    return undefined
  }
  return lessons.find((l: any) => {
    const lDow = Number(l.day_of_week ?? l.day ?? l.nday)
    const lPair = Number(l.pair_number ?? l.period_num ?? l.pair)
    return lDow === dayId && lPair === periodNum
  })
}
