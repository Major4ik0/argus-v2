import { useEffect, useState } from 'react'
import axios from 'axios'
import { Laptop, Users } from 'lucide-react'
import { formatArgusTime } from '../../utils/argusTime'
import { clearLocalIdentity } from '../../utils/liveAccess'
import { InlineNotice } from '../InlineNotice'
import AdminDrawer from './AdminDrawer'
import { roleNames } from './accessControl'

const endpoint = '/api/v1/admin/sessions'
const modules: Record<string, string> = {
  schedule: 'Расписание', admin: 'Admin 2.0', 'admin/sessions': 'Сессии', 'admin/users': 'Пользователи',
  'admin/network': 'Сеть', 'admin/roles': 'Роли и шаблоны', 'admin/access': 'Ограничения доступа и игр', 'admin/schedule': 'Управление расписанием',
  'admin/sync': 'Синхронизация', 'admin/screens': 'Табло', 'admin/cameras': 'Камеры',
  'admin/monitoring': 'Мониторинг', 'admin/database': 'База данных', 'admin/audit': 'Аудит',
  'admin/logs': 'Системные логи', 'admin/settings': 'Настройки', journal: 'Электронный журнал',
  kafedra: 'Личный состав', games: 'Игровые модули',
}
const states: Record<string, string> = {
  online: 'Онлайн', offline: 'Вне сети', inactive: 'Неактивна', ended: 'Завершена',
}
const events: Record<string, string> = {
  login: 'Авторизация', logout: 'Выход', expired: 'Истечение', terminated: 'Завершена администратором',
  network_blocked: 'Действует сетевая блокировка',
  account_disabled: 'Учётная запись отключена', account_deleted: 'Учётная запись удалена', revoked: 'Отозвана',
}
interface Session {
  public_id: string
  username: string
  full_name: string | null
  role: string | null
  login_ip: string | null
  last_ip: string | null
  created_at: string | null
  expires_at: string | null
  last_activity_at: string | null
  ended_at: string | null
  end_reason: string | null
  client_os: string | null
  client_browser: string | null
  state: string
  inactive: boolean
  own: boolean
  tabs: number
  modules: string[]
}
interface Listing {
  items: Session[]
  total: number
  totals: { online_users: number; online_tabs: number; inactive_sessions: number; valid_sessions: number }
}
interface EventRecord {
  event: string
  happened_at: string
  actor: string | null
}
const stamp = (value: string | null) => value ? formatArgusTime(new Date(value), {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
}) : 'Недоступно'

function TableTime({ value }: { value: string | null }) {
  if (!value) return <span aria-label="Недоступно">—</span>
  const date = new Date(value)
  return <time dateTime={value} title={stamp(value)} className="whitespace-nowrap tabular-nums">
    {formatArgusTime(date, { day: '2-digit', month: '2-digit' })}{' '}
    {formatArgusTime(date, { hour: '2-digit', minute: '2-digit' })}
  </time>
}

function status(row: Session) {
  if (row.end_reason) return events[row.end_reason] ?? states.ended
  return states[row.state] + (row.inactive ? ' · Неактивна' : '')
}

