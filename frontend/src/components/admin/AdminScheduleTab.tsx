import { formatArgusTimestamp } from '../../utils/argusTime'
import React from 'react'
import { AlertTriangle, FileSpreadsheet, Loader2, RotateCcw, Upload } from 'lucide-react'
import type { ExcelImportBatch, ScheduleVariantCalendar } from '../../types/schedule'

interface AdminScheduleTabProps {
  canEditSchedule: boolean
  canManageTheming: boolean
  selectedImportVariantId: number | ''
  setSelectedImportVariantId: React.Dispatch<React.SetStateAction<number | ''>>
  scheduleVariants: Array<{ sh_var_id: number; sh_var_name: string }>
  selectedFile: File | null
  setSelectedFile: React.Dispatch<React.SetStateAction<File | null>>
  isDryRun: boolean
  setIsDryRun: React.Dispatch<React.SetStateAction<boolean>>
  importingExcel: boolean
  handleExcelImport: () => Promise<void> | void
  importReport: any | null
  rollingBackBatchId: string | null
  handleRollbackBatch: (batchId: string) => Promise<void> | void
  scheduleNotice: { text: string; type: 'success' | 'error' } | null
  importBatches: ExcelImportBatch[]
  variantCalendar: ScheduleVariantCalendar[]
  variantDrafts: Record<number, { week_start: string; week_end: string }>
  setVariantDrafts: React.Dispatch<React.SetStateAction<Record<number, { week_start: string; week_end: string }>>>
  savingVariantId: number | null
  handleSaveVariantDates: (variantId: number) => Promise<void> | void
  faculties: Array<{ idfaculty: number; name: string; shortname?: string; color_hex?: string }>
  setFaculties: React.Dispatch<
    React.SetStateAction<Array<{ idfaculty: number; name: string; shortname?: string; color_hex?: string }>>
  >
  savingFacultyId: number | null
  handleSaveFacultyColor: (id: number, hex: string) => Promise<void> | void
}

