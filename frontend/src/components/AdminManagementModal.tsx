import { formatArgusTimestamp } from '../utils/argusTime'
import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  Shield,
  Activity,
  Camera,
  User,
  Trash2,
  X,
  RefreshCw,
  UserPlus,
  Database,
  Cpu,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  Eye,
  EyeOff,
  Save,
  Loader2,
  Sliders,
  Play,
  Calendar,
  Maximize2,
  Check,
  KeyRound,
} from 'lucide-react'
import { AdminKioskTab } from './AdminKioskTab'
import { fetchAdminKioskSettings, updateKioskSettings } from '../api'
import type { KioskSettings } from '../types/schedule'

export interface AdminPermissions {
  can_view_admin: boolean
  can_edit_schedule: boolean
  can_manage_kiosk: boolean
  can_manage_theming: boolean
  can_view_kafedra: boolean
  can_view_journal: boolean
}

export interface AdminUserItem {
  id?: number
  username: string
  full_name?: string
  role?: 'owner' | 'admin' | 'editor' | 'viewer' | string
  is_active?: boolean
  has_password?: boolean
  added_by: string
  created_at: string
  updated_at?: string
  is_superadmin: boolean
  permissions: AdminPermissions
}

export interface SystemMonitoringData {
  status: string
  timestamp: string
  database: {
    status: string
    total_lessons: number
    total_department_teachers: number
    teachers_with_biometrics: number
  }
  vision: {
    is_active: boolean
    is_running: boolean
    camera_source: string
    recognition_threshold: number
    detector_model: string
    recognizer_model: string
    enrolled_teachers_count: number
    active_teacher_id: number | null
    ws_active_clients: number
  }
  kiosk_stats: {
    total_today: number
    total_week: number
    total_all_time: number
    active_teachers_today: number
    biometrics_coverage_pct?: number
    most_active_teacher?: string | null
    top_teachers: Array<{ teacher_id: number; teacher_name: string; count: number }>
  }
  recent_logs: Array<{
    id: number
    teacher_id: number
    teacher_name: string
    military_rank?: string
    academic_degree?: string
    confidence: number
    recognized_at: string
  }>
  system: {
    os: string
    python: string
    opencv: string
  }
}

interface AdminManagementModalProps {
  isOpen: boolean
  onClose: () => void
  currentUser: string
  siteTheme?: 'light' | 'dark'
  onSiteThemeChange?: (theme: 'light' | 'dark') => void
}

export const AdminManagementModal: React.FC<AdminManagementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'monitoring' | 'access' | 'display_settings' | 'kiosk' | 'database'>('monitoring')

  // Вкладка: Настройки табло и расписания
  const [kioskDisplaySettings, setKioskDisplaySettings] = useState<KioskSettings>({
    camera_source: '0',
    recognition_threshold: 0.48,
    carousel_interval: 6,
    carousel_active: true,
    start_day_mode: 'today',
    font_scale: 'normal',
    font_scale_display: 'normal',
    font_scale_schedule: 'normal',
    idle_timeout: 6,
    is_active: true,
    camera_flip: false,
  })
  const [displaySettingsLoading, setDisplaySettingsLoading] = useState(false)
  const [displaySettingsSaving, setDisplaySettingsSaving] = useState(false)
  const [displaySettingsSavedMsg, setDisplaySettingsSavedMsg] = useState<string | null>(null)

  const loadDisplaySettings = async () => {
    try {
      setDisplaySettingsLoading(true)
      const data = await fetchAdminKioskSettings()
      setKioskDisplaySettings({
        ...data,
        carousel_interval: data.carousel_interval ?? 6,
        carousel_active: data.carousel_active ?? true,
        start_day_mode: data.start_day_mode ?? 'today',
        font_scale: data.font_scale ?? 'normal',
        font_scale_display: data.font_scale_display ?? data.font_scale ?? 'normal',
        font_scale_schedule: data.font_scale_schedule ?? data.font_scale ?? 'normal',
      })
    } catch (e) {
      console.error('Ошибка загрузки настроек табло:', e)
    } finally {
      setDisplaySettingsLoading(false)
    }
  }

  const handleSaveDisplaySettings = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setDisplaySettingsSaving(true)
      setDisplaySettingsSavedMsg(null)
      const updated = await updateKioskSettings(kioskDisplaySettings)
      setKioskDisplaySettings(updated)
      setDisplaySettingsSavedMsg('Параметры успешно сохранены и применены на всех экранах.')
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('kiosk_settings_updated', { detail: updated }))
      }
      setTimeout(() => setDisplaySettingsSavedMsg(null), 4000)
    } catch (err: any) {
      console.error('Ошибка сохранения настроек табло:', err)
    } finally {
      setDisplaySettingsSaving(false)
    }
  }

  // Вкладка: База данных
  const [dbConfig, setDbConfig] = useState<{
    host: string
    port: number
    db_name: string
    user: string
    password: string
    is_custom: boolean
  }>({
    host: '',
    port: 5432,
    db_name: '',
    user: '',
    password: '',
    is_custom: false,
  })
  const [showDbPassword, setShowDbPassword] = useState(false)
  const [testingDb, setTestingDb] = useState(false)
  const [savingDb, setSavingDb] = useState(false)
  const [dbTestResult, setDbTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [dbSaveResult, setDbSaveResult] = useState<{ success: boolean; message: string } | null>(null)

  // Вкладка: Мониторинг
  const [monitoring, setMonitoring] = useState<SystemMonitoringData | null>(null)
  const [monitoringLoading, setMonitoringLoading] = useState(false)

  // Вкладка: Пользователи и права
  const [admins, setAdmins] = useState<AdminUserItem[]>([])
  const [newUsername, setNewUsername] = useState('')
  const [newFullName, setNewFullName] = useState('')
  const [newRole, setNewRole] = useState<'owner' | 'admin' | 'editor' | 'viewer'>('admin')
  const [newPassword, setNewPassword] = useState('')
  const [newPermissions, setNewPermissions] = useState<AdminPermissions>({
    can_view_admin: true,
    can_edit_schedule: true,
    can_manage_kiosk: true,
    can_manage_theming: true,
    can_view_kafedra: true,
    can_view_journal: true,
  })
  const [passwordEditUser, setPasswordEditUser] = useState<string | null>(null)
  const [passwordEditValue, setPasswordEditValue] = useState('')
  const [adminsLoading, setAdminsLoading] = useState(false)
  const [accessError, setAccessError] = useState<string | null>(null)
  const [accessSuccess, setAccessSuccess] = useState<string | null>(null)

  // Загрузка данных мониторинга
  const loadMonitoring = async () => {
    try {
      setMonitoringLoading(true)
      const res = await axios.get<SystemMonitoringData>('/api/v1/admin/monitoring')
      setMonitoring(res.data)
    } catch (err) {
      console.error('Ошибка загрузки мониторинга:', err)
    } finally {
      setMonitoringLoading(false)
    }
  }

  // Загрузка администраторов
  const loadAdmins = async () => {
    try {
      setAdminsLoading(true)
      const res = await axios.get<AdminUserItem[]>('/api/v1/admin/users')
      setAdmins(res.data)
    } catch (err) {
      console.error('Ошибка загрузки пользователей:', err)
    } finally {
      setAdminsLoading(false)
    }
  }

  // Загрузка конфигурации БД
  const loadDbConfig = async () => {
    try {
      const res = await axios.get('/api/v1/admin/database/config')
      setDbConfig(res.data)
      setDbTestResult(null)
      setDbSaveResult(null)
    } catch (err) {
      console.error('Ошибка загрузки конфигурации БД:', err)
    }
  }

  // Тестирование соединения с БД
  const handleTestDbConnection = async () => {
    setTestingDb(true)
    setDbTestResult(null)
    setDbSaveResult(null)
    try {
      const res = await axios.post('/api/v1/admin/database/test', {
        host: dbConfig.host,
        port: Number(dbConfig.port),
        db_name: dbConfig.db_name,
        user: dbConfig.user,
        password: dbConfig.password,
      })
      if (res.data.success) {
        setDbTestResult({
          success: true,
          message: res.data.message || 'Соединение с базой данных успешно установлено',
        })
      } else {
        setDbTestResult({
          success: false,
          message: res.data.detail || 'Не удалось установить соединение',
        })
      }
    } catch (err: any) {
      setDbTestResult({
        success: false,
        message: err.response?.data?.detail || 'Ошибка сети при обращении к серверу',
      })
    } finally {
      setTestingDb(false)
    }
  }

  // Сохранение конфигурации БД
  const handleSaveDbConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingDb(true)
    setDbSaveResult(null)
    try {
      const res = await axios.post('/api/v1/admin/database/save', {
        host: dbConfig.host,
        port: Number(dbConfig.port),
        db_name: dbConfig.db_name,
        user: dbConfig.user,
        password: dbConfig.password,
      })
      if (res.data.success) {
        setDbSaveResult({
          success: true,
          message: res.data.message || 'Настройки сохранены. Пул соединений обновлен.',
        })
        await loadDbConfig()
      } else {
        setDbSaveResult({
          success: false,
          message: res.data.detail || 'Ошибка при сохранении конфигурации',
        })
      }
    } catch (err: any) {
      setDbSaveResult({
        success: false,
        message: err.response?.data?.detail || 'Ошибка при отправке запроса',
      })
    } finally {
      setSavingDb(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      loadMonitoring()
      loadAdmins()
      loadDbConfig()
      loadDisplaySettings()
      setAccessError(null)
      setAccessSuccess(null)
    }
  }, [isOpen])

  // Добавление пользователя в PostgreSQL с ролью, паролем и гранулярными правами
  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUsername.trim()) return
    setAccessError(null)
    setAccessSuccess(null)

    try {
      const res = await axios.post('/api/v1/admin/users/add', {
        username: newUsername.trim(),
        full_name: newFullName.trim() || undefined,
        role: newRole,
        password: newPassword.trim() || undefined,
        is_active: true,
        current_user: currentUser,
        permissions: newPermissions,
      })
      if (res.data.success) {
        setAccessSuccess(`Пользователь ${newUsername.trim()} сохранен в PostgreSQL`)
        setNewUsername('')
        setNewFullName('')
        setNewPassword('')
        await loadAdmins()
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setAccessError(err.response.data.detail)
      } else {
        setAccessError('Не удалось добавить пользователя')
      }
    }
  }

  // Смена роли или активности пользователя
  const handleUpdateUserMeta = async (
    targetUser: string,
    patch: { role?: string; is_active?: boolean }
  ) => {
    setAccessError(null)
    try {
      await axios.put(`/api/v1/admin/users/${targetUser}`, {
        current_user: currentUser,
        ...patch,
      })
      await loadAdmins()
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setAccessError(err.response.data.detail)
      } else {
        setAccessError('Не удалось обновить пользователя')
      }
    }
  }

  // Смена пароля пользователя
  const handleSaveUserPassword = async (targetUser: string) => {
    if (!passwordEditValue.trim() || passwordEditValue.trim().length < 4) {
      setAccessError('Пароль должен содержать минимум 4 символа')
      return
    }
    setAccessError(null)
    try {
      await axios.put(`/api/v1/admin/users/${targetUser}/password`, {
        current_user: currentUser,
        password: passwordEditValue.trim(),
      })
      setAccessSuccess(`Пароль пользователя ${targetUser} обновлен`)
      setPasswordEditUser(null)
      setPasswordEditValue('')
      await loadAdmins()
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setAccessError(err.response.data.detail)
      } else {
        setAccessError('Не удалось сменить пароль')
      }
    }
  }

  // Обновление конкретного права пользователя
  const handleTogglePermission = async (
    targetUser: string,
    currentPerms: AdminPermissions,
    key: keyof AdminPermissions
  ) => {
    const updated: AdminPermissions = {
      ...currentPerms,
      [key]: !currentPerms[key],
    }
    try {
      await axios.put(`/api/v1/admin/users/${targetUser}/permissions`, {
        current_user: currentUser,
        permissions: updated,
      })
      setAdmins((prev) =>
        prev.map((a) =>
          a.username.toLowerCase() === targetUser.toLowerCase()
            ? { ...a, permissions: updated }
            : a
        )
      )
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        alert(err.response.data.detail)
      } else {
        alert('Не удалось изменить права')
      }
    }
  }

  // Удаление пользователя
  const handleRemoveAdmin = async (usernameToRemove: string) => {
    if (!confirm(`Отозвать права администратора у пользователя ${usernameToRemove}?`)) return
    try {
      await axios.delete(`/api/v1/admin/users/${usernameToRemove}`, {
        params: { current_user: currentUser },
      })
      setAccessSuccess(`Пользователь ${usernameToRemove} удален`)
      await loadAdmins()
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.data?.detail) {
        setAccessError(err.response.data.detail)
      } else {
        setAccessError('Не удалось отозвать права')
      }
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn select-none">
      <div
        className={`relative w-full rounded-2xl border shadow-2xl flex flex-col transition-all duration-300 overflow-hidden ${
          activeTab === 'kiosk'
            ? 'max-w-6xl h-[92vh]'
            : 'max-w-4xl max-h-[92vh] h-[85vh]'
        } bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100`}
      >
        {/* Шапка админ-центра */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-sky-600 flex items-center justify-center text-white shadow-sm">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm uppercase tracking-wider text-slate-900 dark:text-white">
                  Административный центр
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  ARGUS V2
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Мониторинг сайта, управление правами и настройки киоска
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Навигационные вкладки */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-950/30 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'monitoring'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Мониторинг системы</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('access')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'access'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Права и доступ</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kiosk')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'kiosk'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Камера и биометрия</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('display_settings')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'display_settings'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Настройки табло</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('database')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              activeTab === 'database'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>База данных</span>
          </button>
        </div>

        {/* Тело модального окна */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          {/* ================= ВКЛАДКА 1: МОНИТОРИНГ ================= */}
          {activeTab === 'monitoring' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Текущее состояние инфраструктуры
                </span>
                <button
                  onClick={loadMonitoring}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3 h-3 ${monitoringLoading ? 'animate-spin' : ''}`} />
                  <span>Обновить</span>
                </button>
              </div>

              {monitoring && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Карточка 1: База данных */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-sky-500" />
                        <span className="text-xs font-bold">PostgreSQL</span>
                      </div>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Подключено
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>Всего занятий в расписании:</span>
                        <strong className="text-slate-900 dark:text-white">{monitoring.database.total_lessons}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Преподавателей кафедры:</span>
                        <strong className="text-slate-900 dark:text-white">{monitoring.database.total_department_teachers}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>С зарегистрированной биометрией:</span>
                        <strong className="text-emerald-600 dark:text-emerald-400">{monitoring.database.teachers_with_biometrics}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Карточка 2: Видеоаналитика и ИИ */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Camera className="w-4 h-4 text-emerald-500" />
                        <span className="text-xs font-bold">Камера и ИИ</span>
                      </div>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Активно
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>Детектор лиц:</span>
                        <strong className="text-slate-900 dark:text-white truncate max-w-[130px]" title={monitoring.vision.detector_model}>
                          {monitoring.vision.detector_model || "InsightFace SCRFD"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Распознавание:</span>
                        <strong className="text-slate-900 dark:text-white truncate max-w-[130px]" title={monitoring.vision.recognizer_model}>
                          {monitoring.vision.recognizer_model || "InsightFace ArcFace"}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Порог сходства:</span>
                        <strong className="text-slate-900 dark:text-white font-mono">{monitoring.vision.recognition_threshold}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Клиентов WebSocket:</span>
                        <strong className="text-slate-900 dark:text-white">{monitoring.vision.ws_active_clients}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Карточка 3: Статистика инфотабло */}
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-purple-500" />
                        <span className="text-xs font-bold">Инфотабло</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">
                        {monitoring.timestamp.split(' ')[1]}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                      <div className="flex justify-between">
                        <span>Подходов за сегодня:</span>
                        <strong className="text-slate-900 dark:text-white">{monitoring.kiosk_stats.total_today}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Активных преподавателей:</span>
                        <strong className="text-slate-900 dark:text-white">{monitoring.kiosk_stats.active_teachers_today}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Охват биометрии:</span>
                        <strong className="text-indigo-600 dark:text-indigo-400">{monitoring.kiosk_stats.biometrics_coverage_pct ?? 0}%</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Логи последних фиксаций */}
              <div className="mt-4 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-3 py-2 bg-slate-100/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    Последние распознавания преподавателей
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    Всего в выборке: {monitoring?.recent_logs?.length ?? 0}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-48 overflow-y-auto">
                  {monitoring?.recent_logs && monitoring.recent_logs.length > 0 ? (
                    monitoring.recent_logs.map((log) => (
                      <div
                        key={log.id}
                        className="px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {log.teacher_name}
                          </span>
                          {(log.military_rank || log.academic_degree) && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              {log.military_rank || log.academic_degree}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500 font-mono">
                          <span>Сходство: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{log.confidence}</strong></span>
                          <span>{formatArgusTimestamp(log.recognized_at)}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">
                      Пока нет зафиксированных подходов к инфотабло
                    </div>
                  )}
                </div>
              </div>

              {/* Системное окружение */}
              {monitoring?.system && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-slate-400" />
                    <span>ОС: <strong>{monitoring.system.os}</strong></span>
                  </div>
                  <div>
                    <span>Python: <strong>{monitoring.system.python}</strong></span>
                  </div>
                  <div>
                    <span>OpenCV DNN: <strong>{monitoring.system.opencv}</strong></span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= ВКЛАДКА 2: ПРАВА И ДОСТУП ================= */}
          {activeTab === 'access' && (
            <div className="space-y-4">
              {/* Форма добавления пользователя с ролью, паролем и чекбоксами прав */}
              <form onSubmit={handleAddAdmin} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  Создание / назначение пользователя системы (PostgreSQL)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Логин (ivanov.i.i)"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="ФИО (опционально)"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                  <select
                    value={newRole}
                    onChange={(e) => {
                      const r = e.target.value as 'owner' | 'admin' | 'editor' | 'viewer'
                      setNewRole(r)
                      if (r === 'owner' || r === 'admin') {
                        setNewPermissions({
                          can_view_admin: true,
                          can_edit_schedule: true,
                          can_manage_kiosk: true,
                          can_manage_theming: true,
                          can_view_kafedra: true,
                          can_view_journal: true,
                        })
                      } else if (r === 'editor') {
                        setNewPermissions({
                          can_view_admin: false,
                          can_edit_schedule: true,
                          can_manage_kiosk: false,
                          can_manage_theming: false,
                          can_view_kafedra: true,
                          can_view_journal: true,
                        })
                      } else {
                        setNewPermissions({
                          can_view_admin: false,
                          can_edit_schedule: false,
                          can_manage_kiosk: false,
                          can_manage_theming: false,
                          can_view_kafedra: false,
                          can_view_journal: false,
                        })
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="admin">Роль: Администратор (admin)</option>
                    <option value="editor">Роль: Редактор (editor)</option>
                    <option value="owner">Роль: Владелец (owner)</option>
                    <option value="viewer">Роль: Наблюдатель (viewer)</option>
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="Пароль (для локального входа)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition shrink-0"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Сохранить</span>
                    </button>
                  </div>
                </div>

                {/* Настройка прав при создании */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_view_admin}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_view_admin: e.target.checked })
                      }
                      className="rounded text-indigo-600 focus:ring-0"
                    />
                    <span>Просмотр админки</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_edit_schedule}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_edit_schedule: e.target.checked })
                      }
                      className="rounded text-indigo-600 focus:ring-0"
                    />
                    <span>Правка расписания</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_manage_kiosk}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_manage_kiosk: e.target.checked })
                      }
                      className="rounded text-indigo-600 focus:ring-0"
                    />
                    <span>Табло и камера</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_manage_theming}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_manage_theming: e.target.checked })
                      }
                      className="rounded text-indigo-600 focus:ring-0"
                    />
                    <span>Управление темами</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_view_kafedra}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_view_kafedra: e.target.checked })
                      }
                      className="rounded text-emerald-600 focus:ring-0"
                    />
                    <span>Личный состав</span>
                  </label>

                  <label className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPermissions.can_view_journal}
                      onChange={(e) =>
                        setNewPermissions({ ...newPermissions, can_view_journal: e.target.checked })
                      }
                      className="rounded text-sky-600 focus:ring-0"
                    />
                    <span>Электронный журнал</span>
                  </label>
                </div>

                {accessError && <div className="text-[11px] text-rose-500 font-semibold">{accessError}</div>}
                {accessSuccess && <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">{accessSuccess}</div>}
              </form>

              {/* Список текущих администраторов */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-100/80 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                  <span>Список пользователей ({admins.length})</span>
                  <button onClick={loadAdmins} className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition">
                    <RefreshCw className={`w-3.5 h-3.5 ${adminsLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {admins.map((admin) => (
                    <div
                      key={admin.username}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {admin.username}
                          </span>
                          {admin.full_name && admin.full_name !== admin.username && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              ({admin.full_name})
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              admin.is_superadmin || admin.role === 'owner'
                                ? 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800'
                                : admin.role === 'admin'
                                ? 'bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-800'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                            }`}
                          >
                            {admin.role || (admin.is_superadmin ? 'owner' : 'admin')}
                          </span>
                          {admin.is_active === false && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                              Отключен
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>Назначил: {admin.added_by} • {formatArgusTimestamp(admin.created_at)}</span>
                          {admin.has_password && (
                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                              <KeyRound className="w-3 h-3" />
                              Локальный пароль
                            </span>
                          )}
                        </div>
                        {passwordEditUser === admin.username && (
                          <div className="mt-2 flex items-center gap-1.5">
                            <input
                              type="password"
                              placeholder="Новый пароль (мин. 4 симв.)"
                              value={passwordEditValue}
                              onChange={(e) => setPasswordEditValue(e.target.value)}
                              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveUserPassword(admin.username)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                            >
                              Сохранить
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPasswordEditUser(null)
                                setPasswordEditValue('')
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-[11px]"
                            >
                              Отмена
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Чекбоксы разрешений */}
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_view_admin}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_view_admin')
                            }
                            className="rounded text-indigo-600 focus:ring-0"
                          />
                          <span>Админка</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_edit_schedule}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_edit_schedule')
                            }
                            className="rounded text-indigo-600 focus:ring-0"
                          />
                          <span>Расписание</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_manage_kiosk}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_manage_kiosk')
                            }
                            className="rounded text-indigo-600 focus:ring-0"
                          />
                          <span>Камера</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_manage_theming}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_manage_theming')
                            }
                            className="rounded text-indigo-600 focus:ring-0"
                          />
                          <span>Темы</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_view_kafedra}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_view_kafedra')
                            }
                            className="rounded text-emerald-600 focus:ring-0"
                          />
                          <span>Личный состав</span>
                        </label>

                        <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={admin.is_superadmin}
                            checked={admin.permissions.can_view_journal}
                            onChange={() =>
                              handleTogglePermission(admin.username, admin.permissions, 'can_view_journal')
                            }
                            className="rounded text-sky-600 focus:ring-0"
                          />
                          <span>Электронный журнал</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => {
                            setPasswordEditUser(admin.username)
                            setPasswordEditValue('')
                          }}
                          className="p-1.5 text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                          title="Сменить пароль"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>

                        {!admin.is_superadmin && (
                          <>
                            <select
                              value={admin.role || 'admin'}
                              onChange={(e) => handleUpdateUserMeta(admin.username, { role: e.target.value })}
                              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                              title="Роль пользователя"
                            >
                              <option value="admin">admin</option>
                              <option value="editor">editor</option>
                              <option value="viewer">viewer</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateUserMeta(admin.username, { is_active: admin.is_active === false })
                              }
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                                admin.is_active === false
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                              title={admin.is_active === false ? 'Активировать' : 'Отключить'}
                            >
                              {admin.is_active === false ? 'Вкл' : 'Откл'}
                            </button>

                            <button
                              onClick={() => handleRemoveAdmin(admin.username)}
                              className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition ml-1"
                              title="Удалить пользователя"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= ВКЛАДКА 4: ТАБЛО И КАМЕРА ================= */}
          {activeTab === 'kiosk' && (
            <div className="h-full">
              <AdminKioskTab onClose={onClose} />
            </div>
          )}

          {/* ================= ВКЛАДКА: НАСТРОЙКИ ТАБЛО И РАСПИСАНИЯ ================= */}
          {activeTab === 'display_settings' && (
            <form onSubmit={handleSaveDisplaySettings} className="space-y-4 max-w-2xl mx-auto py-2">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>Глобальные параметры табло и расписания</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Параметры сохраняются в базе данных PostgreSQL и применяются в реальном времени на всех экранах табло (/display) и странице расписания (/)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadDisplaySettings}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3 h-3 ${displaySettingsLoading ? 'animate-spin' : ''}`} />
                  <span>Обновить</span>
                </button>
              </div>

              {/* Блок: Автопрокрутка табло (/display) */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3.5 shadow-sm">
                <div className="flex items-center gap-2">
                  <Play className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Автопрокрутка табло (/display)
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Автоматическая прокрутка списка преподавателей
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      При выключении табло зафиксировано на первом экране и не скроллится
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={kioskDisplaySettings.carousel_active !== false}
                    onChange={(e) =>
                      setKioskDisplaySettings({
                        ...kioskDisplaySettings,
                        carousel_active: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Интервал шага автопрокрутки (в секундах)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={30}
                    step={1}
                    disabled={kioskDisplaySettings.carousel_active === false}
                    value={kioskDisplaySettings.carousel_interval ?? 6}
                    onChange={(e) =>
                      setKioskDisplaySettings({
                        ...kioskDisplaySettings,
                        carousel_interval: parseInt(e.target.value, 10) || 6,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-slate-800 font-mono focus:outline-none focus:border-sky-500"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Диапазон: от 3 до 30 секунд. Рекомендуемое значение: 6 сек. При выключенном тумблере поле блокируется.
                  </span>
                </div>
              </div>

              {/* Блок: Сетка расписания */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Сетка расписания
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Порядок отображения дней недели:
                  </label>
                  <select
                    value={kioskDisplaySettings.start_day_mode || 'today'}
                    onChange={(e) =>
                      setKioskDisplaySettings({
                        ...kioskDisplaySettings,
                        start_day_mode: e.target.value as 'today' | 'monday',
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="today">Начиная с сегодняшнего дня (с циклическим сдвигом)</option>
                    <option value="monday">Классический (строго с понедельника по субботу)</option>
                  </select>
                </div>
              </div>

              {/* Блок: Масштабирование и шрифт */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-sm">
                <div className="flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                    Масштабирование и шрифт
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Размер текста на табло (/display):
                    </label>
                    <select
                      value={kioskDisplaySettings.font_scale_display || kioskDisplaySettings.font_scale || 'normal'}
                      onChange={(e) =>
                        setKioskDisplaySettings({
                          ...kioskDisplaySettings,
                          font_scale_display: e.target.value as 'compact' | 'normal' | 'large',
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="compact">Компактный (мелкий)</option>
                      <option value="normal">Стандартный</option>
                      <option value="large">Увеличенный (для ТВ и больших мониторов)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Размер текста в расписании (/):
                    </label>
                    <select
                      value={kioskDisplaySettings.font_scale_schedule || kioskDisplaySettings.font_scale || 'normal'}
                      onChange={(e) =>
                        setKioskDisplaySettings({
                          ...kioskDisplaySettings,
                          font_scale_schedule: e.target.value as 'compact' | 'normal' | 'large',
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="compact">Компактный (для ноутбуков)</option>
                      <option value="normal">Стандартный</option>
                      <option value="large">Крупный</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Статус и кнопка сохранения */}
              {displaySettingsSavedMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{displaySettingsSavedMsg}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={displaySettingsSaving}
                  className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-bold text-xs text-white transition flex items-center justify-center gap-2 shadow-md shadow-sky-600/20 disabled:opacity-50"
                >
                  {displaySettingsSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Сохранить параметры</span>
                </button>
              </div>
            </form>
          )}

          {/* ================= ВКЛАДКА 5: БАЗА ДАННЫХ ================= */}
          {activeTab === 'database' && (
            <div className="space-y-5 max-w-2xl mx-auto py-2">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-amber-500" />
                    <span>Параметры подключения к PostgreSQL</span>
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Настройка хоста, порта и учетных данных с горячим перезапуском пула соединений без входа в контейнер.
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${
                    dbConfig.is_custom
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {dbConfig.is_custom ? 'Конфигурация data/db_config.json' : 'По умолчанию (.env)'}
                </span>
              </div>

              {/* Уведомление о проверке подключения */}
              {dbTestResult && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                    dbTestResult.success
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {dbTestResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span>{dbTestResult.message}</span>
                </div>
              )}

              {/* Уведомление о сохранении */}
              {dbSaveResult && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                    dbSaveResult.success
                      ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-300'
                      : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  {dbSaveResult.success ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span>{dbSaveResult.message}</span>
                </div>
              )}

              {/* Форма параметров */}
              <form onSubmit={handleSaveDbConfig} className="space-y-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Хост сервера
                      </label>
                      <input
                        type="text"
                        required
                        value={dbConfig.host}
                        onChange={(e) => setDbConfig({ ...dbConfig, host: e.target.value })}
                        placeholder="localhost или 192.168.1.100"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Порт
                      </label>
                      <input
                        type="number"
                        required
                        value={dbConfig.port}
                        onChange={(e) => setDbConfig({ ...dbConfig, port: Number(e.target.value) || 5432 })}
                        placeholder="5432"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Имя базы данных
                      </label>
                      <input
                        type="text"
                        required
                        value={dbConfig.db_name}
                        onChange={(e) => setDbConfig({ ...dbConfig, db_name: e.target.value })}
                        placeholder="organaizer12"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Пользователь
                      </label>
                      <input
                        type="text"
                        required
                        value={dbConfig.user}
                        onChange={(e) => setDbConfig({ ...dbConfig, user: e.target.value })}
                        placeholder="postgres"
                        className="w-full px-3 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Пароль
                    </label>
                    <div className="relative">
                      <input
                        type={showDbPassword ? 'text' : 'password'}
                        value={dbConfig.password}
                        onChange={(e) => setDbConfig({ ...dbConfig, password: e.target.value })}
                        placeholder="Введите новый пароль или оставьте без изменений"
                        className="w-full pl-3 pr-10 py-2 rounded-xl border text-xs bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDbPassword(!showDbPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition p-1"
                        title={showDbPassword ? 'Скрыть пароль' : 'Показать пароль'}
                      >
                        {showDbPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 block">
                      Если пароль не меняется, оставьте значение без изменений.
                    </span>
                  </div>
                </div>

                {/* Блок управления */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleTestDbConnection}
                    disabled={testingDb || savingDb}
                    className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-2 transition disabled:opacity-50"
                  >
                    {testingDb ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-500" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                    )}
                    <span>{testingDb ? 'Проверка связи...' : 'Проверить подключение'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={testingDb || savingDb}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center gap-2 transition shadow-sm disabled:opacity-50"
                  >
                    {savingDb ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{savingDb ? 'Сохранение и перезапуск пула...' : 'Сохранить и применить'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
