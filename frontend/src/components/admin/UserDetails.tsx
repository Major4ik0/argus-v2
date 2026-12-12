import { useEffect, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { History, Lock, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { InlineNotice } from '../InlineNotice'
import { formatArgusTimestamp } from '../../utils/argusTime'
import { RootCodeDialog } from './RootCodeDialog'
import { ACTION_PERMS, TAB_PERMS } from './userPermissionLabels'
import { requestError, userPath, usersApi } from '../../api'
import type { AdminPermissions, AdminUserItem } from './types'

type Detail = AdminUserItem & { last_login_at?: string | null }
type Entry = { id: number; actor_username: string; created_at: string; action_type: string }
type Rule = { id: number; ends_at: string | null }
type Section = 'profile' | 'permissions' | 'games' | 'history'

const field = 'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900'

function UserHistory({ username }: { username: string }) {
  const [page, setPage] = useState(1)
  const [result, setResult] = useState<{ items: Entry[]; total_pages: number }>()
  const [error, setError] = useState('')
  useEffect(() => {
    const request = new AbortController()
    setResult(undefined)
    setError('')
    axios.get('/api/v1/admin/audit', {
      params: { entity_type: 'argus_users', entity_id: username, page, limit: 10 },
      signal: request.signal, timeout: 10_000,
    }).then(({ data }) => { if (!request.signal.aborted) setResult(data) })
      .catch(failure => { if (!request.signal.aborted) setError(requestError(failure, 'История недоступна')) })
    return () => request.abort()
  }, [page, username])
  if (error) return <InlineNotice type="error">{error}</InlineNotice>
  if (!result) return <p role="status">Загрузка истории…</p>
  return <div className="space-y-2 text-sm">
    {result.items.length ? <ul className="divide-y divide-slate-200 dark:divide-slate-700">
      {result.items.map(entry => <li key={entry.id} className="py-2">
        <time className="text-xs text-slate-600 dark:text-slate-400" dateTime={entry.created_at}>{formatArgusTimestamp(entry.created_at)}</time>
        <p>{entry.action_type} · {entry.actor_username}</p>
      </li>)}
    </ul> : <p>В журнале нет операций с этой учётной записью.</p>}
    {result.total_pages > 1 && <div className="flex items-center gap-2">
      <button className="admin-button" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Назад</button>
      <span>{page} / {result.total_pages}</span>
      <button className="admin-button" disabled={page >= result.total_pages} onClick={() => setPage(value => value + 1)}>Далее</button>
    </div>}
  </div>
}

function UserRules({ username }: { username: string }) {
  const [rules, setRules] = useState<Rule[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    const request = new AbortController()
    axios.get('/api/v1/admin/game-restrictions', { params: { username }, signal: request.signal, timeout: 10_000 })
      .then(({ data }) => { if (!request.signal.aborted) setRules(data.rules) })
      .catch(failure => { if (!request.signal.aborted) setError(requestError(failure, 'Ограничения недоступны')) })
    return () => request.abort()
  }, [username])
  if (error) return <InlineNotice type="error">{error}</InlineNotice>
  if (!rules) return <p role="status">Загрузка ограничений…</p>
  return rules.length ? <ul className="list-inside list-disc text-sm">
    {rules.map(rule => <li key={rule.id}>Доступ к играм ограничен {rule.ends_at ? `до ${formatArgusTimestamp(rule.ends_at)}` : 'бессрочно'}</li>)}
  </ul> : <p className="text-sm">Действующих ограничений для пользователя нет.</p>
}

function ProfileForm({ user, isRoot, busy, onSave }: {
  user: Detail; isRoot: boolean; busy: boolean
  onSave: (fields: Record<string, string | boolean>, nextRole: string) => void
}) {
  const [name, setName] = useState(user.full_name ?? '')
  const [role, setRole] = useState(user.role ?? 'user')
  const [active, setActive] = useState(user.is_active !== false)
  const canEdit = isRoot || user.role !== 'root'
  const changed = name.trim() !== user.full_name || role !== user.role || active !== user.is_active
  function save(event: FormEvent) {
    event.preventDefault()
    if (!changed || busy || !canEdit) return
    const fields: Record<string, string | boolean> = {}
    if (name.trim() !== user.full_name) fields.full_name = name.trim()
    if (role !== user.role) fields.role = role
    if (active !== user.is_active) fields.is_active = active
    onSave(fields, role)
  }
  return <form className="space-y-3" onSubmit={save}>
    <dl className="grid gap-2 text-xs text-slate-600 dark:text-slate-400 sm:grid-cols-2">
      <div><dt>Последний вход</dt><dd className="font-medium">{formatArgusTimestamp(user.last_login_at) || 'Нет данных'}</dd></div>
      <div><dt>Добавлена</dt><dd className="font-medium">{formatArgusTimestamp(user.created_at) || '—'} · {user.added_by}</dd></div>
    </dl>
    <fieldset disabled={busy || !canEdit} className="grid gap-3">
      <label className="grid gap-1 text-xs font-medium">ФИО<input className={field} value={name} maxLength={255} onChange={event => setName(event.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium">Роль
        <select aria-label="Роль" className={field} value={role} onChange={event => setRole(event.target.value)}>
          {['user', 'laborant', 'admin', ...(isRoot || user.role === 'root' ? ['root'] : [])].map(value => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={event => setActive(event.target.checked)} />Активная учётная запись</label>
      <button type="submit" className="admin-button w-fit disabled:opacity-40" disabled={!changed}><Save size={16} /> Сохранить изменения</button>
    </fieldset>
  </form>
}

function PermissionForm({ user, disabled, save }: {
  user: Detail; disabled: boolean; save: (patch: Partial<AdminPermissions>) => Promise<boolean>
}) {
  const [edits, setEdits] = useState<Partial<AdminPermissions>>({})
  const displayed = { ...user.permissions, ...edits }
  function change(permission: keyof AdminPermissions, enabled: boolean) {
    setEdits(previous => {
      const next = { ...previous }
      if (enabled === user.permissions[permission]) delete next[permission]
      else next[permission] = enabled
      return next
    })
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await save(edits)) setEdits({})
  }

  return <form onSubmit={submit}>
    <fieldset className="space-y-4" disabled={disabled}>
      {([['Доступ к модулям', ACTION_PERMS], ['Разделы админки', TAB_PERMS]] as const).map(([title, permissions]) =>
        <section key={title} className="space-y-2">
          <h4 className="text-sm font-semibold">{title}</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {permissions.map(([permission, label]) => <label key={permission} className="flex items-center gap-2">
              <input type="checkbox" checked={Boolean(displayed[permission])}
                onChange={event => change(permission, event.target.checked)} />{label}
            </label>)}
          </div>
        </section>)}
      <button type="submit" className="admin-button disabled:opacity-40" disabled={!Object.keys(edits).length}>
        <Save size={16} /> Сохранить разрешения
      </button>
    </fieldset>
  </form>
}

export function UserDetails({ username, isRoot, canAudit, onProfileSaved, onDeleted }: {
  username: string; isRoot: boolean; canAudit: boolean; onProfileSaved: () => void; onDeleted: () => void
}) {
  const [user, setUser] = useState<Detail>()
  const [section, setSection] = useState<Section>('profile')
  const [reload, setReload] = useState(0)
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string }>()
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [rootDraft, setRootDraft] = useState<Record<string, string | boolean>>()
  const pending = useRef(false)
  const path = userPath(username)

  useEffect(() => {
    const request = new AbortController()
    setUser(undefined)
    setNotice(undefined)
    axios.get<Detail>(usersApi + '/detail', { params: { username }, signal: request.signal, timeout: 10_000 })
      .then(({ data }) => { if (!request.signal.aborted) setUser(data) })
      .catch(failure => {
        if (!request.signal.aborted) setNotice({ type: 'error', text: requestError(failure, 'Карточка недоступна') })
      })
    return () => request.abort()
  }, [username, reload])

  async function mutation(action: () => Promise<void>, fallback: string) {
    if (pending.current) return false
    pending.current = true
    setBusy(true)
    setNotice(undefined)
    try {
      await action()
      return true
    } catch (failure) {
      setNotice({ type: 'error', text: requestError(failure, fallback) })
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  if (!user) return notice ? <div className="space-y-2">
    <InlineNotice type="error">{notice.text}</InlineNotice>
    <button className="admin-button" onClick={() => setReload(value => value + 1)}>Повторить</button>
  </div> : <p role="status">Загрузка карточки…</p>

  const canEdit = isRoot || user.role !== 'root'
  const revision = user.updated_at
  const requestOptions = { timeout: 15_000 }
  const success = (text: string) => setNotice({ type: 'success', text })

  async function saveProfile(fields: Record<string, string | boolean>, rootCode?: string) {
    const saved = await mutation(async () => {
      const { data } = await axios.put<{ user: Detail }>(path, {
        ...fields, expected_updated_at: revision, root_code: rootCode,
      }, requestOptions)
      setUser(current => current && { ...current, ...data.user })
      onProfileSaved()
      success('Изменения сохранены')
    }, 'Не удалось сохранить данные')
    return saved
  }

  function changePermissions(patch: Partial<AdminPermissions>) {
    return mutation(async () => {
      const { data } = await axios.put<{ user: Partial<Detail> }>(path + '/permissions',
        { permission_patch: patch }, requestOptions)
      setUser(current => current && { ...current, ...data.user })
      success('Разрешения обновлены')
    }, 'Не удалось сохранить разрешение')
  }

  function changeTavern(enabled: boolean) {
    void mutation(async () => {
      await axios.post(usersApi + '/settings', { username, enabled }, requestOptions)
      setUser(current => current && { ...current, tavern_access: enabled })
      success('Доступ к Таверне обновлён')
    }, 'Не удалось обновить доступ к Таверне')
  }

  const sections: Array<[Section, string]> = [['profile', 'Профиль'], ['permissions', 'Разрешения']]
  if (isRoot) sections.push(['games', 'Игры'])
  if (canAudit) sections.push(['history', 'История'])

  return <div className="space-y-4">
    <div>
      <h3 className="text-base font-semibold">{user.full_name || user.username}</h3>
      <p className="break-all font-mono text-xs text-slate-600 dark:text-slate-400">{user.username}</p>
    </div>
    <nav aria-label="Разделы карточки" className="flex flex-wrap gap-1 border-b border-slate-200 pb-2 dark:border-slate-700">
      {sections.map(([key, title]) => <button key={key} type="button" aria-pressed={section === key}
        className={`admin-button ${section === key ? 'border-sky-400 text-sky-800 dark:border-sky-600 dark:text-sky-200' : ''}`}
        onClick={() => setSection(key)}>
        {key === 'permissions' && <ShieldCheck size={15} />}{key === 'history' && <History size={15} />}{title}
      </button>)}
    </nav>
    {notice && <InlineNotice type={notice.type}>{notice.text}</InlineNotice>}
    {notice?.type === 'error' && <button className="admin-button" disabled={busy}
      onClick={() => setReload(value => value + 1)}>Обновить карточку</button>}
    {section === 'profile' && <>
      <ProfileForm key={revision} user={user} isRoot={isRoot} busy={busy} onSave={(fields, role) => {
        if (role === 'root' && user.role !== 'root') setRootDraft(fields)
        else void saveProfile(fields)
      }} />
      {!canEdit && <p className="flex items-center gap-2 text-xs"><Lock size={15} /> Изменять ROOT может только ROOT.</p>}
      {canEdit && <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
        {confirmDelete ? <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>Удалить учётную запись?</span>
          <button type="button" className="admin-button text-rose-700 dark:text-rose-300" disabled={busy}
            onClick={() => void mutation(async () => {
              await axios.delete(path, { ...requestOptions, params: { expected_updated_at: revision } })
              onDeleted()
            }, 'Не удалось удалить пользователя')}>Подтвердить удаление</button>
          <button type="button" className="admin-button" disabled={busy} onClick={() => setConfirmDelete(false)}>Отмена</button>
        </div> : <button type="button" className="admin-button text-rose-700 dark:text-rose-300" disabled={busy}
          onClick={() => setConfirmDelete(true)}><Trash2 size={15} /> Удалить пользователя</button>}
      </div>}
    </>}
    {section === 'permissions' && <PermissionForm user={user} disabled={busy || !canEdit || user.role === 'root'}
      save={changePermissions} />}
    {section === 'games' && isRoot && <div className="space-y-4">
      {typeof user.tavern_access === 'boolean' && <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={user.tavern_access} disabled={busy} onChange={event => changeTavern(event.target.checked)} />
        Доступ к Таверне
      </label>}
      <UserRules username={username} />
    </div>}
    {section === 'history' && canAudit && <UserHistory username={username} />}
    {rootDraft && isRoot && <RootCodeDialog username={username} onClose={() => setRootDraft(undefined)}
      onConfirm={async code => {
        const saved = await saveProfile(rootDraft, code)
        if (!saved) setRootDraft(undefined)
        return saved
      }} />}
  </div>
}