export const AdminScheduleTab: React.FC<AdminScheduleTabProps> = ({
  canEditSchedule,
  canManageTheming,
  selectedImportVariantId,
  setSelectedImportVariantId,
  scheduleVariants,
  selectedFile,
  setSelectedFile,
  isDryRun,
  setIsDryRun,
  importingExcel,
  handleExcelImport,
  importReport,
  rollingBackBatchId,
  handleRollbackBatch,
  scheduleNotice,
  importBatches,
  variantCalendar,
  variantDrafts,
  setVariantDrafts,
  savingVariantId,
  handleSaveVariantDates,
  faculties,
  setFaculties,
  savingFacultyId,
  handleSaveFacultyColor,
}) => {
  const lastApplied = importBatches.find((b) => b.status === 'applied')

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {canEditSchedule && <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Импорт расписания из Excel (.xlsx / .xls)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Автоматический парсинг матричной сетки расписания кафедры и синхронизация с базой данных
          </p>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
            Целевой вариант расписания / учебная неделя:
          </label>
          <select
            value={selectedImportVariantId}
            onChange={(e) => setSelectedImportVariantId(e.target.value ? Number(e.target.value) : '')}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-2.5 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-sky-500 font-medium"
          >
            <option value="">Автоматически (по датам внутри файла Excel)</option>
            {scheduleVariants.map((v) => (
              <option key={v.sh_var_id} value={v.sh_var_id}>
                #{v.sh_var_id} {v.sh_var_name}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Если в Excel-файле указаны только дни недели без календарных дат, выберите нужную неделю вручную.
          </p>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const f = e.dataTransfer.files?.[0]
            if (f && f.name.match(/\.(xlsx|xls)$/i)) {
              setSelectedFile(f)
            }
          }}
          className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition ${
            selectedFile ? 'border-sky-500 bg-sky-50/30 dark:bg-sky-950/30' : 'border-slate-300 dark:border-slate-600 hover:border-sky-400 bg-slate-50/50 dark:bg-slate-800/50'
          }`}
          onClick={() => {
            const input = document.createElement('input')
            input.type = 'file'
            input.accept = '.xlsx,.xls'
            input.onchange = (e: any) => {
              const f = e.target.files?.[0]
              if (f) setSelectedFile(f)
            }
            input.click()
          }}
        >
          <FileSpreadsheet className={`w-10 h-10 ${selectedFile ? 'text-sky-700 dark:text-sky-300' : 'text-slate-400'}`} />
          {selectedFile ? (
            <div className="text-center">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{selectedFile.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{(selectedFile.size / 1024).toFixed(1)} КБ</div>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">Перетащите сюда Excel-файл расписания</div>
              <div className="text-[11px] text-slate-400">или нажмите для выбора (.xlsx, .xls)</div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={isDryRun}
              onChange={(e) => setIsDryRun(e.target.checked)}
              className="rounded text-sky-700 dark:text-sky-300 focus:ring-sky-500"
            />
            <span>Режим предпросмотра (Dry run: проверка без записи в БД)</span>
          </label>

          <button
            type="button"
            onClick={handleExcelImport}
            disabled={!selectedFile || importingExcel}
            className="flex items-center gap-2 px-5 py-2 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
          >
            {importingExcel ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            <span>Загрузить расписание</span>
          </button>
        </div>

        {importReport && (
          <div className="mt-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 space-y-3">
            <div className="flex items-center justify-between font-bold text-xs">
              <span className="text-slate-900 dark:text-slate-100">Результат обработки файла:</span>
              <span className={importReport.success ? 'text-emerald-600 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}>
                {importReport.success ? 'Успешно завершено' : 'Ошибка парсинга'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Добавлено</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-300">{importReport.imported_count || 0}</div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Обновлено</div>
                <div className="text-sm font-bold text-sky-700 dark:text-sky-300">{importReport.updated_count || 0}</div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Пропущено</div>
                <div className="text-sm font-bold text-slate-600 dark:text-slate-300">{importReport.skipped_count || 0}</div>
              </div>
              <div className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Ошибок</div>
                <div className="text-sm font-bold text-rose-600 dark:text-rose-300">{importReport.failed_count || 0}</div>
              </div>
            </div>

            {importReport.conflicts && importReport.conflicts.length > 0 && (
              <div className="max-h-36 overflow-y-auto text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-amber-900 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                  <span>Обнаружены конфликты расписания ({importReport.conflicts.length}):</span>
                </div>
                {importReport.conflicts.map((c: any, idx: number) => (
                  <div key={idx}>
                    • {c.date ? `${c.date}: ` : ''}
                    {c.message}
                  </div>
                ))}
              </div>
            )}

            {importReport.errors && importReport.errors.length > 0 && (
              <div className="max-h-40 overflow-y-auto text-[11px] text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950 p-2 rounded-lg border border-rose-200 dark:border-rose-800 space-y-1">
                {importReport.errors.map((e: any, idx: number) => (
                  <div key={idx}>
                    Строка {e.row_index ?? e.row ?? '-'}: {e.reason || e.message || JSON.stringify(e)}
                  </div>
                ))}
              </div>
            )}

            {importReport.import_batch_id && (
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  disabled={rollingBackBatchId === importReport.import_batch_id}
                  onClick={() => handleRollbackBatch(importReport.import_batch_id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded-lg text-xs font-bold transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Откатить этот импорт</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {scheduleNotice && (
        <div
          className={`p-3 rounded-xl border text-xs font-medium ${
            scheduleNotice.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          {scheduleNotice.text}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">История импортов Excel и откат</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Транзакционное восстановление состояния расписания до любого пакета импорта (argus_import_batches)
            </p>
          </div>
          {lastApplied && (
            <button
              type="button"
              disabled={rollingBackBatchId === lastApplied.import_batch_id}
              onClick={() => handleRollbackBatch(lastApplied.import_batch_id)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Откатить последний импорт</span>
            </button>
          )}
        </div>

        <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2 px-3">Дата</th>
                <th className="py-2 px-3">Файл</th>
                <th className="py-2 px-3">Автор</th>
                <th className="py-2 px-3">Изменения</th>
                <th className="py-2 px-3">Статус</th>
                <th className="py-2 px-3 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {importBatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    История импортов пуста
                  </td>
                </tr>
              ) : (
                importBatches.map((b) => (
                  <tr key={b.import_batch_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70">
                    <td data-label="Дата" className="py-2 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{formatArgusTimestamp(b.created_at)}</td>
                    <td data-label="Файл" className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">
                      <div>{b.filename}</div>
                      {b.target_variant_name && <div className="text-[10px] text-slate-500 dark:text-slate-400">{b.target_variant_name}</div>}
                    </td>
                    <td data-label="Автор" className="py-2 px-3 text-slate-600 dark:text-slate-300">{b.actor_username}</td>
                    <td data-label="Изменения" className="py-2 px-3 text-[11px]">
                      +{b.imported_count} / ~{b.updated_count}
                    </td>
                    <td data-label="Статус" className="py-2 px-3 whitespace-nowrap">
                      {b.status === 'applied' ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                          Применён
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
                          Откачен ({b.rolled_back_by || '—'})
                        </span>
                      )}
                    </td>
                    <td data-label="Действие" className="py-2 px-3 text-right">
                      {b.status === 'applied' && (
                        <button
                          type="button"
                          disabled={rollingBackBatchId === b.import_batch_id}
                          onClick={() => handleRollbackBatch(b.import_batch_id)}
                          className="px-2.5 py-1 bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 rounded text-[11px] font-bold transition"
                        >
                          Откатить
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      </>}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Календарь вариантов расписания (недели)</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Явная привязка дат к вариантам в public.argus_variant_calendar (переименование варианта не сбивает даты)
          </p>
        </div>

        <div className="admin-records max-h-80 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700 sticky top-0">
              <tr>
                <th className="py-2 px-3">ID / Вариант</th>
                <th className="py-2 px-3">Пар</th>
                <th className="py-2 px-3">Начало недели</th>
                <th className="py-2 px-3">Конец недели</th>
                <th className="py-2 px-3 text-right">Сохранить</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {variantCalendar.slice(0, 30).map((v) => {
                const draft = variantDrafts[v.sh_var_id] || {
                  week_start: v.week_start || '',
                  week_end: v.week_end || '',
                }
                return (
                  <tr key={v.sh_var_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/70">
                    <td data-label="ID / Вариант" className="py-2 px-3">
                      <span className="font-mono text-slate-400 mr-1.5">#{v.sh_var_id}</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">{v.sh_var_name}</span>
                    </td>
                    <td data-label="Пар" className="py-2 px-3 font-mono text-slate-600 dark:text-slate-300">{v.lessons_count}</td>
                    <td data-label="Начало недели" className="py-2 px-3">
                      <input
                        type="date"
                        disabled={!canEditSchedule}
                        value={draft.week_start}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [v.sh_var_id]: { ...draft, week_start: e.target.value },
                          }))
                        }
                        className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono"
                      />
                    </td>
                    <td data-label="Конец недели" className="py-2 px-3">
                      <input
                        type="date"
                        disabled={!canEditSchedule}
                        value={draft.week_end}
                        onChange={(e) =>
                          setVariantDrafts((prev) => ({
                            ...prev,
                            [v.sh_var_id]: { ...draft, week_end: e.target.value },
                          }))
                        }
                        className="px-2 py-1 border border-slate-200 dark:border-slate-700 rounded text-xs font-mono"
                      />
                    </td>
                    <td data-label="Действие" className="py-2 px-3 text-right">
                      <button
                        type="button"
                        disabled={!canEditSchedule || savingVariantId === v.sh_var_id}
                        onClick={() => handleSaveVariantDates(v.sh_var_id)}
                        className="px-2.5 py-1 bg-sky-700 hover:bg-sky-700 text-white rounded text-[11px] font-bold transition disabled:opacity-50"
                      >
                        Сохранить
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Цветовая палитра факультетов</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Цветовая маркировка факультетов для карточек занятий и легенды внизу экрана
          </p>
        </div>

        <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-4">Цвет</th>
                <th className="py-2.5 px-4">Факультет</th>
                <th className="py-2.5 px-4">Код HEX</th>
                <th className="py-2.5 px-4 text-right">Действие</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {faculties.map((f) => (
                <tr key={f.idfaculty} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition">
                  <td data-label="Цвет" className="py-2 px-4">
                    <input
                      type="color"
                      disabled={!canManageTheming}
                      value={f.color_hex || '#94a3b8'}
                      onChange={(e) => {
                        const val = e.target.value
                        setFaculties((prev) =>
                          prev.map((item) => (item.idfaculty === f.idfaculty ? { ...item, color_hex: val } : item))
                        )
                      }}
                      className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 cursor-pointer"
                    />
                  </td>
                  <td data-label="Факультет" className="py-2 px-4">
                    <div className="font-bold text-slate-900 dark:text-slate-100">{f.name}</div>
                    {f.shortname && <div className="text-[11px] text-slate-400">{f.shortname}</div>}
                  </td>
                  <td data-label="Код HEX" className="py-2 px-4">
                    <input
                      type="text"
                      disabled={!canManageTheming}
                      value={f.color_hex || ''}
                      onChange={(e) => {
                        const val = e.target.value
                        setFaculties((prev) =>
                          prev.map((item) => (item.idfaculty === f.idfaculty ? { ...item, color_hex: val } : item))
                        )
                      }}
                      className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono text-xs uppercase"
                    />
                  </td>
                  <td data-label="Действие" className="py-2 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSaveFacultyColor(f.idfaculty, f.color_hex || '#94a3b8')}
                      disabled={!canManageTheming || savingFacultyId === f.idfaculty}
                      className="px-3 py-1 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-semibold text-xs transition shadow-sm active:scale-95"
                    >
                      {savingFacultyId === f.idfaculty ? 'Сохранение...' : 'Сохранить'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminScheduleTab
