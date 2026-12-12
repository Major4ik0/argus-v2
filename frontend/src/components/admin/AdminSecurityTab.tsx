import { InlineNotice } from '../InlineNotice'
import { formatArgusTimestamp } from '../../utils/argusTime'
import React, { memo, useCallback, useMemo, useState } from 'react'
import { Loader2, Lock, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { AdminUserForm, type AddAdminUser } from './AdminUserForm'
import { RootCodeDialog } from './RootCodeDialog'
import { ACTION_PERMS, TAB_PERMS } from './userPermissionLabels'
import type { AdminPermissions, AdminUserItem } from './types'

interface AdminSecurityTabProps {
  section: 'users' | 'settings'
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
  handleAddAdmin: AddAdminUser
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
  root: { label: 'root', cls: 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800' },
  admin: { label: 'admin', cls: 'bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800' },
  laborant: { label: 'laborant', cls: 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
  user: { label: 'user', cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
}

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

  const newestFirst = useMemo(() => adminsList.map(user => ({
    user,
    created: Date.parse(user.created_at),
    username: user.username.toLowerCase(),
    fullName: user.full_name?.toLowerCase() ?? '',
  })).sort((a, b) => (b.created - a.created) || (b.user.id ?? 0) - (a.user.id ?? 0)), [adminsList])
  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase()
    return newestFirst.filter(({ user, username, fullName }) =>
      (source === 'all' || (user.added_by === 'LDAP') === (source === 'ldap')) &&
      (!query || username.includes(query) || fullName.includes(query))
    )
  }, [newestFirst, search, source])
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE))
  const currentPage = Math.min(page, totalPages)
  const start = (currentPage - 1) * USERS_PER_PAGE
  const visibleUsers = filteredUsers.slice(start, start + USERS_PER_PAGE).map(({ user }) => user)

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
          className="w-full sm:max-w-xs px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <select
          aria-label="Способ добавления"
          value={source}
          onChange={(event) => {
            setSource(event.target.value)
            setPage(1)
          }}
          className="max-w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
        >
          <option value="all">Все пользователи</option>
          <option value="ldap">Добавлены при первом входе</option>
          <option value="other">Добавлены вручную или системой</option>
        </select>
        <button
          type="button"
          onClick={refreshUsers}
          disabled={loadingUsers || pendingPermissions.size > 0 || savingUsers.size > 0}
          className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs disabled:opacity-40"
        >
          {loadingUsers ? 'Обновление…' : 'Обновить список'}
        </button>
      </div>
      <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="py-2.5 px-4">Пользователь</th>
              <th className="py-2.5 px-4">Роль и статус</th>
              <th className="py-2.5 px-4">Права и вкладки админ-панели</th>
              <th className="py-2.5 px-4 text-right">Действие</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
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
                <tr key={a.username} className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition ${a.is_active === false ? 'opacity-60' : ''}`}>
                  <td data-label="Пользователь" className="py-2.5 px-4 align-top">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{a.username}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] border font-bold uppercase ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {a.added_by === 'LDAP' && (
                        <span className="rounded border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 dark:text-sky-300">
                          Первый вход
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {a.full_name && a.full_name !== a.username ? `${a.full_name} · ` : ''}
                      {a.added_by === 'LDAP' ? 'LDAP / AD' : `Добавил: ${a.added_by}`}
                      {a.created_at && ` · ${formatArgusTimestamp(a.created_at)}`}
                    </div>
                  </td>
                  <td data-label="Роль и статус" className="py-2.5 px-4 align-top">
                    <div className="flex items-center gap-2">
                      <select
                        disabled={!canEditTarget || rowBusy}
                        value={userRole}
                        onChange={(e) => onRoleSelectChange(a.username, userRole, e.target.value)}
                        className="px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[11px] font-medium disabled:opacity-60"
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
                              ? 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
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
                      <p role="status" className="text-[11px] text-slate-500 dark:text-slate-400">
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
                              className="rounded text-sky-700 dark:text-sky-300 focus:ring-0"
                            />
                            <span className="text-slate-700 dark:text-slate-200">{label}</span>
                          </label>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] pt-1 border-t border-slate-100 dark:border-slate-800">
                        {isActorRoot && typeof a.tavern_access === 'boolean' && (
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={a.tavern_access}
                              disabled={rowBusy}
                              onChange={(event) => handleToggleTavernAccess(a.username, event.target.checked)}
                              className="rounded text-sky-700 dark:text-sky-300 focus:ring-0"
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
                              className="rounded text-sky-700 dark:text-sky-300 focus:ring-0"
                            />
                            <span className="text-slate-600 dark:text-slate-300">{label}</span>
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
                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 rounded transition"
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
        <p className="text-xs text-slate-500 dark:text-slate-400">Пользователи не найдены.</p>
      )}
      {totalPages > 1 && (
        <nav className="flex flex-wrap items-center justify-end gap-2 text-xs" aria-label="Страницы списка пользователей">
          <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40">
            Назад
          </button>
          <span className="text-slate-600 dark:text-slate-300">Страница {currentPage} из {totalPages}</span>
          <button type="button" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}
            className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-40">
            Далее
          </button>
        </nav>
      )}
    </div>
  )
})

export const AdminSecurityTab = memo(function AdminSecurityTab({
  section,
  currentUserRole,
  securityNotice,
  securityConfig,
  setSecurityConfig,
  savingSecurity,
  handleSaveSecurity,
  handleAddAdmin,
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
}: AdminSecurityTabProps) {
  const isActorRoot = currentUserRole === 'root'

  const [promoteUsername, setPromoteUsername] = useState<string | null>(null)

  const onRoleSelectChange = useCallback((username: string, currentRole: string, nextRole: string) => {
    if (nextRole === currentRole) return
    if (nextRole === 'root') {
      setPromoteUsername(username)
      return
    }
    void Promise.resolve(handleChangeUserRole(username, nextRole)).catch(() => {
      // Ошибка уже показана обработчиком смены роли.
    })
  }, [handleChangeUserRole])

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {securityNotice && <InlineNotice type={securityNotice.type}>{securityNotice.text}</InlineNotice>}

      {section === 'settings' && isActorRoot && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-700 dark:text-sky-300" />
                <span>Доменная авторизация (строго LDAP / Active Directory)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Локальные пароли отключены. Все пользователи проходят проверку учетных данных через контроллер домена.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
              LDAP-ONLY
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Сервер контроллера домена (IP или Hostname)
              </label>
              <input
                type="text"
                value={securityConfig.ad_server}
                onChange={(e) => setSecurityConfig({ ...securityConfig, ad_server: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Доменная зона (например academy.org)
              </label>
              <input
                type="text"
                value={securityConfig.ad_domain}
                onChange={(e) => setSecurityConfig({ ...securityConfig, ad_domain: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleSaveSecurity}
              disabled={savingSecurity}
              className="flex items-center gap-2 px-5 py-2 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
            >
              {savingSecurity ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Сохранить параметры LDAP/AD</span>
            </button>
          </div>
        </div>
      )}

      {section === 'users' && (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Пользователи, роли и доступ к вкладкам</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Роли: <span className="font-semibold text-rose-700 dark:text-rose-300">root</span> (полный контроль),{' '}
              <span className="font-semibold text-sky-700 dark:text-sky-300">admin</span> (управление без привилегий root),{' '}
              <span className="font-semibold text-amber-700 dark:text-amber-300">laborant</span> (правка расписания),{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">user</span> (только просмотр).
            </p>
          </div>
        </div>

        <AdminUserForm
          isActorRoot={isActorRoot}
          handleAddAdmin={handleAddAdmin}
          pendingPermissions={pendingPermissions}
          savingUsers={savingUsers}
        />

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

      )}

      {section === 'settings' && isActorRoot && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Подключение к PostgreSQL (Основная база)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Реквизиты подключения к базе данных расписания и горячая перезагрузка пула (только для root)
            </p>
          </div>

          {dbNotice && <InlineNotice type={dbNotice.type}>{dbNotice.text}</InlineNotice>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Хост сервера БД</label>
              <input
                type="text"
                value={dbConfig.host}
                onChange={(e) => setDbConfig({ ...dbConfig, host: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Порт</label>
              <input
                type="number"
                value={dbConfig.port}
                onChange={(e) => setDbConfig({ ...dbConfig, port: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Имя базы данных</label>
              <input
                type="text"
                value={dbConfig.db_name}
                onChange={(e) => setDbConfig({ ...dbConfig, db_name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Пользователь</label>
              <input
                type="text"
                value={dbConfig.user}
                onChange={(e) => setDbConfig({ ...dbConfig, user: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Пароль (оставьте пустым, чтобы не менять текущий)
              </label>
              <input
                type="password"
                value={dbConfig.password}
                onChange={(e) => setDbConfig({ ...dbConfig, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleTestDb}
              disabled={testingDb}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition disabled:opacity-50"
            >
              {testingDb && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Проверить соединение</span>
            </button>

            <button
              type="button"
              onClick={handleSaveDb}
              disabled={savingDb}
              className="flex items-center gap-2 px-5 py-2 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
            >
              {savingDb ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Сохранить и перезапустить пул</span>
            </button>
          </div>
        </div>
      )}

      {promoteUsername && (
        <RootCodeDialog username={promoteUsername} onClose={() => setPromoteUsername(null)}
          onConfirm={async code => {
            try {
              await handleChangeUserRole(promoteUsername, 'root', code)
              return true
            } catch {
              return false
            }
          }}
        />
      )}
    </div>
  )
})

export default AdminSecurityTab
