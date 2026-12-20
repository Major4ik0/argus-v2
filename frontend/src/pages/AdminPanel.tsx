import { TrustedDisplays } from '../components/admin/TrustedDisplays'
import { RootCodeDialog, type ApprovalAction } from '../components/admin/RootCodeDialog'
import { WebSocketProvider } from '../context/WebSocketContext'
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react'
import axios from 'axios'
import { Loader2 } from 'lucide-react'
import { InlineNotice } from '../components/InlineNotice'

import {
  fetchAdminConfig,
  updateAdminConfig,
  fetchTeacherBiometricsStatus,
  takeCameraSnapshotForTeacher,
  fetchTeacherPhotos,
  uploadTeacherPhoto,
  captureTeacherSnapshot,
  setPrimaryTeacherPhoto,
  deleteTeacherPhoto,
  fetchFacultyColors,
  updateFacultyColor,
  importExcelSchedule,
  fetchSecurityConfig,
  saveSecurityConfig,
  fetchDbTables,
  fetchTableData,
  createTableRow,
  updateTableRow,
  deleteTableRow,
  batchDeleteTableRows,
  fetchSourceDbConfig,
  updateSourceDbConfig,
  testSourceDbConnection,
  fetchSyncPreview,
  executeSync,
  fetchAdminLogs,
  fetchAuditLogs,
  fetchExcelBatches,
  rollbackExcelBatch,
  fetchScheduleVariantsCalendar,
  updateScheduleVariantDates,
} from '../api'

import type {
  UnifiedKioskConfig,
  TeacherBiometricStatus,
  TeacherPhoto,
  KioskStatsSummary,
  ExcelImportBatch,
  ScheduleVariantCalendar,
} from '../types/schedule'

import type {
  DbTableInfo,
  TableDataResponse,
  SourceDbConfig,
  SyncPreviewResponse,
  AuditLogItem,
} from '../api'

import type { AdminTabKey, LogEntry } from '../components/admin/types'

const AdminScreenTab = lazy(() => import('../components/admin/AdminScreenTab'))
const AdminCameraTab = lazy(() => import('../components/admin/AdminCameraTab'))
const AdminScheduleTab = lazy(() => import('../components/admin/AdminScheduleTab'))
const AdminTablesTab = lazy(() => import('../components/admin/AdminTablesTab'))
const AdminSyncTab = lazy(() => import('../components/admin/AdminSyncTab'))
const AdminLogsTab = lazy(() => import('../components/admin/AdminLogsTab'))
const AdminAuditTab = lazy(() => import('../components/admin/AdminAuditTab'))
const AdminMonitoringTab = lazy(() => import('../components/admin/AdminMonitoringTab'))
const AdminGameRestrictionsTab = lazy(() => import('../components/admin/AdminGameRestrictionsTab'))
const AdminSecurityTab = lazy(() => import('../components/admin/AdminSecurityTab'))

interface AdminPanelProps {
  selectedTab: AdminTabKey
  effectiveRole: string
  canEditSchedule: boolean
  canManageKiosk: boolean
  canManageTheming: boolean
}

