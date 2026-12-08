import React, { memo, useCallback, useMemo, useState } from 'react'
import { KeyRound, Loader2, Lock, Save, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react'
import type { AdminPermissions, AdminUserItem, UserRoleType } from './types'

interface AdminSecurityTabProps {
  currentUserRole: string
  securityNotice: { text: string; type: 'success' | 'error' } | null
  securityConfig: {
    ad_server: string
    ad_domain: string
  }
  setSecurityConfig: React.Dispatch<
    React.SetStateAction<{
      ad_server: string
      ad_domain: string
    }>
  >
  savingSecurity: boolean
  handleSaveSecurity: () => Promise<void> | void
  handleAddAdmin: (e: React.FormEvent, rootCode?: string) => Promise<boolean> | Promise<void> | void
  newAdminLogin: string
  setNewAdminLogin: React.Dispatch<React.SetStateAction<string>>
  newAdminFullName: string
  setNewAdminFullName: React.Dispatch<React.SetStateAction<string>>
  newAdminRole: UserRoleType
  setNewAdminRole: (role: UserRoleType) => void
  newAdminPerms: AdminPermissions
  setNewAdminPerms: React.Dispatch<React.SetStateAction<AdminPermissions>>
  adminsList: AdminUserItem[]
  loadingUsers: boolean
  refreshUsers: () => Promise<void>
  pendingPermissions: ReadonlyMap<string, AdminPermissions>
  savingUsers: ReadonlySet<string>
  handleChangeUserRole: (username: string, role: string, rootCode?: string) => Promise<void> | void
  handleToggleUserActive: (username: string, isActive: boolean) => Promise<void> | void
  handleToggleAdminPermission: (
    username: string,
    currentPerms: AdminPermissions,
    key: keyof AdminPermissions,
    enabled: boolean,
  ) => Promise<void> | void
  handleToggleTavernAccess: (username: string, enabled: boolean) => Promise<void>
  handleDeleteAdmin: (username: string) => Promise<void> | void
  dbNotice: { text: string; type: 'success' | 'error' } | null
  dbConfig: {
    host: string
    port: number
    db_name: string
    user: string
    password: string
  }
  setDbConfig: React.Dispatch<
    React.SetStateAction<{
      host: string
      port: number
      db_name: string
      user: string
      password: string
    }>
  >
  testingDb: boolean
  handleTestDb: () => Promise<void> | void
  savingDb: boolean
  handleSaveDb: () => Promise<void> | void
}

const ROLE_LABELS: Record<string, { label: string; cls: string }> = {
  root: { label: 'root', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  admin: { label: 'admin', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  laborant: { label: 'laborant', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  user: { label: 'user', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
}

const ACTION_PERMS: Array<[keyof AdminPermissions, string]> = [
  ['can_view_admin', 'Вход в админку'],
  ['can_edit_schedule', 'Правка расписания'],
  ['can_manage_kiosk', 'Камера и киоск'],
  ['can_manage_theming', 'Темы и цвета'],
  ['can_view_kafedra', 'Личный состав'],
  ['can_view_journal', 'Эл. журнал'],
]

const TAB_PERMS: Array<[keyof AdminPermissions, string]> = [
  ['tab_screen', 'Табло'],
  ['tab_camera', 'Камера'],
  ['tab_schedule', 'Расписание'],
  ['tab_tables', 'Таблицы БД'],
  ['tab_sync', 'Импорт БД'],
  ['tab_monitoring', 'Мониторинг'],
  ['tab_logs', 'Логи'],
  ['tab_audit', 'Аудит'],
  ['tab_security', 'Доступ'],
]

const USERS_PER_PAGE = 25

type AdminUsersTableProps = Pick<
  AdminSecurityTabProps,
  'adminsList' | 'loadingUsers' | 'refreshUsers' | 'pendingPermissions' | 'savingUsers' |
  'handleToggleUserActive' | 'handleToggleAdminPermission' |
  'handleToggleTavernAccess' | 'handleDeleteAdmin'
> & {
  isActorRoot: boolean
  onRoleSelectChange: (username: string, currentRole: string, nextRole: string) => void
}

const AdminUsersTable = memo(function AdminUsersTable({
  isActorRoot,
  adminsList,
  loadingUsers,
  refreshUsers,
  pendingPermissions,
  savingUsers,
  onRoleSelectChange,
  handleToggleUserActive,
  handleToggleAdminPermission,
  handleToggleTavernAccess,
  handleDeleteAdmin,
}: AdminUsersTableProps) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [source, setSource] = useState('all')

  const newestFirst = useMemo(() => [...adminsList].sort((a, b) =>
    b.created_at.localeCompare(a.created_at) || (b.id ?? 0) - (a.id ?? 0)
  ), [adminsList])
  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return newestFirst.filter(user =>
      (source === 'all' || (user.added_by === 'LDAP') === (source === 'ldap')) &&
      (!query || user.username.toLowerCase().includes(query) || user.full_name?.toLowerCase().includes(query))
    )
  }, [newestFirst, search, source])
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * USERS_PER_PAGE
  const visibleUsers = filteredUsers.slice(start, start + USERS_PER_PAGE)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Поиск пользователей"
          placeholder="Поиск по логину или ФИО"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          className="w-full sm:max-w-xs px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          aria-label="Способ добавления"
          value={source}
          onChange={(event) => {
            setSource(event.target.value)
            setPage(1)
          }}
          className="max-w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
        >
          <option value="all">Все пользователи</option>
          <option value="ldap">Добавлены при первом входе</option>
          <option value="other">Добавлены вручную или системой</option>
        </select>
        <button
          type="button"
          onClick={refreshUsers}
          disabled={loadingUsers || pendingPermissions.size > 0 || savingUsers.size > 0}
          className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs disabled:opacity-40"
        >
          {loadingUsers ? 'Обновление…' : 'Обновить список'}
        </button>
      </div>
      <div className="admin-records border border-slate-200 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-4">Пользователь</th>
              <th className="py-2.5 px-4">Роль и статус</th>
              <th className="py-2.5 px-4">Права и вкладки админ-панели</th>
              <th className="py-2.5 px-4 text-right">Действие</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleUsers.map((a) => {
              const userRole = String(a.role || 'user').toLowerCase()
              const isTargetRoot = userRole === 'root'
              const canEditTarget = isActorRoot || !isTargetRoot
              const badge = ROLE_LABELS[userRole] || ROLE_LABELS.user
              const draftPermissions = pendingPermissions.get(a.username)
              const displayedPermissions = draftPermissions ?? a.permissions
              const savingUser = savingUsers.has(a.username)
              const rowBusy = savingUser || Boolean(draftPermissions)

              return (
                <tr key={a.username} className={`hover:bg-slate-50/80 transition ${a.is_active === false ? 'opacity-60' : ''}`}>
                  <td data-label="Пользователь" className="py-2.5 px-4 align-top">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{a.username}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] border font-bold uppercase ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {a.added_by === 'LDAP' && (
                        <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                          Первый вход
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {a.full_name && a.full_name !== a.username ? `${a.full_name} · ` : ''}
                      {a.added_by === 'LDAP' ? 'LDAP / AD' : `Добавил: ${a.added_by}`}
                      {a.created_at && ` · ${a.created_at}`}
                    </div>
                  </td>
                  <td data-label="Роль и статус" className="py-2.5 px-4 align-top">
                    <div className="flex items-center gap-2">
                      <select
                        disabled={!canEditTarget || rowBusy}
                        value={userRole}
                        onChange={(e) => onRoleSelectChange(a.username, userRole, e.target.value)}
                        className="px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-medium disabled:opacity-60"
                      >
                        <option value="user">user</option>
                        <option value="laborant">laborant</option>
                        <option value="admin">admin</option>
                        {(isActorRoot || isTargetRoot) && <option value="root">root</option>}
                      </select>
                      {canEditTarget && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => handleToggleUserActive(a.username, a.is_active === false)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                            a.is_active === false
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {a.is_active === false ? 'Отключен' : 'Активен'}
                        </button>
                      )}
                    </div>
                  </td>
                <td data-label="Права и вкладки" className="py-2.5 px-4 align-top">
                    <div className="space-y-1.5">
                    {rowBusy && (
                      <p role="status" className="text-[11px] text-slate-500">
                        {draftPermissions ? 'Сохраняем права…' : 'Сохраняем изменения…'}
                      </p>
                    )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                        {ACTION_PERMS.map(([permKey, label]) => (
                          <label
                            key={permKey}
                            className={`flex items-center gap-1 select-none ${
                              isTargetRoot || !canEditTarget ? 'opacity-60 cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <input
                              type="checkbox"
                              disabled={isTargetRoot || !canEditTarget || savingUser}
                              checked={Boolean(displayedPermissions?.[permKey])}
                              onChange={(event) => handleToggleAdminPermission(a.username, a.permissions, permKey, event.target.checked)}
                              className="rounded text-blue-600 focus:ring-0"
                            />
                            <span className="text-slate-700">{label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] pt-1 border-t border-slate-100">
                        {isActorRoot && typeof a.tavern_access === 'boolean' && (
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={a.tavern_access}
                              disabled={rowBusy}
                              onChange={(event) => handleToggleTavernAccess(a.username, event.target.checked)}
                              className="rounded text-indigo-600 focus:ring-0"
                            />
                            <span>Доступ к Таверне</span>
                          </label>
                        )}
                        <span className="text-slate-400 font-semibold uppercase">Вкладки:</span>
                        {TAB_PERMS.map(([tabKey, label]) => (
                          <label
                            key={tabKey}
                            className={`flex items-center gap-1 select-none ${
                              isTargetRoot || !canEditTarget ? 'opacity-60 cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <input
                              type="checkbox"
                                disabled={isTargetRoot || !canEditTarget || savingUser}
                                checked={Boolean(displayedPermissions?.[tabKey])}
                                onChange={(event) => handleToggleAdminPermission(a.username, a.permissions, tabKey, event.target.checked)}
                              className="rounded text-indigo-600 focus:ring-0"
                            />
                            <span className="text-slate-600">{label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td data-label="Действие" className="py-2.5 px-4 text-right align-top">
                    {canEditTarget ? (
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => handleDeleteAdmin(a.username)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition"
                        title="Удалить пользователя"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <Lock className="w-3 h-3" /> Защищён
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!loadingUsers && filteredUsers.length === 0 && (
        <p className="text-xs text-slate-500">Пользователи не найдены.</p>
      )}
      {totalPages > 1 && (
        <nav className="flex flex-wrap items-center justify-end gap-2 text-xs" aria-label="Страницы списка пользователей">
          <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40">
            Назад
          </button>
          <span className="text-slate-600">Страница {currentPage} из {totalPages}</span>
          <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40">
            Далее
          </button>
        </nav>
      )}
    </div>
  )
})

export const AdminSecurityTab: React.FC<AdminSecurityTabProps> = ({
  currentUserRole,
  securityNotice,
  securityConfig,
  setSecurityConfig,
  savingSecurity,
  handleSaveSecurity,
  handleAddAdmin,
  newAdminLogin,
  setNewAdminLogin,
  newAdminFullName,
  setNewAdminFullName,
  newAdminRole,
  setNewAdminRole,
  newAdminPerms,
  setNewAdminPerms,
  adminsList,
  loadingUsers,
  refreshUsers,
  pendingPermissions,
  savingUsers,
  handleChangeUserRole,
  handleToggleUserActive,
  handleToggleAdminPermission,
  handleToggleTavernAccess,
  handleDeleteAdmin,
  dbNotice,
  dbConfig,
  setDbConfig,
  testingDb,
  handleTestDb,
  savingDb,
  handleSaveDb,
}) => {
  const isActorRoot = currentUserRole === 'root'

  const [rootCodeModal, setRootCodeModal] = useState<{
    mode: 'add' | 'promote'
    username: string
  } | null>(null)
  const [rootCodeInput, setRootCodeInput] = useState('')
  const [rootCodeSubmitting, setRootCodeSubmitting] = useState(false)

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newAdminLogin.trim()) return
    if (newAdminRole === 'root') {
      setRootCodeInput('')
      setRootCodeModal({ mode: 'add', username: newAdminLogin.trim().toLowerCase() })
      return
    }
    await handleAddAdmin(e)
  }

  const onRoleSelectChange = useCallback((username: string, currentRole: string, nextRole: string) => {
    if (nextRole === currentRole) return
    if (nextRole === 'root') {
      setRootCodeInput('')
      setRootCodeModal({ mode: 'promote', username })
      return
    }
    handleChangeUserRole(username, nextRole)
  }, [handleChangeUserRole])

  const handleConfirmRootCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rootCodeModal || !rootCodeInput.trim()) return
    setRootCodeSubmitting(true)
    try {
      if (rootCodeModal.mode === 'add') {
        await handleAddAdmin(e, rootCodeInput.trim())
      } else {
        await handleChangeUserRole(rootCodeModal.username, 'root', rootCodeInput.trim())
      }
      setRootCodeModal(null)
      setRootCodeInput('')
    } finally {
      setRootCodeSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {securityNotice && (
        <div
          role={securityNotice.type === 'error' ? 'alert' : 'status'}
          className={`p-3 rounded-xl border text-xs font-medium ${
            securityNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {securityNotice.text}
        </div>
      )}

      {isActorRoot && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Доменная авторизация (строго LDAP / Active Directory)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Локальные пароли отключены. Все пользователи проходят проверку учетных данных через контроллер домена.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
              LDAP-ONLY
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Сервер контроллера домена (IP или Hostname)
              </label>
              <input
                type="text"
                value={securityConfig.ad_server}
                onChange={(e) => setSecurityConfig({ ...securityConfig, ad_server: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Доменная зона (например academy.org)
              </label>
              <input
                type="text"
                value={securityConfig.ad_domain}
                onChange={(e) => setSecurityConfig({ ...securityConfig, ad_domain: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleSaveSecurity}
              disabled={savingSecurity}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition disabled:opacity-50"
            >
              {savingSecurity ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Сохранить параметры LDAP/AD</span>
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Пользователи, роли и доступ к вкладкам</h3>
            <p className="text-xs text-slate-500">
              Роли: <span className="font-semibold text-rose-700">root</span> (полный контроль),{' '}
              <span className="font-semibold text-indigo-700">admin</span> (управление без привилегий root),{' '}
              <span className="font-semibold text-amber-700">laborant</span> (правка расписания),{' '}
              <span className="font-semibold text-slate-700">user</span> (только просмотр).
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmitForm} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              placeholder="Доменный логин (например: ivanov.i.i)"
              value={newAdminLogin}
              onChange={(e) => setNewAdminLogin(e.target.value)}
              className="sm:col-span-4 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="ФИО (для отображения и уведомлений)"
              value={newAdminFullName}
              onChange={(e) => setNewAdminFullName(e.target.value)}
              className="sm:col-span-4 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={newAdminRole}
              onChange={(e) => setNewAdminRole(e.target.value as UserRoleType)}
              className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="user">user</option>
              <option value="laborant">laborant</option>
              <option value="admin">admin</option>
              {isActorRoot && <option value="root">root (по коду CLI)</option>}
            </select>
            <button
              type="submit"
              disabled={!newAdminLogin.trim() || pendingPermissions.has(newAdminLogin.trim().toLowerCase()) ||
                savingUsers.has(newAdminLogin.trim().toLowerCase())}
              className="sm:col-span-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Сохранить</span>
            </button>
          </div>

          <div className="space-y-2 pt-1">
            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide">
              Базовые разрешения
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs">
              {ACTION_PERMS.map(([permKey, label]) => (
                <label key={permKey} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(newAdminPerms[permKey])}
                    onChange={(e) => setNewAdminPerms({ ...newAdminPerms, [permKey]: e.target.checked })}
                    className="rounded text-blue-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>

            <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wide pt-1">
              Видимые вкладки админ-панели (custom_permissions)
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2 text-xs">
              {TAB_PERMS.map(([tabKey, label]) => (
                <label key={tabKey} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(newAdminPerms[tabKey])}
                    onChange={(e) => setNewAdminPerms({ ...newAdminPerms, [tabKey]: e.target.checked })}
                    className="rounded text-indigo-600"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </form>

        <AdminUsersTable
          isActorRoot={isActorRoot}
          adminsList={adminsList}
          loadingUsers={loadingUsers}
          refreshUsers={refreshUsers}
          pendingPermissions={pendingPermissions}
          savingUsers={savingUsers}
          onRoleSelectChange={onRoleSelectChange}
          handleToggleUserActive={handleToggleUserActive}
          handleToggleAdminPermission={handleToggleAdminPermission}
          handleToggleTavernAccess={handleToggleTavernAccess}
          handleDeleteAdmin={handleDeleteAdmin}
        />
      </div>

      {isActorRoot && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Подключение к PostgreSQL (Основная база)</h3>
            <p className="text-xs text-slate-500">
              Реквизиты подключения к базе данных расписания и горячая перезагрузка пула (только для root)
            </p>
          </div>

          {dbNotice && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium ${
                dbNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {dbNotice.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Хост сервера БД</label>
              <input
                type="text"
                value={dbConfig.host}
                onChange={(e) => setDbConfig({ ...dbConfig, host: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Порт</label>
              <input
                type="number"
                value={dbConfig.port}
                onChange={(e) => setDbConfig({ ...dbConfig, port: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Имя базы данных</label>
              <input
                type="text"
                value={dbConfig.db_name}
                onChange={(e) => setDbConfig({ ...dbConfig, db_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Пользователь</label>
              <input
                type="text"
                value={dbConfig.user}
                onChange={(e) => setDbConfig({ ...dbConfig, user: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Пароль (оставьте пустым, чтобы не менять текущий)
              </label>
              <input
                type="password"
                value={dbConfig.password}
                onChange={(e) => setDbConfig({ ...dbConfig, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleTestDb}
              disabled={testingDb}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition disabled:opacity-50"
            >
              {testingDb && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Проверить соединение</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDb}
              disabled={savingDb}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition disabled:opacity-50"
            >
              {savingDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Сохранить и перезапустить пул</span>
            </button>
          </div>
        </div>
      )}

      {rootCodeModal && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmRootCode}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Подтверждение назначения роли ROOT</h4>
                  <p className="text-xs text-slate-500">Пользователь: {rootCodeModal.username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRootCodeModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 space-y-1.5">
              <div>Для выдачи максимальных прав выполните в консоли сервера команду:</div>
              <code className="block px-2.5 py-1.5 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px]">
                python -m app.cli get-root-code
              </code>
              <div className="text-[11px] text-slate-500">
                Полученный одноразовый код действует 10 минут.
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Одноразовый код подтверждения</label>
              <input
                type="text"
                required
                autoFocus
                placeholder="ARGUS-XXXX-XXXX-XXXX"
                value={rootCodeInput}
                onChange={(e) => setRootCodeInput(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRootCodeModal(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={rootCodeSubmitting || !rootCodeInput.trim()}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition disabled:opacity-50 flex items-center gap-1.5"
              >
                {rootCodeSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Подтвердить и выдать ROOT</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default AdminSecurityTab