export default function AdminSessions({ username, canManage, canOpenUsers, isRoot }: {
  username: string; canManage: boolean; canOpenUsers: boolean; isRoot: boolean
}) {
  const [filters, setFilters] = useState(() => ({
    search: '', state: '', role: '', module: '', since: '', until: '', ip: new URLSearchParams(location.search).get('ip') || '', cidr: new URLSearchParams(location.search).get('cidr') || '',
    sort: 'login', direction: 'desc',
  }))
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(25)
  const [listing, setListing] = useState<Listing>()
  const [problem, setProblem] = useState('')
  const [revision, setRevision] = useState(0)
  const [selected, select] = useState<Session>()
  const [history, setHistory] = useState<EventRecord[]>([])
  const [historyError, setHistoryError] = useState(false)
  const [scope, setScope] = useState<'one' | 'all'>()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const target = selected?.public_id

  useEffect(() => {
    const request = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    const load = async () => {
      try {
        const { data } = await axios.get<Listing>(endpoint, {
          params: {
            ...filters, page, size,
            since: filters.since ? new Date(filters.since).toISOString() : undefined,
            until: filters.until ? new Date(filters.until).toISOString() : undefined,
          },
          timeout: 10_000, signal: request.signal,
        })
        if (request.signal.aborted) return
        setListing(data)
        setProblem('')
        select(current => data.items.find(row => row.public_id === current?.public_id) ?? current)
      } catch (error) {
        if (request.signal.aborted) return
        const denied = axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)
        if (denied) {
          setListing(undefined)
          select(undefined)
        }
        setProblem(denied ? 'Доступ к сессиям отозван' : 'Не удалось обновить список сессий')
      }
      if (!request.signal.aborted) timer = setTimeout(load, 15_000)
    }
    timer = setTimeout(load, 250)
    return () => { request.abort(); clearTimeout(timer) }
  }, [filters, page, size, revision])

  useEffect(() => {
    if (!target) return
    const request = new AbortController()
    axios.get<EventRecord[]>(endpoint + '/' + target + '/history', { signal: request.signal, timeout: 10_000 })
      .then(({ data }) => { if (!request.signal.aborted) setHistory(data) })
      .catch(() => { if (!request.signal.aborted) setHistoryError(true) })
    return () => request.abort()
  }, [target, revision])

  function update(key: keyof typeof filters, value: string) {
    setFilters(previous => ({ ...previous, [key]: value }))
    setPage(1)
  }

  function open(row?: Session) {
    setHistory([])
    setHistoryError(false)
    setScope(undefined)
    setCode('')
    setActionError('')
    select(row)
  }

  async function end() {
    if (!selected || !scope) return
    setBusy(true)
    setActionError('')
    try {
      const { data } = await axios.post<{ own: boolean }>(endpoint + '/' + selected.public_id + '/end', {
        all_sessions: scope === 'all', approval_code: code || null,
      }, { timeout: 10_000 })
      if (data.own) {
        clearLocalIdentity()
        location.replace('/?login=1')
        return
      }
      open()
      setRevision(value => value + 1)
    } catch (error) {
      const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null
      setActionError(typeof detail === 'string' ? detail : 'Не удалось завершить сессию')
    } finally {
      setBusy(false)
    }
  }

  const metrics = [
    { label: 'Пользователи онлайн', value: listing?.totals.online_users, icon: Users },
    { label: 'Подключения онлайн', value: listing?.totals.online_tabs, icon: Laptop },
    { label: 'Неактивные сессии', value: listing?.totals.inactive_sessions, icon: Laptop },
    { label: 'Действительные сессии', value: listing?.totals.valid_sessions, icon: Laptop },
  ]
  const pages = Math.max(1, Math.ceil((listing?.total ?? 0) / size))
  const foreignRoot = selected?.role === 'root' && selected.username !== username
  const filterStyle = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800'
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon }) => <div key={label} className="admin-card">
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Icon size={16} aria-hidden="true" />{label}
        </div>
        <div className="mt-1 text-xl font-semibold tabular-nums">{value ?? '—'}</div>
      </div>)}
    </div>
    <div className="admin-card grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
      <label>Поиск<input className={filterStyle} value={filters.search} maxLength={100} onChange={event => update('search', event.target.value)} placeholder="ФИО, логин или IP" /></label>
      <label>Состояние<select className={filterStyle} value={filters.state} onChange={event => update('state', event.target.value)}>
        <option value="">Действительные</option>
        {Object.entries(states).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Роль<input className={filterStyle} value={filters.role} maxLength={32} list="session-roles" onChange={event => update('role', event.target.value)} /></label>
      <datalist id="session-roles">{Object.entries(roleNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</datalist>
      <label>Раздел<select className={filterStyle} value={filters.module} onChange={event => update('module', event.target.value)}>
        <option value="">Все разделы</option>
        {Object.entries(modules).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Вход с<input className={filterStyle} type="datetime-local" value={filters.since} onChange={event => update('since', event.target.value)} /></label>
      <label>Вход до<input className={filterStyle} type="datetime-local" value={filters.until} onChange={event => update('until', event.target.value)} /></label>
      <label>IP-адрес<input className={filterStyle} value={filters.ip} maxLength={64} onChange={event => update('ip', event.target.value)} /></label>
      <label>Сортировка<select className={filterStyle} value={filters.sort + ':' + filters.direction} onChange={event => {
        const [sort, direction] = event.target.value.split(':')
        setFilters(previous => ({ ...previous, sort, direction }))
        setPage(1)
      }}>
        <option value="login:desc">Последние входы</option><option value="login:asc">Ранние входы</option>
        <option value="activity:desc">Последняя активность</option><option value="activity:asc">Ранняя активность</option>
      </select></label>
    </div>
    {filters.cidr && <button className="admin-button" onClick={() => update('cidr', '')}>Подсеть {filters.cidr} · Сбросить</button>}
    {problem && <InlineNotice type="error">{problem}</InlineNotice>}
    <div className="admin-card overflow-x-auto">
      <table className="w-full min-w-[42rem] table-fixed text-left text-xs xl:text-sm">
        <colgroup>
          {[22, 12, 14, 12, 12, 12, 16].map((width, index) => <col key={index} style={{ width: width + '%' }} />)}
        </colgroup>
        <thead className="border-b border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">
          <tr>{['Пользователь', 'Роль', 'Состояние', 'IP-адрес', 'Вход', 'Активность', 'Разделы'].map(label =>
            <th key={label} scope="col" className="whitespace-nowrap px-1.5 py-2">{label}</th>)}</tr>
        </thead>
        <tbody>
          {listing?.items.map(row => <tr key={row.public_id} className="border-b border-slate-200 dark:border-slate-700">
            <td className="px-1.5 py-2">
              <button type="button" className="text-left font-semibold text-sky-800 hover:underline dark:text-sky-300" onClick={() => open(row)}>
                {row.full_name || row.username}
              </button>
              <div>{row.username}</div>
              {row.own && <span className="font-medium">Текущая сессия</span>}
            </td>
            <td className="truncate px-1.5 py-2" title={row.role ? roleNames[row.role] ?? row.role : 'Недоступно'}>
              {row.role ? roleNames[row.role] ?? row.role : '—'}
            </td>
            <td className="px-1.5 py-2">
              <span className={row.state === 'online' ? 'font-medium text-sky-800 dark:text-sky-300' : undefined}>
                {row.end_reason ? status(row) : states[row.state]}
              </span>
              {row.inactive && <div>Неактивна</div>}
              {row.tabs > 0 && <div>Вкладки {row.tabs}</div>}
            </td>
            <td className="truncate px-1.5 py-2 tabular-nums" title={row.last_ip ?? 'Недоступно'}>{row.last_ip ?? '—'}</td>
            <td className="px-1.5 py-2"><TableTime value={row.created_at} /></td>
            <td className="px-1.5 py-2"><TableTime value={row.last_activity_at} /></td>
            <td className="px-1.5 py-2">{row.modules.map(id => modules[id]).join(', ') || '—'}</td>
          </tr>)}
          {!listing?.items.length && <tr><td className="p-3" colSpan={7}>
            {listing ? 'Сессии не найдены' : problem ? 'Список недоступен' : 'Загрузка сессий…'}
          </td></tr>}
        </tbody>
      </table>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <label>Строк на странице <select className="admin-button" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1) }}>
          {[10, 25, 50, 100].map(count => <option key={count}>{count}</option>)}
        </select></label>
        <div className="flex items-center gap-2">
          <button type="button" className="admin-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</button>
          <span>{page} / {pages}</span>
          <button type="button" className="admin-button" disabled={page >= pages} onClick={() => setPage(page + 1)}>Далее</button>
        </div>
      </div>
    </div>
    {selected && <AdminDrawer title="Карточка сессии" close={() => open()}>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        {[
          ['Пользователь', selected.full_name ?? selected.username], ['Логин', selected.username],
          ['Роль', selected.role ? roleNames[selected.role] ?? selected.role : null],
          ['Состояние', status(selected)], ['Идентификатор', selected.public_id],
          ['IP при входе', selected.login_ip], ['Последний IP', selected.last_ip],
          ['Авторизация', stamp(selected.created_at)], ['Последняя активность', stamp(selected.last_activity_at)],
          ['Истечение', stamp(selected.expires_at)], ['Вкладки онлайн', selected.tabs],
          ['ОС (со слов клиента)', selected.client_os], ['Браузер (со слов клиента)', selected.client_browser],
          ['Разделы', selected.modules.map(id => modules[id]).join(', ') || '—'],
        ].map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-slate-600 dark:text-slate-300">{label}</dt>
          <dd className="break-all font-medium">{value ?? 'Недоступно'}</dd>
        </div>)}
      </dl>
      {selected.own && <p className="mt-3 text-sm font-medium">Текущая сессия</p>}
      {canOpenUsers && selected.role && <a className="admin-button mt-3 inline-flex" href={'/admin/users?user=' + encodeURIComponent(selected.username)}>
        Карточка пользователя
      </a>}
      <h3 className="mt-5 font-semibold">История сессии</h3>
      {historyError ? <p>История недоступна</p> : history.length ? <ul className="space-y-1 text-sm">
        {history.map((event, index) => <li key={index}>
          {stamp(event.happened_at)} · {events[event.event] ?? event.event}{event.actor && ' · ' + event.actor}
        </li>)}
      </ul> : <p className="text-sm">Нет записей в пределах срока хранения</p>}
      {canManage && selected.state !== 'ended' && (!foreignRoot || isRoot) && <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className="admin-button" disabled={busy} onClick={() => setScope('one')}>Завершить сессию</button>
        <button type="button" className="admin-button" disabled={busy} onClick={() => setScope('all')}>Завершить все сессии</button>
      </div>}
      {scope && <div className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
        <p>{scope === 'all' ? 'Завершить все сессии пользователя' : 'Завершить выбранную сессию пользователя'} {selected.username}?</p>
        {foreignRoot && <label>Код Secure Approval<input className={filterStyle} value={code}
          onChange={event => setCode(event.target.value)} autoComplete="off" maxLength={64} /></label>}
        {actionError && <InlineNotice type="error">{actionError}</InlineNotice>}
        <button type="button" className="admin-button" disabled={busy || (foreignRoot && !code)} onClick={end}>Подтвердить</button>
      </div>}
    </AdminDrawer>}
  </div>
}
