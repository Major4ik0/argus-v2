import { useEffect, useState } from 'react'
import axios from 'axios'
import { Activity, AlertTriangle, Layers, Users } from 'lucide-react'
import { fetchAdminHealthStatus } from '../../api'
import ResourceMetrics from './ResourceMetrics'
import { useMonitoringPoll } from './useMonitoringPoll'
import { formatArgusTimestamp } from '../../utils/argusTime'

interface Props {
  version?: string
  canSeeUserCount: boolean
  canMonitor: boolean
}

export default function AdminOverview({ version, canSeeUserCount, canMonitor }: Props) {
  const [count, setCount] = useState<number | 'error'>()
  const { data: snapshot, error } = useMonitoringPoll(fetchAdminHealthStatus, 60_000, canMonitor)
  useEffect(() => {
    const request = new AbortController()
    if (canSeeUserCount) {
      axios.get<{ count: number }>('/api/v1/admin/users/count', { signal: request.signal, timeout: 10_000 })
        .then(({ data }) => setCount(data.count))
        .catch(() => { if (!request.signal.aborted) setCount('error') })
    }
    return () => request.abort()
  }, [canSeeUserCount])

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <section className="admin-card">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Layers size={17} /> Версия АРГУСа</h2>
          <p className="mt-2 text-2xl font-bold tabular-nums">{version ?? '—'}</p>
        </section>
        {canSeeUserCount && (
          <section className="admin-card">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Users size={17} /> Учётные записи</h2>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {typeof count === 'number' ? count.toLocaleString('ru-RU') : '—'}
            </p>
            {count === 'error' && <p className="text-sm text-slate-600 dark:text-slate-300">Количество недоступно</p>}
          </section>
        )}
        {snapshot && (
          <section className="admin-card">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={17} /> Ошибки системы</h2>
            <p className="mt-2 text-2xl font-bold tabular-nums">{snapshot.errors_count}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">Предупреждения: {snapshot.warnings_count}</p>
          </section>
        )}
      </div>
      {canMonitor && <ResourceMetrics />}
      {canMonitor && (error || !snapshot) && (
        <p className="admin-card" role="status">{error ? 'Обновление состояния служб недоступно.' : 'Загрузка состояния служб…'}</p>
      )}
      {snapshot && (
        <>
          <div className="grid gap-4">
            <section className="admin-card">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Activity size={17} /> Состояние служб</h2>
              <dl className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                <div className="flex justify-between gap-2 py-2"><dt>PostgreSQL</dt><dd>{snapshot.database.status === 'connected' ? 'Подключена' : 'Недоступна'}</dd></div>
                <div className="flex justify-between gap-2 py-2"><dt>Active Directory / LDAP</dt><dd>{snapshot.ad_ldap.reachable ? 'Доступен' : 'Недоступен'}</dd></div>
                <div className="flex justify-between gap-2 py-2"><dt>Камера</dt><dd>{snapshot.camera_rtsp.camera_connected ? 'Есть сигнал' : 'Нет сигнала'}</dd></div>
              </dl>
            </section>
          </div>
          <section className="admin-card">
            <h2 className="text-sm font-semibold">Последние ошибки</h2>
            {snapshot.recent_errors.length ? (
              <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {snapshot.recent_errors.slice(0, 5).map((error, index) => (
                  <li className="py-2" key={index}>
                    <div className="text-xs text-slate-600 dark:text-slate-300">{formatArgusTimestamp(error.timestamp)} · {error.level} · {error.logger}</div>
                    <p>{error.message}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">В текущем буфере ошибок нет.</p>}
          </section>
        </>
      )}
    </div>
  )
}
