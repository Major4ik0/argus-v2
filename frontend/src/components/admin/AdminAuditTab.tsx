import { formatArgusTimestamp } from '../../utils/argusTime'
import React, { useState } from 'react'
import { ChevronDown, ChevronRight, ClipboardList, Code, RefreshCw } from 'lucide-react'
import type { AuditLogItem } from '../../api'

interface AdminAuditTabProps {
  auditLogs: AuditLogItem[]
  auditTotal: number
  auditPage: number
  auditTotalPages: number
  auditLoading: boolean
  auditDateFrom: string
  setAuditDateFrom: (val: string) => void
  auditDateTo: string
  setAuditDateTo: (val: string) => void
  auditUsername: string
  setAuditUsername: (val: string) => void
  auditActionType: string
  setAuditActionType: (val: string) => void
  auditLevel: string
  setAuditLevel: (val: string) => void
  auditActionTypes: string[]
  loadAuditLogs: (page?: number) => Promise<void> | void
}

const ACTION_TITLES: Record<string, string> = {
  LOGIN_SUCCESS: 'Успешный вход в систему',
  LOGIN_FAILED: 'Неудачная попытка входа',
  LOGOUT: 'Выход из системы',
  SCHEDULE_CREATE: 'Добавление пары в расписание',
  SCHEDULE_UPDATE: 'Изменение занятия в расписании',
  SCHEDULE_MOVE: 'Перенос занятия',
  SCHEDULE_DELETE: 'Удаление занятия из расписания',
  SCHEDULE_SWAP: 'Замена / перенос занятия',
  EXCEL_IMPORT: 'Импорт расписания из Excel',
  EXCEL_ROLLBACK: 'Откат импорта Excel',
  USER_UPSERT: 'Создание / обновление пользователя',
  USER_UPDATE: 'Обновление данных пользователя',
  USER_PERMISSIONS_UPDATE: 'Изменение прав пользователя',
  USER_DELETE: 'Удаление пользователя',
  SECURITY_CONFIG_UPDATE: 'Обновление параметров LDAP/AD',
  DB_CONFIG_UPDATE: 'Изменение настроек базы данных',
  CONFIG_UPDATE: 'Обновление конфигурации терминала',
  KIOSK_SETTINGS_UPDATE: 'Изменение настроек табло',
  KIOSK_RELOAD: 'Перезагрузка экранов табло',
  BIOMETRICS_UPLOAD: 'Загрузка биометрии преподавателя',
  BIOMETRICS_DELETE: 'Удаление биометрии преподавателя',
  CAMERA_UNAVAILABLE: 'Камера недоступна',
  CAMERA_SIGNAL_LOST: 'Потерян сигнал камеры',
  SYNC_EXECUTE: 'Синхронизация с внешней БД СПО',
}

