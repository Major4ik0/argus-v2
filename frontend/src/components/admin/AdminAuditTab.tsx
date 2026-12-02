import React from 'react'
import { ClipboardList, RefreshCw } from 'lucide-react'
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
  auditActionTypes: string[]
  loadAuditLogs: (page?: number) => Promise<void> | void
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
  auditActionTypes,
  loadAuditLogs,
}) => {
  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-blue-600" />
              <span>Журнал аудита действий (PostgreSQL public.argus_audit_log)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Фиксация входов/выходов, изменений расписания, импортов Excel, ролей пользователей и операций с БД
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAuditLogs(auditPage)}
            disabled={auditLoading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
            <span>Обновить ({auditTotal})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="date"
            value={auditDateFrom}
            onChange={(e) => setAuditDateFrom(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            title="Дата с"
          />
          <input
            type="date"
            value={auditDateTo}
            onChange={(e) => setAuditDateTo(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            title="Дата по"
          />
          <input
            type="text"
            placeholder="Логин пользователя..."
            value={auditUsername}
            onChange={(e) => setAuditUsername(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          />
          <select
            value={auditActionType}
            onChange={(e) => setAuditActionType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
          >
            <option value="">Все типы действий</option>
            {auditActionTypes.map((at) => (
              <option key={at} value={at}>
                {at}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAuditLogs(1)}
              className="flex-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition"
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
                setTimeout(() => loadAuditLogs(1), 0)
              }}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs rounded-lg transition"
            >
              Сброс
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Время</th>
                <th className="py-2.5 px-3">Пользователь</th>
                <th className="py-2.5 px-3">IP</th>
                <th className="py-2.5 px-3">Действие</th>
                <th className="py-2.5 px-3">Сущность / ID</th>
                <th className="py-2.5 px-3">Детали</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    {auditLoading ? 'Загрузка записей аудита...' : 'Записи аудита по заданным фильтрам не найдены'}
                  </td>
                </tr>
              ) : (
                auditLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70 transition align-top">
                    <td className="py-2 px-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                      {entry.created_at}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="font-bold text-slate-900">{entry.actor_username}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        {entry.actor_role}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {entry.ip_address || '—'}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold">
                        {entry.action_type}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap text-slate-700">
                      <span className="font-medium">{entry.entity_type}</span>
                      {entry.entity_id ? <span className="ml-1 text-slate-400">#{entry.entity_id}</span> : null}
                    </td>
                    <td className="py-2 px-3 font-mono text-[10px] text-slate-600 max-w-md break-all">
                      {Object.keys(entry.details || {}).length > 0 ? JSON.stringify(entry.details) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            Страница {auditPage} из {auditTotalPages} (всего записей: {auditTotal})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={auditPage <= 1 || auditLoading}
              onClick={() => loadAuditLogs(auditPage - 1)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
            >
              Назад
            </button>
            <button
              type="button"
              disabled={auditPage >= auditTotalPages || auditLoading}
              onClick={() => loadAuditLogs(auditPage + 1)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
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
