import { memo, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import { UserPlus } from 'lucide-react'
import { RootCodeDialog } from './RootCodeDialog'
import { ACTION_PERMS, TAB_PERMS } from './userPermissionLabels'
import { ROLE_PRESETS } from './userRolePresets'
import type { AdminPermissions, UserRoleType } from './types'

interface NewUser {
  username: string
  fullName: string
  role: UserRoleType
  permissions: AdminPermissions
}

export type AddAdminUser = (user: NewUser, rootCode?: string) => Promise<boolean>

interface Props {
  isActorRoot: boolean
  handleAddAdmin: AddAdminUser
  pendingPermissions: ReadonlyMap<string, AdminPermissions>
  savingUsers: ReadonlySet<string>
}

export const AdminUserForm = memo(function AdminUserForm({
  isActorRoot, handleAddAdmin, pendingPermissions, savingUsers,
}: Props) {
  const [newAdminLogin, setNewAdminLogin] = useState('')
  const [newAdminFullName, setNewAdminFullName] = useState('')
  const [newAdminRole, setRole] = useState<UserRoleType>('user')
  const [newAdminPerms, setNewAdminPerms] = useState(ROLE_PRESETS.user)
  const [rootDraft, setRootDraft] = useState<NewUser | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const username = newAdminLogin.trim().toLowerCase()

  function setNewAdminRole(role: UserRoleType) {
    setRole(role)
    setNewAdminPerms(ROLE_PRESETS[role])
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
    if (!username || pending.current || rootDraft || pendingPermissions.has(username) || savingUsers.has(username)) return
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
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            readOnly={submitting}
            type="text"
            placeholder="Доменный логин (например: ivanov.i.i)"
            value={newAdminLogin}
            onChange={(e) => setNewAdminLogin(e.target.value)}
            className="sm:col-span-4 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <input
            readOnly={submitting}
            type="text"
            placeholder="ФИО (для отображения и уведомлений)"
            value={newAdminFullName}
            onChange={(e) => setNewAdminFullName(e.target.value)}
            className="sm:col-span-4 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <select
            disabled={submitting}
            value={newAdminRole}
            onChange={(e) => setNewAdminRole(e.target.value as UserRoleType)}
            className="sm:col-span-2 px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="user">user</option>
            <option value="laborant">laborant</option>
            <option value="admin">admin</option>
            {isActorRoot && <option value="root">root (по коду CLI)</option>}
          </select>
          <button
            type="submit"
            disabled={submitting || !username || pendingPermissions.has(username) || savingUsers.has(username)}
            className="sm:col-span-2 px-4 py-1.5 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Сохранить</span>
          </button>
        </div>

        <div className="space-y-2 pt-1">
          <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide">
            Базовые разрешения
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs">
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
            Видимые вкладки админ-панели (custom_permissions)
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2 text-xs">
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
