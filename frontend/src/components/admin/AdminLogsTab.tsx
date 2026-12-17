import { formatArgusTimestamp } from '../../utils/argusTime'
import React from 'react'
import { Activity, Cpu, Database, Search } from 'lucide-react'
import { clearAdminLogs } from '../../api'
import type { KioskStatsSummary, UnifiedKioskConfig } from '../../types/schedule'
import type { LogEntry } from './types'

interface AdminLogsTabProps {
  monitoringData: any | null
  activeScreensCount: number
  config: UnifiedKioskConfig
  kioskStats: KioskStatsSummary | null
  logConnection: 'connecting' | 'live' | 'rest' | 'unavailable'
  logFilter: string
  setLogFilter: (val: string) => void
  autoscrollLogs: boolean
  setAutoscrollLogs: (val: boolean) => void
  setLogs: React.Dispatch<React.SetStateAction<LogEntry[]>>
  logTerminalRef: React.RefObject<HTMLDivElement | null>
  filteredLogs: LogEntry[]
}

export const AdminLogsTab: React.FC<AdminLogsTabProps> = ({
  monitoringData,
  activeScreensCount,
  config,
  kioskStats,
  logConnection,
  logFilter,
  setLogFilter,
  autoscrollLogs,
  setAutoscrollLogs,
  setLogs,
  logTerminalRef,
  filteredLogs,
}) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Database className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              База данных
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px]">
              Подключено
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">{monitoringData?.database?.total_lessons ?? 0} занятий</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Преподавателей кафедры:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{monitoringData?.database?.total_department_teachers ?? 0}</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>С биометрией:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{monitoringData?.database?.teachers_with_biometrics ?? 0}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              Нейросети и AI
            </span>
            <span className="px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[10px]">
              Активно
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">SCRFD + ArcFace</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>WebSocket клиенты:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{activeScreensCount} экранов</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Порог уверенности:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{config.camera_similarity_threshold.toFixed(2)}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              Визиты к табло
            </span>
            <span className="text-xs text-slate-400">Сегодня</span>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">{kioskStats?.total_today ?? 0} подходов</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>За текущую неделю:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{kioskStats?.total_week ?? 0}</span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Всего фиксаций:</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">{kioskStats?.total_all_time ?? 0}</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col h-[520px]">
        <div className="h-11 px-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between shrink-0 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
            </div>
            <span className="font-mono text-slate-400 font-bold ml-2">
              Консоль событий (/api/v1/admin/ws/logs)
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                logConnection === 'live' || logConnection === 'rest'
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-rose-950 text-rose-400 border border-rose-800'
              }`}
            >
              {{
                connecting: 'Подключение...',
                live: 'Подключено',
                rest: 'Резервное обновление',
                unavailable: 'Логи недоступны',
              }[logConnection]}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3 h-3 text-slate-500 dark:text-slate-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Фильтр записей..."
                value={logFilter}
                onChange={(e) => setLogFilter(e.target.value)}
                className="pl-7 pr-2 py-1 bg-slate-900 border border-slate-800 rounded text-slate-200 text-[11px] focus:outline-none focus:border-sky-500 w-44"
              />
            </div>

            <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoscrollLogs}
                onChange={(e) => setAutoscrollLogs(e.target.checked)}
                className="rounded border-slate-700 bg-slate-800 text-sky-500 dark:text-sky-300"
              />
              <span>Автопрокрутка</span>
            </label>

            <button
              onClick={async () => {
                setLogs([])
                await clearAdminLogs()
              }}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[11px] font-semibold transition"
            >
              Очистить
            </button>
          </div>
        </div>

        <div ref={logTerminalRef} className="flex-1 overflow-y-auto p-4 font-mono text-xs space-y-1 select-text">
          {filteredLogs.length === 0 ? (
            <div className="text-slate-600 dark:text-slate-300 italic">Ожидание записей журнала...</div>
          ) : (
            filteredLogs.map((l, idx) => {
              const isError = l.level === 'ERROR' || l.level === 'CRITICAL'
              const isWarn = l.level === 'WARNING'
              const isInfo = l.level === 'INFO'

              return (
                <div key={idx} className="flex min-w-0 flex-wrap items-start gap-x-2 gap-y-0 leading-relaxed">
                  <span className="text-slate-500 dark:text-slate-400 shrink-0 select-none">[{formatArgusTimestamp(l.timestamp)}]</span>
                  <span
                    className={`font-bold shrink-0 ${
                      isError ? 'text-rose-400' : isWarn ? 'text-amber-400' : isInfo ? 'text-sky-400' : 'text-slate-400'
                    }`}
                  >
                    [{l.level}]
                  </span>
                  <span className={`min-w-0 flex-1 basis-36 ${isError ? 'text-rose-300 font-semibold' : isWarn ? 'text-amber-200' : 'text-slate-300'}`}>
                    {l.message.length > 240 || l.message.includes('\n') ? (
                      <details className="min-w-0">
                        <summary className="cursor-pointer break-all">{l.message.trim().split('\n').pop()?.slice(0, 240)} · Подробнее</summary>
                        <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-all">{l.message}</pre>
                      </details>
                    ) : l.message}
                  </span>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminLogsTab
