import { memo, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, RotateCw, SlidersHorizontal, UserPlus } from 'lucide-react'
import { formatArgusTimestamp } from '../../utils/argusTime'
import { roleName, roleNames, type AccessEntry } from './accessControl'
import { InlineNotice } from '../InlineNotice'
import { requestError, usersApi } from '../../api'

type SortKey = 'created' | 'name' | 'login' | 'role' | 'active' | 'last_login'
type Column = Exclude<SortKey, 'created'>
type Row = { id: number; username: string; full_name: string; role: string; is_active: boolean; last_login_at: string | null }
type Page = { items: Row[]; page: number; total_pages: number; total: number; limit: number }

const columns: ReadonlyArray<[Column, string]> = [
  ['name', 'ФИО'], ['login', 'Логин'], ['role', 'Роль'], ['active', 'Состояние'], ['last_login', 'Последний вход'],
]
const field = 'rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-600 dark:bg-slate-900'
const initial = { q: '', role: '', active: '', source: '', page: 1, limit: 25, sort: 'created' as SortKey, direction: 'desc' }
const preferencesKey = 'argus_admin_user_table'
const emptyRows: Row[] = []

function preferences() {
  try {
    const value = JSON.parse(localStorage.getItem(preferencesKey) || 'null')
    if (value) return {
      visible: columns.filter(([key]) => key === 'login' || value.visible?.includes(key)).map(([key]) => key),
      compact: value.compact === true,
    }
  } catch {
    // Shared browsers may restrict local storage.
  }
  return { visible: columns.map(([key]) => key), compact: false }
}

