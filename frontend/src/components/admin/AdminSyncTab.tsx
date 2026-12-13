import React from 'react'
import { AlertCircle, Check, CheckCircle2, GitPullRequest, Loader2, Save } from 'lucide-react'
import type { SourceDbConfig, SyncPreviewResponse } from '../../api'

interface AdminSyncTabProps {
  canConfigure: boolean
  sourceConfig: SourceDbConfig
  setSourceConfig: React.Dispatch<React.SetStateAction<SourceDbConfig>>
  sourceTestStatus: { status: 'idle' | 'testing' | 'success' | 'error'; message?: string }
  handleTestSourceConnection: () => Promise<void> | void
  handleSaveSourceConfig: () => Promise<void> | void
  savingSourceConfig: boolean
  syncEntity: 'teachers' | 'groups' | 'courses' | 'schedule'
  setSyncEntity: React.Dispatch<React.SetStateAction<'teachers' | 'groups' | 'courses' | 'schedule'>>
  setSyncPreviewData: React.Dispatch<React.SetStateAction<SyncPreviewResponse | null>>
  selectedSyncIds: Set<number>
  setSelectedSyncIds: React.Dispatch<React.SetStateAction<Set<number>>>
  syncConflictStrategy: 'skip' | 'overwrite'
  setSyncConflictStrategy: React.Dispatch<React.SetStateAction<'skip' | 'overwrite'>>
  syncShVarId: number | undefined
  setSyncShVarId: React.Dispatch<React.SetStateAction<number | undefined>>
  handleRunSyncPreview: () => Promise<void> | void
  previewLoading: boolean
  syncPreviewData: SyncPreviewResponse | null
  syncResultReport: {
    success: boolean
    inserted: number
    updated: number
    skipped: number
    errors: number
    message: string
  } | null
  handleExecuteSync: () => Promise<void> | void
  executingSync: boolean
}

export const AdminSyncTab: React.FC<AdminSyncTabProps> = ({
  canConfigure,
  sourceConfig,
  setSourceConfig,
  sourceTestStatus,
  handleTestSourceConnection,
  handleSaveSourceConfig,
  savingSourceConfig,
  syncEntity,
  setSyncEntity,
  setSyncPreviewData,
  selectedSyncIds,
  setSelectedSyncIds,
  syncConflictStrategy,
  setSyncConflictStrategy,
  syncShVarId,
  setSyncShVarId,
  handleRunSyncPreview,
  previewLoading,
  syncPreviewData,
  syncResultReport,
  handleExecuteSync,
  executingSync,
}) => {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {canConfigure && <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Подключение к внешней (источниковой) базе данных</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Реквизиты общеакадемической или резервной базы данных для выборочного переноса расписания и справочников
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={sourceConfig.enabled}
              onChange={(e) => setSourceConfig({ ...sourceConfig, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Хост сервера источника</label>
            <input
              type="text"
              value={sourceConfig.host}
              onChange={(e) => setSourceConfig({ ...sourceConfig, host: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Порт</label>
            <input
              type="number"
              value={sourceConfig.port}
              onChange={(e) => setSourceConfig({ ...sourceConfig, port: Number(e.target.value) })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Имя базы данных источника</label>
            <input
              type="text"
              value={sourceConfig.db_name}
              onChange={(e) => setSourceConfig({ ...sourceConfig, db_name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Пользователь источника</label>
            <input
              type="text"
              value={sourceConfig.user}
              onChange={(e) => setSourceConfig({ ...sourceConfig, user: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Пароль источника (оставьте пустым для сохранения текущего)
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={sourceConfig.password || ''}
              onChange={(e) => setSourceConfig({ ...sourceConfig, password: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {sourceTestStatus.status !== 'idle' && (
          <div
            className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              sourceTestStatus.status === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : sourceTestStatus.status === 'error'
                ? 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                : 'bg-sky-50 dark:bg-sky-950 border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-300'
            }`}
          >
            {sourceTestStatus.status === 'testing' ? (
              <Loader2 className="w-4 h-4 animate-spin text-sky-700 dark:text-sky-300" />
            ) : sourceTestStatus.status === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 shrink-0" />
            )}
            <span>{sourceTestStatus.message || 'Проверка соединения с источником...'}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button
            type="button"
            onClick={handleTestSourceConnection}
            disabled={sourceTestStatus.status === 'testing'}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition"
          >
            Проверить соединение
          </button>

          <button
            type="button"
            onClick={handleSaveSourceConfig}
            disabled={savingSourceConfig}
            className="flex items-center gap-2 px-5 py-2 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
          >
            {savingSourceConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Сохранить настройки источника</span>
          </button>
        </div>
      </div>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Параметры селективного импорта</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Выберите категорию данных для сравнительного анализа с локальной базой organaizer12
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {[
            { id: 'teachers', label: 'Преподаватели' },
            { id: 'groups', label: 'Учебные группы' },
            { id: 'courses', label: 'Дисциплины' },
            { id: 'schedule', label: 'Расписание пар' },
          ].map((eItem) => (
            <button
              key={eItem.id}
              type="button"
              disabled={previewLoading || executingSync}
              onClick={() => {
                setSyncEntity(eItem.id as any)
                setSyncPreviewData(null)
                setSelectedSyncIds(new Set())
              }}
              className={`py-2.5 px-3 rounded-lg border text-xs font-bold transition text-center ${
                syncEntity === eItem.id
                  ? 'border-sky-600 bg-sky-50/50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              {eItem.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Стратегия при несовпадении реквизитов:
            </label>
            <select
              value={syncConflictStrategy}
              onChange={(e) => setSyncConflictStrategy(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              <option value="skip">Пропускать существующие (безопасно)</option>
              <option value="overwrite">Обновлять реквизиты (без затрагивания биометрии)</option>
            </select>
          </div>

          {syncEntity === 'schedule' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Номер недели варианта расписания (sh_var_id):
              </label>
              <input
                type="number"
                placeholder="Все недели"
                value={syncShVarId ?? ''}
                disabled={previewLoading || executingSync}
                onChange={(e) => {
                  setSyncShVarId(e.target.value ? Number(e.target.value) : undefined)
                  setSyncPreviewData(null)
                  setSelectedSyncIds(new Set())
                }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleRunSyncPreview}
            disabled={previewLoading || executingSync}
            className="flex items-center gap-2 px-6 py-2.5 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
          >
            {previewLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitPullRequest className="w-4 h-4" />}
            <span>Сравнить данные (Diff Preview)</span>
          </button>
        </div>
      </div>

      {syncPreviewData && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Расхождения между внешней и локальной БД</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Выделите чекбоксами строки, которые требуется перенести в основную базу
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const newIds = new Set(syncPreviewData.items.filter((i) => i.status === 'to_insert').map((i) => i.id))
                  setSelectedSyncIds(newIds)
                }}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition"
              >
                Выбрать только новые
              </button>

              <button
                type="button"
                onClick={() => {
                  if (selectedSyncIds.size === syncPreviewData.items.length) {
                    setSelectedSyncIds(new Set())
                  } else {
                    setSelectedSyncIds(new Set(syncPreviewData.items.map((i) => i.id)))
                  }
                }}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition"
              >
                {selectedSyncIds.size === syncPreviewData.items.length ? 'Снять все' : 'Выбрать все'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950">
              <div className="text-[10px] text-emerald-600 dark:text-emerald-300 font-bold uppercase">Новые записи</div>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-300">{syncPreviewData.summary.to_insert}</div>
            </div>
            <div className="p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950">
              <div className="text-[10px] text-amber-600 dark:text-amber-300 font-bold uppercase">Есть отличия</div>
              <div className="text-lg font-black text-amber-700 dark:text-amber-300">{syncPreviewData.summary.conflict}</div>
            </div>
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-bold uppercase">Уже в базе</div>
              <div className="text-lg font-black text-slate-700 dark:text-slate-200">{syncPreviewData.summary.identical}</div>
            </div>
            <div className="p-3 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950">
              <div className="text-[10px] text-sky-700 dark:text-sky-300 font-bold uppercase">Всего найдено</div>
              <div className="text-lg font-black text-sky-700 dark:text-sky-300">{syncPreviewData.summary.total}</div>
            </div>
          </div>

          <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Выбрать все записи для импорта"
                      checked={syncPreviewData.items.length > 0 && selectedSyncIds.size === syncPreviewData.items.length}
                      onChange={() => {
                        if (selectedSyncIds.size === syncPreviewData.items.length) {
                          setSelectedSyncIds(new Set())
                        } else {
                          setSelectedSyncIds(new Set(syncPreviewData.items.map((i) => i.id)))
                        }
                      }}
                      className="rounded text-sky-700 dark:text-sky-300 focus:ring-sky-500"
                    />
                  </th>
                  <th className="py-2.5 px-3">Сущность / Наименование</th>
                  <th className="py-2.5 px-3">Статус расхождения</th>
                  <th className="py-2.5 px-3">Детали сравнения</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {syncPreviewData.items.map((item) => {
                  const isSelected = selectedSyncIds.has(item.id)
                  return (
                    <tr key={item.id} className={`transition ${isSelected ? 'bg-sky-50/50 dark:bg-sky-950/50' : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/80'}`}>
                      <td data-label="Выбор" className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            setSelectedSyncIds((prev) => {
                              const next = new Set(prev)
                              if (next.has(item.id)) next.delete(item.id)
                              else next.add(item.id)
                              return next
                            })
                          }}
                          className="rounded text-sky-700 dark:text-sky-300 focus:ring-sky-500"
                        />
                      </td>
                      <td data-label="Сущность / Наименование" className="py-2 px-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">{item.label}</div>
                        <div className="text-[10px] text-slate-400 font-mono">ID #{item.id}</div>
                      </td>
                      <td data-label="Статус расхождения" className="py-2 px-3">
                        {item.status === 'to_insert' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Новая запись
                          </span>
                        ) : item.status === 'conflict' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Есть отличия
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            Уже в базе
                          </span>
                        )}
                      </td>
                      <td data-label="Детали сравнения" className="py-2 px-3 text-slate-600 dark:text-slate-300 text-[11px]">
                        {item.differences.length > 0 ? (
                          <div className="space-y-0.5">
                            {item.differences.map((d, dIdx) => (
                              <div key={dIdx} className="text-amber-700 dark:text-amber-300">
                                {d}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">Полное совпадение</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {syncResultReport && (
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 text-xs space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
                <span>{syncResultReport.message}</span>
              </div>
              <div className="flex gap-4 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                <span>Добавлено: {syncResultReport.inserted}</span>
                <span>Обновлено: {syncResultReport.updated}</span>
                <span>Пропущено: {syncResultReport.skipped}</span>
                <span>Ошибок: {syncResultReport.errors}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Выбрано для импорта: {selectedSyncIds.size} из {syncPreviewData.items.length}
            </span>

            <button
              type="button"
              onClick={handleExecuteSync}
              disabled={executingSync || selectedSyncIds.size === 0}
              className="flex items-center gap-2 px-6 py-2.5 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
            >
              {executingSync ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>Выполнить синхронизацию ({selectedSyncIds.size})</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminSyncTab
