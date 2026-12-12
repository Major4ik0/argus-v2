import { useRef, useState } from 'react'
import axios from 'axios'
import { Copy, ListChecks } from 'lucide-react'
import { requestError } from '../../api'
import { InlineNotice } from '../InlineNotice'
import { accessApi, permissionLabels, roleName, type Catalogue, type PermissionKey, type PermissionFlags } from './accessControl'

type Operation = 'role' | 'template' | 'permissions' | 'activate' | 'disable' | 'copy'
type Plan = { count: number; revision: string; changes: { username: string; changes: Record<string, [string | boolean, string | boolean]> }[] }
const empty = { operation: 'role' as Operation, role: '', template: '', permissions: {} as PermissionFlags, source: '', keys: [] as PermissionKey[] }
const field = 'rounded border border-slate-300 bg-white p-1.5 text-xs dark:border-slate-700 dark:bg-slate-900'

export function BulkAccess({ catalogue, names, onApply, onClear, isRoot }: {
  catalogue: Catalogue; names: string[]; onApply: () => void; onClear: () => void; isRoot: boolean
}) {
  const [options, setOptions] = useState(empty)
  const [preview, setPreview] = useState<Plan>()
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; text: string }>()
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)

  function set<K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) {
    setOptions(current => ({ ...current, [key]: value }))
    setPreview(undefined)
    setNotice(undefined)
  }

  async function send(apply: boolean) {
    if (pending.current || !names.length || (apply && !preview)) return
    pending.current = true
    setBusy(true)
    setNotice(undefined)
    try {
      const { data } = await axios.post(accessApi + '/bulk/' + (apply ? 'apply' : 'preview'), {
        ...options,
        role: options.role || null, template: options.template || null, source: options.source.trim() || null,
        usernames: names, revision: apply ? preview?.revision : undefined,
      }, { timeout: 15_000 })
      if (apply) {
        setPreview(undefined)
        setNotice({ type: 'success', text: `Обновлено: ${data.updated} из ${data.count}` })
        onApply()
      } else setPreview(data)
    } catch (failure) {
      if (apply) setPreview(undefined)
      setNotice({ type: 'error', text: requestError(failure, 'Операцию выполнить не удалось') })
    } finally {
      setBusy(false)
      pending.current = false
    }
  }

  const chosen = preview?.changes.filter(item => Object.keys(item.changes).length)
  function display(key: string, value: string | boolean) {
    if (typeof value !== 'boolean') return key === 'role' ? roleName(value, catalogue.roles) : value
    return key === 'is_active' ? value ? 'Активна' : 'Отключена' : value ? 'Разрешено' : 'Запрещено'
  }
  return <section className="admin-card space-y-3 text-xs" aria-label="Массовое управление">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><ListChecks size={17} /> Выбрано: {names.length}</h2>
      <button type="button" className="admin-button" disabled={busy} onClick={onClear}>Снять выделение</button>
    </div>
    <details><summary>Выбранные логины</summary><p className="break-all py-1">{names.join(', ')}</p></details>
    <fieldset disabled={busy} className="flex flex-wrap items-center gap-2">
      <select aria-label="Операция" className={field} value={options.operation} onChange={event => set('operation', event.target.value as Operation)}>
        <option value="role">Назначить роль</option><option value="template">Применить шаблон</option>
        <option value="permissions">Изменить разрешения</option><option value="activate">Активировать</option>
        <option value="disable">Отключить</option>{names.length === 1 && <option value="copy">Копировать права пользователя</option>}
      </select>
      {options.operation === 'role' && <select aria-label="Назначаемая роль" className={field} value={options.role} onChange={event => set('role', event.target.value)}>
        <option value="">Выберите роль</option>{catalogue.roles.filter(role => role.id !== 'root').map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
      </select>}
      {options.operation === 'template' && <select aria-label="Шаблон" className={field} value={options.template} onChange={event => set('template', event.target.value)}>
        <option value="">Выберите шаблон</option>{catalogue.templates.map(template => <option key={template.id} value={template.id}>{template.name}</option>)}
      </select>}
      {options.operation === 'copy' && <label className="flex items-center gap-1"><Copy size={15} />
        Логин источника<input className={field} value={options.source} onChange={event => set('source', event.target.value)} maxLength={100} />
      </label>}
      <button type="button" className="admin-button" onClick={() => void send(false)}>Предварительный просмотр</button>
    </fieldset>
    {(options.operation === 'permissions' || options.operation === 'copy') && <fieldset disabled={busy} className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(permissionLabels).filter(([key]) =>
        (isRoot && options.operation === 'permissions') || !catalogue.protected.includes(key as PermissionKey))
        .map(([key, title]) => {
          const permission = key as PermissionKey
          return <label key={permission} className="flex items-center justify-between gap-1">
            {title}
            {options.operation === 'copy' ? <input type="checkbox" checked={options.keys.includes(permission)}
              onChange={event => set('keys', event.target.checked ? [...options.keys, permission] : options.keys.filter(key => key !== permission))} />
              : <select className={field} value={options.permissions[permission] === undefined ? '' : String(options.permissions[permission])}
                onChange={event => {
                  const value = event.target.value
                  const permissions = { ...options.permissions }
                  if (value) permissions[permission] = value === 'true'
                  else delete permissions[permission]
                  set('permissions', permissions)
                }}>
                <option value="">Без изменения</option><option value="true">Разрешить</option><option value="false">Запретить</option>
              </select>}
          </label>
        })}
    </fieldset>}
    {notice && <InlineNotice type={notice.type}>{notice.text}</InlineNotice>}
    {preview && <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-slate-700">
      <p role="status">Изменения затронут {chosen?.length} из {preview.count} учётных записей.</p>
      <ul className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {chosen?.map(user => <li key={user.username} className="py-2">
          <strong>{user.username}</strong>
          {Object.entries(user.changes).map(([key, [before, after]]) => <p key={key}>
            {permissionLabels[key as PermissionKey] ?? (key === 'role' ? 'Роль' : 'Состояние')} · {display(key, before)} → {display(key, after)}{before === after ? ' (источник изменится)' : ''}
          </p>)}
        </li>)}
      </ul>
      <button type="button" className="admin-button" disabled={busy || !chosen?.length} onClick={() => void send(true)}>Применить подтверждённые изменения</button>
    </div>}
  </section>
}
