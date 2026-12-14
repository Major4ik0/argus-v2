import { useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Calculator, Clock, List, Monitor, Network, Shield } from 'lucide-react'
import AdminDrawer from './AdminDrawer'
import { InlineNotice } from '../InlineNotice'
import { formatArgusTimestamp } from '../../utils/argusTime'

const api = '/api/v1/admin/network'
const scopes: Record<string, string> = { all: 'Весь АРГУС', journal: 'Электронный журнал', kafedra: 'Личный состав', games: 'Игровые модули' }
const sections = [
  ['overview', 'Обзор сети', Network], ['subnets', 'Подсети', List], ['rules', 'Правила блокировки', Shield],
  ['connections', 'Подключения', Monitor], ['history', 'История изменений', Clock], ['calculator', 'Калькулятор подсетей', Calculator],
] as const
const input = 'mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-sm dark:border-slate-600 dark:bg-slate-800'

type Section = typeof sections[number][0]
type Row = {
  id?: number; public_id?: string; name?: string; prefix?: string; unit?: string; description?: string;
  target?: string; network_scope?: string; reason?: string; enabled?: boolean; ends_at?: string;
  username?: string; full_name?: string; ip?: string; action_type?: string; actor_username?: string;
  created_at: string; updated_at?: string; changed_by?: string;
  details?: { reason?: string; revoked_sessions?: number; target?: string; prefix?: string };
}
type Page = { items: Row[]; total: number }
type Description = {
  cidr: string; version: number; mask?: string; first: string; last: string;
  hosts?: [string, string]; addresses?: number; contains: boolean | null;
}
type Preview = Description & {
  scope: string; affected: number; total_overlaps: number; approval_required: boolean;
  own_ip: boolean; self_block: boolean; revision: string;
  overlaps: Array<{ id: number; target: string; scope: string }>;
}
type Overview = Record<'subnets' | 'rules' | 'connections', number>
const eventLabels: Record<string, string> = {
  NETWORK_RULE_BLOCKED: 'Правило применено', NETWORK_RULE_DISABLED: 'Правило отключено',
  NETWORK_RULE_EXPIRED: 'Срок правила истёк', NETWORK_RULE_APPROVAL_DECLINED: 'Подтверждение отклонено', NETWORK_SUBNET_CREATED: 'Подсеть создана',
  NETWORK_SUBNET_UPDATED: 'Подсеть изменена', NETWORK_SUBNET_DELETED: 'Подсеть удалена',
}
const state = (row: Row) => row.ends_at && Date.parse(row.ends_at) <= Date.now() ? 'Истекло' : row.enabled ? 'Включено' : 'Отключено'
const err = (error: unknown) => {
  const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null
  return typeof detail === 'string' ? detail : 'Не удалось выполнить запрос'
}

function Range({ data }: { data: Description }) {
  const values = [
    ['CIDR', data.cidr], ['Адрес сети', data.first], ['Полный диапазон', data.first + ' — ' + data.last],
    ...(data.version === 4 ? [['Маска', data.mask], ['Узлы', data.hosts?.join(' — ')], ['Адресов', data.addresses]] : []),
    ...(data.contains === null ? [] : [['Принадлежность', data.contains ? 'Адрес входит в сеть' : 'Адрес вне сети']]),
  ]
  return <dl className="grid gap-3 text-sm sm:grid-cols-2">
    {values.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-slate-600 dark:text-slate-300">{label}</dt><dd className="break-all font-medium">{value}</dd>
    </div>)}
  </dl>
}

function CalculatorPanel() {
  const [target, setTarget] = useState('')
  const [ip, setIp] = useState('')
  const [data, setData] = useState<Description>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true); setError(''); setData(undefined)
    try { setData((await axios.get<Description>(api + '/calculate', { params: { target, ip }, timeout: 8000 })).data) }
    catch (value) { setError(err(value)) }
    finally { setBusy(false) }
  }
  return <div className="admin-card space-y-4">
    <form className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]" onSubmit={submit}>
      <label>CIDR или IP<input required maxLength={100} className={input} value={target} onChange={event => setTarget(event.target.value)} placeholder="192.0.2.0/24" /></label>
      <label>Проверяемый IP<input maxLength={100} className={input} value={ip} onChange={event => setIp(event.target.value)} /></label>
      <button className="admin-button" disabled={busy}>Рассчитать</button>
    </form>
    {error && <InlineNotice type="error">{error}</InlineNotice>}
    {data && <Range data={data} />}
  </div>
}

function NetworkDrawer({ section, row, canManage, canSeeSessions, close, saved }: {
  section: 'subnets' | 'rules'; row: Row | null; canManage: boolean; canSeeSessions: boolean; close: () => void; saved: () => void
}) {
  const [name, setName] = useState(row?.name ?? '')
  const [target, setTarget] = useState(row?.prefix ?? row?.target ?? '')
  const [description, setDescription] = useState(row?.description ?? row?.reason ?? '')
  const [unit, setUnit] = useState(row?.unit ?? '')
  const [scope, setScope] = useState(row?.network_scope ?? 'journal')
  const [enabled, setEnabled] = useState(row?.enabled ?? true)
  const [ends, setEnds] = useState(row?.ends_at ? new Date(new Date(row.ends_at).getTime() - new Date(row.ends_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')
  const [preview, setPreview] = useState<Preview>()
  const [approval, setApproval] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [connections, setConnections] = useState<Page>()
  const [rules, setRules] = useState<Page>()
  const [detailsError, setDetailsError] = useState(false)
  const subnet = section === 'subnets'

  useEffect(() => {
    if (!subnet || !row?.prefix) return
    const request = new AbortController()
    Promise.all([
      axios.get<Page>(api + '/connections', { params: { cidr: row.prefix, size: 10 }, signal: request.signal, timeout: 8000 }),
      axios.get<Page>(api + '/subnet-rules', { params: { cidr: row.prefix }, signal: request.signal, timeout: 8000 }),
    ]).then(([connectionData, ruleData]) => {
      if (!request.signal.aborted) { setConnections(connectionData.data); setRules(ruleData.data) }
    }).catch(() => { if (!request.signal.aborted) setDetailsError(true) })
    return () => request.abort()
  }, [subnet, row?.prefix])

  function change(set: (value: string) => void, value: string) {
    set(value); setPreview(undefined); setApproval('')
  }

  async function submit(event: FormEvent, apply = false) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      if (subnet) {
        const payload = { name, cidr: target, description, unit, enabled }
        if (row?.id) await axios.put(api + '/subnets/' + row.id, payload, { timeout: 8000 })
        else await axios.post(api + '/subnets', payload, { timeout: 8000 })
        saved()
      } else {
        const payload = { target, scope, reason: description, enabled, ends_at: ends ? new Date(ends).toISOString() : null }
        const options = { params: { identifier: row?.id }, timeout: 8000 }
        if (apply && preview) {
          await axios.post(api + '/rules/apply', { ...payload, revision: preview.revision, approval: approval || null }, options)
          saved()
        } else {
          setPreview((await axios.post<Preview>(api + '/rules/preview', payload, options)).data)
        }
      }
    } catch (value) { setError(err(value)) }
    finally { setBusy(false) }
  }

  async function remove() {
    setBusy(true); setError('')
    try { await axios.delete(api + '/subnets/' + row?.id, { timeout: 8000 }); saved() }
    catch (value) { setError(err(value)) }
    finally { setBusy(false) }
  }

  return <AdminDrawer title={subnet ? 'Карточка подсети' : 'Сетевое правило'} close={close}>
    <form className="space-y-3 text-sm" onSubmit={event => void submit(event)}>
      <fieldset disabled={!canManage || busy} className="grid gap-3">
        {subnet && <label>Название<input className={input} required maxLength={120} value={name} onChange={event => setName(event.target.value)} /></label>}
        <label>CIDR или IP<input required className={input} maxLength={100} value={target} onChange={event => change(setTarget, event.target.value)} /></label>
        {subnet
          ? <label>Подразделение или кафедра<input className={input} value={unit} maxLength={120} onChange={event => setUnit(event.target.value)} /></label>
          : <label>Область действия<select className={input} value={scope} onChange={event => change(setScope, event.target.value)}>
            {Object.entries(scopes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select></label>}
        <label>{subnet ? 'Описание' : 'Причина'}<textarea required={!subnet} className={input} maxLength={600} value={description}
          onChange={event => change(setDescription, event.target.value)} /></label>
        {!subnet && <label>Окончание в часовом поясе браузера<input className={input} type="datetime-local" value={ends}
          onChange={event => change(setEnds, event.target.value)} /><span>Пустое поле задаёт бессрочное правило</span></label>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={event => {
          setEnabled(event.target.checked); setPreview(undefined); setApproval('')
        }} />Включено</label>
      </fieldset>
      {row?.changed_by && <p>Изменено {formatArgusTimestamp(row.updated_at)} · {row.changed_by}</p>}
      {canManage && <div className="flex flex-wrap gap-2">
        <button className="admin-button" disabled={busy}>{subnet ? 'Сохранить' : 'Предпросмотр'}</button>
        {subnet && row?.id && <button type="button" className="admin-button" disabled={busy} onClick={() => setConfirmDelete(true)}>Удалить подсеть</button>}
      </div>}
      {confirmDelete && <div className="space-y-2">
        <p>Удалить запись о подсети {row?.name}?</p>
        <button type="button" className="admin-button" disabled={busy} onClick={remove}>Подтвердить удаление</button>
      </div>}
      {error && <InlineNotice type="error">{error}</InlineNotice>}
    </form>
    {preview && <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
      <h3 className="font-semibold">Предпросмотр блокировки</h3>
      <Range data={preview} />
      <p className="text-sm">{scopes[preview.scope]} · Известных сессий в диапазоне {preview.affected}</p>
      <p className="text-sm">Пересечений {preview.total_overlaps}</p>
      {preview.overlaps.length > 0 && <ul className="space-y-1 text-sm">{preview.overlaps.map(item =>
        <li key={item.id}>{item.target} · {scopes[item.scope]}</li>)}</ul>}
      {preview.own_ip && <InlineNotice type="error">{preview.self_block
        ? 'Сохранение недоступно. Правило заблокирует текущее административное подключение.'
        : 'Адрес текущего подключения входит в диапазон.'}</InlineNotice>}
      {preview.approval_required && !preview.self_block && <>
        <label className="block text-sm">Отпечаток предпросмотра<input readOnly className={input} value={preview.revision} /></label>
        <label className="block text-sm">Код Secure Approval<input className={input} autoComplete="off" maxLength={64}
          value={approval} onChange={event => setApproval(event.target.value)} /></label>
      </>}
      <button type="button" className="admin-button" disabled={busy || preview.self_block || (preview.approval_required && !approval)}
        onClick={event => void submit(event, true)}>Применить правило</button>
    </div>}
    {subnet && row?.prefix && <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-700">
      {detailsError && <InlineNotice type="error">Не удалось загрузить сведения о диапазоне</InlineNotice>}
      <p>Действующие ограничения · {rules?.total ?? '—'}</p>
      {rules?.items.map(item => <p key={item.id}>{item.target} · {scopes[item.network_scope ?? 'games']}</p>)}
      <p>Известные подключения · {connections?.total ?? '—'}</p>
      {connections?.items.map(item => <p key={item.public_id}>{item.full_name || item.username} · {item.ip}</p>)}
      {canSeeSessions && <a className="admin-button inline-flex" href={'/admin/sessions?cidr=' + encodeURIComponent(row.prefix)}>Открыть сессии подсети</a>}
    </div>}
  </AdminDrawer>
}

export default function AdminNetwork({ canManage, canSeeSessions }: { canManage: boolean; canSeeSessions: boolean }) {
  const [section, setSection] = useState<Section>('overview')
  const [overview, setOverview] = useState<Overview>()
  const [results, setResults] = useState<Page>()
  const [filter, setFilter] = useState('')
  const [status, setStatus] = useState('')
  const [scope, setScope] = useState('')
  const [direction, setDirection] = useState('desc')
  const [order, setOrder] = useState('date')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(25)
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState('')
  const [drawer, setDrawer] = useState<{ type: 'subnets' | 'rules'; row: Row | null }>()
  const sectionsWithState = section === 'subnets' || section === 'rules'

  useEffect(() => {
    if (section === 'calculator') return
    const request = new AbortController()
    const base = (section === 'overview' || section === 'connections') ? '/' + section : '/tables/' + section
    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get<Page | Overview>(api + base, {
          params: { search: filter, status, scope, direction, order, page, size }, signal: request.signal, timeout: 8000,
        })
        if (request.signal.aborted) return
        if ('items' in data) setResults(data)
        else setOverview(data)
        setError('')
      } catch (value) { if (!request.signal.aborted) setError(err(value)) }
    }, 200)
    return () => { clearTimeout(timer); request.abort() }
  }, [section, filter, status, scope, direction, order, page, size, revision])

  function choose(value: Section) {
    setSection(value); setFilter(''); setStatus(''); setScope(''); setResults(undefined); setError(''); setPage(1)
  }

  const headings = {
    overview: [], calculator: [], subnets: ['Подсеть', 'CIDR', 'Подразделение', 'Состояние', 'Изменено'],
    rules: ['Правило', 'Область', 'Причина', 'Состояние', 'Окончание'],
    connections: ['Пользователь', 'IP', 'Авторизация'], history: ['Событие', 'Инициатор', 'Причина', 'Отозвано', 'Время'],
  }[section]
  function cells(row: Row) {
    if (section === 'subnets') return [row.name, row.prefix, row.unit, state(row), formatArgusTimestamp(row.updated_at)]
    if (section === 'rules') return [row.target, scopes[row.network_scope || ''], row.reason, state(row), row.ends_at ? formatArgusTimestamp(row.ends_at) : 'Бессрочно']
    if (section === 'connections') return [row.full_name || row.username, row.ip, formatArgusTimestamp(row.created_at)]
    return [eventLabels[row.action_type || ''] || row.action_type, row.actor_username, row.details?.reason, row.details?.revoked_sessions, formatArgusTimestamp(row.created_at)]
  }

  return <div className="space-y-4">
    <nav aria-label="Управление сетью" className="flex flex-wrap gap-2">
      {sections.map(([key, title, Icon]) => <button key={key} type="button" aria-pressed={section === key}
        className={'admin-button flex items-center gap-2 ' + (section === key ? 'ring-2 ring-sky-600' : '')} onClick={() => choose(key)}>
        <Icon size={16} aria-hidden="true" />{title}
      </button>)}
    </nav>
    {error && <InlineNotice type="error">{error}</InlineNotice>}
    {section === 'calculator' && <CalculatorPanel />}
    {section === 'overview' && <div className="grid gap-3 sm:grid-cols-3">
      {([['subnets', 'Именованные подсети'], ['rules', 'Действующие правила'], ['connections', 'Известные сессии']] as const).map(([key, label]) =>
        <div className="admin-card" key={key}><p>{label}</p><p className="text-2xl font-semibold tabular-nums">{overview?.[key] ?? '—'}</p></div>)}
    </div>}
    {headings.length > 0 && <div className="admin-card space-y-3">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label>Поиск<input className={input} maxLength={100} value={filter} onChange={event => { setFilter(event.target.value); setPage(1) }} /></label>
        {sectionsWithState && <label>Состояние<select className={input} value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}>
          <option value="">Все</option><option value="enabled">Включено</option><option value="disabled">Отключено</option>
          {section === 'rules' && <option value="expired">Истекло</option>}
        </select></label>}
        {section === 'rules' && <label>Область<select className={input} value={scope} onChange={event => { setScope(event.target.value); setPage(1) }}>
          <option value="">Все</option>{Object.entries(scopes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>}
        <label>Сортировка<select className={input} value={order + ':' + direction} onChange={event => {
          const [nextOrder, nextDirection] = event.target.value.split(':')
          setOrder(nextOrder); setDirection(nextDirection); setPage(1)
        }}><option value="date:desc">Последние</option><option value="date:asc">Ранние</option>
          {section !== 'connections' && <option value="name:asc">По названию</option>}
        </select></label>
        {canManage && (section === 'subnets' || section === 'rules') && <button className="admin-button" onClick={() => setDrawer({ type: section, row: null })}>
          {section === 'subnets' ? 'Добавить подсеть' : 'Новое правило'}
        </button>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs xl:text-sm">
          <thead><tr>{headings.map(title => <th className="whitespace-nowrap border-b border-slate-200 p-2 dark:border-slate-700" scope="col" key={title}>{title}</th>)}</tr></thead>
          <tbody>{results?.items.map(row => <tr key={row.id ?? row.public_id} className="border-b border-slate-200 dark:border-slate-700">
            {cells(row).map((value, index) => <td className="p-2" key={index}>
              {index === 0 && (section === 'subnets' || section === 'rules')
                ? <button className="text-left font-semibold text-sky-800 hover:underline dark:text-sky-300" onClick={() => setDrawer({ type: section, row })}>{value}</button>
                : index === 0 && section === 'connections' && canSeeSessions && row.ip
                  ? <a className="text-sky-800 hover:underline dark:text-sky-300" href={'/admin/sessions?ip=' + encodeURIComponent(row.ip)}>{value}</a>
                  : value ?? '—'}
            </td>)}
          </tr>)}
          {!results?.items.length && <tr><td className="p-3" colSpan={headings.length}>{results ? 'Нет записей' : error ? 'Список недоступен' : 'Загрузка…'}</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label>Строк на странице <select className="admin-button" value={size} onChange={event => { setSize(Number(event.target.value)); setPage(1) }}>
          {[10, 25, 50, 100].map(value => <option key={value}>{value}</option>)}
        </select></label>
        <div className="flex items-center gap-2">
          <button className="admin-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Назад</button>
          <span>{page} / {Math.max(1, Math.ceil((results?.total ?? 0) / size))}</span>
          <button className="admin-button" disabled={page * size >= (results?.total ?? 0)} onClick={() => setPage(page + 1)}>Далее</button>
        </div>
      </div>
    </div>}
    {drawer && <NetworkDrawer section={drawer.type} row={drawer.row} close={() => setDrawer(undefined)}
      canManage={canManage} canSeeSessions={canSeeSessions} saved={() => { setDrawer(undefined); setRevision(value => value + 1) }} />}
  </div>
}