function notifyScheduleUpdated() {
  localStorage.setItem('argus_schedule_updated', String(Date.now()))
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ selectedTab, effectiveRole, canEditSchedule, canManageKiosk, canManageTheming }) => {
  // Глобальная унифицированная конфигурация
  const [config, setConfig] = useState<UnifiedKioskConfig>({
    carousel_interval: 6,
    carousel_active: true,
    start_day_mode: 'monday',
    font_scale_display: 'normal',
    font_scale_schedule: 'normal',
    camera_source: '0',
    camera_similarity_threshold: 0.45,
    camera_mirror: true,
    ticker_text: '',
    ticker_active: false,
    night_mode_enabled: false,
    night_mode_start: '21:00',
    night_mode_end: '07:30',
  })

  const [savingConfig, setSavingConfig] = useState(false)
  const [configNotice, setConfigNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Статус киоска и экранов
  const [activeScreensCount, setActiveScreensCount] = useState<number | null>(null)

  // Вкладка 2: Камера и преподаватели
  const [streamKey, setStreamKey] = useState<number>(Date.now())
  const [hasStreamError, setHasStreamError] = useState(false)
  const [teachers, setTeachers] = useState<TeacherBiometricStatus[]>([])
  const [loadingTeachers, setLoadingTeachers] = useState(false)
  const [teacherSearch, setTeacherSearch] = useState('')
  const [teacherActionMsg, setTeacherActionMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Мультифото и галерея преподавателей
  const [expandedTeacherId, setExpandedTeacherId] = useState<number | null>(null)
  const [teacherPhotosMap, setTeacherPhotosMap] = useState<Record<number, TeacherPhoto[]>>({})
  const [loadingPhotosId, setLoadingPhotosId] = useState<number | null>(null)
  const [actionPhotoId, setActionPhotoId] = useState<number | null>(null)
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; title: string } | null>(null)
  const galleryFileInputRef = useRef<HTMLInputElement>(null)
  const [galleryUploadTeacherId, setGalleryUploadTeacherId] = useState<number | null>(null)

  // Модалка захвата кадра с камеры
  const [snapshotModalTeacher, setSnapshotModalTeacher] = useState<TeacherBiometricStatus | null>(null)
  const [snapshotPreview, setSnapshotPreview] = useState<string | null>(null)
  const [takingSnapshot, setTakingSnapshot] = useState(false)

  // Вкладка 3: Расписание, Excel и Палитра
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDryRun, setIsDryRun] = useState(false)
  const [importingExcel, setImportingExcel] = useState(false)
  const [importReport, setImportReport] = useState<any | null>(null)
  const [faculties, setFaculties] = useState<Array<{ idfaculty: number; name: string; shortname?: string; color_hex?: string }>>([])
  const [savingFacultyId, setSavingFacultyId] = useState<number | null>(null)
  const [scheduleVariants, setScheduleVariants] = useState<Array<{ sh_var_id: number; sh_var_name: string }>>([])
  const [selectedImportVariantId, setSelectedImportVariantId] = useState<number | ''>('')
  const [importBatches, setImportBatches] = useState<ExcelImportBatch[]>([])
  const [rollingBackBatchId, setRollingBackBatchId] = useState<string | null>(null)
  const [variantCalendar, setVariantCalendar] = useState<ScheduleVariantCalendar[]>([])
  const [variantDrafts, setVariantDrafts] = useState<Record<number, { week_start: string; week_end: string }>>({})
  const [savingVariantId, setSavingVariantId] = useState<number | null>(null)
  const [scheduleNotice, setScheduleNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // =========================================================================
  // СОСТОЯНИЕ ДЛЯ ВКЛАДКИ «ТАБЛИЦЫ ДАННЫХ» (CRUD)
  // =========================================================================
  const [dbTables, setDbTables] = useState<DbTableInfo[]>([])
  const [selectedTableName, setSelectedTableName] = useState<string>('groupname')
  const [tableData, setTableData] = useState<TableDataResponse | null>(null)
  const [loadingTable, setLoadingTable] = useState(false)
  const [tableError, setTableError] = useState('')
  const [tableSearch, setTableSearch] = useState('')
  const [appliedTableSearch, setAppliedTableSearch] = useState('')
  const [tablePage, setTablePage] = useState(1)
  const [tableLimit, setTableLimit] = useState(25)
  const [tableSortBy, setTableSortBy] = useState<string | undefined>(undefined)
  const [tableSortOrder, setTableSortOrder] = useState<'asc' | 'desc'>('asc')
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number | string>>(new Set())
  const tableRequest = useRef<AbortController | null>(null)

  // Модалка добавления / редактирования записи
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<Record<string, any> | null>(null)
  const [editFormData, setEditFormData] = useState<Record<string, any>>({})
  const [savingRecord, setSavingRecord] = useState(false)
  const [recordError, setRecordError] = useState<string | null>(null)

  // Модалка подтверждения удаления
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deletingId, setDeletingId] = useState<number | string | null>(null)
  const [isBatchDeleting, setIsBatchDeleting] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleteConfirmed, setDeleteConfirmed] = useState(false)

  // Журнал аудита
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([])
  const [auditTotal, setAuditTotal] = useState(0)
  const [auditPage, setAuditPage] = useState(1)
  const [auditTotalPages, setAuditTotalPages] = useState(1)
  const [auditLoading, setAuditLoading] = useState(false)
  const [auditDateFrom, setAuditDateFrom] = useState('')
  const [auditDateTo, setAuditDateTo] = useState('')
  const [auditUsername, setAuditUsername] = useState('')
  const [auditActionType, setAuditActionType] = useState('')
  const [auditLevel, setAuditLevel] = useState('')
  const [auditActionTypes, setAuditActionTypes] = useState<string[]>([])

  // =========================================================================
  // СОСТОЯНИЕ ДЛЯ ВКЛАДКИ «ИМПОРТ ИЗ ВНЕШНЕЙ БД» (SYNC)
  // =========================================================================
  const [sourceConfig, setSourceConfig] = useState<SourceDbConfig>({
    enabled: true,
    host: '10.55.12.59',
    port: 5432,
    user: 'postgres',
    db_name: 'organaizer_source',
    password: '',
  })
  const [savingSourceConfig, setSavingSourceConfig] = useState(false)
  const [sourceTestStatus, setSourceTestStatus] = useState<{
    status: 'idle' | 'testing' | 'success' | 'error'
    message?: string
  }>({ status: 'idle' })

  const [syncEntity, setSyncEntity] = useState<'teachers' | 'groups' | 'courses' | 'schedule'>('teachers')
  const [syncShVarId, setSyncShVarId] = useState<number | undefined>(undefined)
  const [syncConflictStrategy, setSyncConflictStrategy] = useState<'skip' | 'overwrite'>('skip')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [syncPreviewData, setSyncPreviewData] = useState<SyncPreviewResponse | null>(null)
  const [selectedSyncIds, setSelectedSyncIds] = useState<Set<number>>(new Set())
  const [executingSync, setExecutingSync] = useState(false)
  const [syncResultReport, setSyncResultReport] = useState<{
    success: boolean
    inserted: number
    updated: number
    skipped: number
    errors: number
    message: string
  } | null>(null)

  // Вкладка 4: Мониторинг и логи
  const [monitoringData, setMonitoringData] = useState<any | null>(null)
  const [kioskStats, setKioskStats] = useState<KioskStatsSummary | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [logFilter, setLogFilter] = useState('')
  const [autoscrollLogs, setAutoscrollLogs] = useState(true)
  const [logConnection, setLogConnection] = useState<'connecting' | 'live' | 'rest' | 'unavailable'>('connecting')
  const logTerminalRef = useRef<HTMLDivElement>(null)

  // Вкладка 5: Безопасность и аккаунты
  const [securityConfig, setSecurityConfig] = useState({
    ad_server: '127.0.0.1',
    ad_domain: 'academy.org',
  })
  const [savingSecurity, setSavingSecurity] = useState(false)
  const [approval, setApproval] = useState<ApprovalAction>()
  const [securityNotice, setSecurityNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const [dbConfig, setDbConfig] = useState({
    host: 'localhost',
    port: 5432,
    db_name: 'organaizer12',
    user: 'postgres',
    password: '',
  })
  const [testingDb, setTestingDb] = useState(false)
  const [savingDb, setSavingDb] = useState(false)
  const [dbNotice, setDbNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  const tabLifetime = useRef<AbortController | null>(null)
  const noticeTimers = useRef(new Set<number>())

  function clearNotice(callback: () => void, delay: number) {
    if (!tabLifetime.current || tabLifetime.current.signal.aborted) return
    const id = window.setTimeout(() => {
      noticeTimers.current.delete(id)
      callback()
    }, delay)
    noticeTimers.current.add(id)
  }

  useEffect(() => {
    const request = new AbortController()
    tabLifetime.current = request
    switch (selectedTab) {
      case 'screen':
        void loadVariantOptions()
        void loadAllConfig()
        axios.get('/api/v1/admin/kiosk-clients', { signal: request.signal })
          .then(({ data }) => setActiveScreensCount(data.active_clients))
          .catch(() => {})
        break
      case 'camera':
        void loadAllConfig()
        void loadTeachersList()
        break
      case 'schedule':
        void loadFacultiesList()
        void loadScheduleVariants()
        break
      case 'settings':
        void loadSecurityData(request.signal)
        break
      case 'tables':
        void loadDbTablesList()
        break
      case 'sync':
        void loadVariantOptions()
        if (effectiveRole === 'root') void loadSourceConfig()
        break
      case 'logs':
        void loadAllConfig()
        void loadMonitoringAndStats()
        break
    }
    return () => {
      request.abort()
      noticeTimers.current.forEach(id => window.clearTimeout(id))
      noticeTimers.current.clear()
    }
  }, [selectedTab, effectiveRole])

  const readSignal = () => tabLifetime.current?.signal

  // Автоскролл терминала логов
  useEffect(() => {
    if (autoscrollLogs && logTerminalRef.current) {
      logTerminalRef.current.scrollTop = logTerminalRef.current.scrollHeight
    }
  }, [logs, autoscrollLogs])

  // Загрузка данных таблицы при изменении выбранной таблицы или параметров пагинации
  useEffect(() => {
    if (selectedTab === 'tables' && selectedTableName) {
      void loadCurrentTableData()
    }
    return () => tableRequest.current?.abort()
  }, [selectedTab, selectedTableName, tablePage, tableLimit, tableSortBy, tableSortOrder, appliedTableSearch])

  const auditRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    if (selectedTab === 'audit') {
      loadAuditLogs(auditPage)
    }
    return () => auditRequest.current?.abort()
  }, [selectedTab])

  useEffect(() => {
    if (selectedTab !== 'logs') return

    const lifetime = new AbortController()
    let socket: WebSocket | undefined
    let retry: number | undefined
    let initialBufferDeadline: number | undefined

    function accessDenied() {
      setLogs([])
      setLogConnection('unavailable')
    }

    async function fallBackToRest() {
      try {
        const { logs: recent } = await fetchAdminLogs(100, lifetime.signal)
        if (lifetime.signal.aborted) return
        setLogs(recent)
        setLogConnection('rest')
      } catch (error) {
        if (lifetime.signal.aborted) return
        if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
          accessDenied()
          return
        }
        setLogConnection('unavailable')
      }
      retry = window.setTimeout(connect, 5000)
    }

    function connect() {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      try {
        socket = new WebSocket(`${protocol}//${window.location.host}/api/v1/admin/ws/logs`)
      } catch {
        void fallBackToRest()
        return
      }
      const connection = socket
      let initialized = false
      initialBufferDeadline = window.setTimeout(() => connection.close(), 5000)
      connection.onmessage = ({ data }) => {
        try {
          const entry = JSON.parse(data)
          if (entry.type === 'INIT_LOGS' && Array.isArray(entry.logs)) {
            initialized = true
            window.clearTimeout(initialBufferDeadline)
            setLogs(entry.logs)
            setLogConnection('live')
          } else if (initialized && entry.type === 'NEW_LOG' && entry.log) {
            setLogs(previous => [...previous.slice(-499), entry.log])
          }
        } catch {
          // Ignore non-JSON keepalive responses.
        }
      }
      connection.onclose = ({ code }) => {
        window.clearTimeout(initialBufferDeadline)
        if (code === 1008) {
          accessDenied()
        } else {
          setLogConnection(current => current === 'live' ? 'connecting' : current)
          void fallBackToRest()
        }
      }
    }

    setLogs([])
    setLogConnection('connecting')
    connect()
    return () => {
      lifetime.abort()
      window.clearTimeout(retry)
      window.clearTimeout(initialBufferDeadline)
      if (socket) {
        socket.onmessage = null
        socket.onclose = null
        socket.close()
      }
    }
  }, [selectedTab])

  const loadAuditLogs = async (targetPage: number = auditPage) => {
    auditRequest.current?.abort()
    const request = new AbortController()
    auditRequest.current = request
    setAuditLoading(true)
    try {
      const res = await fetchAuditLogs({
        date_from: auditDateFrom || undefined,
        date_to: auditDateTo || undefined,
        username: auditUsername || undefined,
        action_type: auditActionType || undefined,
        level: auditLevel || undefined,
        page: targetPage,
        limit: 40,
      }, request.signal)
      if (request.signal.aborted) return
      setAuditLogs(res.items || [])
      setAuditTotal(res.total || 0)
      setAuditPage(res.page || 1)
      setAuditTotalPages(res.total_pages || 1)
      setAuditActionTypes(res.action_types || [])
    } catch (err) {
      if (!request.signal.aborted) console.error('Ошибка загрузки журнала аудита:', err)
    } finally {
      if (!request.signal.aborted) setAuditLoading(false)
    }
  }

  const loadAllConfig = async () => {
    try {
      const data = await fetchAdminConfig(readSignal())
      if (data) {
        setConfig(data)
      }
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка загрузки конфигурации:', err)
    }
  }

  const loadMonitoringAndStats = async () => {
    try {
      const monRes = await axios.get('/api/v1/admin/monitoring', { signal: readSignal() })
      if (monRes.data) {
        setMonitoringData(monRes.data)
        const activeWs = monRes.data?.vision?.ws_active_clients || 0
        setActiveScreensCount(activeWs)
        setKioskStats(monRes.data.kiosk_stats ?? null)
      }
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка мониторинга:', err)
    }
  }

  const loadTeachersList = async () => {
    setLoadingTeachers(true)
    try {
      const list = await fetchTeacherBiometricsStatus(readSignal())
      setTeachers(list || [])
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка картотеки:', err)
    } finally {
      setLoadingTeachers(false)
    }
  }

  const loadFacultiesList = async () => {
    try {
      const data = await fetchFacultyColors(readSignal())
      setFaculties(data || [])
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка палитры факультетов:', err)
    }
  }

  const loadVariantOptions = async () => {
    try {
      const { data } = await axios.get<Array<{ sh_var_id: number; sh_var_name: string }>>('/api/v1/references/variants', { signal: readSignal() })
      if (Array.isArray(data)) setScheduleVariants(data)
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка загрузки вариантов:', err)
    }
  }

  const loadScheduleVariants = async () => {
    try {
      const [refRes, calRes, batchRes] = await Promise.allSettled([
        axios.get<Array<{ sh_var_id: number; sh_var_name: string }>>('/api/v1/references/variants', { signal: readSignal() }),
        fetchScheduleVariantsCalendar(readSignal()),
        canEditSchedule ? fetchExcelBatches(20, readSignal()) : Promise.resolve([]),
      ])
      if (refRes.status === 'fulfilled' && Array.isArray(refRes.value.data)) {
        setScheduleVariants(refRes.value.data || [])
      }
      if (calRes.status === 'fulfilled' && Array.isArray(calRes.value)) {
        const calList = calRes.value || []
        setVariantCalendar(calList)
        const drafts: Record<number, { week_start: string; week_end: string }> = {}
        calList.forEach((v) => {
          drafts[v.sh_var_id] = {
            week_start: v.week_start || '',
            week_end: v.week_end || '',
          }
        })
        setVariantDrafts(drafts)
      }
      if (batchRes.status === 'fulfilled') {
        setImportBatches(batchRes.value || [])
      }
    } catch (err) {
      console.error('Ошибка загрузки вариантов расписания:', err)
    }
  }

  const handleRollbackBatch = async (batchId: string) => {
    if (!window.confirm('Откатить выбранный пакет импорта Excel и восстановить прежнее расписание?')) return
    setRollingBackBatchId(batchId)
    setScheduleNotice(null)
    try {
      const res = await rollbackExcelBatch(batchId)
      setScheduleNotice({ text: res.message, type: 'success' })
      await loadScheduleVariants()
      notifyScheduleUpdated()
    } catch (err: any) {
      setScheduleNotice({
        text: err?.response?.data?.detail || 'Ошибка при откате пакета импорта',
        type: 'error',
      })
    } finally {
      setRollingBackBatchId(null)
    }
  }

  const handleSaveVariantDates = async (variantId: number) => {
    const draft = variantDrafts[variantId]
    if (!draft?.week_start || !draft?.week_end) {
      setScheduleNotice({ text: 'Укажите обе даты (начало и конец недели)', type: 'error' })
      return
    }
    setSavingVariantId(variantId)
    setScheduleNotice(null)
    try {
      await updateScheduleVariantDates(variantId, draft.week_start, draft.week_end)
      setScheduleNotice({ text: `Даты варианта #${variantId} сохранены в argus_variant_calendar`, type: 'success' })
      await loadScheduleVariants()
      notifyScheduleUpdated()
    } catch (err: any) {
      setScheduleNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения дат варианта',
        type: 'error',
      })
    } finally {
      setSavingVariantId(null)
    }
  }

  const loadSecurityData = async (signal: AbortSignal) => {
    const [secRes, dbRes] = await Promise.all([
      fetchSecurityConfig(signal).catch(() => null),
      axios.get('/api/v1/admin/database/config', { signal }).catch(() => null),
    ])
    if (signal.aborted) return
    if (secRes) {
      setSecurityConfig(current => current !== securityConfig ? current : {
        ad_server: secRes.ad_server || '127.0.0.1',
        ad_domain: secRes.ad_domain || 'academy.org',
      })
    }
    if (dbRes?.data) {
      setDbConfig(current => current !== dbConfig ? current : {
        host: dbRes.data.host || 'localhost',
        port: dbRes.data.port || 5432,
        db_name: dbRes.data.db_name || 'organaizer12',
        user: dbRes.data.user || 'postgres',
        password: '',
      })
    }
  }

  // =========================================================================
  // МЕТОДЫ ДЛЯ ТАБЛИЦ ДАННЫХ (CRUD)
  // =========================================================================
  const loadDbTablesList = async () => {
    try {
      const tables = await fetchDbTables(readSignal())
      setDbTables(tables || [])
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка загрузки списка таблиц:', err)
    }
  }

  const loadCurrentTableData = async () => {
    if (!selectedTableName) return
    tableRequest.current?.abort()
    const request = new AbortController()
    tableRequest.current = request
    setLoadingTable(true)
    setTableError('')
    setSelectedRowIds(new Set())
    try {
      const data = await fetchTableData(selectedTableName, {
        page: tablePage,
        limit: tableLimit,
        search: appliedTableSearch || undefined,
        sort_by: tableSortBy,
        sort_order: tableSortOrder,
      }, request.signal)
      if (request.signal.aborted) return
      setTableData(data)
      const lastPage = Math.max(1, data.total_pages)
      if (tablePage > lastPage) setTablePage(lastPage)
    } catch (err) {
      if (request.signal.aborted) return
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : undefined
      setTableError(typeof detail === 'string' ? detail : 'Не удалось загрузить записи')
    } finally {
      if (!request.signal.aborted) setLoadingTable(false)
    }
  }

  const changeDbTable = (tableName: string) => {
    setSelectedTableName(tableName)
    setTableData(null)
    setTableError('')
    setTablePage(1)
    setTableSearch('')
    setAppliedTableSearch('')
    setTableSortBy(undefined)
    setTableSortOrder('asc')
    setSelectedRowIds(new Set())
  }

  const applyTableSearch = (search: string) => {
    const query = search.trim()
    if (query === appliedTableSearch && tablePage === 1) {
      void loadCurrentTableData()
      return
    }
    setAppliedTableSearch(query)
    setTablePage(1)
  }

  const handleOpenCreateModal = () => {
    if (!tableData) return
    const initialForm: Record<string, any> = {}
    tableData.columns.forEach((c) => {
      if (c.type === 'boolean') {
        initialForm[c.name] = false
      } else {
        initialForm[c.name] = ''
      }
    })
    setEditingRecord(null)
    setEditFormData(initialForm)
    setRecordError(null)
    setEditModalOpen(true)
  }

  const handleOpenEditModal = (row: Record<string, any>) => {
    if (!tableData) return
    const initialForm: Record<string, any> = {}
    tableData.columns.forEach((c) => {
      const val = row[c.name]
      if (c.type === 'array' && Array.isArray(val)) {
        initialForm[c.name] = val.join(', ')
      } else if (val === null || val === undefined) {
        initialForm[c.name] = ''
      } else {
        initialForm[c.name] = val
      }
    })
    setEditingRecord(row)
    setEditFormData(initialForm)
    setRecordError(null)
    setEditModalOpen(true)
  }

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tableData) return
    setSavingRecord(true)
    setRecordError(null)

    try {
      if (editingRecord) {
        const pkCol = tableData.primary_key
        const recordId = editingRecord[pkCol]
        await updateTableRow(selectedTableName, recordId, editFormData)
      } else {
        await createTableRow(selectedTableName, editFormData)
      }
      setEditModalOpen(false)
      loadCurrentTableData()
      loadDbTablesList()
      if (selectedTableName === 'nnz_schedule' || selectedTableName === 'nnz_shedule_variants') {
        notifyScheduleUpdated()
      }
    } catch (err: any) {
      setRecordError(err?.response?.data?.detail || 'Ошибка сохранения записи')
    } finally {
      setSavingRecord(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!tableData) return
    const isProtected = ['people', 'groupname', 'courses', 'nnz_schedule', 'nnz_schedule_variants'].includes(
      selectedTableName
    )
    if (isProtected && !deleteConfirmed) {
      setDeleteError('Подтвердите удаление записи из защищенной внешней таблицы СПО')
      return
    }
    setDeleteLoading(true)
    setDeleteError(null)

    try {
      if (isBatchDeleting) {
        const ids = Array.from(selectedRowIds).map((id) => Number(id))
        await batchDeleteTableRows(selectedTableName, ids, deleteConfirmed)
        setSelectedRowIds(new Set())
      } else if (deletingId !== null) {
        await deleteTableRow(selectedTableName, deletingId, deleteConfirmed || !isProtected)
      }
      setDeleteModalOpen(false)
      setDeletingId(null)
      setDeleteConfirmed(false)
      loadCurrentTableData()
      loadDbTablesList()
      if (selectedTableName === 'nnz_schedule' || selectedTableName === 'nnz_shedule_variants') {
        notifyScheduleUpdated()
      }
    } catch (err: any) {
      setDeleteError(err?.response?.data?.detail || 'Ошибка удаления записи')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleToggleRowSelection = (id: number | string) => {
    setSelectedRowIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleSelectAllRows = () => {
    if (!tableData) return
    const pk = tableData.primary_key
    if (selectedRowIds.size === tableData.rows.length) {
      setSelectedRowIds(new Set())
    } else {
      const all = new Set(tableData.rows.map((r) => r[pk]))
      setSelectedRowIds(all)
    }
  }

  const handleSortColumn = (colName: string) => {
    if (tableSortBy === colName) {
      setTableSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setTableSortBy(colName)
      setTableSortOrder('asc')
    }
    setTablePage(1)
  }

  // =========================================================================
  // МЕТОДЫ ДЛЯ СИНХРОНИЗАЦИИ СО ВТОРИЧНОЙ БД
  // =========================================================================
  const loadSourceConfig = async () => {
    try {
      const cfg = await fetchSourceDbConfig(readSignal())
      if (cfg) {
        setSourceConfig({
          ...cfg,
          password: cfg.password || '',
        })
      }
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка загрузки настроек источника:', err)
    }
  }

  const handleTestSourceConnection = async () => {
    setSourceTestStatus({ status: 'testing' })
    try {
      const res = await testSourceDbConnection(sourceConfig)
      if (res.status === 'ok') {
        setSourceTestStatus({
          status: 'success',
          message: res.message || 'Подключение успешно установлено',
        })
      } else {
        setSourceTestStatus({
          status: 'error',
          message: res.message || 'Ошибка подключения к базе источника',
        })
      }
    } catch (err: any) {
      setSourceTestStatus({
        status: 'error',
        message: err?.response?.data?.detail || 'Не удалось подключиться к источнику',
      })
    }
  }

  const handleSaveSourceConfig = async (code: string) => {
    setSavingSourceConfig(true)
    try {
      await updateSourceDbConfig(sourceConfig, code)
      setSourceTestStatus({ status: 'success', message: 'Параметры источника сохранены' })
      return true
    } catch (err: any) {
      setSourceTestStatus({ status: 'error', message: err?.response?.data?.detail || 'Ошибка сохранения параметров источника' })
      return false
    } finally {
      setSavingSourceConfig(false)
    }
  }

  const handleRunSyncPreview = async () => {
    setPreviewLoading(true)
    setSyncPreviewData(null)
    setSelectedSyncIds(new Set())
    setSyncResultReport(null)

    try {
      const res = await fetchSyncPreview(syncEntity, syncShVarId, readSignal())
      setSyncPreviewData(res)
      // По умолчанию выбираем все новые записи (to_insert)
      const newIds = new Set(
        res.items.filter((item) => item.status === 'to_insert').map((item) => item.id)
      )
      setSelectedSyncIds(newIds)
    } catch (err: any) {
      if (!axios.isCancel(err)) alert(err?.response?.data?.detail || 'Ошибка получения предварительного анализа')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleExecuteSync = async () => {
    if (selectedSyncIds.size === 0) {
      alert('Выберите хотя бы одну запись для синхронизации')
      return
    }

    setExecutingSync(true)
    setSyncResultReport(null)
    try {
      const res = await executeSync({
        entity: syncEntity,
        selected_ids: Array.from(selectedSyncIds),
        conflict_strategy: syncConflictStrategy,
        sh_var_id: syncShVarId,
      })
      setSyncResultReport(res)
      handleRunSyncPreview()
      if (syncEntity === 'schedule') {
        notifyScheduleUpdated()
      }
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка выполнения синхронизации')
    } finally {
      setExecutingSync(false)
    }
  }

  const handleSaveConfig = async (patch?: Partial<UnifiedKioskConfig>) => {
    setSavingConfig(true)
    setConfigNotice(null)
    const payload = patch ? { ...config, ...patch } : config
    try {
      const updated = await updateAdminConfig(payload)
      setConfig(updated)
      setConfigNotice({ text: 'Настройки успешно сохранены и отправлены на экраны', type: 'success' })
      clearNotice(() => setConfigNotice(null), 4000)
    } catch (err: any) {
      setConfigNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения конфигурации',
        type: 'error',
      })
    } finally {
      setSavingConfig(false)
    }
  }

  // Переключение аккордеона галереи преподавателя
  const toggleTeacherAccordion = async (teacherId: number) => {
    if (expandedTeacherId === teacherId) {
      setExpandedTeacherId(null)
      return
    }
    setExpandedTeacherId(teacherId)
    if (!teacherPhotosMap[teacherId]) {
      await loadTeacherPhotosList(teacherId)
    }
  }

  const loadTeacherPhotosList = async (teacherId: number) => {
    setLoadingPhotosId(teacherId)
    try {
      const photos = await fetchTeacherPhotos(teacherId, readSignal())
      setTeacherPhotosMap((prev) => ({ ...prev, [teacherId]: photos }))
    } catch (err) {
      if (!axios.isCancel(err)) console.error('Ошибка загрузки фотографий преподавателя:', err)
    } finally {
      setLoadingPhotosId(null)
    }
  }

  // Загрузка нового файла в галерею преподавателя
  const handleUploadGalleryPhoto = async (teacherId: number, file: File, forceConfirm: boolean = false) => {
    setLoadingPhotosId(teacherId)
    setTeacherActionMsg(null)
    try {
      const newPhoto = await uploadTeacherPhoto(teacherId, file, forceConfirm)
      setTeacherPhotosMap((prev) => {
        const existing = prev[teacherId] || []
        const updated = newPhoto.is_primary
          ? existing.map((p) => ({ ...p, is_primary: false }))
          : existing
        return { ...prev, [teacherId]: [newPhoto, ...updated] }
      })
      setTeachers((prev) =>
        prev.map((t) =>
          t.teacher_id === teacherId
            ? {
                ...t,
                has_photo: true,
                photos_count: (t.photos_count || 0) + 1,
                photo_url: newPhoto.is_primary ? `${newPhoto.url}?v=${Date.now()}` : t.photo_url,
              }
            : t
        )
      )
      setTeacherActionMsg({ text: 'Фотография успешно добавлена в галерею', type: 'success' })
    } catch (err: any) {
      if (err?.response?.status === 409 && !forceConfirm) {
        const warnText = err?.response?.data?.detail || 'Обнаружен возможный двойник в базе биометрии.'
        if (window.confirm(`${warnText}\n\nВсё равно сохранить это фото?`)) {
          return handleUploadGalleryPhoto(teacherId, file, true)
        }
      }
      const msg = err.response?.data?.detail || 'Не удалось загрузить фотографию'
      setTeacherActionMsg({ text: msg, type: 'error' })
    } finally {
      setLoadingPhotosId(null)
      clearNotice(() => setTeacherActionMsg(null), 5000)
    }
  }

  // Захват кадра с камеры в галерею
  const handleCaptureGallerySnapshot = async (teacherId: number, forceConfirm: boolean = false) => {
    setLoadingPhotosId(teacherId)
    setTeacherActionMsg(null)
    try {
      const newPhoto = await captureTeacherSnapshot(teacherId, forceConfirm)
      setTeacherPhotosMap((prev) => {
        const existing = prev[teacherId] || []
        const updated = newPhoto.is_primary
          ? existing.map((p) => ({ ...p, is_primary: false }))
          : existing
        return { ...prev, [teacherId]: [newPhoto, ...updated] }
      })
      setTeachers((prev) =>
        prev.map((t) =>
          t.teacher_id === teacherId
            ? {
                ...t,
                has_photo: true,
                photos_count: (t.photos_count || 0) + 1,
                photo_url: newPhoto.is_primary ? `${newPhoto.url}?v=${Date.now()}` : t.photo_url,
              }
            : t
        )
      )
      setTeacherActionMsg({ text: 'Снимок с камеры успешно добавлен в галерею', type: 'success' })
    } catch (err: any) {
      if (err?.response?.status === 409 && !forceConfirm) {
        const warnText = err?.response?.data?.detail || 'Обнаружен возможный двойник в базе биометрии.'
        if (window.confirm(`${warnText}\n\nВсё равно сохранить этот снимок?`)) {
          return handleCaptureGallerySnapshot(teacherId, true)
        }
      }
      const msg = err.response?.data?.detail || 'Не удалось сделать снимок с камеры'
      setTeacherActionMsg({ text: msg, type: 'error' })
    } finally {
      setLoadingPhotosId(null)
      clearNotice(() => setTeacherActionMsg(null), 5000)
    }
  }

  // Назначение фотографии основной
  const handleSetPrimaryPhoto = async (teacherId: number, photoId: number) => {
    setActionPhotoId(photoId)
    try {
      await setPrimaryTeacherPhoto(photoId)
      let primaryUrl = ''
      setTeacherPhotosMap((prev) => {
        const list = prev[teacherId] || []
        return {
          ...prev,
          [teacherId]: list.map((p) => {
            const isPrim = p.id === photoId
            if (isPrim) primaryUrl = p.url
            return { ...p, is_primary: isPrim }
          }),
        }
      })
      if (primaryUrl) {
        setTeachers((prev) =>
          prev.map((t) =>
            t.teacher_id === teacherId
              ? { ...t, photo_url: `${primaryUrl}?v=${Date.now()}` }
              : t
          )
        )
      }
      setTeacherActionMsg({ text: 'Основная фотография успешно обновлена', type: 'success' })
    } catch (err: any) {
      setTeacherActionMsg({ text: 'Ошибка смены основного фото', type: 'error' })
    } finally {
      setActionPhotoId(null)
      clearNotice(() => setTeacherActionMsg(null), 3000)
    }
  }

  // Удаление отдельной фотографии
  const handleDeletePhoto = async (teacherId: number, photoId: number) => {
    if (!window.confirm('Удалить эту фотографию из галереи биометрии?')) {
      return
    }
    setActionPhotoId(photoId)
    try {
      await deleteTeacherPhoto(photoId)
      const updatedPhotos = await fetchTeacherPhotos(teacherId, readSignal())
      setTeacherPhotosMap((prev) => ({ ...prev, [teacherId]: updatedPhotos }))
      const primaryPhoto = updatedPhotos.find((p) => p.is_primary)
      setTeachers((prev) =>
        prev.map((t) =>
          t.teacher_id === teacherId
            ? {
                ...t,
                has_photo: updatedPhotos.length > 0,
                photos_count: updatedPhotos.length,
                photo_url: primaryPhoto ? `${primaryPhoto.url}?v=${Date.now()}` : undefined,
              }
            : t
        )
      )
      setTeacherActionMsg({ text: 'Фотография успешно удалена', type: 'success' })
    } catch (err: any) {
      setTeacherActionMsg({ text: 'Ошибка удаления фотографии', type: 'error' })
    } finally {
      setActionPhotoId(null)
      clearNotice(() => setTeacherActionMsg(null), 3000)
    }
  }

  // Моментальный снимок с камеры
  const handleCaptureSnapshotModal = async () => {
    setTakingSnapshot(true)
    try {
      const res = await axios.post('/api/v1/kiosk/camera/snapshot')
      if (res.data?.success && res.data?.image_base64) {
        setSnapshotPreview(res.data.image_base64)
      } else {
        alert(res.data?.message || 'Не удалось получить кадр с камеры')
      }
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка захвата кадра')
    } finally {
      setTakingSnapshot(false)
    }
  }

  const handleSaveSnapshotForTeacher = async () => {
    if (!snapshotModalTeacher) return
    setTakingSnapshot(true)
    try {
      const res = await takeCameraSnapshotForTeacher(snapshotModalTeacher.teacher_id)
      if (res.success) {
        setTeacherActionMsg({ text: `Снимок успешно привязан к преподавателю #${snapshotModalTeacher.teacher_id}`, type: 'success' })
        setSnapshotModalTeacher(null)
        setSnapshotPreview(null)
        loadTeachersList()
      } else {
        alert(res.message || 'Ошибка сохранения снимка')
      }
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка привязки снимка')
    } finally {
      setTakingSnapshot(false)
    }
  }

  // Импорт расписания из Excel
  const handleExcelImport = async () => {
    if (!selectedFile) return
    setImportingExcel(true)
    setImportReport(null)
    try {
      const targetVar = selectedImportVariantId ? Number(selectedImportVariantId) : undefined
      const res = await importExcelSchedule(selectedFile, targetVar, undefined, isDryRun)
      setImportReport(res)
      loadScheduleVariants()
      if (!isDryRun && res?.success) {
        notifyScheduleUpdated()
      }
    } catch (err: any) {
      setImportReport({
        success: false,
        detail: err?.response?.data?.detail || 'Критическая ошибка при импорте файла',
        errors: [],
      })
    } finally {
      setImportingExcel(false)
    }
  }

  // Сохранение цвета факультета
  const handleSaveFacultyColor = async (id: number, hex: string) => {
    setSavingFacultyId(id)
    try {
      await updateFacultyColor(id, hex)
      localStorage.setItem('argus_faculty_colors_updated', String(Date.now()))
      loadFacultiesList()
    } catch (err) {
      console.error('Ошибка сохранения цвета:', err)
    } finally {
      setSavingFacultyId(null)
    }
  }

  // Сохранение безопасности
  const handleSaveSecurity = async (code: string, password: string) => {
    setSavingSecurity(true)
    setSecurityNotice(null)
    try {
      const res = await saveSecurityConfig({ ...securityConfig, verification_password: password }, code)
      if (res.success) {
        setSecurityNotice({ text: 'Параметры безопасности сохранены', type: 'success' })
        return true
      } else {
        setSecurityNotice({ text: res.message || 'Ошибка сохранения', type: 'error' })
        return false
      }
    } catch (err: any) {
      setSecurityNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения безопасности',
        type: 'error',
      })
      return false
    } finally {
      setSavingSecurity(false)
      clearNotice(() => setSecurityNotice(null), 4000)
    }
  }

  // Тест БД
  const handleTestDb = async () => {
    setTestingDb(true)
    setDbNotice(null)
    try {
      const res = await axios.post('/api/v1/admin/database/test', dbConfig)
      if (res.data?.success) {
        setDbNotice({ text: 'Соединение с PostgreSQL успешно установлено', type: 'success' })
      } else {
        setDbNotice({ text: res.data?.detail || 'Не удалось подключиться к базе данных', type: 'error' })
      }
    } catch (err: any) {
      setDbNotice({ text: err?.response?.data?.detail || 'Ошибка теста соединения', type: 'error' })
    } finally {
      setTestingDb(false)
    }
  }

  // Сохранение БД
  const handleSaveDb = async (code: string) => {
    setSavingDb(true)
    setDbNotice(null)
    try {
      const res = await axios.post('/api/v1/admin/database/save', dbConfig, { headers: { 'X-Argus-Approval': code } })
      if (res.data?.success) {
        setDbNotice({ text: 'Конфигурация БД сохранена. Пул перезапущен.', type: 'success' })
        return true
      } else {
        setDbNotice({ text: res.data?.detail || 'Ошибка при сохранении конфигурации БД', type: 'error' })
        return false
      }
    } catch (err: any) {
      setDbNotice({ text: err?.response?.data?.detail || 'Ошибка сохранения БД', type: 'error' })
      return false
    } finally {
      setSavingDb(false)
    }
  }

  // Фильтрация преподавателей
  const filteredTeachers = useMemo(() => {
    if (!teacherSearch.trim()) return teachers
    const q = teacherSearch.toLowerCase()
    return teachers.filter(
      (t) =>
        t.full_name.toLowerCase().includes(q) ||
        (t.cathedra_name && t.cathedra_name.toLowerCase().includes(q))
    )
  }, [teachers, teacherSearch])

  // Фильтрация логов
  const filteredLogs = useMemo(() => {
    if (!logFilter.trim()) return logs
    const q = logFilter.toLowerCase()
    return logs.filter(
      (l) =>
        l.message.toLowerCase().includes(q) ||
        l.level.toLowerCase().includes(q) ||
        (l.logger && l.logger.toLowerCase().includes(q))
    )
  }, [logs, logFilter])

  return (
    <div className="space-y-4">
      {selectedTab === 'screen' && (
        <p className="admin-card text-xs">Подключённых экранов: {activeScreensCount ?? '—'}</p>
      )}

      {configNotice && <InlineNotice type={configNotice.type}>{configNotice.text}</InlineNotice>}

      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-slate-500 dark:text-slate-400 text-xs gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-sky-700 dark:text-sky-300" />
            <span>Загрузка модуля панели управления...</span>
          </div>
        }
      >
        {selectedTab === 'screen' && canManageKiosk && <TrustedDisplays />}
        {selectedTab === 'screen' && (
          <AdminScreenTab
            canManage={canManageKiosk}
            config={config}
            setConfig={setConfig}
            scheduleVariants={scheduleVariants}
            savingConfig={savingConfig}
            handleSaveConfig={handleSaveConfig}
          />
        )}

        {selectedTab === 'camera' && (
          <WebSocketProvider protectedCamera>
            <AdminCameraTab
              canManage={canManageKiosk}
              config={config}
              setConfig={setConfig}
              savingConfig={savingConfig}
              handleSaveConfig={handleSaveConfig}
              streamKey={streamKey}
              setStreamKey={setStreamKey}
              hasStreamError={hasStreamError}
              setHasStreamError={setHasStreamError}
              teachers={teachers}
              filteredTeachers={filteredTeachers}
              loadingTeachers={loadingTeachers}
              loadTeachersList={loadTeachersList}
              teacherSearch={teacherSearch}
              setTeacherSearch={setTeacherSearch}
              teacherActionMsg={teacherActionMsg}
              expandedTeacherId={expandedTeacherId}
              toggleTeacherAccordion={toggleTeacherAccordion}
              teacherPhotosMap={teacherPhotosMap}
              loadingPhotosId={loadingPhotosId}
              actionPhotoId={actionPhotoId}
              galleryFileInputRef={galleryFileInputRef}
              galleryUploadTeacherId={galleryUploadTeacherId}
              setGalleryUploadTeacherId={setGalleryUploadTeacherId}
              handleUploadGalleryPhoto={handleUploadGalleryPhoto}
              handleCaptureGallerySnapshot={handleCaptureGallerySnapshot}
              handleSetPrimaryPhoto={handleSetPrimaryPhoto}
              handleDeletePhoto={handleDeletePhoto}
              lightboxPhoto={lightboxPhoto}
              setLightboxPhoto={setLightboxPhoto}
              snapshotModalTeacher={snapshotModalTeacher}
              setSnapshotModalTeacher={setSnapshotModalTeacher}
              snapshotPreview={snapshotPreview}
              setSnapshotPreview={setSnapshotPreview}
              takingSnapshot={takingSnapshot}
              handleCaptureSnapshotModal={handleCaptureSnapshotModal}
              handleSaveSnapshotForTeacher={handleSaveSnapshotForTeacher}
            />
          </WebSocketProvider>
        )}

        {selectedTab === 'schedule' && (
          <AdminScheduleTab
            canEditSchedule={canEditSchedule}
            canManageTheming={canManageTheming}
            selectedImportVariantId={selectedImportVariantId}
            setSelectedImportVariantId={setSelectedImportVariantId}
            scheduleVariants={scheduleVariants}
            selectedFile={selectedFile}
            setSelectedFile={setSelectedFile}
            isDryRun={isDryRun}
            setIsDryRun={setIsDryRun}
            importingExcel={importingExcel}
            handleExcelImport={handleExcelImport}
            importReport={importReport}
            rollingBackBatchId={rollingBackBatchId}
            handleRollbackBatch={handleRollbackBatch}
            scheduleNotice={scheduleNotice}
            importBatches={importBatches}
            variantCalendar={variantCalendar}
            variantDrafts={variantDrafts}
            setVariantDrafts={setVariantDrafts}
            savingVariantId={savingVariantId}
            handleSaveVariantDates={handleSaveVariantDates}
            faculties={faculties}
            setFaculties={setFaculties}
            savingFacultyId={savingFacultyId}
            handleSaveFacultyColor={handleSaveFacultyColor}
          />
        )}

        {selectedTab === 'tables' && (
          <AdminTablesTab
            canWrite={canEditSchedule}
            canDelete={effectiveRole === 'root'}
            dbTables={dbTables}
            selectedTableName={selectedTableName}
            onChangeTable={changeDbTable}
            setTablePage={setTablePage}
            setTableSearch={setTableSearch}
            onResetSort={() => {
              setTableSortBy(undefined)
              setTableSortOrder('asc')
              setTablePage(1)
            }}
            loadCurrentTableData={() => {
              void loadDbTablesList()
              return loadCurrentTableData()
            }}
            loadingTable={loadingTable}
            tableSearch={tableSearch}
            appliedSearch={appliedTableSearch}
            onApplySearch={applyTableSearch}
            tableError={tableError}
            tableData={tableData?.table_name === selectedTableName ? tableData : null}
            selectedRowIds={selectedRowIds}
            setIsBatchDeleting={setIsBatchDeleting}
            setDeletingId={setDeletingId}
            setDeleteError={setDeleteError}
            setDeleteConfirmed={setDeleteConfirmed}
            setDeleteModalOpen={setDeleteModalOpen}
            handleOpenCreateModal={handleOpenCreateModal}
            handleSelectAllRows={handleSelectAllRows}
            handleSortColumn={handleSortColumn}
            tableSortBy={tableSortBy}
            tableSortOrder={tableSortOrder}
            handleToggleRowSelection={handleToggleRowSelection}
            handleOpenEditModal={handleOpenEditModal}
            tableLimit={tableLimit}
            setTableLimit={setTableLimit}
            tablePage={tablePage}
            editModalOpen={editModalOpen}
            setEditModalOpen={setEditModalOpen}
            editingRecord={editingRecord}
            recordError={recordError}
            handleSaveRecord={handleSaveRecord}
            editFormData={editFormData}
            setEditFormData={setEditFormData}
            savingRecord={savingRecord}
            deleteModalOpen={deleteModalOpen}
            isBatchDeleting={isBatchDeleting}
            deletingId={deletingId}
            deleteConfirmed={deleteConfirmed}
            deleteError={deleteError}
            deleteLoading={deleteLoading}
            handleConfirmDelete={handleConfirmDelete}
          />
        )}

        {selectedTab === 'sync' && (
          <AdminSyncTab
            canConfigure={effectiveRole === 'root'}
            sourceConfig={sourceConfig}
            setSourceConfig={setSourceConfig}
            sourceTestStatus={sourceTestStatus}
            handleTestSourceConnection={handleTestSourceConnection}
            handleSaveSourceConfig={() => setApproval('source_database')}
            savingSourceConfig={savingSourceConfig}
            syncEntity={syncEntity}
            setSyncEntity={setSyncEntity}
            setSyncPreviewData={setSyncPreviewData}
            selectedSyncIds={selectedSyncIds}
            setSelectedSyncIds={setSelectedSyncIds}
            syncConflictStrategy={syncConflictStrategy}
            setSyncConflictStrategy={setSyncConflictStrategy}
            syncShVarId={syncShVarId}
            setSyncShVarId={setSyncShVarId}
            handleRunSyncPreview={handleRunSyncPreview}
            previewLoading={previewLoading}
            syncPreviewData={syncPreviewData}
            syncResultReport={syncResultReport}
            handleExecuteSync={handleExecuteSync}
            executingSync={executingSync}
          />
        )}

        {selectedTab === 'logs' && (
          <AdminLogsTab
            monitoringData={monitoringData}
            activeScreensCount={activeScreensCount ?? 0}
            config={config}
            kioskStats={kioskStats}
            logConnection={logConnection}
            logFilter={logFilter}
            setLogFilter={setLogFilter}
            autoscrollLogs={autoscrollLogs}
            setAutoscrollLogs={setAutoscrollLogs}
            setLogs={setLogs}
            logTerminalRef={logTerminalRef}
            filteredLogs={filteredLogs}
          />
        )}

        {selectedTab === 'audit' && (
          <AdminAuditTab
            auditLogs={auditLogs}
            auditTotal={auditTotal}
            auditPage={auditPage}
            auditTotalPages={auditTotalPages}
            auditLoading={auditLoading}
            auditDateFrom={auditDateFrom}
            setAuditDateFrom={setAuditDateFrom}
            auditDateTo={auditDateTo}
            setAuditDateTo={setAuditDateTo}
            auditUsername={auditUsername}
            setAuditUsername={setAuditUsername}
            auditActionType={auditActionType}
            setAuditActionType={setAuditActionType}
            auditLevel={auditLevel}
            setAuditLevel={setAuditLevel}
            auditActionTypes={auditActionTypes}
            loadAuditLogs={loadAuditLogs}
          />
        )}

        {selectedTab === 'monitoring' && <AdminMonitoringTab />}

        {selectedTab === 'gameRestrictions' && <AdminGameRestrictionsTab />}

        {selectedTab === 'settings' && (
          <AdminSecurityTab
            currentUserRole={effectiveRole}
            securityNotice={securityNotice}
            securityConfig={securityConfig}
            setSecurityConfig={setSecurityConfig}
            savingSecurity={savingSecurity}
            handleSaveSecurity={() => setApproval('ldap')}
            dbNotice={dbNotice}
            dbConfig={dbConfig}
            setDbConfig={setDbConfig}
            testingDb={testingDb}
            handleTestDb={handleTestDb}
            savingDb={savingDb}
            handleSaveDb={() => setApproval('database')}
          />
        )}
        {approval && effectiveRole === 'root' && <RootCodeDialog action={approval} summary={approval === 'ldap'
          ? securityConfig.ad_server + ' · ' + securityConfig.ad_domain
          : approval === 'database' ? dbConfig.host + ':' + dbConfig.port + ' / ' + dbConfig.db_name
            : sourceConfig.host + ':' + sourceConfig.port + ' / ' + sourceConfig.db_name} onClose={() => setApproval(undefined)}
          onConfirm={(code, password) => approval === 'ldap' ? handleSaveSecurity(code, password)
            : approval === 'database' ? handleSaveDb(code) : handleSaveSourceConfig(code)} />}
      </Suspense>
    </div>
  )
}

export default AdminPanel
