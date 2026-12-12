import { memo, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { UserPlus } from 'lucide-react'
import { RootCodeDialog } from './RootCodeDialog'
import { ACTION_PERMS, TAB_PERMS } from './userPermissionLabels'
import { ROLE_PRESETS } from './userRolePresets'
import { roleName, type AccessEntry } from './accessControl'
import type { AdminPermissions, UserRoleType } from './types'

interface NewUser {
  username: string
  fullName: string
  role: string
  permissions: AdminPermissions
}

export type AddAdminUser = (user: NewUser, rootCode?: string) => Promise<boolean>

interface Props {
  isActorRoot: boolean
  handleAddAdmin: AddAdminUser
  roles: AccessEntry[]
}

export const AdminUserForm = memo(function AdminUserForm({
  isActorRoot, handleAddAdmin, roles,
}: Props) {
  const [newAdminLogin, setNewAdminLogin] = useState('')
  const [newAdminFullName, setNewAdminFullName] = useState('')
  const [newAdminRole, setRole] = useState('user')
  const [newAdminPerms, setNewAdminPerms] = useState(ROLE_PRESETS.user)
  const [rootDraft, setRootDraft] = useState<NewUser | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const username = newAdminLogin.trim().toLowerCase()

  function setNewAdminRole(role: string) {
    setRole(role)
    const custom = roles.find(entry => entry.id === role && !entry.system)
    if (custom) {
      const flags = { ...ROLE_PRESETS.user }
      for (const [key] of [...ACTION_PERMS, ...TAB_PERMS]) flags[key] = Boolean(custom.permissions[key])
      setNewAdminPerms(flags)
    } else {
      setNewAdminPerms(ROLE_PRESETS[role as UserRoleType])
    }
  }

  async function submit(user: NewUser, rootCode?: string) {
    if (pending.current) return false
    pending.current = true
    setSubmitting(true)
    setError('')
    try {
      if (!await handleAddAdmin(user, rootCode)) return false
      setNewAdminLogin('')
      setNewAdminFullName('')
      setNewAdminRole('user')
      return true
    } catch (err) {
      const detail = axios.isAxiosError(err) && err.response?.data?.detail
      const message = typeof detail === 'string' ? detail : 'Ошибка добавления пользователя'
      setError(message)
      // Модальное окно перекрывает уведомление формы.
      if (rootCode) window.alert(message)
      return false
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  function handleSubmitForm(event: FormEvent) {
    event.preventDefault()
    if (!username || pending.current || rootDraft) return
    const draft = { username, fullName: newAdminFullName.trim(), role: newAdminRole, permissions: newAdminPerms }
    if (draft.role === 'root') {
      if (isActorRoot) setRootDraft(draft)
      return
    }
    void submit(draft)
  }

  return (
    <>
      <form onSubmit={handleSubmitForm} className="p-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
        <div className="grid gap-3">
          <input
            readOnly={submitting}
            type="text"
            aria-label="Доменный логин"
            placeholder="Доменный логин"
            maxLength={100}
            autoFocus
            value={newAdminLogin}
            onChange={(e) => setNewAdminLogin(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <input
            readOnly={submitting}
            type="text"
            aria-label="ФИО нового пользователя"
            placeholder="ФИО"
            maxLength={255}
            value={newAdminFullName}
            onChange={(e) => setNewAdminFullName(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <select
            aria-label="Роль нового пользователя"
            disabled={submitting}
            value={newAdminRole}
            onChange={(e) => setNewAdminRole(e.target.value)}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {['user', 'laborant', 'admin', ...roles.filter(item => !item.system).map(item => item.id),
              ...(isActorRoot ? ['root'] : [])].map(role => <option value={role} key={role}>{roleName(role, roles)}</option>)}
          </select>
          <button
            type="submit"
            disabled={submitting || !username}
            className="px-4 py-1.5 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Сохранить</span>
          </button>
        </div>

        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
            Базовые разрешения
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {ACTION_PERMS.map(([permKey, label]) => (
              <label key={permKey} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={submitting}
                  checked={Boolean(newAdminPerms[permKey])}
                  onChange={(e) => setNewAdminPerms({ ...newAdminPerms, [permKey]: e.target.checked })}
                  className="rounded text-sky-700 dark:text-sky-300"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide pt-1">
            Разделы админки
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {TAB_PERMS.map(([tabKey, label]) => (
              <label key={tabKey} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={submitting}
                  checked={Boolean(newAdminPerms[tabKey])}
                  onChange={(e) => setNewAdminPerms({ ...newAdminPerms, [tabKey]: e.target.checked })}
                  className="rounded text-sky-700 dark:text-sky-300"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
      </form>
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
      {rootDraft && isActorRoot && (
        <RootCodeDialog username={rootDraft.username} onClose={() => setRootDraft(null)}
          onConfirm={code => submit(rootDraft, code)} />
      )}
    </>
  )
})
