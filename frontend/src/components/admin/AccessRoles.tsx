import { useEffect, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Check, Copy, LockKeyhole, Plus, Save, Trash2 } from 'lucide-react'
import { requestError } from '../../api'
import { InlineNotice } from '../InlineNotice'
import { accessApi, emptyCatalogue, fetchCatalogue, permissionLabels, type AccessEntry, type PermissionFlags, type PermissionKey } from './accessControl'

const sections = [
  { title: 'Основные модули', keys: ['can_view_kafedra', 'can_view_journal', 'can_view_admin'] },
  { title: 'Административные разделы', keys: ['tab_screen', 'tab_camera', 'tab_schedule', 'tab_monitoring', 'tab_logs', 'tab_audit'] },
  { title: 'Операции с данными', keys: ['can_edit_schedule', 'tab_tables', 'tab_sync'] },
  { title: 'Настройки системы', keys: ['can_manage_kiosk', 'can_manage_theming'] },
  { title: 'Критические операции', keys: ['tab_security', 'tab_sessions', 'can_manage_sessions', 'tab_network', 'can_manage_network'] },
] as const
const critical = ['Изменение системных реквизитов и роли ROOT', 'Управление ролями и шаблонами']
const descriptions: Record<PermissionKey, string> = {
  can_view_admin: 'Доступ к оболочке Admin 2.0',
  can_view_kafedra: 'Вход в модуль личного состава',
  can_view_journal: 'Вход в электронный журнал',
  tab_screen: 'Раздел параметров информационных табло',
  tab_camera: 'Раздел камер и биометрических профилей',
  tab_schedule: 'Раздел вариантов расписания и Excel',
  tab_monitoring: 'Состояние служб и ресурсы сервера',
  tab_logs: 'Чтение системных журналов',
  tab_audit: 'Просмотр административных событий',
  can_edit_schedule: 'Создание, изменение и удаление занятий',
  tab_tables: 'Доступ к разрешённым таблицам',
  tab_sync: 'Сравнение и импорт из настроенного источника',
  can_manage_kiosk: 'Действия с киоском и табло',
  can_manage_theming: 'Общие темы и цвета',
  tab_network: 'Просмотр сетей и ограничений',
  can_manage_network: 'Управление сетями и ограничениями',
  tab_sessions: 'Просмотр списка и истории сессий',
  can_manage_sessions: 'Принудительное завершение сессий',
  tab_security: 'Управление учётными записями в пределах делегирования',
}
type Kind = 'roles' | 'templates'
type Draft = { mode: 'create' | 'edit' | 'copy'; id?: string; name: string; description: string; permissions: PermissionFlags }

export default function AccessRoles({ isRoot }: { isRoot: boolean }) {
  const [catalogue, setCatalogue] = useState(emptyCatalogue)
  const [kind, setKind] = useState<Kind>('roles')
  const [draft, setDraft] = useState<Draft>()
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  useEffect(() => {
    const request = new AbortController()
    fetchCatalogue(request.signal).then(data => {
      if (!request.signal.aborted) { setCatalogue(data); setLoaded(true) }
    }).catch(failure => {
      if (!request.signal.aborted) setError(requestError(failure, 'Не удалось прочитать справочники доступа'))
    })
    return () => request.abort()
  }, [refresh])

  function begin(mode: Draft['mode'], entry?: AccessEntry) {
    setError('')
    setDraft({ mode, id: entry?.id, name: mode === 'copy' ? '' : entry?.name ?? '',
      description: entry?.description ?? '', permissions: entry?.permissions ?? {} })
  }

  async function mutate(action: () => Promise<unknown>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      await action()
      setDraft(undefined)
      setRefresh(value => value + 1)
    } catch (failure) {
      setError(requestError(failure, 'Операция недоступна'))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft || !draft.name.trim()) return
    const base = accessApi + '/' + kind
    const body = { name: draft.name, description: draft.description, permissions: draft.permissions }
    void mutate(() => draft.mode === 'edit' ? axios.put(base + '/' + draft.id, body)
      : draft.mode === 'copy' ? axios.post(base + '/' + draft.id + '/copy', { name: draft.name })
      : axios.post(base, body))
  }

  const entries = catalogue[kind]
  const searched = query.toLowerCase().trim()
  const match = (key: PermissionKey) => [key, permissionLabels[key], descriptions[key]].join(' ').toLowerCase().includes(searched)

  return <div className="space-y-4">
    <section className="admin-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav className="flex gap-2" aria-label="Справочники доступа">
          {(['roles', 'templates'] as const).map(item => <button key={item} type="button" className="admin-button"
            aria-pressed={kind === item} onClick={() => { setKind(item); setDraft(undefined); setError('') }}>
            {item === 'roles' ? 'Роли' : 'Шаблоны'}
          </button>)}
        </nav>
        {isRoot && <button className="admin-button" type="button" onClick={() => begin('create')}>
          <Plus size={16} />{kind === 'roles' ? 'Создать роль' : 'Создать шаблон'}
        </button>}
      </div>
      {error && <InlineNotice type="error">{error}</InlineNotice>}
      {!loaded && !error && <p role="status">Загрузка справочников…</p>}
      {kind === 'roles' ? <>
        <input type="search" aria-label="Поиск разрешений" placeholder="Поиск по разрешениям" value={query}
          onChange={event => setQuery(event.target.value)} className="w-full max-w-sm rounded border border-slate-300 bg-white p-2 text-xs dark:border-slate-700 dark:bg-slate-900" />
        <div className="overflow-x-auto rounded border border-slate-200 dark:border-slate-700">
          <table className="admin-user-table min-w-full text-xs" aria-label="Матрица разрешений">
            <thead className="bg-slate-100 dark:bg-slate-800">
              <tr><th scope="col" className="text-left">Разрешение</th>
                {entries.map(entry => <th scope="col" key={entry.id} className="min-w-24">
                  <div>{entry.name}</div>
                  <div className="font-normal text-slate-600 dark:text-slate-300">{entry.assigned ?? 0}</div>
                </th>)}
              </tr>
            </thead>
            {sections.filter(section => section.keys.some(match) || (section.title === 'Критические операции' && !searched))
              .map(section => <tbody key={section.title} className="divide-y divide-slate-100 border-t border-slate-300 dark:divide-slate-800 dark:border-slate-700">
                <tr><th colSpan={entries.length + 1} scope="rowgroup" className="bg-slate-50 text-left dark:bg-slate-900">{section.title}</th></tr>
                {section.keys.filter(match).map(key => <tr key={key}>
                  <th scope="row" className="text-left font-medium">
                    <div className="flex items-center gap-1">{permissionLabels[key]}
                      {catalogue.protected.includes(key) && <span className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300"><LockKeyhole size={13} /> Защищено</span>}
                    </div>
                    <div className="text-[11px] font-normal text-slate-600 dark:text-slate-400">{descriptions[key]}</div>
                  </th>
                  {entries.map(entry => <td key={entry.id} className="text-center">
                    {entry.permissions[key] ? <Check size={15} className="mx-auto text-sky-700 dark:text-sky-300" aria-label="Разрешено" /> : <span aria-label="Запрещено">—</span>}
                  </td>)}
                </tr>)}
                {section.title === 'Критические операции' && !searched && critical.map(label => <tr key={label}>
                  <th scope="row" className="text-left font-medium"><span className="flex items-center gap-1"><LockKeyhole size={13} />{label} · только ROOT</span></th>
                  {entries.map(entry => <td key={entry.id} className="text-center">
                    {entry.id === 'root' ? <Check size={15} className="mx-auto" aria-label="Разрешено" /> : '—'}
                  </td>)}
                </tr>)}
              </tbody>)}
          </table>
        </div>
      </> : loaded && entries.length === 0 && <p className="text-sm">Шаблонов пока нет.</p>}
      {entries.length > 0 && <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
        {entries.map(entry => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div><strong>{entry.name}</strong>{entry.description && <p className="text-slate-600 dark:text-slate-300">{entry.description}</p>}</div>
          {isRoot && <div className="flex flex-wrap gap-2">
            {entry.id !== 'root' && <button className="admin-button" onClick={() => begin('copy', entry)}><Copy size={14} /> Копировать</button>}
            {!entry.system && <>
              <button className="admin-button" onClick={() => begin('edit', entry)}>Изменить</button>
              <button className="admin-button" disabled={busy || Boolean(entry.assigned)}
                onClick={() => { if (window.confirm('Удалить «' + entry.name + '»?')) void mutate(() => axios.delete(accessApi + '/' + kind + '/' + entry.id)) }}>
                <Trash2 size={14} /> Удалить
              </button>
            </>}
          </div>}
        </li>)}
      </ul>}
    </section>
    {draft && <form className="admin-card space-y-3" onSubmit={save} aria-label="Редактор роли или шаблона">
      <h2 className="text-sm font-semibold">{draft.mode === 'copy' ? 'Копирование' : draft.mode === 'edit' ? 'Редактирование' : 'Создание'} · {kind === 'roles' ? 'Роль' : 'Шаблон'}</h2>
      <label className="grid gap-1 text-xs">Название<input required maxLength={100} value={draft.name}
        className="rounded border border-slate-300 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
        onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
      {draft.mode !== 'copy' && <>
        <label className="grid gap-1 text-xs">Описание<textarea maxLength={500} value={draft.description}
          className="rounded border border-slate-300 bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
          onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
        <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(permissionLabels).map(([key, title]) => {
            const permission = key as PermissionKey
            return <label key={permission} className="flex items-center gap-1">
              <input type="checkbox" checked={Boolean(draft.permissions[permission])}
                onChange={event => setDraft({ ...draft, permissions: { ...draft.permissions, [permission]: event.target.checked } })} />
              {title}{catalogue.protected.includes(permission) && <LockKeyhole size={13} aria-label="Защищено" />}
            </label>
          })}
        </div>
      </>}
      <div className="flex gap-2">
        <button type="submit" className="admin-button" disabled={busy}><Save size={15} /> Сохранить</button>
        <button type="button" className="admin-button" disabled={busy} onClick={() => setDraft(undefined)}>Отмена</button>
      </div>
    </form>}
  </div>
}
