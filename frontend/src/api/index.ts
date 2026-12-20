// @ts-ignore
import axios from 'axios'
import type {
  ReferencesData,
  ScheduleItem,
  SmartRecommendationResponse,
  FreeSlotSuggestionResponse,
  KioskSettings,
  UnifiedKioskConfig,
  TeacherBiometricStatus,
  TeacherPhoto,
  KioskStatsSummary,
  TeacherWeeklySchedule,
  CarouselSchedule,
  ExcelImportBatch,
  ScheduleVariantCalendar,
} from '../types/schedule'

axios.defaults.withCredentials = true

const attachAuthHeader = (config: any) => {
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    if (token && token !== 'guest_session' && token !== 'dev_token') {
      config.headers = config.headers || {}
      if (!config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`
      }
    }
  } catch {
    // ignore storage errors
  }
  return config
}

axios.interceptors.request.use(attachAuthHeader)

const api = axios.create({
  baseURL: '/api/v1',
  withCredentials: true,
})

api.interceptors.request.use(attachAuthHeader)

export const fetchReferences = async (): Promise<ReferencesData> => {
  const { data } = await api.get<ReferencesData>('/references/all')
  return data
}

export const fetchSchedule = async (params: {
  teacher_id?: number
  group_id?: number
  day_of_week?: number
  sh_var_id?: number
}): Promise<ScheduleItem[]> => {
  const { data } = await api.get<ScheduleItem[]>('/schedule/', { params })
  return data
}

export const fetchSmartTeacherRecommendations = async (params: {
  course_id?: number
  course_alias?: string
  group_id?: number
  pair_type_id?: number
  date?: string
  day_of_week?: number
  pair_index?: number
  period_id?: number
  preferred_teacher_id?: number
  cathedra_id?: number
  sh_var_id?: number
}): Promise<SmartRecommendationResponse> => {
  const { data } = await api.post<SmartRecommendationResponse>('/recommendations/smart-teachers', params)
  return data
}

export const fetchSuggestedSlots = async (params: {
  teacher_id: number
  group_id: number
  date?: string
  sh_var_id?: number
  s_year_id?: number
}): Promise<FreeSlotSuggestionResponse> => {
  const { data } = await api.post<FreeSlotSuggestionResponse>('/recommendations/suggest-slots', params)
  return data
}

export const exportScheduleUrl = (groupId?: number, teacherId?: number): string => {
  const query = new URLSearchParams()
  if (groupId) query.append('group_id', groupId.toString())
  if (teacherId) query.append('teacher_id', teacherId.toString())
  return `/api/v1/excel/export?${query.toString()}`
}

// =================== KIOSK & BIOMETRICS API ===================

export const fetchAdminKioskSettings = async (): Promise<KioskSettings> => {
  const { data } = await api.get<KioskSettings>('/kiosk/admin/settings')
  return data
}

export const fetchKioskSettings = async (): Promise<KioskSettings> => {
  const { data } = await api.get<KioskSettings>('/kiosk/settings')
  return data
}

export const updateKioskSettings = async (settings: KioskSettings): Promise<KioskSettings> => {
  const { data } = await api.put<KioskSettings>('/kiosk/settings', settings)
  return data
}

export const fetchTeacherBiometricsStatus = async (signal?: AbortSignal): Promise<TeacherBiometricStatus[]> => {
  const { data } = await api.get<TeacherBiometricStatus[]>('/kiosk/biometrics/status', { signal })
  return data
}

export const uploadTeacherBiometrics = async (
  teacherId: number,
  fileOrFormData: File | FormData,
  forceConfirm: boolean = false
): Promise<{ success: boolean; message: string; photo_url: string }> => {
  const formData = fileOrFormData instanceof FormData ? fileOrFormData : (() => {
    const fd = new FormData()
    fd.append('file', fileOrFormData)
    return fd
  })()
  if (forceConfirm) {
    formData.set('force_confirm', 'true')
  }
  const { data } = await api.post(`/kiosk/biometrics/${teacherId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const deleteTeacherBiometrics = async (
  teacherId: number
): Promise<{ status: string; message: string; deleted: boolean }> => {
  const { data } = await api.delete(`/kiosk/biometrics/${teacherId}`)
  return data
}

export const fetchTeacherPhotos = async (teacherId: number, signal?: AbortSignal): Promise<TeacherPhoto[]> => {
  const { data } = await api.get<TeacherPhoto[]>(`/teachers/${teacherId}/photos`, { signal })
  return data
}

export const uploadTeacherPhoto = async (
  teacherId: number,
  file: File,
  forceConfirm: boolean = false
): Promise<TeacherPhoto> => {
  const formData = new FormData()
  formData.append('file', file)
  const suffix = forceConfirm ? '?force_confirm=true' : ''
  const { data } = await api.post<TeacherPhoto>(`/teachers/${teacherId}/photos${suffix}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const captureTeacherSnapshot = async (
  teacherId: number,
  forceConfirm: boolean = false
): Promise<TeacherPhoto> => {
  const suffix = forceConfirm ? '?force_confirm=true' : ''
  const { data } = await api.post<TeacherPhoto>(`/teachers/${teacherId}/snapshot${suffix}`)
  return data
}

export const setPrimaryTeacherPhoto = async (
  photoId: number
): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.put<{ success: boolean; message: string }>(
    `/teachers/photos/${photoId}/set-primary`
  )
  return data
}

export const deleteTeacherPhoto = async (
  photoId: number
): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.delete<{ success: boolean; message: string }>(
    `/teachers/photos/${photoId}`
  )
  return data
}

export const fetchCameraSnapshot = async (): Promise<{
  success: boolean
  image_base64?: string
  message?: string
}> => {
  const { data } = await api.post('/kiosk/camera/snapshot')
  return data
}

export const takeCameraSnapshotForTeacher = async (
  teacherId: number
): Promise<{ success: boolean; message: string; photo_url?: string }> => {
  const { data } = await api.post(`/kiosk/camera/snapshot/${teacherId}`)
  return data
}

export const fetchKioskStats = async (): Promise<KioskStatsSummary> => {
  const { data } = await api.get<KioskStatsSummary>('/kiosk/stats')
  return data
}

export const fetchTeacherWeeklySchedule = async (teacherId: number): Promise<TeacherWeeklySchedule> => {
  const { data } = await api.get<TeacherWeeklySchedule>(`/kiosk/teacher-schedule/${teacherId}`)
  return data
}

export const fetchCarouselSchedule = async (): Promise<CarouselSchedule> => {
  const { data } = await api.get<CarouselSchedule>('/kiosk/carousel-schedule')
  return data
}

// Единая конфигурация админки и табло
export const fetchAdminConfig = async (signal?: AbortSignal): Promise<UnifiedKioskConfig> => {
  const { data } = await api.get<UnifiedKioskConfig>('/admin/config', { signal })
  return data
}

export const updateAdminConfig = async (config: Partial<UnifiedKioskConfig>): Promise<UnifiedKioskConfig> => {
  const { data } = await api.put<UnifiedKioskConfig>('/admin/config', config)
  return data
}

export const reloadKioskScreens = async (): Promise<{ success: boolean; message: string; screens_notified: number }> => {
  const { data } = await api.post('/admin/kiosk/reload')
  return data
}

export const fetchAdminLogs = async (limit = 100, signal?: AbortSignal): Promise<{ total: number; logs: Array<{ timestamp: string; level: string; logger?: string; message: string }> }> => {
  const { data } = await api.get('/admin/logs', { params: { limit }, signal, timeout: 5000 })
  if (!Array.isArray(data?.logs)) throw new Error('Сервер вернул некорректный буфер логов')
  return data
}

export const clearAdminLogs = async (): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.post('/admin/logs/clear')
  return data
}

export const fetchSecurityConfig = async (signal?: AbortSignal): Promise<{
  app_env?: string
  ad_server: string
  ad_domain: string
  auth_mode?: string
}> => {
  const { data } = await api.get('/admin/security/config', { signal })
  return data
}

export const saveSecurityConfig = async (payload: {
  ad_server: string
  ad_domain: string
  verification_password: string
}, approval: string): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.post('/admin/security/config', payload, { headers: { 'X-Argus-Approval': approval } })
  return data
}

export const fetchFacultyColors = async (signal?: AbortSignal): Promise<Array<{ idfaculty: number; name: string; shortname?: string; color_hex?: string }>> => {
  const { data } = await api.get('/colors/faculties', { signal })
  return data
}

export const updateFacultyColor = async (idfaculty: number, colorHex: string): Promise<any> => {
  const { data } = await api.put(`/colors/faculties/${idfaculty}`, { color_hex: colorHex })
  return data
}

export const importExcelSchedule = async (
  file: File,
  shVarId?: number,
  cathedraId?: number,
  dryRun: boolean = false
): Promise<any> => {
  const formData = new FormData()
  formData.append('file', file)
  const params = new URLSearchParams()
  if (shVarId !== undefined) params.append('sh_var_id', String(shVarId))
  if (cathedraId !== undefined) params.append('cathedra_id', String(cathedraId))
  if (dryRun) params.append('dry_run', 'true')
  const { data } = await api.post(`/excel/import?${params.toString()}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export const fetchExcelBatches = async (limit: number = 20, signal?: AbortSignal): Promise<ExcelImportBatch[]> => {
  const { data } = await api.get<ExcelImportBatch[]>('/excel/batches', { params: { limit }, signal })
  return data
}

export const rollbackExcelBatch = async (batchId: string): Promise<{
  success: boolean
  import_batch_id: string
  filename: string
  deleted_inserted_rows: number
  restored_updated_rows: number
  message: string
}> => {
  const { data } = await api.post(`/excel/rollback/${batchId}`)
  return data
}

export const fetchScheduleVariantsCalendar = async (signal?: AbortSignal): Promise<ScheduleVariantCalendar[]> => {
  const { data } = await api.get<ScheduleVariantCalendar[]>('/schedule/variants', { signal })
  return data
}

export const updateScheduleVariantDates = async (
  variantId: number,
  weekStart: string,
  weekEnd: string
): Promise<{ success: boolean; variant_id: number; week_start: string; week_end: string }> => {
  const { data } = await api.put(`/schedule/variants/${variantId}/dates`, {
    week_start: weekStart,
    week_end: weekEnd,
  })
  return data
}

export const checkSlotConflicts = async (params: {
  date: string
  period: number
  teacher_id?: number
  group_id?: number
  room_ids?: number[]
  exclude_sheid?: number
}): Promise<{
  has_conflict: boolean
  conflict_lesson?: any
  message: string
}> => {
  const query = new URLSearchParams({
    date: params.date,
    period: String(params.period),
  })
  if (params.teacher_id) query.append('teacher_id', String(params.teacher_id))
  if (params.group_id) query.append('group_id', String(params.group_id))
  if (params.room_ids && params.room_ids.length > 0) {
    query.append('room_ids', params.room_ids.join(','))
  }
  if (params.exclude_sheid) query.append('exclude_sheid', String(params.exclude_sheid))
  const { data } = await api.get(`/schedule/check-conflict?${query.toString()}`)
  return data
}

// =====================================================================
// УНИВЕРСАЛЬНЫЙ ТАБЛИЧНЫЙ CRUD-МЕНЕДЖЕР ОСНОВНОЙ БД
// =====================================================================

export interface DbTableInfo {
  table_name: string
  display_name: string
  primary_key: string
  count: number
}

export interface TableColumnMeta {
  name: string
  raw_type: string
  type: 'string' | 'integer' | 'float' | 'boolean' | 'date' | 'array'
  nullable: boolean
  is_pk: boolean
  default: any
}

export interface TableDataResponse {
  table_name: string
  display_name: string
  primary_key: string
  columns: TableColumnMeta[]
  rows: Record<string, any>[]
  total: number
  page: number
  limit: number
  total_pages: number
}

export const fetchDbTables = async (signal?: AbortSignal): Promise<DbTableInfo[]> => {
  const { data } = await api.get<DbTableInfo[]>('/db/tables', { signal })
  return data
}

export const fetchTableData = async (
  tableName: string,
  params: {
    page?: number
    limit?: number
    search?: string
    sort_by?: string
    sort_order?: 'asc' | 'desc'
  },
  signal?: AbortSignal,
): Promise<TableDataResponse> => {
  const query = new URLSearchParams()
  if (params.page) query.append('page', String(params.page))
  if (params.limit) query.append('limit', String(params.limit))
  if (params.search) query.append('search', params.search)
  if (params.sort_by) query.append('sort_by', params.sort_by)
  if (params.sort_order) query.append('sort_order', params.sort_order)

  const { data } = await api.get<TableDataResponse>(`/db/tables/${tableName}?${query.toString()}`, { signal })
  return data
}

export const createTableRow = async (tableName: string, payload: Record<string, any>): Promise<any> => {
  const { data } = await api.post(`/db/tables/${tableName}`, payload)
  return data
}

export const updateTableRow = async (
  tableName: string,
  recordId: number | string,
  payload: Record<string, any>
): Promise<any> => {
  const { data } = await api.put(`/db/tables/${tableName}/${recordId}`, payload)
  return data
}

export const deleteTableRow = async (
  tableName: string,
  recordId: number | string,
  confirm: boolean = true
): Promise<{ success: boolean; message: string }> => {
  const { data } = await api.delete(`/db/tables/${tableName}/${recordId}?confirm=${confirm ? 'true' : 'false'}`)
  return data
}

export const batchDeleteTableRows = async (
  tableName: string,
  ids: number[],
  confirm: boolean = true
): Promise<{ success: boolean; deleted_count: number; message?: string }> => {
  const { data } = await api.post(`/db/tables/${tableName}/batch-delete`, { ids, confirm })
  return data
}

export interface AuditLogItem {
  id: number
  created_at: string
  actor_username: string
  actor_full_name?: string
  actor_role: string
  ip_address: string
  action_type: string
  entity_type: string
  entity_id: string
  level?: 'info' | 'warning' | 'error' | string
  details: Record<string, any>
}

export interface AuditLogResponse {
  items: AuditLogItem[]
  total: number
  page: number
  limit: number
  total_pages: number
  action_types: string[]
  actors: string[]
  levels?: string[]
}

export const fetchAuditLogs = async (params: {
  date_from?: string
  date_to?: string
  username?: string
  action_type?: string
  entity_type?: string
  level?: string
  page?: number
  limit?: number
}, signal?: AbortSignal): Promise<AuditLogResponse> => {
  const query = new URLSearchParams()
  if (params.date_from) query.append('date_from', params.date_from)
  if (params.date_to) query.append('date_to', params.date_to)
  if (params.username) query.append('username', params.username)
  if (params.action_type) query.append('action_type', params.action_type)
  if (params.entity_type) query.append('entity_type', params.entity_type)
  if (params.level) query.append('level', params.level)
  if (params.page) query.append('page', String(params.page))
  if (params.limit) query.append('limit', String(params.limit))
  const { data } = await api.get<AuditLogResponse>(`/admin/audit?${query.toString()}`, { signal })
  return data
}

export interface MissedErrorItem {
  id: number
  created_at: string
  actor_username: string
  actor_full_name?: string
  actor_role: string
  action_type: string
  entity_type: string
  entity_id: string
  level: string
  details: Record<string, any>
}

export const fetchMissedErrors = async (): Promise<{ count: number; items: MissedErrorItem[] }> => {
  const { data } = await api.get('/admin/missed-errors')
  return data
}

export const ackMissedErrors = async (): Promise<{ success: boolean }> => {
  const { data } = await api.post('/admin/missed-errors/ack')
  return data
}

export interface TeacherNotificationItem {
  id: number
  recipient_username: string
  teacher_id: number | null
  title: string
  message: string
  change_type: string
  sheid: number | null
  event_date: string | null
  details: Record<string, any>
  is_read: boolean
  created_at: string
}

export const fetchMyNotifications = async (limit: number = 30, signal?: AbortSignal): Promise<{
  matched_teacher_ids: number[]
  unread_count: number
  items: TeacherNotificationItem[]
}> => {
  const { data } = await api.get(`/notifications/?limit=${limit}`, { signal })
  return data
}

export const markNotificationsRead = async (notificationId?: number): Promise<{ success: boolean; updated: number }> => {
  const qs = notificationId !== undefined ? `?notification_id=${notificationId}` : ''
  const { data } = await api.post(`/notifications/read${qs}`)
  return data
}

export interface AdminHealthStatus {
  clock?: { timezone: string; utc: string; local: string; postgres_timezone: string }
  status: 'healthy' | 'degraded' | string
  timestamp: string
  app_env: string
  ad_ldap: {
    status: string
    reachable: boolean
    server: string
    domain: string
    port: number
    latency_ms: number | null
    error: string | null
    auth_mode?: string
    app_env: string
  }
  database: {
    status: string
    host: string
    port: number
    db_name: string
    latency_ms: number | null
    error: string | null
  }
  camera_rtsp: {
    mode: string
    worker_alive: boolean
    worker_pid: number | null
    heartbeat_age_sec: number
    is_active: boolean
    is_running: boolean
    camera_connected: boolean
    camera_source: string
    is_rtsp: boolean
    camera_error: string | null
    detector_model: string
    recognizer_model: string
    enrolled_teachers_count: number
    ws_active_clients: number
  }
  spo_sync: {
    source_db_enabled: boolean
    source_db_host: string
    last_sync_at: string | null
    last_sync_type: string | null
    last_sync_actor: string | null
    last_excel_import_at: string | null
    last_excel_filename: string | null
  }
  disk: {
    status: string
    path: string
    total_gb: number
    used_gb: number
    free_gb: number
    used_pct: number
    free_pct: number
    error?: string
  }
  recent_errors: Array<{
    timestamp: string
    level: string
    logger: string
    message: string
  }>
  errors_count: number
  warnings_count: number
}

export const fetchAdminHealthStatus = async (signal?: AbortSignal): Promise<AdminHealthStatus> => {
  const { data } = await api.get<AdminHealthStatus>('/admin/health-status', { signal, timeout: 15_000 })
  return data
}

// =====================================================================
// СИНХРОНИЗАЦИЯ СО ВТОРИЧНОЙ (ИСТОЧНИКОВОЙ) БАЗОЙ ДАННЫХ
// =====================================================================

export interface SourceDbConfig {
  enabled: boolean
  host: string
  port: number
  user: string
  db_name: string
  password?: string
}

export interface SyncDiffItem {
  id: number
  label: string
  status: 'to_insert' | 'conflict' | 'identical'
  source_data: Record<string, any>
  local_data: Record<string, any> | null
  differences: string[]
}

export interface SyncPreviewResponse {
  entity: string
  items: SyncDiffItem[]
  summary: {
    to_insert: number
    conflict: number
    identical: number
    total: number
  }
}

export const fetchSourceDbConfig = async (signal?: AbortSignal): Promise<SourceDbConfig> => {
  const { data } = await api.get<SourceDbConfig>('/sync/config', { signal })
  return data
}

export const updateSourceDbConfig = async (payload: SourceDbConfig, approval: string): Promise<any> => {
  const { data } = await api.put('/sync/config', payload, { headers: { 'X-Argus-Approval': approval } })
  return data
}

export const testSourceDbConnection = async (
  payload: SourceDbConfig
): Promise<{ status: string; message: string; postgres_version?: string }> => {
  const { data } = await api.post('/sync/test-connection', payload)
  return data
}

export const fetchSyncPreview = async (
  entity: 'teachers' | 'groups' | 'courses' | 'schedule',
  shVarId?: number,
  signal?: AbortSignal
): Promise<SyncPreviewResponse> => {
  const query = new URLSearchParams({ entity })
  if (shVarId !== undefined) query.append('sh_var_id', String(shVarId))
  const { data } = await api.get<SyncPreviewResponse>(`/sync/preview?${query.toString()}`, { signal })
  return data
}

export const executeSync = async (payload: {
  entity: string
  selected_ids: number[]
  conflict_strategy: 'skip' | 'overwrite'
  sh_var_id?: number
}): Promise<{
  success: boolean
  inserted: number
  updated: number
  skipped: number
  errors: number
  message: string
}> => {
  const { data } = await api.post('/sync/execute', payload)
  return data
}

export type ResourceLevel = 'ok' | 'warning' | 'critical' | 'unavailable'
export interface ResourceDisk {
  id: string
  name: string
  mount_point: string
  filesystem: string | null
  status: ResourceLevel
  total_bytes?: number
  used_bytes?: number
  available_bytes?: number
  percent?: number
}

type ResourceLimit = { status: 'limited' | 'unlimited' | 'unavailable'; value: number | null }

export interface AdminResourceStatus {
  status: 'fresh' | 'stale' | 'unavailable'
  age_seconds?: number
  version: string
  sample: {
    host: {
      cpu: { model: string | null; logical_cores: number | null; physical_cores: number | null; percent: number | null; load: number[] | null }
      memory: {
        total_bytes: number | null
        available_bytes: number | null
        used_bytes: number | null
        percent: number | null
        status: ResourceLevel
        swap_total_bytes: number | null
        swap_used_bytes: number | null
      }
      os: string | null
      architecture: string | null
      kernel: string | null
      uptime_seconds: number | null
    }
    container: {
      os: string | null
      logical_cores: number | null
      cpu_quota: ResourceLimit
      memory_limit: ResourceLimit
      memory_used_bytes: number | null
      memory_percent: number | null
      memory_status: ResourceLevel
    }
    disks: ResourceDisk[]
    disk_config_valid: boolean
    app_uptime_seconds: number
    clock: { utc: string; local: string; timezone: string }
  } | null
}

export const fetchAdminResourceStatus = async (signal: AbortSignal): Promise<AdminResourceStatus> => {
  const { data } = await api.get<AdminResourceStatus>('/admin/resource-status', { signal, timeout: 10_000 })
  return data
}

export const usersApi = '/api/v1/admin/users'
export const userPath = (username: string) => usersApi + '/' + encodeURIComponent(username)
export const requestError = (failure: unknown, fallback: string) => {
  const detail = axios.isAxiosError(failure) && failure.response?.data?.detail
  return typeof detail === 'string' ? detail : fallback
}
