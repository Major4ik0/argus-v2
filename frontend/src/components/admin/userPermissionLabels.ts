import type { AdminPermissions } from './types'

export const ACTION_PERMS: Array<[keyof AdminPermissions, string]> = [
  ['can_view_admin', 'Вход в админку'],
  ['can_edit_schedule', 'Правка расписания'],
  ['can_manage_kiosk', 'Камера и киоск'],
  ['can_manage_theming', 'Темы и цвета'],
  ['can_view_kafedra', 'Личный состав'],
  ['can_view_journal', 'Эл. журнал'],
]

export const TAB_PERMS: Array<[keyof AdminPermissions, string]> = [
  ['tab_screen', 'Табло'],
  ['tab_camera', 'Камера'],
  ['tab_schedule', 'Расписание'],
  ['tab_tables', 'Таблицы БД'],
  ['tab_sync', 'Импорт БД'],
  ['tab_monitoring', 'Мониторинг'],
  ['tab_logs', 'Логи'],
  ['tab_audit', 'Аудит'],
  ['tab_security', 'Доступ'],
]
