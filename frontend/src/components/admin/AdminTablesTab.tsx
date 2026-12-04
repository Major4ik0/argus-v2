import React, { useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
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
  onChangeTable: (tableName: string) => void
  setTablePage: React.Dispatch<React.SetStateAction<number>>
  setTableSearch: React.Dispatch<React.SetStateAction<string>>
  onResetSort: () => void
  loadCurrentTableData: () => Promise<void> | void
  loadingTable: boolean
  tableSearch: string
  appliedSearch: string
  onApplySearch: (search: string) => void
  tableError: string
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

const summaryFields = new Set(['name', 'title', 'alias', 'full_name', 'short_name', 'lastname', 'firstname'])
const noBatchDelete = new Set(['people', 'groupname', 'courses', 'nnz_schedule_variants', 'eventtools', 'cathedra_personnel'])
const formatCount = new Intl.NumberFormat('ru-RU')

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export const AdminTablesTab: React.FC<AdminTablesTabProps> = ({
  dbTables,
  selectedTableName,
  onChangeTable,
  setTablePage,
  setTableSearch,
  onResetSort,
  loadCurrentTableData,
  loadingTable,
  tableSearch,
  appliedSearch,
  onApplySearch,
  tableError,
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
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const selectedTable = dbTables.find((table) => table.table_name === selectedTableName)
  const columns = tableData?.columns || []
  const fields = columns.filter((column) => !column.is_pk && column.raw_type !== 'bytea')
  const previewColumns = [
    ...fields.filter((column) => summaryFields.has(column.name)),
    ...fields.filter((column) => !summaryFields.has(column.name)),
  ].slice(0, 3)
  const totalPages = Math.max(1, tableData?.total_pages || 1)
  const rows = tableData?.rows || []
  const canEdit = Boolean(tableData && !tableError && !loadingTable)
  const canBatchDelete = !noBatchDelete.has(selectedTableName)
  const selectClass = 'w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500'
  const buttonClass = 'inline-flex min-w-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50'

  const requestDeletion = (id: number | string | null) => {
    setIsBatchDeleting(id === null)
    setDeletingId(id)
    setDeleteError(null)
    setDeleteConfirmed(false)
    setDeleteModalOpen(true)
  }

  return (
    <div className="min-w-0 space-y-4 [overflow-wrap:anywhere]">
      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5" aria-labelledby="data-tables-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="data-tables-heading" className="text-xl font-bold text-slate-900">Таблицы данных</h2>
          <button type="button" onClick={loadCurrentTableData} disabled={loadingTable} className={buttonClass}>
            <RefreshCw className={`h-4 w-4 shrink-0 ${loadingTable ? 'animate-spin' : ''}`} />
            Обновить
          </button>
        </div>

        <div className="grid gap-3 xl:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-1">
            <label htmlFor="db-table" className="text-xs font-semibold text-slate-600">Таблица</label>
            <select
              id="db-table"
              value={selectedTableName}
              onChange={(event) => {
                setExpandedRow(null)
                onChangeTable(event.target.value)
              }}
              className={selectClass}
            >
              {!selectedTable && <option value={selectedTableName}>{selectedTableName}</option>}
              {dbTables.map((table) => (
                <option key={table.table_name} value={table.table_name}>
                  {table.display_name} ({formatCount.format(table.count)})
                </option>
              ))}
            </select>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onApplySearch(tableSearch)
            }}
            className="min-w-0 space-y-1"
          >
            <label htmlFor="db-table-search" className="block text-xs font-semibold text-slate-600">Поиск по записям</label>
            <div className="flex flex-wrap gap-2">
              <input
                id="db-table-search"
                type="search"
                value={tableSearch}
                onChange={(event) => setTableSearch(event.target.value)}
                placeholder="Название или ID"
                className={`${selectClass} flex-1 basis-36`}
              />
              <button type="submit" className={buttonClass}>
                <Search className="h-4 w-4 shrink-0" />
                Найти
              </button>
              {(tableSearch || appliedSearch) && (
                <button type="button" className={buttonClass} onClick={() => {
                  setTableSearch('')
                  onApplySearch('')
                }}>
                  Сбросить
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex min-w-0 flex-wrap items-end gap-2">
            <div className="flex min-w-0 max-w-full flex-col gap-1">
              <label htmlFor="db-table-sort" className="text-xs font-semibold text-slate-600">Сортировка</label>
              <select
                id="db-table-sort"
                className={selectClass}
                value={tableSortBy ?? ''}
                disabled={!columns.length}
                onChange={(event) => event.target.value ? handleSortColumn(event.target.value) : onResetSort()}
              >
                <option value="">По умолчанию</option>
                {columns.map((column) => <option key={column.name} value={column.name}>{column.name}</option>)}
              </select>
            </div>
            <button
              type="button"
              disabled={!tableSortBy}
              onClick={() => tableSortBy && handleSortColumn(tableSortBy)}
              className={buttonClass}
              aria-label={tableSortOrder === 'asc' ? 'Сортировать по убыванию' : 'Сортировать по возрастанию'}
            >
              {tableSortOrder === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
              {tableSortOrder === 'asc' ? 'По возрастанию' : 'По убыванию'}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit && canBatchDelete && selectedRowIds.size > 0 && (
              <button
                type="button"
                onClick={() => requestDeletion(null)}
                className={`${buttonClass} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`}
              >
                <Trash2 className="h-4 w-4 shrink-0" />
                Удалить выбранные ({selectedRowIds.size})
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenCreateModal}
              disabled={!canEdit}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4 shrink-0" />
              Добавить запись
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm" aria-label="Записи таблицы" aria-busy={loadingTable}>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-slate-200 bg-slate-50 p-3 sm:px-5">
          <div>
            <h3 className="font-bold text-slate-900">{tableData?.display_name || selectedTable?.display_name || selectedTableName}</h3>
            <p className="text-xs text-slate-500">
              <code>public.{selectedTableName}</code>
              {canEdit && ` · Всего ${formatCount.format(tableData?.total || 0)}`}
            </p>
          </div>
          {canEdit && canBatchDelete && rows.length > 0 && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={selectedRowIds.size === rows.length}
                onChange={handleSelectAllRows}
                className="h-4 w-4 rounded text-blue-600"
              />
              Выбрать все на странице
            </label>
          )}
        </div>

        {loadingTable ? (
          <p role="status" className="flex items-center gap-2 p-5 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin text-blue-600" /> Загрузка записей…
          </p>
        ) : tableError ? (
          <div role="alert" className="flex flex-wrap items-center gap-3 p-5 text-sm text-rose-700">
            <p>{tableError}</p>
            <button type="button" className={buttonClass} onClick={loadCurrentTableData}>Повторить</button>
          </div>
        ) : rows.length === 0 ? (
          <p role="status" className="p-5 text-sm text-slate-600">
            {appliedSearch ? 'По запросу ничего не найдено.' : 'Записей пока нет.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((row) => {
              const pk = tableData!.primary_key
              const id = row[pk]
              const key = `${selectedTableName}:${id}`
              const isSelected = selectedRowIds.has(id)
              const isExpanded = expandedRow === key

              return (
                <li key={key} className={`min-w-0 space-y-3 p-3 sm:px-5 ${isSelected ? 'bg-blue-50/60' : ''}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {canBatchDelete && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleRowSelection(id)}
                          aria-label={`Выбрать запись ${id}`}
                          className="h-4 w-4 shrink-0 rounded text-blue-600"
                        />
                      )}
                      <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-bold text-blue-800">{pk}: {displayValue(id)}</span>
                    </div>
                    <div className="flex max-w-full flex-wrap gap-1.5">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedRow(isExpanded ? null : key)}
                        className={buttonClass}
                      >
                        <ChevronDown className={`h-4 w-4 shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                        {isExpanded ? 'Скрыть поля' : 'Все поля'}
                      </button>
                      <button type="button" onClick={() => handleOpenEditModal(row)} className={buttonClass}>
                        <Pencil className="h-4 w-4 shrink-0" /> Изменить
                      </button>
                      <button
                        type="button"
                        aria-label={`Удалить запись ${id}`}
                        title="Удалить запись"
                        onClick={() => requestDeletion(id)}
                        className={`${buttonClass} text-rose-700`}
                      >
                        <Trash2 className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  </div>
                  {!isExpanded && (
                    <dl className="grid min-w-0 gap-x-4 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
                      {previewColumns.map((column) => (
                        <div key={column.name} className="min-w-0">
                          <dt className="text-xs text-slate-500">{column.name}</dt>
                          <dd className="line-clamp-2 text-sm font-medium text-slate-800">{displayValue(row[column.name])}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {isExpanded && (
                    <dl className="divide-y divide-slate-200 rounded-xl bg-slate-50 px-3">
                      {columns.map((column) => (
                        <div key={column.name} className="grid min-w-0 gap-1 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                          <dt className="text-xs font-semibold text-slate-600">{column.name}</dt>
                          <dd className="min-w-0 select-text whitespace-pre-wrap text-xs text-slate-800">{displayValue(row[column.name])}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 sm:px-5">
          <label className="flex items-center gap-2">
            Строк на странице
            <select
              value={tableLimit}
              onChange={(event) => {
                setTableLimit(Number(event.target.value))
                setTablePage(1)
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Предыдущая страница"
              onClick={() => setTablePage((page) => Math.max(1, page - 1))}
              disabled={loadingTable || tablePage <= 1}
              className={buttonClass}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span>Страница {tablePage} из {totalPages}</span>
            <button
              type="button"
              aria-label="Следующая страница"
              onClick={() => setTablePage((page) => Math.min(totalPages, page + 1))}
              disabled={loadingTable || tablePage >= totalPages}
              className={buttonClass}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="db-edit-title" className="bg-white rounded-2xl max-w-xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div>
                <h3 id="db-edit-title" className="font-bold text-slate-900 text-sm">
                  {editingRecord ? 'Редактирование записи' : 'Новая запись'}: {tableData?.display_name}
                </h3>
                <p className="text-xs text-slate-500">Таблица public.{selectedTableName}</p>
              </div>
              <button type="button" aria-label="Закрыть редактирование" onClick={() => setEditModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {recordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2 shrink-0">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{recordError}</span>
              </div>
            )}

            <form onSubmit={handleSaveRecord} className="flex-1 min-w-0 overflow-y-auto space-y-3 pr-1">
              {tableData?.columns.map((col) => {
                const isPk = col.is_pk
                const isEdit = Boolean(editingRecord)

                return (
                  <div key={col.name} className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                      <label htmlFor={`db-field-${col.name}`} className="font-semibold text-slate-700 flex items-center gap-1.5">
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
                          id={`db-field-${col.name}`}
                          type="checkbox"
                          checked={Boolean(editFormData[col.name])}
                          onChange={(e) => setEditFormData({ ...editFormData, [col.name]: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                      </label>
                    ) : (
                      <input
                        id={`db-field-${col.name}`}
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

              <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-100 shrink-0">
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
          <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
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

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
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
