import React from 'react'
import { KeyRound, Loader2, Save, Trash2, UserPlus } from 'lucide-react'
import type { AdminPermissions, AdminUserItem } from './types'

interface AdminSecurityTabProps {
  securityNotice: { text: string; type: 'success' | 'error' } | null
  securityConfig: {
    ad_server: string
    ad_domain: string
    initial_admin: string
    dev_mode: boolean
    dev_password: string
  }
  setSecurityConfig: React.Dispatch<
    React.SetStateAction<{
      ad_server: string
      ad_domain: string
      initial_admin: string
      dev_mode: boolean
      dev_password: string
    }>
  >
  savingSecurity: boolean
  handleSaveSecurity: () => Promise<void> | void
  handleAddAdmin: (e: React.FormEvent) => Promise<void> | void
  newAdminLogin: string
  setNewAdminLogin: React.Dispatch<React.SetStateAction<string>>
  newAdminFullName: string
  setNewAdminFullName: React.Dispatch<React.SetStateAction<string>>
  newAdminRole: 'owner' | 'admin' | 'editor' | 'viewer'
  setNewAdminRole: React.Dispatch<React.SetStateAction<'owner' | 'admin' | 'editor' | 'viewer'>>
  newAdminPassword: string
  setNewAdminPassword: React.Dispatch<React.SetStateAction<string>>
  newAdminPerms: AdminPermissions
  setNewAdminPerms: React.Dispatch<React.SetStateAction<AdminPermissions>>
  adminsList: AdminUserItem[]
  handleChangeUserRole: (username: string, role: string) => Promise<void> | void
  handleToggleUserActive: (username: string, isActive: boolean) => Promise<void> | void
  handleToggleAdminPermission: (
    username: string,
    currentPerms: AdminPermissions,
    key: keyof AdminPermissions
  ) => Promise<void> | void
  passwordEditUser: string | null
  setPasswordEditUser: React.Dispatch<React.SetStateAction<string | null>>
  passwordEditValue: string
  setPasswordEditValue: React.Dispatch<React.SetStateAction<string>>
  handleUpdateUserPassword: (username: string) => Promise<void> | void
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

export const AdminSecurityTab: React.FC<AdminSecurityTabProps> = ({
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
  newAdminPassword,
  setNewAdminPassword,
  newAdminPerms,
  setNewAdminPerms,
  adminsList,
  handleChangeUserRole,
  handleToggleUserActive,
  handleToggleAdminPermission,
  passwordEditUser,
  setPasswordEditUser,
  passwordEditValue,
  setPasswordEditValue,
  handleUpdateUserPassword,
  handleDeleteAdmin,
  dbNotice,
  dbConfig,
  setDbConfig,
  testingDb,
  handleTestDb,
  savingDb,
  handleSaveDb,
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {securityNotice && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            securityNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {securityNotice.text}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Доменная авторизация (Active Directory / OpenLDAP)</h3>
            <p className="text-xs text-slate-500">Интеграция с корпоративной службой каталогов и резервный мастер-доступ</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={securityConfig.dev_mode}
              onChange={(e) => setSecurityConfig({ ...securityConfig, dev_mode: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Логин главного администратора</label>
            <input
              type="text"
              value={securityConfig.initial_admin}
              onChange={(e) => setSecurityConfig({ ...securityConfig, initial_admin: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">DEV-пароль (резервный мастер-пароль)</label>
            <input
              type="password"
              value={securityConfig.dev_password || ''}
              onChange={(e) => setSecurityConfig({ ...securityConfig, dev_password: e.target.value })}
              placeholder="Введите новый пароль..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSaveSecurity}
            disabled={savingSecurity}
            className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition disabled:opacity-50"
          >
            {savingSecurity ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Сохранить параметры AD</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Управление пользователями и правами</h3>
          <p className="text-xs text-slate-500">
            Назначение доменных пользователей с гибким разграничением доступа к разделам
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              placeholder="Логин (например: ivanov.i.i)..."
              value={newAdminLogin}
              onChange={(e) => setNewAdminLogin(e.target.value)}
              className="sm:col-span-3 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              placeholder="ФИО (необязательно)"
              value={newAdminFullName}
              onChange={(e) => setNewAdminFullName(e.target.value)}
              className="sm:col-span-3 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <select
              value={newAdminRole}
              onChange={(e) => setNewAdminRole(e.target.value as 'owner' | 'admin' | 'editor' | 'viewer')}
              className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="admin">admin</option>
              <option value="editor">editor</option>
              <option value="viewer">viewer</option>
              <option value="owner">owner</option>
            </select>
            <input
              type="password"
              placeholder="Локальный пароль (опц.)"
              value={newAdminPassword}
              onChange={(e) => setNewAdminPassword(e.target.value)}
              className="sm:col-span-2 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={!newAdminLogin.trim()}
              className="sm:col-span-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Добавить</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_view_admin}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_view_admin: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span>Административный центр</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_edit_schedule}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_edit_schedule: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span>Правка расписания</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_manage_kiosk}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_manage_kiosk: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span>Табло и камера</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_manage_theming}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_manage_theming: e.target.checked })}
                className="rounded text-blue-600"
              />
              <span>Темы и цвета</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_view_kafedra}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_view_kafedra: e.target.checked })}
                className="rounded text-emerald-600"
              />
              <span className="font-semibold text-emerald-800">Личный состав</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={newAdminPerms.can_view_journal}
                onChange={(e) => setNewAdminPerms({ ...newAdminPerms, can_view_journal: e.target.checked })}
                className="rounded text-sky-600"
              />
              <span className="font-semibold text-sky-800">Электронный журнал</span>
            </label>
          </div>
        </form>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Пользователь</th>
                <th className="py-2.5 px-4">Роль и статус</th>
                <th className="py-2.5 px-4">Права доступа</th>
                <th className="py-2.5 px-4 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {adminsList.map((a) => (
                <tr key={a.username} className={`hover:bg-slate-50/80 transition ${a.is_active === false ? 'opacity-60' : ''}`}>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{a.username}</span>
                      {a.is_superadmin && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                          Owner
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {a.full_name && a.full_name !== a.username ? `${a.full_name} · ` : ''}
                      добавлен: {a.added_by || 'Система'}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <select
                        disabled={a.is_superadmin}
                        value={a.role || (a.is_superadmin ? 'owner' : 'admin')}
                        onChange={(e) => handleChangeUserRole(a.username, e.target.value)}
                        className="px-2 py-1 bg-white border border-slate-200 rounded text-[11px] font-medium disabled:opacity-60"
                      >
                        <option value="owner">owner</option>
                        <option value="admin">admin</option>
                        <option value="editor">editor</option>
                        <option value="viewer">viewer</option>
                      </select>
                      {!a.is_superadmin && (
                        <button
                          type="button"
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
                  <td className="py-2.5 px-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
                      {(
                        [
                          ['can_view_admin', 'Админка'],
                          ['can_edit_schedule', 'Расписание'],
                          ['can_manage_kiosk', 'Табло'],
                          ['can_manage_theming', 'Темы'],
                          ['can_view_kafedra', 'Личный состав'],
                          ['can_view_journal', 'Электронный журнал'],
                        ] as Array<[keyof AdminPermissions, string]>
                      ).map(([permKey, label]) => (
                        <label
                          key={permKey}
                          className={`flex items-center gap-1 select-none ${
                            a.is_superadmin ? 'opacity-60 cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={a.is_superadmin}
                            checked={Boolean(a.permissions?.[permKey])}
                            onChange={() => handleToggleAdminPermission(a.username, a.permissions, permKey)}
                            className="rounded text-blue-600 focus:ring-0"
                          />
                          <span className="text-slate-700">{label}</span>
                        </label>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {passwordEditUser === a.username ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="password"
                            placeholder="Новый пароль"
                            value={passwordEditValue}
                            onChange={(e) => setPasswordEditValue(e.target.value)}
                            className="w-28 px-2 py-1 bg-white border border-slate-200 rounded text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateUserPassword(a.username)}
                            className="px-2 py-1 bg-blue-600 text-white rounded text-[10px] font-bold hover:bg-blue-700"
                          >
                            OK
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPasswordEditUser(null)
                              setPasswordEditValue('')
                            }}
                            className="px-1.5 py-1 bg-slate-100 text-slate-600 rounded text-[10px]"
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordEditUser(a.username)
                            setPasswordEditValue('')
                          }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded transition"
                          title={a.has_password ? 'Сменить пароль' : 'Задать пароль'}
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {!a.is_superadmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAdmin(a.username)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                          title="Удалить пользователя"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Подключение к PostgreSQL (Основная база)</h3>
          <p className="text-xs text-slate-500">
            Реквизиты подключения к базе данных расписания и горячая перезагрузка пула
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
              Пароль к базе данных (оставьте пустым для сохранения текущего)
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={dbConfig.password}
              onChange={(e) => setDbConfig({ ...dbConfig, password: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleTestDb}
            disabled={testingDb}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition disabled:opacity-50"
          >
            {testingDb ? 'Проверка...' : 'Проверить соединение'}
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
    </div>
  )
}

export default AdminSecurityTab
