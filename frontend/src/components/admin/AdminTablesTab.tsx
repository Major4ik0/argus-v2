import React from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import type { DbTableInfo, TableDataResponse } from '../../api'

interface AdminTablesTabProps {
  dbTables: DbTableInfo[]
  selectedTableName: string
  setSelectedTableName: React.Dispatch<React.SetStateAction<string>>
  setTablePage: React.Dispatch<React.SetStateAction<number>>
  setTableSearch: React.Dispatch<React.SetStateAction<string>>
  setTableSortBy: React.Dispatch<React.SetStateAction<string | undefined>>
  loadCurrentTableData: () => Promise<void> | void
  loadingTable: boolean
  tableSearch: string
  tableData: TableDataResponse | null
  selectedRowIds: Set<number | string>
  setIsBatchDeleting: React.Dispatch<React.SetStateAction<boolean>>
  setDeletingId: React.Dispatch<React.SetStateAction<number | string | null>>
  setDeleteError: React.Dispatch<React.SetStateAction<string | null>>
  setDeleteConfirmed: React.Dispatch<React.SetStateAction<boolean>>
  setDeleteModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  handleOpenCreateModal: () => void
  handleSelectAllRows: () => void
  handleSortColumn: (colName: string) => void
  tableSortBy: string | undefined
  tableSortOrder: 'asc' | 'desc'
  handleToggleRowSelection: (id: number | string) => void
  handleOpenEditModal: (row: Record<string, any>) => void
  tableLimit: number
  setTableLimit: React.Dispatch<React.SetStateAction<number>>
  tablePage: number
  editModalOpen: boolean
  setEditModalOpen: React.Dispatch<React.SetStateAction<boolean>>
  editingRecord: Record<string, any> | null
  recordError: string | null
  handleSaveRecord: (e: React.FormEvent) => Promise<void> | void
  editFormData: Record<string, any>
  setEditFormData: React.Dispatch<React.SetStateAction<Record<string, any>>>
  savingRecord: boolean
  deleteModalOpen: boolean
  isBatchDeleting: boolean
  deletingId: number | string | null
  deleteConfirmed: boolean
  deleteError: string | null
  deleteLoading: boolean
  handleConfirmDelete: () => Promise<void> | void
}

export const AdminTablesTab: React.FC<AdminTablesTabProps> = ({
  dbTables,
  selectedTableName,
  setSelectedTableName,
  setTablePage,
  setTableSearch,
  setTableSortBy,
  loadCurrentTableData,
  loadingTable,
  tableSearch,
  tableData,
  selectedRowIds,
  setIsBatchDeleting,
  setDeletingId,
  setDeleteError,
  setDeleteConfirmed,
  setDeleteModalOpen,
  handleOpenCreateModal,
  handleSelectAllRows,
  handleSortColumn,
  tableSortBy,
  tableSortOrder,
  handleToggleRowSelection,
  handleOpenEditModal,
  tableLimit,
  setTableLimit,
  tablePage,
  editModalOpen,
  setEditModalOpen,
  editingRecord,
  recordError,
  handleSaveRecord,
  editFormData,
  setEditFormData,
  savingRecord,
  deleteModalOpen,
  isBatchDeleting,
  deletingId,
  deleteConfirmed,
  deleteError,
  deleteLoading,
  handleConfirmDelete,
}) => {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-2 shrink-0">Таблица:</span>
          {dbTables.map((tbl) => (
            <button
              key={tbl.table_name}
              onClick={() => {
                setSelectedTableName(tbl.table_name)
                setTablePage(1)
                setTableSearch('')
                setTableSortBy(undefined)
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition shrink-0 border ${
                selectedTableName === tbl.table_name
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span>{tbl.display_name}</span>
              <span
                className={`ml-1.5 text-[10px] px-1.5 py-0.2 rounded-full ${
                  selectedTableName === tbl.table_name ? 'bg-blue-700 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {tbl.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadCurrentTableData}
            disabled={loadingTable}
            className="p-2 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 text-slate-600 transition"
            title="Обновить таблицу"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingTable ? 'animate-spin text-blue-600' : ''}`} />
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder={`Поиск в ${tableData?.display_name || 'таблице'}...`}
            value={tableSearch}
            onChange={(e) => {
              setTableSearch(e.target.value)
              setTablePage(1)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') loadCurrentTableData()
            }}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 justify-end">
          {selectedRowIds.size > 0 &&
            !['people', 'groupname', 'courses', 'nnz_schedule_variants', 'eventtools', 'cathedra_personnel'].includes(
              selectedTableName
            ) && (
              <button
                type="button"
                onClick={() => {
                  setIsBatchDeleting(true)
                  setDeletingId(null)
                  setDeleteError(null)
                  setDeleteConfirmed(false)
                  setDeleteModalOpen(true)
                }}
                className="flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs rounded-lg transition active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Удалить выбранные ({selectedRowIds.size})</span>
              </button>
            )}

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-lg shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Добавить запись</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-h-[580px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 sticky top-0 z-10">
              <tr>
                <th className="py-2.5 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={Boolean(tableData?.rows.length && selectedRowIds.size === tableData.rows.length)}
                    onChange={handleSelectAllRows}
                    className="rounded text-blue-600 focus:ring-blue-500"
                  />
                </th>
                {tableData?.columns.map((c) => (
                  <th
                    key={c.name}
                    onClick={() => handleSortColumn(c.name)}
                    className="py-2.5 px-3 cursor-pointer hover:bg-slate-100/80 transition select-none"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{c.name}</span>
                      {c.is_pk && (
                        <span className="px-1 py-0.2 rounded text-[9px] bg-blue-50 text-blue-700 border border-blue-200 font-extrabold">
                          PK
                        </span>
                      )}
                      {tableSortBy === c.name ? (
                        tableSortOrder === 'asc' ? (
                          <ArrowUp className="w-3 h-3 text-blue-600" />
                        ) : (
                          <ArrowDown className="w-3 h-3 text-blue-600" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-slate-300 opacity-0 group-hover:opacity-100" />
                      )}
                    </div>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingTable ? (
                <tr>
                  <td colSpan={(tableData?.columns.length || 1) + 2} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                      <span className="text-xs">Загрузка данных таблицы...</span>
                    </div>
                  </td>
                </tr>
              ) : !tableData?.rows.length ? (
                <tr>
                  <td
                    colSpan={(tableData?.columns.length || 1) + 2}
                    className="py-10 text-center text-slate-400 text-xs italic"
                  >
                    Записи не найдены
                  </td>
                </tr>
              ) : (
                tableData.rows.map((row, idx) => {
                  const pk = tableData.primary_key
                  const rowPkVal = row[pk]
                  const isSelected = selectedRowIds.has(rowPkVal)

                  return (
                    <tr
                      key={rowPkVal ?? idx}
                      className={`transition ${isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'}`}
                    >
                      <td className="py-2 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRowSelection(rowPkVal)}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      {tableData.columns.map((c) => {
                        const val = row[c.name]
                        let displayVal = ''
                        if (val === null || val === undefined) {
                          displayVal = '—'
                        } else if (typeof val === 'boolean') {
                          displayVal = val ? 'true' : 'false'
                        } else if (Array.isArray(val)) {
                          displayVal = val.length ? `[${val.join(', ')}]` : '[]'
                        } else {
                          displayVal = String(val)
                        }

                        return (
                          <td
                            key={c.name}
                            className={`py-2 px-3 font-mono text-xs ${
                              c.is_pk ? 'font-bold text-blue-900' : val === null ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            <div className="max-w-xs truncate" title={displayVal}>
                              {displayVal}
                            </div>
                          </td>
                        )
                      })}
                      <td className="py-2 px-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(row)}
                            className="p-1 text-slate-400 hover:text-blue-600 rounded transition"
                            title="Редактировать запись"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsBatchDeleting(false)
                              setDeletingId(rowPkVal)
                              setDeleteError(null)
                              setDeleteConfirmed(false)
                              setDeleteModalOpen(true)
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition"
                            title="Удалить запись"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="h-12 px-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Показано {tableData?.rows.length || 0} из {tableData?.total || 0} записей
            </span>
            <div className="flex items-center gap-1.5 ml-2">
              <span>Строк:</span>
              <select
                value={tableLimit}
                onChange={(e) => {
                  setTableLimit(Number(e.target.value))
                  setTablePage(1)
                }}
                className="px-2 py-0.5 bg-white border border-slate-200 rounded text-xs font-semibold focus:outline-none"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setTablePage((p) => Math.max(1, p - 1))}
              disabled={tablePage <= 1}
              className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold text-slate-700 px-2">
              Страница {tablePage} из {tableData?.total_pages || 1}
            </span>
            <button
              onClick={() => setTablePage((p) => Math.min(tableData?.total_pages || 1, p + 1))}
              disabled={Boolean(tableData && tablePage >= tableData.total_pages)}
              className="p-1 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  {editingRecord ? 'Редактирование записи' : 'Новая запись'}: {tableData?.display_name}
                </h3>
                <p className="text-xs text-slate-500">Таблица public.{selectedTableName}</p>
              </div>
              <button onClick={() => setEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {recordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 shrink-0">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{recordError}</span>
              </div>
            )}

            <form onSubmit={handleSaveRecord} className="flex-1 overflow-y-auto space-y-3 pr-1">
              {tableData?.columns.map((col) => {
                const isPk = col.is_pk
                const isEdit = Boolean(editingRecord)

                return (
                  <div key={col.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <span>{col.name}</span>
                        {isPk && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                            PK
                          </span>
                        )}
                      </label>
                      <span className="text-[10px] text-slate-400">
                        {col.raw_type} {col.nullable ? '(опционально)' : '(обязательно)'}
                      </span>
                    </div>

                    {col.type === 'boolean' ? (
                      <label className="relative inline-flex items-center cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={Boolean(editFormData[col.name])}
                          onChange={(e) => setEditFormData({ ...editFormData, [col.name]: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    ) : (
                      <input
                        type={col.type === 'integer' || col.type === 'float' ? 'number' : 'text'}
                        step={col.type === 'float' ? '0.01' : undefined}
                        disabled={isPk && isEdit}
                        placeholder={
                          isPk && !isEdit
                            ? 'Оставьте пустым для автоинкремента'
                            : col.type === 'array'
                            ? '1, 2, 3'
                            : ''
                        }
                        value={editFormData[col.name] ?? ''}
                        onChange={(e) => setEditFormData({ ...editFormData, [col.name]: e.target.value })}
                        className={`w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none ${
                          isPk && isEdit ? 'opacity-60 bg-slate-100 cursor-not-allowed' : ''
                        }`}
                      />
                    )}
                  </div>
                )
              })}

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={savingRecord}
                  className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                >
                  {savingRecord ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Сохранить запись</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600 font-bold text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>Подтверждение удаления</span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {isBatchDeleting
                ? `Вы действительно хотите удалить выбранные записи (${selectedRowIds.size} шт.) из таблицы '${tableData?.display_name}'? Действие необратимо.`
                : `Вы действительно хотите удалить запись #${deletingId} из таблицы '${tableData?.display_name}'? Действие необратимо.`}
            </p>

            {['people', 'groupname', 'courses', 'nnz_schedule', 'nnz_schedule_variants'].includes(selectedTableName) && (
              <label className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteConfirmed}
                  onChange={(e) => setDeleteConfirmed(e.target.checked)}
                  className="mt-0.5 rounded text-rose-600"
                />
                <span>
                  Подтверждаю удаление из внешней таблицы СПО «Образование-МО» ({selectedTableName}). Будет выполнена проверка ссылочной целостности.
                </span>
              </label>
            )}

            {deleteError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl">{deleteError}</div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={
                  deleteLoading ||
                  (['people', 'groupname', 'courses', 'nnz_schedule', 'nnz_schedule_variants'].includes(
                    selectedTableName
                  ) &&
                    !deleteConfirmed)
                }
                className="flex items-center gap-1.5 px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-500/20 transition disabled:opacity-50"
              >
                {deleteLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Удалить</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminTablesTab
