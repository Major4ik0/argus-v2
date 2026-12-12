import { formatArgusTimestamp } from '../../utils/argusTime'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Database,
  HardDrive,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
  WifiOff,
  Clock,
} from 'lucide-react'
import { fetchAdminHealthStatus, type AdminHealthStatus } from '../../api'

export const AdminMonitoringTab: React.FC = () => {
  const [health, setHealth] = useState<AdminHealthStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const pending = useRef<AbortController | null>(null)
  const loadHealth = useCallback(async () => {
    if (pending.current) return
    const request = new AbortController()
    pending.current = request
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminHealthStatus(request.signal)
      if (request.signal.aborted) return
      setHealth(data)
    } catch (err: any) {
      if (!request.signal.aborted) setError(err?.response?.data?.detail || 'Не удалось получить статус систем')
    } finally {
      if (!request.signal.aborted) {
        pending.current = null
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadHealth()
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [loadHealth])

  useEffect(() => {
    if (!autoRefresh) return
    const timer = setInterval(loadHealth, 15000)
    return () => clearInterval(timer)
  }, [autoRefresh, loadHealth])

  const diskPct = health?.disk?.used_pct ?? 0
  const diskBarColor =
    diskPct >= 90 ? 'bg-rose-500' : diskPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Заголовок и кнопки */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-700 dark:text-sky-300" />
            <span>Мониторинг сервисов и инфраструктуры АРГУС</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Состояние AD/LDAP, видеокамеры и RTSP, последней синхронизации со СПО, диска и ошибок ({formatArgusTimestamp(health?.timestamp) || '—'})
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded text-sky-700 dark:text-sky-300"
            />
            <span>Автообновление (15с)</span>
          </label>
          <button
            type="button"
            onClick={loadHealth}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-sky-700 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Проверить сейчас</span>
          </button>
        </div>
      </div>

      {health?.clock && (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs">
          <div><dt>UTC</dt><dd className="font-mono">{health.clock.utc}</dd></div>
          <div><dt>{health.clock.timezone}</dt><dd className="font-mono">{health.clock.local}</dd></div>
          <div><dt>Часовой пояс PostgreSQL</dt><dd className="font-mono">{health.clock.postgres_timezone}</dd></div>
        </dl>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      {/* Основные карточки */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. AD / LDAP */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              <ShieldCheck className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              <span>AD / LDAP</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                health?.ad_ldap?.reachable
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              {health?.ad_ldap?.reachable ? 'Доступен' : 'Недоступен'}
            </span>
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
            {health?.ad_ldap?.server || 'Не настроен'}:{health?.ad_ldap?.port ?? 389}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Домен:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{health?.ad_ldap?.domain || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span>Отклик TCP:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {health?.ad_ldap?.latency_ms != null ? `${health.ad_ldap.latency_ms} мс` : '—'}
              </span>
            </div>
            {health?.ad_ldap?.error && (
              <div className="text-[10px] text-rose-600 dark:text-rose-300 truncate" title={health.ad_ldap.error}>
                {health.ad_ldap.error}
              </div>
            )}
          </div>
        </div>

        {/* 2. Камера и RTSP */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              <Camera className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              <span>Камера / RTSP</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${
                health?.camera_rtsp?.camera_connected
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {health?.camera_rtsp?.camera_connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              <span>{health?.camera_rtsp?.camera_connected ? 'Активна' : 'Нет сигнала'}</span>
            </span>
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-slate-100 truncate" title={health?.camera_rtsp?.camera_source}>
            {health?.camera_rtsp?.is_rtsp ? 'RTSP-поток' : `Камера #${health?.camera_rtsp?.camera_source ?? '0'}`}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Режим / PID:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {health?.camera_rtsp?.mode || '—'} / {health?.camera_rtsp?.worker_pid ?? '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Лиц в базе / Экраны:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {health?.camera_rtsp?.enrolled_teachers_count ?? 0} / {health?.camera_rtsp?.ws_active_clients ?? 0}
              </span>
            </div>
            {health?.camera_rtsp?.camera_error && (
              <div className="text-[10px] text-amber-700 dark:text-amber-300 truncate" title={health.camera_rtsp.camera_error}>
                {health.camera_rtsp.camera_error}
              </div>
            )}
          </div>
        </div>

        {/* 3. Синхронизация со СПО и БД */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              <Database className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              <span>СПО и БД</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                health?.database?.status === 'connected'
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              {health?.database?.status === 'connected' ? `${health.database.latency_ms ?? 0} мс` : 'Ошибка БД'}
            </span>
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-slate-100 truncate">
            {formatArgusTimestamp(health?.spo_sync?.last_sync_at) || 'Не выполнялась'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Последнее действие:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {health?.spo_sync?.last_sync_type || '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Excel импорт:</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[130px]" title={health?.spo_sync?.last_excel_filename || ''}>
                {health?.spo_sync?.last_excel_import_at || '—'}
              </span>
            </div>
          </div>
        </div>

        {/* 4. Диск сервера */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
              <HardDrive className="w-4 h-4 text-sky-700 dark:text-sky-300" />
              <span>Диск сервера</span>
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                health?.disk?.status === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : health?.disk?.status === 'warning'
                  ? 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
              }`}
            >
              Свободно {health?.disk?.free_pct ?? 0}%
            </span>
          </div>
          <div className="text-sm font-black text-slate-900 dark:text-slate-100">
            {health?.disk?.free_gb ?? 0} ГБ свободно
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className={`h-full ${diskBarColor} transition-all`} style={{ width: `${Math.min(100, diskPct)}%` }} />
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
            <span>Занято: {health?.disk?.used_gb ?? 0} ГБ</span>
            <span>Всего: {health?.disk?.total_gb ?? 0} ГБ</span>
          </div>
        </div>
      </div>

      {/* Информация об окружении + последние ошибки */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Последние ошибки и предупреждения сервера
            </h3>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-mono">
              APP_ENV={health?.app_env || '—'}
            </span>
            <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold">
              Ошибок: {health?.errors_count ?? 0}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-bold">
              Предупреждений: {health?.warnings_count ?? 0}
            </span>
          </div>
        </div>

        {(!health?.recent_errors || health.recent_errors.length === 0) ? (
          <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 dark:text-emerald-300" />
            <span>Ошибок и критических предупреждений в текущем буфере не зафиксировано.</span>
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 font-mono text-[11px]">
            {health.recent_errors.map((err, idx) => (
              <div key={idx} className="px-3 py-2 flex items-start gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800">
                <span className="text-slate-400 shrink-0 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatArgusTimestamp(err.timestamp)}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded font-bold shrink-0 ${
                    err.level === 'ERROR' || err.level === 'CRITICAL'
                      ? 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                  }`}
                >
                  {err.level}
                </span>
                <span className="text-slate-700 dark:text-slate-200 break-all">{err.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminMonitoringTab
