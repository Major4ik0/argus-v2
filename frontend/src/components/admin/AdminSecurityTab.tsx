import { InlineNotice } from '../InlineNotice'
import React, { memo } from 'react'
import { Loader2, Save, ShieldCheck } from 'lucide-react'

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

export const AdminSecurityTab = memo(function AdminSecurityTab({
  currentUserRole,
  securityNotice,
  securityConfig,
  setSecurityConfig,
  savingSecurity,
  handleSaveSecurity,
  dbNotice,
  dbConfig,
  setDbConfig,
  testingDb,
  handleTestDb,
  savingDb,
  handleSaveDb,
}: AdminSecurityTabProps) {
  const isActorRoot = currentUserRole === 'root'

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {securityNotice && <InlineNotice type={securityNotice.type}>{securityNotice.text}</InlineNotice>}

      {isActorRoot && (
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

      {isActorRoot && (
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
    </div>
  )
})

export default AdminSecurityTab
