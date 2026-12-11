import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react'
import axios from 'axios'
import '../components/admin/adminLayout.css'
import {
  Monitor,
  Camera,
  Calendar,
  Terminal,
  Shield,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Activity,
  ArrowLeft,
  Loader2,
  Table as TableIcon,
  GitPullRequest,
  ClipboardList,
  X,
} from 'lucide-react'

import {
  fetchAdminConfig,
  updateAdminConfig,
  reloadKioskScreens,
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

import { ROLE_PRESETS } from '../components/admin/userRolePresets'
import type { AddAdminUser } from '../components/admin/AdminUserForm'
import type { AdminPermissions, AdminTabKey, AdminUserItem, LogEntry, UserRoleType } from '../components/admin/types'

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
  onClose?: () => void
  isModal?: boolean
  currentUser?: string
  currentUserRole?: string
  userPermissions?: AdminPermissions | null
  initialTab?: AdminTabKey
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onClose,
  isModal = false,
  currentUser: _currentUser = '',
  currentUserRole = 'user',
  userPermissions = null,
  initialTab,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabKey>(initialTab || 'screen')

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
  const [activeScreensCount, setActiveScreensCount] = useState<number>(0)
  const [reloadingScreens, setReloadingScreens] = useState(false)
  const [reloadNotice, setReloadNotice] = useState<string | null>(null)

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
  const [isLogWsConnected, setIsLogWsConnected] = useState(false)
  const logTerminalRef = useRef<HTMLDivElement>(null)
  const logWsRef = useRef<WebSocket | null>(null)

  // Вкладка 5: Безопасность и аккаунты
  const [securityConfig, setSecurityConfig] = useState({
    ad_server: '127.0.0.1',
    ad_domain: 'academy.org',
  })
  const [savingSecurity, setSavingSecurity] = useState(false)
  const [securityNotice, setSecurityNotice] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const [adminsList, setAdminsList] = useState<AdminUserItem[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const userListVersion = useRef(0)
  const usersRequest = useRef<AbortController | null>(null)
  const [pendingPermissions, setPendingPermissions] = useState(new Map<string, AdminPermissions>())
  const [savingUsers, setSavingUsers] = useState<ReadonlySet<string>>(new Set())
  const userMutations = useRef(new Set<string>())
  const permissionQueues = useRef(new Map<string, {
    confirmed: AdminPermissions
    edits: { key: keyof AdminPermissions; enabled: boolean }[]
  }>())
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

  const [access, setAccess] = useState<{
    username: string
    role: string
    permissions: AdminPermissions | null
  } | null>(null)
  const currentAccess = access?.username === _currentUser ? access : null
  const effectiveRole = (currentAccess?.role ?? currentUserRole ?? 'user').toLowerCase()
  const effectivePermissions = currentAccess ? currentAccess.permissions : userPermissions
  const isRootUser = effectiveRole === 'root'
  const canManageGameRestrictions = currentAccess?.role === 'root'

  useEffect(() => {
    let request: AbortController | undefined
    const refresh = () => {
      if (document.visibilityState === 'hidden') return
      request?.abort()
      const current = new AbortController()
      request = current
      axios.get('/api/v1/admin/me/permissions', {
        params: { include_missed_errors: false },
        signal: current.signal,
      }).then(({ data }) => {
        if (current.signal.aborted) return
        const authenticated = data?.authenticated === true
        const next = {
          username: _currentUser,
          role: authenticated ? String(data.role || 'user') : 'user',
          permissions: authenticated ? data.permissions ?? null : null,
        }
        setAccess(previous =>
          previous?.username === next.username && previous.role === next.role &&
          JSON.stringify(previous.permissions) === JSON.stringify(next.permissions) ? previous : next
        )
      }).catch(() => {})
    }
    refresh()
    const timer = window.setInterval(refresh, 30_000)
    window.addEventListener('focus', refresh)
    return () => {
      request?.abort()
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [_currentUser])

  const sidebarGroups = useMemo(() => {
    if (!currentAccess) return []
    const canShow = (tabKey: keyof AdminPermissions, legacyKey?: keyof AdminPermissions): boolean => {
      if (isRootUser) return true
      if (!effectivePermissions) return effectiveRole === 'admin'
      if (tabKey in effectivePermissions) return Boolean(effectivePermissions[tabKey])
      if (legacyKey && legacyKey in effectivePermissions) return Boolean(effectivePermissions[legacyKey])
      return effectiveRole === 'admin'
    }

    const groups: Array<{
      title: string
      items: Array<{ key: AdminTabKey; label: string; icon: React.ComponentType<{ className?: string }>; visible: boolean }>
    }> = [
      {
        title: 'Табло и биометрия',
        items: [
          { key: 'screen', label: 'Информационное табло', icon: Monitor, visible: canShow('tab_screen', 'can_manage_theming') },
          { key: 'camera', label: 'Камера и биометрия', icon: Camera, visible: canShow('tab_camera', 'can_manage_kiosk') },
        ],
      },
      {
        title: 'Расписание и данные',
        items: [
          { key: 'schedule', label: 'Расписание и структура', icon: Calendar, visible: canShow('tab_schedule', 'can_edit_schedule') },
          { key: 'tables', label: 'Таблицы данных', icon: TableIcon, visible: canShow('tab_tables', 'can_view_admin') },
          { key: 'sync', label: 'Импорт из внешней БД', icon: GitPullRequest, visible: canShow('tab_sync', 'can_view_admin') },
        ],
      },
      {
        title: 'Система и диагностика',
        items: [
          { key: 'monitoring', label: 'Мониторинг служб', icon: Activity, visible: canShow('tab_monitoring', 'can_view_admin') },
          { key: 'logs', label: 'Системные логи', icon: Terminal, visible: canShow('tab_logs', 'can_view_admin') },
          { key: 'audit', label: 'Журнал аудита', icon: ClipboardList, visible: canShow('tab_audit', 'can_view_admin') },
        ],
      },
      {
        title: 'Администрирование',
        items: [
          { key: 'security', label: 'Пользователи и доступ', icon: Shield, visible: canShow('tab_security', 'can_view_admin') },
          { key: 'gameRestrictions', label: 'Запреты', icon: Shield, visible: canManageGameRestrictions },
        ],
      },
    ]

    return groups
      .map((g) => ({ ...g, items: g.items.filter((it) => it.visible) }))
      .filter((g) => g.items.length > 0)
  }, [currentAccess, isRootUser, effectiveRole, effectivePermissions, canManageGameRestrictions])

  const allowedTabKeys = useMemo(
    () => sidebarGroups.flatMap((g) => g.items.map((it) => it.key)),
    [sidebarGroups]
  )

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab)
  }, [initialTab])

  const selectedTab = currentAccess ? (allowedTabKeys.includes(activeTab) ? activeTab : allowedTabKeys[0]) : undefined

  useEffect(() => {
    if (selectedTab && selectedTab !== activeTab) setActiveTab(selectedTab)
  }, [selectedTab, activeTab])

  const hasAdminAccess = Boolean(currentAccess && allowedTabKeys.length)
  useEffect(() => {
    if (!hasAdminAccess) return
    const request = new AbortController()
    axios.get('/api/v1/admin/kiosk-clients', { signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted && typeof data.active_clients === 'number') {
          setActiveScreensCount(data.active_clients)
        }
      })
      .catch(() => {})
    return () => request.abort()
  }, [_currentUser, effectiveRole, hasAdminAccess])

  // Данные запрашиваются после выбора доступной вкладки.
  useEffect(() => {
    switch (selectedTab) {
      case 'screen':
        void loadVariantOptions()
        void loadAllConfig()
        break
      case 'camera':
        void loadAllConfig()
        void loadTeachersList()
        break
      case 'schedule':
        void loadFacultiesList()
        void loadScheduleVariants()
        break
      case 'security': {
        const request = new AbortController()
        void loadSecurityData(request.signal)
        return () => {
          usersRequest.current?.abort()
          request.abort()
        }
      }
      case 'tables':
        void loadDbTablesList()
        break
      case 'sync':
        void loadVariantOptions()
        void loadSourceConfig()
        break
      case 'logs':
        void loadAllConfig()
        void loadMonitoringAndStats()
        break
    }
  }, [selectedTab, effectiveRole, _currentUser])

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

  // Подключение к WebSocket логов при переходе на вкладку логов
  useEffect(() => {
    if (selectedTab === 'logs') {
      connectLogWebSocket()
    }
    if (selectedTab === 'audit') {
      loadAuditLogs(auditPage)
    }
    return () => {
      auditRequest.current?.abort()
      if (logWsRef.current) {
        logWsRef.current.onmessage = null
        logWsRef.current.onopen = null
        logWsRef.current.onclose = null
        logWsRef.current.onerror = null
        logWsRef.current.close()
        setIsLogWsConnected(false)
        logWsRef.current = null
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

  const connectLogWebSocket = () => {
    if (logWsRef.current && logWsRef.current.readyState === WebSocket.OPEN) {
      return
    }

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const tok = localStorage.getItem('auth_token')
      const tokQuery = tok && tok !== 'guest_session' && tok !== 'dev_token' ? `?token=${encodeURIComponent(tok)}` : ''
      const wsUrl = `${protocol}//${window.location.host}/api/v1/admin/ws/logs${tokQuery}`
      const ws = new WebSocket(wsUrl)
      logWsRef.current = ws

      ws.onopen = () => {
        setIsLogWsConnected(true)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.type === 'INIT_LOGS' && Array.isArray(data.logs)) {
            setLogs(data.logs)
          } else if (data.type === 'NEW_LOG' && data.log) {
            setLogs((prev) => [...prev.slice(-499), data.log])
          }
        } catch {
          // Игнорируем технические пакеты
        }
      }

      ws.onclose = () => {
        setIsLogWsConnected(false)
      }

      ws.onerror = () => {
        setIsLogWsConnected(false)
      }
    } catch {
      setIsLogWsConnected(false)
    }
  }

  const loadAllConfig = async () => {
    try {
      const data = await fetchAdminConfig()
      if (data) {
        setConfig(data)
      }
    } catch (err) {
      console.error('Ошибка загрузки конфигурации:', err)
    }
  }

  const loadMonitoringAndStats = async () => {
    try {
      const monRes = await axios.get('/api/v1/admin/monitoring')
      if (monRes.data) {
        setMonitoringData(monRes.data)
        const activeWs = monRes.data?.vision?.ws_active_clients || 0
        setActiveScreensCount(activeWs)
        setKioskStats(monRes.data.kiosk_stats ?? null)
      }
    } catch (err) {
      console.error('Ошибка мониторинга:', err)
    }
  }

  const loadTeachersList = async () => {
    setLoadingTeachers(true)
    try {
      const list = await fetchTeacherBiometricsStatus()
      setTeachers(list || [])
    } catch (err) {
      console.error('Ошибка картотеки:', err)
    } finally {
      setLoadingTeachers(false)
    }
  }

  const loadFacultiesList = async () => {
    try {
      const data = await fetchFacultyColors()
      setFaculties(data || [])
    } catch (err) {
      console.error('Ошибка палитры факультетов:', err)
    }
  }

  const loadVariantOptions = async () => {
    try {
      const { data } = await axios.get<Array<{ sh_var_id: number; sh_var_name: string }>>('/api/v1/references/variants')
      if (Array.isArray(data)) setScheduleVariants(data)
    } catch (err) {
      console.error('Ошибка загрузки вариантов:', err)
    }
  }

  const loadScheduleVariants = async () => {
    try {
      const [refRes, calRes, batchRes] = await Promise.allSettled([
        axios.get<Array<{ sh_var_id: number; sh_var_name: string }>>('/api/v1/references/variants'),
        fetchScheduleVariantsCalendar(),
        fetchExcelBatches(20),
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
      window.dispatchEvent(new CustomEvent('schedule_updated'))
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
      window.dispatchEvent(new CustomEvent('schedule_updated'))
    } catch (err: any) {
      setScheduleNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения дат варианта',
        type: 'error',
      })
    } finally {
      setSavingVariantId(null)
    }
  }

  const loadAdminUsers = useCallback(async () => {
    usersRequest.current?.abort()
    const request = new AbortController()
    usersRequest.current = request
    const version = userListVersion.current
    setLoadingUsers(true)
    try {
      const { data } = await axios.get<AdminUserItem[]>('/api/v1/admin/users', { signal: request.signal })
      if (!request.signal.aborted && version === userListVersion.current) {
        setAdminsList(data)
      }
    } catch (err) {
      if (request.signal.aborted) return
      setSecurityNotice({
        text: axios.isAxiosError(err) && err.response?.data?.detail || 'Не удалось загрузить список пользователей',
        type: 'error',
      })
    } finally {
      if (!request.signal.aborted) setLoadingUsers(false)
    }
  }, [])

  const loadSecurityData = async (signal: AbortSignal) => {
    try {
      void loadAdminUsers()
      if (isRootUser) {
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
    } catch (err) {
      console.error('Ошибка параметров безопасности:', err)
    }
  }

  // =========================================================================
  // МЕТОДЫ ДЛЯ ТАБЛИЦ ДАННЫХ (CRUD)
  // =========================================================================
  const loadDbTablesList = async () => {
    try {
      const tables = await fetchDbTables()
      setDbTables(tables || [])
    } catch (err) {
      console.error('Ошибка загрузки списка таблиц:', err)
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
        window.dispatchEvent(new CustomEvent('schedule_updated'))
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
        window.dispatchEvent(new CustomEvent('schedule_updated'))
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
      const cfg = await fetchSourceDbConfig()
      if (cfg) {
        setSourceConfig({
          ...cfg,
          password: cfg.password || '',
        })
      }
    } catch (err) {
      console.error('Ошибка загрузки настроек источника:', err)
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

  const handleSaveSourceConfig = async () => {
    setSavingSourceConfig(true)
    try {
      await updateSourceDbConfig(sourceConfig)
      alert('Параметры подключения к источнику сохранены')
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка сохранения параметров источника')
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
      const res = await fetchSyncPreview(syncEntity, syncShVarId)
      setSyncPreviewData(res)
      // По умолчанию выбираем все новые записи (to_insert)
      const newIds = new Set(
        res.items.filter((item) => item.status === 'to_insert').map((item) => item.id)
      )
      setSelectedSyncIds(newIds)
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка получения предварительного анализа')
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
      // Обновляем списки после успешного переноса
      loadTeachersList()
      loadCurrentTableData()
      loadDbTablesList()
      handleRunSyncPreview()
      if (syncEntity === 'schedule') {
        window.dispatchEvent(new CustomEvent('schedule_updated'))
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
      setTimeout(() => setConfigNotice(null), 4000)
    } catch (err: any) {
      setConfigNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения конфигурации',
        type: 'error',
      })
    } finally {
      setSavingConfig(false)
    }
  }

  const handleReloadScreens = async () => {
    setReloadingScreens(true)
    setReloadNotice(null)
    try {
      const res = await reloadKioskScreens()
      setReloadNotice(`Команда перезагрузки отправлена (${res.screens_notified || 0} экранов)`)
      setTimeout(() => setReloadNotice(null), 4000)
    } catch (err) {
      setReloadNotice('Ошибка отправки команды перезагрузки')
      setTimeout(() => setReloadNotice(null), 4000)
    } finally {
      setReloadingScreens(false)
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
      const photos = await fetchTeacherPhotos(teacherId)
      setTeacherPhotosMap((prev) => ({ ...prev, [teacherId]: photos }))
    } catch (err) {
      console.error('Ошибка загрузки фотографий преподавателя:', err)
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
      setTimeout(() => setTeacherActionMsg(null), 5000)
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
      setTimeout(() => setTeacherActionMsg(null), 5000)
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
      setTimeout(() => setTeacherActionMsg(null), 3000)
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
      const updatedPhotos = await fetchTeacherPhotos(teacherId)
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
      setTimeout(() => setTeacherActionMsg(null), 3000)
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
        window.dispatchEvent(new CustomEvent('schedule_updated'))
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
      loadFacultiesList()
    } catch (err) {
      console.error('Ошибка сохранения цвета:', err)
    } finally {
      setSavingFacultyId(null)
    }
  }

  // Сохранение безопасности
  const handleSaveSecurity = async () => {
    setSavingSecurity(true)
    setSecurityNotice(null)
    try {
      const res = await saveSecurityConfig(securityConfig)
      if (res.success) {
        setSecurityNotice({ text: 'Параметры безопасности сохранены', type: 'success' })
      } else {
        setSecurityNotice({ text: res.message || 'Ошибка сохранения', type: 'error' })
      }
    } catch (err: any) {
      setSecurityNotice({
        text: err?.response?.data?.detail || 'Ошибка сохранения безопасности',
        type: 'error',
      })
    } finally {
      setSavingSecurity(false)
      setTimeout(() => setSecurityNotice(null), 4000)
    }
  }

  const updateListedUser = useCallback((user: Partial<AdminUserItem> & { username: string }) => {
    userListVersion.current += 1
    setAdminsList(users => users.map(current =>
      current.username === user.username ? { ...current, ...user } : current
    ))
  }, [])

  const startUserMutation = useCallback((username: string) => {
    if (userMutations.current.has(username) || permissionQueues.current.has(username)) return false
    userMutations.current.add(username)
    setSavingUsers(new Set(userMutations.current))
    return true
  }, [])

  const finishUserMutation = useCallback((username: string) => {
    userMutations.current.delete(username)
    setSavingUsers(new Set(userMutations.current))
  }, [])

  // Добавление пользователя (в PostgreSQL public.argus_users)
  const handleAddAdmin: AddAdminUser = useCallback(async ({ username, fullName, role, permissions }, rootCode) => {
    if (!startUserMutation(username)) return false
    try {
      const { data } = await axios.post<{ user: AdminUserItem }>('/api/v1/admin/users/add', {
        username,
        full_name: fullName || undefined,
        role: role,
        is_active: true,
        custom_permissions: permissions,
        permissions: permissions,
        root_code: rootCode || undefined,
      })
      userListVersion.current += 1
      setAdminsList(users => [
        ...users.filter(user => user.username !== data.user.username),
        data.user,
      ])
      return true
    } finally {
      finishUserMutation(username)
    }
  }, [startUserMutation, finishUserMutation])

  // Переключение права доступа у существующего пользователя
  const handleToggleAdminPermission = useCallback(async (
    targetUser: string,
    currentPerms: AdminPermissions,
    key: keyof AdminPermissions,
    enabled: boolean,
  ) => {
    if (userMutations.current.has(targetUser)) return
    const existing = permissionQueues.current.get(targetUser)
    const queue = existing ?? { confirmed: currentPerms, edits: [] }
    queue.edits.push({ key, enabled })

    const showPendingEdits = () => {
      const hasEdits = queue.edits.length > 0
      const displayed = { ...queue.confirmed }
      for (const edit of queue.edits) displayed[edit.key] = edit.enabled
      setPendingPermissions(previous => {
        const next = new Map(previous)
        if (hasEdits) next.set(targetUser, displayed)
        else next.delete(targetUser)
        return next
      })
    }
    showPendingEdits()
    if (existing) return

    permissionQueues.current.set(targetUser, queue)
    setSecurityNotice(null)
    while (queue.edits.length) {
      const edit = queue.edits[0]
      try {
        const { data } = await axios.put<{
          user: Pick<AdminUserItem, 'username' | 'permissions' | 'custom_permissions' | 'updated_at'>
        }>(
          `/api/v1/admin/users/${encodeURIComponent(targetUser)}/permissions`,
          { permission_patch: { [edit.key]: edit.enabled } },
        )
        queue.confirmed = data.user.permissions
        updateListedUser(data.user)
      } catch (err) {
        const detail = axios.isAxiosError(err) && err.response?.data?.detail
        setSecurityNotice({
          text: `Не удалось сохранить право для ${targetUser}. ${typeof detail === 'string' ? detail : 'Проверьте соединение и повторите попытку.'}`,
          type: 'error',
        })
      }
      queue.edits.shift()
      showPendingEdits()
    }
    permissionQueues.current.delete(targetUser)
  }, [updateListedUser])

  const handleToggleTavernAccess = useCallback(async (username: string, enabled: boolean) => {
    if (!startUserMutation(username)) return
    try {
      await axios.post('/api/v1/admin/users/settings', { username, enabled })
      updateListedUser({ username, tavern_access: enabled })
    } catch (error) {
      alert(axios.isAxiosError(error) && error.response?.data?.detail || 'Ошибка изменения доступа к Таверне')
    } finally {
      finishUserMutation(username)
    }
  }, [finishUserMutation, startUserMutation, updateListedUser])

  // Смена роли пользователя
  const handleChangeUserRole = useCallback(async (targetUser: string, role: string, rootCode?: string) => {
    if (!startUserMutation(targetUser)) return
    const preset = ROLE_PRESETS[role as UserRoleType]
    try {
      const { data } = await axios.put<{ user: AdminUserItem }>(`/api/v1/admin/users/${encodeURIComponent(targetUser)}`, {
        role,
        ...(preset ? { custom_permissions: preset, permissions: preset } : {}),
        ...(rootCode ? { root_code: rootCode } : {}),
      })
      updateListedUser(data.user)
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка смены роли')
      throw err
    } finally {
      finishUserMutation(targetUser)
    }
  }, [finishUserMutation, startUserMutation, updateListedUser])

  // Активация / блокировка пользователя
  const handleToggleUserActive = useCallback(async (targetUser: string, isActive: boolean) => {
    if (!startUserMutation(targetUser)) return
    try {
      const { data } = await axios.put<{ user: AdminUserItem }>(`/api/v1/admin/users/${encodeURIComponent(targetUser)}`, {
        is_active: isActive,
      })
      updateListedUser(data.user)
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка изменения статуса пользователя')
    } finally {
      finishUserMutation(targetUser)
    }
  }, [finishUserMutation, startUserMutation, updateListedUser])

  // Удаление пользователя
  const handleDeleteAdmin = useCallback(async (username: string) => {
    if (!window.confirm(`Удалить пользователя ${username} из базы данных?`)) return
    if (!startUserMutation(username)) return
    try {
      await axios.delete(`/api/v1/admin/users/${encodeURIComponent(username)}`)
      userListVersion.current += 1
      setAdminsList(users => users.filter(user => user.username !== username))
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Ошибка удаления пользователя')
    } finally {
      finishUserMutation(username)
    }
  }, [finishUserMutation, startUserMutation])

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
  const handleSaveDb = async () => {
    setSavingDb(true)
    setDbNotice(null)
    try {
      const res = await axios.post('/api/v1/admin/database/save', dbConfig)
      if (res.data?.success) {
        setDbNotice({ text: 'Конфигурация БД сохранена. Пул перезапущен.', type: 'success' })
        loadMonitoringAndStats()
      } else {
        setDbNotice({ text: res.data?.detail || 'Ошибка при сохранении конфигурации БД', type: 'error' })
      }
    } catch (err: any) {
      setDbNotice({ text: err?.response?.data?.detail || 'Ошибка сохранения БД', type: 'error' })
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
    <div
      className={
        isModal
          ? 'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm'
          : 'min-h-screen bg-slate-100 flex flex-col text-slate-800'
      }
    >
      <div
        className={
          isModal
            ? 'bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl flex flex-col w-full max-w-7xl h-[92vh] overflow-hidden'
            : 'flex-1 flex flex-col w-full max-w-7xl mx-auto my-4 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm overflow-hidden'
        }
      >
        {/* ================= ВЕРХНЯЯ ПАНЕЛЬ (HEADER) ================= */}
        <header className="px-3 py-3 sm:px-6 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black shadow-md shadow-blue-500/20">
              A
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">АРГУС — Панель управления</h1>
              <p className="hidden sm:block text-xs text-slate-500 font-medium">Централизованная настройка системы, табло и видеоаналитики</p>
            </div>
          </div>

          <div className="min-w-0 flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Индикатор состояния киоска */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                activeScreensCount > 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  activeScreensCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span>
                {activeScreensCount > 0
                  ? `Киоск: В сети (${activeScreensCount} ${activeScreensCount === 1 ? 'экран' : 'экранов'})`
                  : 'Киоск: Нет подключений'}
              </span>
            </div>

            {/* Кнопка быстрой перезагрузки табло */}
            <button
              onClick={handleReloadScreens}
              disabled={reloadingScreens}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition shadow-sm active:scale-95 disabled:opacity-50"
              title="Отправить команду перезагрузки на все открытые экраны табло"
            >
              {reloadingScreens ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
              )}
              <span>Перезагрузить табло</span>
            </button>

            {/* Возврат / Закрытие */}
            {onClose ? (
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
                title="Закрыть панель"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <a
                href="/"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>К расписанию</span>
              </a>
            )}
          </div>
        </header>

        {/* Уведомление о перезагрузке */}
        {reloadNotice && (
          <div className="bg-blue-50 border-b border-blue-200 px-6 py-2 flex items-center gap-2 text-xs text-blue-700 font-medium">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{reloadNotice}</span>
          </div>
        )}

        {/* Уведомление о сохранении параметров */}
        {configNotice && (
          <div
            className={`px-6 py-2.5 flex items-center gap-2 text-xs font-medium border-b ${
              configNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {configNotice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{configNotice.text}</span>
          </div>
        )}

        {/* ================= ЛЕВАЯ БОКОВАЯ ПАНЕЛЬ И РАБОЧАЯ ОБЛАСТЬ ================= */}
        <div className="flex-1 flex flex-col md:flex-row min-w-0 min-h-0 overflow-hidden">
          {sidebarGroups.length > 0 && (
            <label className="flex flex-col gap-1 px-3 py-2 shrink-0 border-b border-slate-200 bg-white md:hidden">
              <span className="text-xs font-semibold text-slate-600">Раздел админки</span>
              <select
                value={selectedTab ?? ''}
                onChange={(event) => setActiveTab(event.target.value as AdminTabKey)}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm text-slate-900"
              >
                {sidebarGroups.map((group) => (
                  <optgroup key={group.title} label={group.title}>
                    {group.items.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
          )}
          <aside className="hidden md:flex md:flex-col md:w-56 lg:w-64 shrink-0 bg-white border-r border-slate-200 overflow-y-auto p-3 gap-4">
            {sidebarGroups.map((group) => (
              <div key={group.title} className="shrink-0 md:shrink space-y-1">
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.title}
                </div>
                <div className="flex md:flex-col gap-1">
                  {group.items.map((item) => {
                    const IconComp = item.icon
                    const isActive = selectedTab === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setActiveTab(item.key)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition w-full text-left ${
                          isActive
                            ? 'bg-blue-50 text-blue-700 border border-blue-200 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                        }`}
                      >
                        <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </aside>

          {/* ================= СОДЕРЖИМОЕ ВКЛАДОК ================= */}
          <main className="flex-1 min-w-0 min-h-0 overflow-y-auto p-3 sm:p-5 lg:p-6 bg-slate-100 admin-workspace">
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-20 text-slate-500 text-xs gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  <span>Загрузка модуля панели управления...</span>
                </div>
              }
            >
            {selectedTab === 'screen' && (
              <AdminScreenTab
                config={config}
                setConfig={setConfig}
                scheduleVariants={scheduleVariants}
                savingConfig={savingConfig}
                handleSaveConfig={handleSaveConfig}
              />
            )}

            {selectedTab === 'camera' && (
              <AdminCameraTab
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
            )}

            {selectedTab === 'schedule' && (
              <AdminScheduleTab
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
                sourceConfig={sourceConfig}
                setSourceConfig={setSourceConfig}
                sourceTestStatus={sourceTestStatus}
                handleTestSourceConnection={handleTestSourceConnection}
                handleSaveSourceConfig={handleSaveSourceConfig}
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
                activeScreensCount={activeScreensCount}
                config={config}
                kioskStats={kioskStats}
                isLogWsConnected={isLogWsConnected}
                logFilter={logFilter}
                setLogFilter={setLogFilter}
                autoscrollLogs={autoscrollLogs}
                setAutoscrollLogs={setAutoscrollLogs}
                setLogs={setLogs}
                logTerminalRef={logTerminalRef}
                filteredLogs={filteredLogs}
              />
            )}

            {selectedTab === 'audit' && allowedTabKeys.includes('audit') && (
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

            {selectedTab === 'monitoring' && allowedTabKeys.includes('monitoring') && <AdminMonitoringTab />}

            {selectedTab === 'gameRestrictions' && canManageGameRestrictions && <AdminGameRestrictionsTab />}

            {selectedTab === 'security' && allowedTabKeys.includes('security') && (
              <AdminSecurityTab
                currentUserRole={effectiveRole}
                securityNotice={securityNotice}
                securityConfig={securityConfig}
                setSecurityConfig={setSecurityConfig}
                savingSecurity={savingSecurity}
                handleSaveSecurity={handleSaveSecurity}
                handleAddAdmin={handleAddAdmin}
                adminsList={adminsList}
                loadingUsers={loadingUsers}
                refreshUsers={loadAdminUsers}
                pendingPermissions={pendingPermissions}
                savingUsers={savingUsers}
                handleChangeUserRole={handleChangeUserRole}
                handleToggleUserActive={handleToggleUserActive}
                handleToggleAdminPermission={handleToggleAdminPermission}
                handleToggleTavernAccess={handleToggleTavernAccess}
                handleDeleteAdmin={handleDeleteAdmin}
                dbNotice={dbNotice}
                dbConfig={dbConfig}
                setDbConfig={setDbConfig}
                testingDb={testingDb}
                handleTestDb={handleTestDb}
                savingDb={savingDb}
                handleSaveDb={handleSaveDb}
              />
            )}
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  )
}

export default AdminPanel