const DirectoryRows = memo(function DirectoryRows({ rows, visible, onOpen, roles, selected, onToggle }:
  { rows: Row[]; visible: Column[]; onOpen: (username: string) => void; roles: AccessEntry[]; selected: string[]; onToggle: (username: string) => void }) {
  return <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
    {rows.map(user => <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60">
      <td><input type="checkbox" aria-label={`Выбрать ${user.username}`} checked={selected.includes(user.username)}
        disabled={user.role === 'root' || (selected.length >= 100 && !selected.includes(user.username))}
        onChange={() => onToggle(user.username)} /></td>
      {visible.includes('name') && <td className="font-medium">{user.full_name || '—'}</td>}
      {visible.includes('login') && <td className="break-all font-mono">{user.username}</td>}
      {visible.includes('role') && <td>{roleName(user.role, roles)}</td>}
      {visible.includes('active') && <td className={user.is_active ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400'}>
        {user.is_active ? 'Активна' : 'Отключена'}
      </td>}
      {visible.includes('last_login') && <td className="tabular-nums">{formatArgusTimestamp(user.last_login_at) || '—'}</td>}
      <td><button className="font-semibold text-sky-800 hover:underline dark:text-sky-300" type="button"
        aria-label={`Открыть ${user.username}`} onClick={() => onOpen(user.username)}>Открыть</button></td>
    </tr>)}
  </tbody>
})

export function UserDirectory({ revision, onOpen, onCreate, selected, onToggle, roles }:
  { revision: number; onOpen: (username: string) => void; onCreate: () => void; selected: string[]; onToggle: (username: string) => void; roles: AccessEntry[] }) {
  const [query, setQuery] = useState(initial)
  const [result, setResult] = useState<Page>()
  const [error, setError] = useState('')
  const [settledKey, setSettledKey] = useState('')
  const [reload, setReload] = useState(0)
  const [prefs, setPrefs] = useState(preferences)
  const lastSearch = useRef('')
  const previous = useRef<Promise<void> | null>(null)
  const requestKey = JSON.stringify([query, reload, revision])
  const loading = settledKey !== requestKey

  useEffect(() => {
    try { localStorage.setItem(preferencesKey, JSON.stringify(prefs)) } catch { /* Optional browser preference. */ }
  }, [prefs])

  useEffect(() => {
    const request = new AbortController()
    setError('')
    const debounce = lastSearch.current === query.q ? 0 : 275
    const timer = window.setTimeout(async () => {
      await previous.current
      if (request.signal.aborted) return
      lastSearch.current = query.q
      previous.current = axios.get<Page>(usersApi + '/page', {
        params: { ...query, role: query.role || undefined, active: query.active || undefined, source: query.source || undefined },
        signal: request.signal, timeout: 10_000,
      }).then(({ data }) => {
        if (!request.signal.aborted) setResult(data)
      }).catch(failure => {
        if (request.signal.aborted) return
        setResult(undefined)
        setError(requestError(failure, 'Не удалось загрузить пользователей'))
      }).finally(() => {
        if (!request.signal.aborted) setSettledKey(requestKey)
      })
    }, debounce)
    return () => {
      window.clearTimeout(timer)
      request.abort()
    }
  }, [query, requestKey])

  function change<K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) {
    setQuery(current => ({ ...current, page: 1, [key]: value }))
  }

  function sort(key: Column) {
    setQuery(current => ({ ...current, sort: key, page: 1, direction: current.sort === key && current.direction === 'asc' ? 'desc' : 'asc' }))
  }

  return <section className="admin-card space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">Учётные записи {result ? <span className="font-normal text-slate-600 dark:text-slate-400">· {result.total.toLocaleString('ru-RU')}</span> : null}</h2>
      <button type="button" onClick={onCreate} className="flex items-center gap-2 rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white"><UserPlus size={16} /> Добавить пользователя</button>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <input type="search" aria-label="Поиск пользователей" placeholder="Поиск по логину или ФИО" maxLength={100}
        value={query.q} onChange={event => change('q', event.target.value)} className={field + ' min-w-48 flex-1'} />
      <select aria-label="Фильтр по роли" className={field} value={query.role} onChange={event => change('role', event.target.value)}>
        <option value="">Все роли</option>
        {(roles.length ? roles : Object.entries(roleNames).map(([id, name]) => ({ id, name }))).map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select>
      <select aria-label="Фильтр по состоянию" className={field} value={query.active} onChange={event => change('active', event.target.value)}>
        <option value="">Все состояния</option><option value="true">Активные</option><option value="false">Отключённые</option>
      </select>
      <select aria-label="Способ добавления" className={field} value={query.source} onChange={event => change('source', event.target.value)}>
        <option value="">Все источники</option><option value="ldap">Первый вход LDAP</option><option value="other">Вручную или системой</option>
      </select>
      <button className="admin-button" type="button" onClick={() => setQuery({ ...initial, limit: query.limit })}>Сбросить фильтры</button>
      <button className="admin-button" type="button" aria-label="Обновить список" disabled={loading} onClick={() => setReload(value => value + 1)}><RotateCw size={15} /></button>
      <details className="relative">
        <summary className="admin-button cursor-pointer list-none"><SlidersHorizontal size={15} /> Вид таблицы</summary>
        <div className="absolute right-0 z-10 mt-1 min-w-44 space-y-2 rounded-md border border-slate-300 bg-white p-3 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {columns.filter(([key]) => key !== 'login').map(([key, title]) => <label key={key} className="flex gap-2">
            <input type="checkbox" checked={prefs.visible.includes(key)} onChange={event => {
              const enabled = event.target.checked
              setPrefs(value => ({
                ...value, visible: columns.map(([column]) => column)
                  .filter(column => column === key ? enabled : value.visible.includes(column)),
              }))
            }} />{title}
          </label>)}
          <label className="flex gap-2 border-t border-slate-200 pt-2 dark:border-slate-700"><input type="checkbox" checked={prefs.compact}
            onChange={event => setPrefs({ ...prefs, compact: event.target.checked })} />Компактный режим</label>
        </div>
      </details>
    </div>
    {error && <InlineNotice type="error">{error}</InlineNotice>}
    <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-700" aria-busy={loading}>
      <table className={`admin-user-table w-full text-left text-xs ${prefs.compact ? 'admin-user-table-compact' : ''}`}>
        <thead className="bg-slate-50 dark:bg-slate-800">
          <tr><th scope="col" aria-label="Выбор" />{columns.filter(([key]) => prefs.visible.includes(key)).map(([key, label]) => <th scope="col" key={key}
            aria-sort={query.sort === key ? query.direction === 'asc' ? 'ascending' : 'descending' : undefined}>
            <button type="button" className="flex items-center gap-1 font-semibold hover:text-sky-700 dark:hover:text-sky-300" onClick={() => sort(key)}>
              {label}{query.sort === key && (query.direction === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}
            </button>
          </th>)}<th scope="col">Действия</th></tr>
        </thead>
        <DirectoryRows rows={result?.items ?? emptyRows} visible={prefs.visible} onOpen={onOpen} roles={roles} selected={selected} onToggle={onToggle} />
      </table>
      {!result?.items.length && !error && <p className="p-4 text-sm" role="status">{loading ? 'Загрузка пользователей…' : 'Учётные записи не найдены.'}</p>}
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-2 text-xs">
      <label className="flex items-center gap-2">На странице
        <select className={field} value={query.limit} onChange={event => change('limit', Number(event.target.value))}>
          {[10, 25, 50, 100].map(limit => <option key={limit}>{limit}</option>)}
        </select>
      </label>
      <div className="flex items-center gap-2" aria-label="Страницы пользователей">
        <button type="button" className="admin-button disabled:opacity-40" aria-label="Предыдущая страница" disabled={loading || !result || result.page <= 1}
          onClick={() => result && setQuery({ ...query, page: result.page - 1 })}><ChevronLeft size={16} /></button>
        <span aria-live="polite">{result ? `Страница ${result.page} из ${result.total_pages}` : '—'}</span>
        <button type="button" className="admin-button disabled:opacity-40" aria-label="Следующая страница" disabled={loading || !result || result.page >= result.total_pages}
          onClick={() => result && setQuery({ ...query, page: result.page + 1 })}><ChevronRight size={16} /></button>
      </div>
    </footer>
  </section>
}