const ROLE_LABELS: Record<string, { label: string; cls: string }> = {
  root: { label: 'root', cls: 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800' },
  admin: { label: 'admin', cls: 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
  laborant: { label: 'laborant', cls: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  user: { label: 'user', cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
  system: { label: 'система', cls: 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
}

const LEVEL_BADGE: Record<string, { label: string; cls: string }> = {
  error: { label: 'Ошибка', cls: 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800' },
  warning: { label: 'Внимание', cls: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  info: { label: 'Инфо', cls: 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
}

function formatHumanDetails(entry: AuditLogItem): string {
  const d = entry.details || {}
  if (typeof d.summary === 'string' && d.summary.trim()) {
    return d.summary.trim()
  }
  if (typeof d.message === 'string' && d.message.trim()) {
    return d.message.trim()
  }

  const parts: string[] = []
  if (d.discipline) parts.push(`Дисциплина: ${d.discipline}`)
  if (d.group_name) parts.push(`Группа: ${d.group_name}`)
  if (d.rooms) parts.push(`Ауд.: ${d.rooms}`)
  if (d.teacher_names) parts.push(`Преподаватель: ${d.teacher_names}`)
  if (d.event_date) parts.push(`Дата: ${d.event_date}`)
  if (d.role) parts.push(`Роль: ${d.role}`)
  if (typeof d.is_active === 'boolean') parts.push(d.is_active ? 'Учетная запись активна' : 'Отключена')
  if (d.ad_server) parts.push(`AD/LDAP сервер: ${d.ad_server}`)
  if (d.ad_domain) parts.push(`Домен: ${d.ad_domain}`)
  if (d.host) parts.push(`БД хост: ${d.host}:${d.port || 5432}`)
  if (d.reason) {
    const reasonMap: Record<string, string> = {
      ldap_invalid_credentials: 'Неверный доменный логин или пароль',
      user_disabled: 'Учетная запись отключена администратором',
    }
    parts.push(reasonMap[String(d.reason)] || `Причина: ${d.reason}`)
  }
  if (Array.isArray(d.keys) && d.keys.length > 0) {
    parts.push(`Изменены параметры: ${d.keys.join(', ')}`)
  }
  if (parts.length > 0) return parts.join(' · ')

  const keys = Object.keys(d)
  if (keys.length === 0) return entry.entity_id ? `Объект: ${entry.entity_type} #${entry.entity_id}` : 'Без дополнительных параметров'
  return `${entry.entity_type}${entry.entity_id ? ` #${entry.entity_id}` : ''}`
}

export const AdminAuditTab: React.FC<AdminAuditTabProps> = ({
  auditLogs,
  auditTotal,
  auditPage,
  auditTotalPages,
  auditLoading,
  auditDateFrom,
  setAuditDateFrom,
  auditDateTo,
  setAuditDateTo,
  auditUsername,
  setAuditUsername,
  auditActionType,
  setAuditActionType,
  auditLevel,
  setAuditLevel,
  auditActionTypes,
  loadAuditLogs,
}) => {
  const [expandedTechIds, setExpandedTechIds] = useState<Record<number, boolean>>({})

  const toggleTech = (id: number) => {
    setExpandedTechIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              <span>Журнал аудита и системных событий</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Понятная история входов, изменений расписания, прав пользователей, сбоев камеры и операций с БД
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAuditLogs(auditPage)}
            disabled={auditLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-lg transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
            <span>Обновить ({auditTotal})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <input
            type="date"
            value={auditDateFrom}
            onChange={(e) => setAuditDateFrom(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            title="Дата с"
          />
          <input
            type="date"
            value={auditDateTo}
            onChange={(e) => setAuditDateTo(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
            title="Дата по"
          />
          <input
            type="text"
            placeholder="Логин или ФИО..."
            value={auditUsername}
            onChange={(e) => setAuditUsername(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          />
          <select
            value={auditActionType}
            onChange={(e) => setAuditActionType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="">Все типы событий</option>
            {auditActionTypes.map((at) => (
              <option key={at} value={at}>
                {ACTION_TITLES[at] ? `${ACTION_TITLES[at]} (${at})` : at}
              </option>
            ))}
          </select>
          <select
            value={auditLevel}
            onChange={(e) => setAuditLevel(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
          >
            <option value="">Все уровни</option>
            <option value="info">Информация</option>
            <option value="warning">Предупреждения</option>
            <option value="error">Ошибки и сбои</option>
          </select>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAuditLogs(1)}
              className="flex-1 px-3 py-1.5 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition"
            >
              Применить
            </button>
            <button
              type="button"
              onClick={() => {
                setAuditDateFrom('')
                setAuditDateTo('')
                setAuditUsername('')
                setAuditActionType('')
                setAuditLevel('')
                setTimeout(() => loadAuditLogs(1), 0)
              }}
              className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-xs rounded-lg transition"
            >
              Сброс
            </button>
          </div>
        </div>

        <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-3">Время</th>
                <th className="py-2.5 px-3">Кто</th>
                <th className="py-2.5 px-3">Событие</th>
                <th className="py-2.5 px-3">Подробности</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 text-xs">
                    {auditLoading ? 'Загрузка записей аудита...' : 'Записи аудита по заданным фильтрам не найдены'}
                  </td>
                </tr>
              ) : (
                auditLogs.map((entry) => {
                  const lvl = LEVEL_BADGE[(entry.level || 'info').toLowerCase()] || LEVEL_BADGE.info
                  const roleMeta = ROLE_LABELS[(entry.actor_role || '').toLowerCase()] || {
                    label: entry.actor_role || 'guest',
                    cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
                  }
                  const actionTitle = ACTION_TITLES[entry.action_type] || entry.action_type
                  const hasTechData = Object.keys(entry.details || {}).length > 0
                  const isOpen = Boolean(expandedTechIds[entry.id])

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70 transition align-top">
                      <td data-label="Время" className="py-2.5 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        <div>{formatArgusTimestamp(entry.created_at)}</div>
                        {entry.ip_address ? (
                          <div className="text-[10px] text-slate-400 mt-0.5">IP: {entry.ip_address}</div>
                        ) : null}
                      </td>
                      <td data-label="Кто" className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {entry.actor_full_name && entry.actor_full_name !== entry.actor_username
                            ? entry.actor_full_name
                            : entry.actor_username}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">{entry.actor_username}</span>
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase ${roleMeta.cls}`}>
                            {roleMeta.label}
                          </span>
                        </div>
                      </td>
                      <td data-label="Событие" className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{actionTitle}</div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${lvl.cls}`}>
                            {lvl.label}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{entry.action_type}</span>
                        </div>
                      </td>
                      <td data-label="Подробности" className="py-2.5 px-3 max-w-xl">
                        <div className="text-slate-700 dark:text-slate-200 leading-relaxed">{formatHumanDetails(entry)}</div>
                        {hasTechData && (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() => toggleTech(entry.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-300 transition"
                            >
                              {isOpen ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                              <Code className="w-3 h-3" />
                              <span>Технические данные</span>
                            </button>
                            {isOpen && (
                              <pre className="mt-1.5 p-2.5 bg-slate-900 text-slate-200 rounded-lg text-[10px] font-mono whitespace-pre-wrap overflow-y-auto max-h-48">
                                {JSON.stringify(
                                  {
                                    entity_type: entry.entity_type,
                                    entity_id: entry.entity_id,
                                    details: entry.details,
                                  },
                                  null,
                                  2
                                )}
                              </pre>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <span>
            Страница {auditPage} из {auditTotalPages} (всего записей: {auditTotal})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={auditPage <= 1 || auditLoading}
              onClick={() => loadAuditLogs(auditPage - 1)}
              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Назад
            </button>
            <button
              type="button"
              disabled={auditPage >= auditTotalPages || auditLoading}
              onClick={() => loadAuditLogs(auditPage + 1)}
              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Вперед
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminAuditTab
