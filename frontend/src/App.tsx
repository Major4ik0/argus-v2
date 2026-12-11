import { argusCalendarDate, argusNow, formatArgusTime, formatArgusTimestamp } from './utils/argusTime'
import React, { useEffect, useState, useMemo, useRef, lazy, Suspense } from 'react'
import axios from 'axios'
import type { ReferencesData, ScheduleEvent, KioskSettings } from './types/schedule'
import {
  ackMissedErrors,
  fetchKioskSettings,
  fetchMyNotifications,
  markNotificationsRead,
  type MissedErrorItem,
  type TeacherNotificationItem,
} from './api'
import type { AdminTabKey } from './components/admin/types'
import { useKioskEvent } from './context/WebSocketContext'
import { ModernCard } from './components/ModernCard'
import type { FacultyItem } from './components/FacultyColorsModal'
import {
  MONTH_NAMES,
  WEEKDAYS,
  getTeacherColor,
  getEventPairIndex,
} from './utils/scheduleHelpers'

const FacultyColorsModal = lazy(() =>
  import('./components/FacultyColorsModal').then((m) => ({ default: m.FacultyColorsModal }))
)
const LoginPage = lazy(() =>
  import('./components/LoginPage').then((m) => ({ default: m.LoginPage }))
)
const AdminPanel = lazy(() => import('./pages/AdminPanel'))
const LessonModal = lazy(() => import('./components/LessonModal'))
const SwapModal = lazy(() => import('./components/SwapModal'))
const ExcelImportModal = lazy(() => import('./components/ExcelImportModal'))
const WorkloadModal = lazy(() => import('./components/WorkloadModal'))
const KioskDisplay = lazy(() =>
  import('./components/KioskDisplay').then((m) => ({ default: m.KioskDisplay }))
)
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Download,
  Filter,
  RefreshCw,
  Search,
  Layers,
  BookOpen,
  CheckCircle2,
  Circle,
  Sparkles,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Maximize2,
  Minimize2,
  Navigation,
  LogOut,
  Shield,
  Calendar,
  ClipboardPaste,
  X,
  Plus,
  ArrowLeftRight,
  FileSpreadsheet,
  BarChart3,
  Printer,
  Tv,
  GraduationCap,
  Sun,
  Moon,
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  Laptop,
} from 'lucide-react'

export function App({ timeZone }: { timeZone: string }) {
  // Прямой переход на автономное информационное табло для монитора
  if (typeof window !== 'undefined' && (window.location.pathname === '/display' || window.location.pathname === '/kiosk')) {
    return (
      <Suspense fallback={<div className="fixed inset-0 bg-slate-950" />}>
        <KioskDisplay timeZone={timeZone} />
      </Suspense>
    )
  }

  // Прямой переход на автономную панель управления администратора
  if (typeof window !== 'undefined' && window.location.pathname === '/admin') {
    let savedPerms: any = null
    try {
      const raw = localStorage.getItem('user_permissions')
      savedPerms = raw ? JSON.parse(raw) : null
    } catch {
      savedPerms = null
    }
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-100" />}>
        <AdminPanel
          currentUser={localStorage.getItem('current_username') || ''}
          currentUserRole={localStorage.getItem('exact_role') || localStorage.getItem('user_role') || 'user'}
          userPermissions={savedPerms}
        />
      </Suspense>
    )
  }

  const [currentPage, setCurrentPage] = useState<'login' | 'schedule'>(() => {
    const tok = localStorage.getItem('auth_token')
    if (tok === 'dev_token') {
      localStorage.removeItem('auth_token')
      return 'login'
    }
    return tok ? 'schedule' : 'login'
  })

  const [userRole, setUserRole] = useState<'user' | 'admin'>(() => {
    return (localStorage.getItem('user_role') as 'user' | 'admin') || 'user'
  })

  const [isSuperAdmin, setIsSuperAdmin] = useState<boolean>(() => {
    return localStorage.getItem('is_superadmin') === 'true'
  })

  const [currentUsername, setCurrentUsername] = useState<string>(() => {
    return localStorage.getItem('current_username') || ''
  })

  // Глобальные настройки табло и расписания
  const [kioskSettings, setKioskSettings] = useState<KioskSettings | null>(null)
  const settingsMessage = useKioskEvent('SETTINGS_UPDATED')
  const scheduleMessage = useKioskEvent('SCHEDULE_UPDATED')
  const notificationMessage = useKioskEvent('TEACHER_NOTIFICATION')

  useEffect(() => {
    fetchKioskSettings()
      .then((s) => {
        if (s) setKioskSettings(s)
      })
      .catch(() => {})

    const handleSettingsUpdate = (e: any) => {
      if (e?.detail) {
        setKioskSettings((prev) => ({ ...prev, ...e.detail }))
      }
    }
    window.addEventListener('kiosk_settings_updated', handleSettingsUpdate)

    return () => {
      window.removeEventListener('kiosk_settings_updated', handleSettingsUpdate)
    }
  }, [])

  useEffect(() => {
    if (settingsMessage?.event === 'SETTINGS_UPDATED' && settingsMessage?.settings) {
      setKioskSettings((prev) => ({ ...prev, ...settingsMessage.settings }))
    }
  }, [settingsMessage])

  // Модальные окна
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false)
  const [gameHubUnlocked, setGameHubUnlocked] = useState(false)
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false)
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = useState(false)
  const [isWorkloadModalOpen, setIsWorkloadModalOpen] = useState(false)



  // Универсальное модальное окно пары
  const [lessonModalConfig, setLessonModalConfig] = useState<{
    isOpen: boolean
    mode: 'create' | 'edit'
    event?: ScheduleEvent | null
    defaultTeacherId?: number
    defaultDate?: string
    defaultPeriodId?: number
  }>({
    isOpen: false,
    mode: 'create',
    event: null,
  })

  // Режим и окно оперативных замен
  const [isSwapMode, setIsSwapMode] = useState(false)
  const [swapModalConfig, setSwapModalConfig] = useState<{
    isOpen: boolean
    event: ScheduleEvent | null
  }>({
    isOpen: false,
    event: null,
  })

  // Выделенная пара и буфер обмена
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null)
  const [selectedCell, setSelectedCell] = useState<{ teacherId: number; date: string; period: number } | null>(null)
  const [clipboard, setClipboard] = useState<{ mode: 'copy' | 'cut'; event: ScheduleEvent } | null>(null)

  // Состояние Drag-and-Drop
  const [draggedEvent, setDraggedEvent] = useState<ScheduleEvent | null>(null)
  const [dragOverCellKey, setDragOverCellKey] = useState<string | null>(null)

  // Данные расписания
  const [refs, setRefs] = useState<ReferencesData | null>(null)
  const [selectedTeachers, setSelectedTeachers] = useState<number[]>([])
  const [events, setEvents] = useState<ScheduleEvent[]>([])
  const [loading, setLoading] = useState(false)

  // Режимы интерфейса
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isDense, setIsDense] = useState(false)
  const [collapsedTeachers, setCollapsedTeachers] = useState<Set<number>>(new Set())
  const [highlightedTeacherId, setHighlightedTeacherId] = useState<number | null>(null)

  // Цвета кафедр
  const [facultiesList, setFacultiesList] = useState<FacultyItem[]>([])
  const [isColorsModalOpen, setIsColorsModalOpen] = useState(false)

  // Дата
  const [selectedDate, setCurrentDate] = useState<Date | null>(null)
  const currentDate = selectedDate ?? argusCalendarDate()
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const [activeCategory, setActiveCategory] = useState<'all' | '1' | '2'>('all')
  const [search, setSearch] = useState('')

  const tableContainerRef = useRef<HTMLDivElement>(null)

  const loadFacultyColors = async () => {
    try {
      const res = await axios.get<FacultyItem[]>('/api/v1/colors/faculties')
      setFacultiesList(res.data)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    loadFacultyColors()
  }, [])

  useEffect(() => {
    if (isAdminModalOpen) {
      document.title = 'АРГУС — Панель управления'
    } else {
      document.title = 'АРГУС — Расписание кафедры'
    }
  }, [isAdminModalOpen])

  const facultyColorsMap = useMemo(() => {
    const map: Record<number, string> = {}
    facultiesList.forEach((f) => {
      map[f.idfaculty] = f.color
    })
    return map
  }, [facultiesList])

  // Карта сопоставления ФИО преподавателя с его ID
  const teacherNameToIdMap = useMemo(() => {
    const map = new Map<string, number>()
    if (refs?.teachers) {
      for (const t of refs.teachers) {
        map.set(t.full_name, t.id)
      }
    }
    return map
  }, [refs?.teachers])

  // Индексирование событий расписания O(1) для мгновенной отрисовки без подвисаний (5000+ ячеек)
  const eventsMap = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>()
    for (const e of events) {
      const pIdx = getEventPairIndex(e)
      const tIds = new Set<number>()
      if (e.teacher_mid) tIds.add(e.teacher_mid)
      if (e.teacher_id) tIds.add(e.teacher_id)
      if (e.all_teacher_mids) {
        for (const mid of e.all_teacher_mids) tIds.add(mid)
      }
      if (e.teacher_name && teacherNameToIdMap.has(e.teacher_name)) {
        tIds.add(teacherNameToIdMap.get(e.teacher_name)!)
      }
      if (e.all_teachers) {
        for (const name of e.all_teachers) {
          if (teacherNameToIdMap.has(name)) {
            tIds.add(teacherNameToIdMap.get(name)!)
          }
        }
      }
      for (const tId of tIds) {
        const key = `${tId}_${e.event_date}_${pIdx}`
        const arr = map.get(key)
        if (arr) {
          arr.push(e)
        } else {
          map.set(key, [e])
        }
      }
    }
    return map
  }, [events, teacherNameToIdMap])

  // Предварительный подсчет количества пар за месяц для каждого преподавателя
  const teacherEventsCountMap = useMemo(() => {
    const map = new Map<number, number>()
    for (const e of events) {
      const tIds = new Set<number>()
      if (e.teacher_mid) tIds.add(e.teacher_mid)
      if (e.teacher_id) tIds.add(e.teacher_id)
      if (e.all_teacher_mids) {
        for (const mid of e.all_teacher_mids) tIds.add(mid)
      }
      if (e.teacher_name && teacherNameToIdMap.has(e.teacher_name)) {
        tIds.add(teacherNameToIdMap.get(e.teacher_name)!)
      }
      if (e.all_teachers) {
        for (const name of e.all_teachers) {
          if (teacherNameToIdMap.has(name)) {
            tIds.add(teacherNameToIdMap.get(name)!)
          }
        }
      }
      for (const tId of tIds) {
        map.set(tId, (map.get(tId) || 0) + 1)
      }
    }
    return map
  }, [events, teacherNameToIdMap])

  useEffect(() => {
    axios
      .get<ReferencesData>('/api/v1/references/all')
      .then((res) => {
        setRefs(res.data)
        if (res.data.teachers?.length > 0) {
          setSelectedTeachers(res.data.teachers.map((t) => t.id))
        }
      })
      .catch((err) => console.error(err))
  }, [])

  const loadSchedule = async () => {
    if (selectedTeachers.length === 0) {
      setEvents([])
      return
    }
    try {
      setLoading(true)
      const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`
      const res = await axios.get<ScheduleEvent[]>('/api/v1/schedule/calendar', {
        params: {
          month: monthStr,
          teachers: selectedTeachers.join(','),
        },
      })
      const data = Array.isArray(res.data) ? res.data : []
      setEvents(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (currentPage === 'schedule') {
      loadSchedule()
    }
  }, [year, month, selectedTeachers, currentPage])

  const loadScheduleRef = useRef(loadSchedule)
  loadScheduleRef.current = loadSchedule

  useEffect(() => {
    if (scheduleMessage?.event === 'SCHEDULE_UPDATED') {
      loadScheduleRef.current()
    }
  }, [scheduleMessage])

  useEffect(() => {
    const onLocalScheduleUpdated = () => {
      loadScheduleRef.current()
    }
    window.addEventListener('schedule_updated', onLocalScheduleUpdated)
    return () => window.removeEventListener('schedule_updated', onLocalScheduleUpdated)
  }, [])

  const daysInMonth = useMemo(() => {
    return new Date(year, month + 1, 0).getDate()
  }, [year, month])

  const daysList = useMemo(() => {
    const list = []
    const now = argusCalendarDate()
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d)
      const dayOfWeek = dt.getDay()
      const weekdayName = WEEKDAYS[dayOfWeek]
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
      const isSunday = dayOfWeek === 0
      const isToday =
        now.getFullYear() === year && now.getMonth() === month && now.getDate() === d
      list.push({ day: d, weekdayName, dayOfWeek, isWeekend, isSunday, isToday })
    }
    return list
  }, [year, month, daysInMonth])

  const scheduleFontScale =
    kioskSettings?.font_scale_schedule || kioskSettings?.font_scale || 'normal'

  const columnWidthClass = useMemo(() => {
    switch (scheduleFontScale) {
      case 'compact':
        return 'w-[130px] min-w-[130px] max-w-[130px]'
      case 'large':
        return 'w-[160px] min-w-[160px] max-w-[160px]'
      case 'normal':
      default:
        return 'w-[145px] min-w-[145px] max-w-[145px]'
    }
  }, [scheduleFontScale])

  const scrollToTodayColumn = () => {
    const now = argusCalendarDate()
    const isCurrentRealMonth = now.getFullYear() === year && now.getMonth() === month
    if (!isCurrentRealMonth || !tableContainerRef.current) return

    const container = tableContainerRef.current
    const todayHeader = document.getElementById('today-column-header')
    if (todayHeader) {
      const targetLeft = todayHeader.offsetLeft - 96 - 30
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' })
    } else {
      const colWidth = scheduleFontScale === 'compact' ? 130 : scheduleFontScale === 'large' ? 160 : 145
      const targetScroll = Math.max(0, (now.getDate() - 2) * colWidth)
      container.scrollTo({ left: targetScroll, behavior: 'smooth' })
    }
  }

  const scrollToTargetColumn = () => {
    const now = argusCalendarDate()
    const isCurrentRealMonth = now.getFullYear() === year && now.getMonth() === month
    if (!isCurrentRealMonth || !tableContainerRef.current) return

    if (kioskSettings?.start_day_mode === 'monday') {
      // Ищем понедельник текущей недели
      const dayOfWeek = now.getDay() // 0 - Вс, 1 - Пн ... 6 - Сб
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
      const mondayDate = new Date(now)
      mondayDate.setDate(now.getDate() + diffToMonday)

      const targetDay = mondayDate.getMonth() === month ? mondayDate.getDate() : 1
      scrollToDay(targetDay)
    } else {
      scrollToTodayColumn()
    }
  }

  useEffect(() => {
    const now = argusCalendarDate()
    const isCurrentRealMonth = now.getFullYear() === year && now.getMonth() === month
    if (isCurrentRealMonth && selectedTeachers.length > 0 && currentPage === 'schedule') {
      const timer = setTimeout(() => {
        scrollToTargetColumn()
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [year, month, selectedTeachers.length, currentPage, kioskSettings?.start_day_mode])

  const filteredTeachers = useMemo(() => {
    if (!refs?.teachers) return []
    return refs.teachers.filter((t) => {
      const matchCat =
        activeCategory === 'all' || String(t.category) === activeCategory
      const matchSearch = t.full_name.toLowerCase().includes(search.toLowerCase())
      return matchCat && matchSearch
    })
  }, [refs, activeCategory, search])

  const scrollTable = (offsetPx: number) => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollBy({ left: offsetPx, behavior: 'smooth' })
    }
  }

  const scrollToDay = (dayNumber: number) => {
    if (tableContainerRef.current) {
      const colWidth = scheduleFontScale === 'compact' ? 130 : scheduleFontScale === 'large' ? 160 : 145
      const targetScroll = Math.max(0, (dayNumber - 1) * colWidth)
      tableContainerRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' })
    }
  }

  const scrollToTeacher = (teacherId: number) => {
    if (!selectedTeachers.includes(teacherId)) {
      setSelectedTeachers((prev) => [...prev, teacherId])
    }

    if (collapsedTeachers.has(teacherId)) {
      setCollapsedTeachers((prev) => {
        const next = new Set(prev)
        next.delete(teacherId)
        return next
      })
    }

    setTimeout(() => {
      const container = tableContainerRef.current
      const target = document.getElementById(`teacher-row-${teacherId}`)
      if (container && target) {
        const containerRect = container.getBoundingClientRect()
        const targetRect = target.getBoundingClientRect()
        const topOffset = targetRect.top - containerRect.top + container.scrollTop - 42

        container.scrollTo({
          top: Math.max(0, topOffset),
          behavior: 'smooth',
        })

        setHighlightedTeacherId(teacherId)
        setTimeout(() => setHighlightedTeacherId(null), 1800)
      }
    }, 80)
  }

  const toggleTeacher = (id: number) => {
    setSelectedTeachers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const toggleCollapseTeacher = (id: number) => {
    setCollapsedTeachers((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const collapseAllTeachers = () => {
    setCollapsedTeachers(new Set(selectedTeachers))
  }

  const expandAllTeachers = () => {
    setCollapsedTeachers(new Set())
  }

  const jumpToSpecificDate = (dateStr: string) => {
    if (!dateStr) return
    const [y, m, d] = dateStr.split('-').map(Number)
    setCurrentDate(new Date(y, m - 1, 1))
    setIsDatePickerOpen(false)

    setTimeout(() => {
      if (tableContainerRef.current) {
        const targetScroll = Math.max(0, (d - 1) * 145)
        tableContainerRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' })
      }
    }, 200)
  }

  // Операции над парами
  const handleOpenSwap = (event: ScheduleEvent) => {
    setSwapModalConfig({
      isOpen: true,
      event,
    })
  }

  const handleCopy = (event: ScheduleEvent) => {
    setClipboard({ mode: 'copy', event })
  }

  const handleCut = (event: ScheduleEvent) => {
    setClipboard({ mode: 'cut', event })
  }

  const handleDeleteFast = async (eventId: number) => {
    if (!confirm('Удалить эту пару?')) return
    try {
      await axios.delete(`/api/v1/schedule/events/${eventId}`)
      setSelectedEvent(null)
      await loadSchedule()
    } catch {
      alert('Ошибка при удалении пары')
    }
  }

  const handlePaste = async (targetTeacherId: number, targetDate: string, targetPeriod: number) => {
    if (!clipboard) return
    const originalEvent = clipboard.event
    const originalEventId = originalEvent.schedule_id || originalEvent.sheid || 0

    try {
      if (clipboard.mode === 'cut') {
        await axios.post('/api/v1/schedule/events/move', {
          event_id: originalEventId,
          target_teacher_id: targetTeacherId,
          target_date: targetDate,
          target_period_id: targetPeriod,
        })
        setClipboard(null)
      } else {
        await axios.post('/api/v1/schedule/events', {
          teacher_id: targetTeacherId,
          event_date: targetDate,
          period_id: targetPeriod,
          subject_name: originalEvent.subject_name,
          group_name: originalEvent.group_name,
          classroom: originalEvent.classroom || '',
          faculty_id: originalEvent.idfaculty || 1,
        })
      }
      await loadSchedule()
    } catch {
      alert('Ошибка при вставке пары')
    }
  }

  // Реализация Drag-and-Drop
  const handleDragStart = (_e: React.DragEvent, event: ScheduleEvent) => {
    setDraggedEvent(event)
  }

  const handleDragOver = (e: React.DragEvent, cellKey: string) => {
    if (draggedEvent) {
      e.preventDefault()
      setDragOverCellKey(cellKey)
    }
  }

  const handleDragLeave = () => {
    setDragOverCellKey(null)
  }

  const handleDrop = async (targetTeacherId: number, targetDate: string, targetPeriod: number) => {
    if (!draggedEvent) return
    setDragOverCellKey(null)

    const eventId = draggedEvent.schedule_id || draggedEvent.sheid || 0
    try {
      await axios.post('/api/v1/schedule/events/move', {
        event_id: eventId,
        target_teacher_id: targetTeacherId,
        target_date: targetDate,
        target_period_id: targetPeriod,
      })
      setDraggedEvent(null)
      await loadSchedule()
    } catch {
      alert('Не удалось переместить пару')
    }
  }

  // Горячие клавиши (Ctrl+C, Ctrl+X, Ctrl+V, Delete, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Игнорируем нажатия, если открыты модальные окна или фокус в инпутах
      const activeTag = document.activeElement?.tagName.toLowerCase()
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
        return
      }

      const isCmdOrCtrl = e.metaKey || e.ctrlKey

      // Ctrl + C (Копировать выбранную пару)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'c' && selectedEvent) {
        e.preventDefault()
        handleCopy(selectedEvent)
      }

      // Ctrl + X (Вырезать выбранную пару)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'x' && selectedEvent) {
        e.preventDefault()
        handleCut(selectedEvent)
      }

      // Ctrl + V (Вставить в выбранную ячейку)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'v' && selectedCell && clipboard) {
        e.preventDefault()
        handlePaste(selectedCell.teacherId, selectedCell.date, selectedCell.period)
      }

      // Delete или Backspace (Удалить выбранную пару)
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedEvent) {
        e.preventDefault()
        const id = selectedEvent.schedule_id || selectedEvent.sheid || 0
        handleDeleteFast(id)
      }

      // Escape (Сбросить выделение)
      if (e.key === 'Escape') {
        setSelectedEvent(null)
        setClipboard(null)
        setIsProfileMenuOpen(false)
        setIsDatePickerOpen(false)
        setIsSwapMode(false)
        setSwapModalConfig({ isOpen: false, event: null })
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedEvent, selectedCell, clipboard])

  // Независимая тема основного сайта ('light' | 'dark')
  const [siteTheme, setSiteTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('site_theme') as 'light' | 'dark') || 'light'
  })

  useEffect(() => {
    if (siteTheme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('site_theme', siteTheme)
  }, [siteTheme])

  const [exactRole, setExactRole] = useState<string>(() => {
    return localStorage.getItem('exact_role') || localStorage.getItem('user_role') || 'user'
  })

  const [adminInitialTab, setAdminInitialTab] = useState<AdminTabKey | undefined>(undefined)

  // Модалка пропущенных ошибок при входе (для root и admin)
  const [missedErrorsModal, setMissedErrorsModal] = useState<MissedErrorItem[]>([])

  // Персональные уведомления преподавателя (строгая привязка к доверенному ПК по логину)
  const [trustedPcOwner, setTrustedPcOwner] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('argus_trusted_pc_binding')
      if (!raw) return ''
      const parsed = JSON.parse(raw)
      return parsed && parsed.token && parsed.username ? String(parsed.username).toLowerCase() : ''
    } catch {
      return ''
    }
  })
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false)
  const [notificationsList, setNotificationsList] = useState<TeacherNotificationItem[]>([])
  const [unreadNotifCount, setUnreadNotifCount] = useState(0)
  const notifiedIds = useRef<Set<number> | null>(null)
  const [notifToast, setNotifToast] = useState<TeacherNotificationItem | null>(null)

  const normalizedLogin = (currentUsername || '').trim().toLowerCase()
  const isAuthenticatedAccount = Boolean(
    normalizedLogin && normalizedLogin !== 'гость' && localStorage.getItem('auth_token') !== 'guest_session'
  )
  const isPcTrustedForUser = Boolean(
    isAuthenticatedAccount && trustedPcOwner && trustedPcOwner === normalizedLogin
  )

  const handleTrustThisPc = async () => {
    if (!isAuthenticatedAccount) return
    const randomToken =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(
      'argus_trusted_pc_binding',
      JSON.stringify({ username: normalizedLogin, token: randomToken, boundAt: new Date().toISOString() })
    )
    setTrustedPcOwner(normalizedLogin)

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        await Notification.requestPermission()
      } catch {
        // Игнорируем отказ браузера
      }
    }
  }

  const handleUntrustThisPc = () => {
    localStorage.removeItem('argus_trusted_pc_binding')
    setTrustedPcOwner('')
    setNotificationsList([])
    setUnreadNotifCount(0)
  }

  useEffect(() => {
    notifiedIds.current = null
    if (!isPcTrustedForUser) {
      setNotificationsList([])
      setUnreadNotifCount(0)
      setNotifToast(null)
    }
  }, [isPcTrustedForUser, normalizedLogin])

  useEffect(() => {
    if (!isPcTrustedForUser) return
    const request = new AbortController()

    async function refreshNotifications() {
      try {
        const res = await fetchMyNotifications(30, request.signal)
        if (request.signal.aborted) return
        const items = res.items || []
        const previous = notifiedIds.current
        notifiedIds.current = new Set(items.map(item => item.id))
        setNotificationsList(items)
        setUnreadNotifCount(res.unread_count || 0)
        const latest = previous && items.find(item => !item.is_read && !previous.has(item.id))
        if (latest) {
          setNotifToast(latest)
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(latest.title, { body: latest.message })
            } catch {
              // Браузер заблокировал нативное уведомление
            }
          }
        }
      } catch {
        // Не мешаем работе интерфейса при сетевом сбое
      }
    }

    // Последовательность событий при импорте Excel объединяется в один запрос.
    const refreshTimer = setTimeout(refreshNotifications, notificationMessage ? 150 : 0)
    return () => {
      request.abort()
      clearTimeout(refreshTimer)
    }
  }, [notificationMessage, isPcTrustedForUser, normalizedLogin])

  useEffect(() => {
    if (!notifToast) return
    const hideToast = setTimeout(() => setNotifToast(null), 7000)
    return () => clearTimeout(hideToast)
  }, [notifToast])

  // Гранулярные права пользователя
  const [userPermissions, setUserPermissions] = useState<any>(() => {
    try {
      const raw = localStorage.getItem('user_permissions')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })

  const syncMyPermissions = () => {
    const token = localStorage.getItem('auth_token')
    if (!token || token === 'guest_session' || token === 'dev_token') {
      return
    }
    axios
      .get('/api/v1/admin/me/permissions', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        if (res.data?.authenticated && res.data?.permissions) {
          const nextRole = res.data.is_admin ? 'admin' : 'user'
          const nextExactRole = res.data.role || nextRole
          const nextSuper = Boolean(res.data.is_superadmin)
          setUserRole(nextRole)
          setExactRole(nextExactRole)
          setIsSuperAdmin(nextSuper)
          setUserPermissions(res.data.permissions)
          localStorage.setItem('user_role', nextRole)
          localStorage.setItem('exact_role', nextExactRole)
          localStorage.setItem('is_superadmin', String(nextSuper))
          localStorage.setItem('user_permissions', JSON.stringify(res.data.permissions))
          if (Array.isArray(res.data.missed_errors) && res.data.missed_errors.length > 0) {
            setMissedErrorsModal(res.data.missed_errors)
          }
        } else if (res.data && res.data.authenticated === false) {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('user_permissions')
          setCurrentPage('login')
        }
      })
      .catch(() => {})
  }

  // Синхронизация темы оформления и прав пользователя с сервера
  useEffect(() => {
    fetch('/api/v1/admin/settings')
      .then((r) => r.json())
      .then((data) => {
        if (data?.site_theme) {
          setSiteTheme(data.site_theme)
          localStorage.setItem('site_theme', data.site_theme)
        }
      })
      .catch(() => {})

    syncMyPermissions()
  }, [])

  const handleLoginSuccess = (
    role: 'user' | 'admin',
    isSuper?: boolean,
    username?: string,
    permissions?: any,
    serverRole?: string,
    missedErrors?: any[]
  ) => {
    const user = username || ''
    const superAdminFlag = Boolean(isSuper)
    const cleanExactRole = serverRole || role

    setUserRole(role)
    setExactRole(cleanExactRole)
    setIsSuperAdmin(superAdminFlag)
    setCurrentUsername(user)
    if (permissions) {
      setUserPermissions(permissions)
    } else {
      setUserPermissions(null)
    }
    if (Array.isArray(missedErrors) && missedErrors.length > 0) {
      setMissedErrorsModal(missedErrors)
    } else {
      setMissedErrorsModal([])
    }
    setCurrentPage('schedule')

    localStorage.setItem('user_role', role)
    localStorage.setItem('exact_role', cleanExactRole)
    localStorage.setItem('is_superadmin', String(superAdminFlag))
    localStorage.setItem('current_username', user)
  }

  const handleLogout = () => {
    axios.post('/api/v1/admin/logout').catch(() => {})
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_role')
    localStorage.removeItem('exact_role')
    localStorage.removeItem('is_superadmin')
    localStorage.removeItem('current_username')
    localStorage.removeItem('user_permissions')

    setUserRole('user')
    setExactRole('user')
    setIsSuperAdmin(false)
    setCurrentUsername('')
    setUserPermissions(null)
    setNotificationsList([])
    setUnreadNotifCount(0)
    setMissedErrorsModal([])
    setIsNotifMenuOpen(false)
    setIsProfileMenuOpen(false)
    setCurrentPage('login')
  }

  useEffect(() => {
    setGameHubUnlocked(false)
    if (currentPage !== 'schedule' || !currentUsername) return

    const phrase = 'Hearstone top 123'
    const browser = window as Window & { argusUnlockGames?: (code: string) => Promise<boolean> }
    const controller = new AbortController()
    let typed = ''
    let lastKey = 0
    let activating = false

    const activateTavern = async (code: string): Promise<boolean> => {
      if (activating || controller.signal.aborted) return false
      typed = ''
      activating = true
      try {
        const response = await axios.post('/tavern/activate', { phrase: code }, {
          signal: controller.signal,
        })
        if (response.status !== 204 || controller.signal.aborted) return false
        setGameHubUnlocked(true)
        setIsProfileMenuOpen(true)
        return true
      } catch (error) {
        if (!controller.signal.aborted && axios.isAxiosError(error) &&
          error.response?.status === 423 && error.response.data?.detail?.code === 'games_restricted') {
          window.location.assign('/tavern/restricted')
        }
        return false
      } finally {
        activating = false
      }
    }

    const handleTavernKeydown = (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
          (event.target instanceof HTMLElement &&
            event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) {
        typed = ''
        return
      }
      if (event.key === 'Shift') return
      if (event.key.length !== 1 || activating) {
        typed = ''
        return
      }
      const now = Date.now()
      if (now - lastKey > 2500) typed = ''
      lastKey = now
      const next = typed + event.key
      typed = phrase.startsWith(next) ? next : event.key === phrase[0] ? event.key : ''
      if (typed && event.key === ' ') event.preventDefault()
      if (typed === phrase) void activateTavern(typed)
    }

    browser.argusUnlockGames = activateTavern
    window.addEventListener('keydown', handleTavernKeydown)
    return () => {
      delete browser.argusUnlockGames
      window.removeEventListener('keydown', handleTavernKeydown)
      controller.abort()
    }
  }, [currentPage, currentUsername, userRole, isSuperAdmin])

  if (currentPage === 'login') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
        <LoginPage onLoginSuccess={handleLoginSuccess} />
      </Suspense>
    )
  }

  const isAdmin = userRole === 'admin'
  const canViewAdmin = isSuperAdmin || Boolean(userPermissions ? userPermissions.can_view_admin : isAdmin)
  const canEditSchedule = isSuperAdmin || Boolean(userPermissions ? userPermissions.can_edit_schedule : isAdmin)
  const canManageTheming = isSuperAdmin || Boolean(userPermissions ? userPermissions.can_manage_theming : isAdmin)
  const canViewKafedra = isSuperAdmin || Boolean(userPermissions?.can_view_kafedra)
  const canViewJournal = isSuperAdmin || Boolean(userPermissions?.can_view_journal)

  return (
    <div
      className={`flex h-screen w-full flex-col overflow-hidden font-sans transition-colors duration-200 ${
        siteTheme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >

      {/* 1. ШАПКА */}
      <header
        className={`relative z-50 h-14 border-b px-4 flex items-center justify-between shrink-0 shadow-sm transition-colors ${
          siteTheme === 'dark'
            ? 'bg-slate-900 border-slate-800 text-white'
            : 'bg-white border-slate-300 text-slate-900'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
            title={isSidebarOpen ? 'Скрыть преподавателей' : 'Показать преподавателей'}
          >
            {isSidebarOpen ? <PanelLeftClose className="w-4 h-4 text-sky-600 dark:text-sky-400" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950/80 border border-sky-300 dark:border-sky-800 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </div>
            <span className="font-black text-sm tracking-wide text-slate-900 dark:text-white">АРГУС</span>
          </div>
        </div>

        {/* НАВИГАТОР СЕЛЕКТОРА ДАТ */}
        <div className="relative flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
          <button
            onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
            className="rounded-lg p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
            className="min-w-[130px] flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            title="Выбор месяца или точной даты"
          >
            <Calendar className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            <span>{MONTH_NAMES[month]} {year}</span>
            <ChevronDown className="w-3 h-3 text-slate-500 dark:text-slate-400" />
          </button>

          <button
            onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
            className="rounded-lg p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            onClick={() => {
              const now = argusCalendarDate()
              if (now.getFullYear() !== year || now.getMonth() !== month) {
                setCurrentDate(now)
              }
              setTimeout(() => scrollToTodayColumn(), 150)
            }}
            className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-950/60 border-l border-slate-300 dark:border-slate-700 ml-1 transition"
          >
            Сегодня
          </button>

          {/* Всплывающее окно выбора периода: z-[60] поверх таблицы */}
          {isDatePickerOpen && (
            <>
              <div className="fixed inset-0 z-[55]" onClick={() => setIsDatePickerOpen(false)} />
              <div className="absolute top-11 left-0 z-[60] w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-4 shadow-xl text-slate-900 dark:text-white">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">Выбор периода</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentDate(new Date(year - 1, month, 1))}
                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-mono font-bold text-sky-700 dark:text-sky-400">{year}</span>
                    <button
                      onClick={() => setCurrentDate(new Date(year + 1, month, 1))}
                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 py-3 border-b border-slate-200 dark:border-slate-800">
                  {MONTH_NAMES.map((mName, idx) => (
                    <button
                      key={mName}
                      onClick={() => {
                        setCurrentDate(new Date(year, idx, 1))
                        setIsDatePickerOpen(false)
                      }}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition ${
                        idx === month
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {mName.slice(0, 3)}
                    </button>
                  ))}
                </div>

                <div className="pt-3">
                  <label className="block text-[10px] text-slate-600 dark:text-slate-400 mb-1 font-medium">Точный переход к дате:</label>
                  <input
                    type="date"
                    onChange={(e) => jumpToSpecificDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white [color-scheme:light] dark:[color-scheme:dark] focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* ПРАВАЯ ЧАСТЬ: ИНСТРУМЕНТЫ И ВЫПАДАЮЩИЙ ПРОФИЛЬ */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setIsSwapMode(!isSwapMode)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition ${
                isSwapMode
                  ? 'border-amber-400 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 ring-2 ring-amber-400 shadow-sm'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={isSwapMode ? 'Выйти из режима замен' : 'Режим оперативных замен'}
            >
              <ArrowLeftRight className={`w-3.5 h-3.5 text-amber-600 dark:text-amber-400 ${isSwapMode ? 'animate-pulse' : ''}`} />
              <span>Замена</span>
            </button>

            <button
              onClick={() => setIsDense(!isDense)}
              className={`p-1.5 rounded-lg border transition ${
                isDense ? 'border-sky-400 bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
              }`}
              title={isDense ? 'Стандартный масштаб' : 'Компактный'}
            >
              {isDense ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => setIsColorsModalOpen(true)}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
              title="Цвета кафедр"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsExcelImportModalOpen(true)}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-emerald-700 dark:hover:text-emerald-400 transition"
              title="Пакетный импорт расписания из Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsWorkloadModalOpen(true)}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-sky-700 dark:hover:text-sky-300 transition"
              title="Аналитика и учет учебной нагрузки"
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => window.open('/display', '_blank')}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-sky-700 dark:hover:text-sky-300 transition"
              title="Информационное табло (Fullscreen / Отдельный монитор)"
            >
              <Tv className="w-3.5 h-3.5" />
            </button>

            <a
              href={`/api/v1/excel/export?teacher_id=${selectedTeachers[0] || ''}`}
              target="_blank"
              rel="noreferrer"
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
              title="Экспорт в Excel"
            >
              <Download className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={() => window.print()}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
              title="Печать расписания (A3 Landscape)"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={loadSchedule}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition"
              title="Обновить"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Быстрый переключатель темы сайта */}
          <button
            onClick={() => {
              const next = siteTheme === 'dark' ? 'light' : 'dark'
              setSiteTheme(next)
              localStorage.setItem('site_theme', next)
              fetch('/api/v1/admin/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ site_theme: next }),
              }).catch(() => {})
            }}
            className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition shadow-sm"
            title={`Тема сайта: ${siteTheme === 'dark' ? 'Темная' : 'Светлая'}`}
          >
            {siteTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-700" />}
          </button>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700" />

          {/* КОЛОКОЛЬЧИК УВЕДОМЛЕНИЙ ПРЕПОДАВАТЕЛЯ (ЗАЩИТА ОБЩЕГО ПК) */}
          {isAuthenticatedAccount && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotifMenuOpen((prev) => !prev)}
                className={`relative flex items-center justify-center w-9 h-9 rounded-xl border transition ${
                  isPcTrustedForUser
                    ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                    : 'border-amber-300/70 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                }`}
                title={
                  isPcTrustedForUser
                    ? 'Уведомления об изменениях расписания'
                    : 'ПК не подтвержден — уведомления отключены'
                }
              >
                {isPcTrustedForUser ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                {isPcTrustedForUser && unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                )}
              </button>

              {isNotifMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[55]" onClick={() => setIsNotifMenuOpen(false)} />
                  <div className="absolute right-0 top-12 z-[60] w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
                    <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <div className="text-xs font-bold">Персональные уведомления</div>
                      {isPcTrustedForUser && unreadNotifCount > 0 && (
                        <button
                          type="button"
                          onClick={async () => {
                            await markNotificationsRead()
                            setNotificationsList((prev) => prev.map((x) => ({ ...x, is_read: true })))
                            setUnreadNotifCount(0)
                          }}
                          className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Прочитать все</span>
                        </button>
                      )}
                    </div>

                    {!isPcTrustedForUser ? (
                      <div className="p-4 space-y-3">
                        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                          <Laptop className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              Защита общих компьютеров
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed">
                              Уведомления о заменах и переносах ваших пар отключены по умолчанию, чтобы посторонние не видели чужое расписание на общем ПК.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleTrustThisPc}
                          className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition"
                        >
                          Это мой рабочий ПК — включить уведомления
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                          {notificationsList.length === 0 ? (
                            <div className="py-8 px-4 text-center text-xs text-slate-400">
                              Новых уведомлений об изменениях расписания нет
                            </div>
                          ) : (
                            notificationsList.map((n) => (
                              <div
                                key={n.id}
                                onClick={async () => {
                                  if (!n.is_read) {
                                    await markNotificationsRead(n.id)
                                    setNotificationsList((prev) =>
                                      prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x))
                                    )
                                    setUnreadNotifCount((c) => Math.max(0, c - 1))
                                  }
                                }}
                                className={`px-4 py-3 text-xs cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/70 ${
                                  n.is_read ? 'opacity-70' : 'bg-blue-50/50 dark:bg-blue-950/20'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-slate-900 dark:text-white">{n.title}</span>
                                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                                  {n.message}
                                </p>
                                <div className="text-[10px] font-mono text-slate-400 mt-1">{formatArgusTimestamp(n.created_at)}</div>
                              </div>
                            ))
                          )}
                        </div>
                        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[10px] text-slate-500">Привязан: {normalizedLogin}</span>
                          <button
                            type="button"
                            onClick={handleUntrustThisPc}
                            className="text-[11px] font-semibold text-rose-600 hover:underline"
                          >
                            Отвязать этот ПК
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ВЫПАДАЮЩЕЕ МЕНЮ ПРОФИЛЯ: z-[60] поверх таблицы */}
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isAdmin ? 'bg-emerald-500 ring-4 ring-emerald-500/20' : 'bg-slate-400'
                }`}
              />
              <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 max-w-[130px] truncate">
                {currentUsername || (isAdmin ? 'Администратор' : 'Гость')}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-500" />
            </button>

            {isProfileMenuOpen && (
              <>
                <div className="fixed inset-0 z-[55]" onClick={() => setIsProfileMenuOpen(false)} />
                <div className="absolute right-0 top-12 z-[60] w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 p-2.5 shadow-xl space-y-1.5 text-slate-900 dark:text-white">
                  <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 mb-1">
                    <div className="text-[10px] text-slate-500 font-mono uppercase">Пользователь</div>
                    <div className="text-xs font-bold truncate">{currentUsername || 'Гость'}</div>
                    <div className="text-[10px] text-sky-700 dark:text-sky-400 mt-0.5">
                      {isAdmin ? 'Права диспетчера кафедры' : 'Режим просмотра'}
                    </div>
                  </div>

                  {canViewAdmin && (
                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        setIsAdminModalOpen(true)
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl transition"
                    >
                      <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      <span>Административный центр</span>
                    </button>
                  )}

                  {gameHubUnlocked && (
                    <a
                      href="/tavern/hub/"
                      className="block w-full px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-xl transition"
                    >
                      Игры
                    </a>
                  )}

                  {canViewKafedra && (
                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        window.open('/kafedra/', '_blank', 'noopener,noreferrer')
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition"
                    >
                      <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Личный состав</span>
                    </button>
                  )}

                  {canViewJournal && (
                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false)
                        const tok = localStorage.getItem('auth_token')
                        const targetUrl =
                          tok && tok !== 'guest_session' && tok !== 'dev_token'
                            ? `/journal/sso?token=${encodeURIComponent(tok)}`
                            : '/journal/'
                        window.open(targetUrl, '_blank', 'noopener,noreferrer')
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 rounded-xl transition"
                    >
                      <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                      <span>Электронный журнал</span>
                    </button>
                  )}

                  <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Выйти из системы</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ПЛАВАЮЩИЙ ИНДИКАТОР БУФЕРА ОБМЕНА */}
      {clipboard && (
        <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-amber-400 shadow-xl">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
          <div className="text-xs text-slate-800 dark:text-slate-200">
            <span className="font-bold text-amber-800 dark:text-amber-400">
              {clipboard.mode === 'cut' ? 'Вырезано (Ctrl+X): ' : 'Скопировано (Ctrl+C): '}
            </span>
            <span className="font-bold text-slate-900 dark:text-white">{clipboard.event.subject_name}</span>
            <span className="text-slate-600 dark:text-slate-400 font-mono text-[11px] ml-1.5">({clipboard.event.group_name})</span>
            <div className="text-[10px] text-slate-500 mt-0.5">
              Нажмите Ctrl+V в выбранной ячейке или кнопку «Вставить»
            </div>
          </div>
          <button
            onClick={() => setClipboard(null)}
            className="p-1 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. РАБОЧЕЕ ПРОСТРАНСТВО: relative z-0 полностью изолирует z-index таблицы */}
      <div className="flex flex-1 overflow-hidden relative z-0">

        {/* ЛЕВАЯ ПАНЕЛЬ ПРЕПОДАВАТЕЛЕЙ */}
        <aside
          className={`border-r border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 transition-all duration-300 ease-in-out overflow-hidden z-20 ${
            isSidebarOpen ? 'w-80 opacity-100' : 'w-0 opacity-0 pointer-events-none border-r-0'
          }`}
        >
          <div className="w-80 flex flex-col h-full">
            <div className="p-4 border-b border-slate-300 dark:border-slate-800 space-y-3 shrink-0 bg-slate-50/70 dark:bg-slate-950/70">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                  <Filter className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Преподаватели</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                    {selectedTeachers.length} / {refs?.teachers?.length || 0}
                  </span>
                  <button
                    onClick={() => setIsSidebarOpen(false)}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                  >
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Вкладки ПМК */}
              <div className="grid grid-cols-3 gap-1 bg-slate-200 dark:bg-slate-800 p-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
                <button
                  onClick={() => setActiveCategory('all')}
                  className={`py-1 rounded-md font-bold transition ${
                    activeCategory === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Все
                </button>
                <button
                  onClick={() => setActiveCategory('1')}
                  className={`py-1 rounded-md font-bold transition ${
                    activeCategory === '1' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  ПМК 1
                </button>
                <button
                  onClick={() => setActiveCategory('2')}
                  className={`py-1 rounded-md font-bold transition ${
                    activeCategory === '2' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  ПМК 2
                </button>
              </div>

              {/* Поиск */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Поиск по фамилии..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 shadow-sm"
                />
              </div>

              {/* Кнопки «Выбрать всех» и «Очистить» */}
              <div className="flex items-center justify-between text-[11px] pt-1">
                <button
                  onClick={() => {
                    const ids = filteredTeachers.map((t) => t.id)
                    setSelectedTeachers((prev) => Array.from(new Set([...prev, ...ids])))
                  }}
                  className="text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 font-bold transition"
                >
                  Выбрать всех
                </button>
                <button
                  onClick={() => setSelectedTeachers([])}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition"
                >
                  Очистить
                </button>
              </div>
            </div>

            {/* Список преподавателей с плавным переходом к строке */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredTeachers.map((t) => {
                const isSelected = selectedTeachers.includes(t.id)
                const color = getTeacherColor(t.id)

                return (
                  <div
                    key={t.id}
                    onClick={() => scrollToTeacher(t.id)}
                    className={`group/item flex items-center justify-between p-2 rounded-lg cursor-pointer transition text-xs ${
                      isSelected
                        ? 'bg-sky-50 dark:bg-sky-950/50 text-slate-900 dark:text-white font-semibold border border-sky-300 dark:border-sky-700 shadow-sm'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                    title="Нажмите, чтобы быстро перейти к строке преподавателя"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleTeacher(t.id)
                        }}
                        className="shrink-0 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        title={isSelected ? 'Убрать из расписания' : 'Добавить'}
                      >
                        {isSelected ? (
                          <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 dark:text-slate-600 group-hover/item:text-slate-600 dark:group-hover/item:text-slate-400" />
                        )}
                      </button>

                      <span className="truncate">{t.full_name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <Navigation className="w-3 h-3 text-slate-400 dark:text-slate-500 opacity-0 group-hover/item:opacity-100 transition-opacity" />
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-semibold">
                        {t.category ? `ПМК ${t.category}` : ''}
                      </span>
                      <span className="w-2.5 h-2.5 rounded-full ring-2 ring-slate-200 dark:ring-slate-700 shrink-0" style={{ backgroundColor: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </aside>

        {/* ОБЛАСТЬ ТАБЛИЦЫ */}
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">

          {/* ПАНЕЛЬ ПЕРЕХОДА ПО ДЕКАДАМ И СВОРАЧИВАНИЯ */}
          <div className="h-11 border-b border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 flex items-center justify-between shrink-0 shadow-sm text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2">
              {!isSidebarOpen && (
                <button
                  onClick={() => setIsSidebarOpen(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-sky-800 dark:text-sky-300 rounded-md border border-sky-300 dark:border-sky-700 transition mr-2"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5" />
                  <span>Преподаватели</span>
                </button>
              )}

              <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">Быстрый переход:</span>
              <button
                onClick={() => scrollToDay(1)}
                className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md border border-slate-300 dark:border-slate-700 transition"
              >
                01 – 10
              </button>
              <button
                onClick={() => scrollToDay(11)}
                className="px-2.5 py-1 text-[11px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md border border-slate-300 dark:border-slate-700 transition"
              >
                11 – 20
              </button>
              <button
                onClick={() => scrollToDay(21)}
                className="px-2.5 py-1 text-[11px] font-bold bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-sky-800 dark:text-sky-300 rounded-md border border-sky-300 dark:border-sky-700 transition"
              >
                21 – {daysInMonth}
              </button>

              <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-2" />

              <button
                onClick={collapseAllTeachers}
                className="text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition font-medium"
                title="Свернуть всех преподавателей"
              >
                Свернуть всех
              </button>
              <span className="text-slate-400 text-xs">/</span>
              <button
                onClick={expandAllTeachers}
                className="text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition font-medium"
                title="Развернуть всех преподавателей"
              >
                Развернуть
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => scrollTable(-725)}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md border border-slate-300 dark:border-slate-700 transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>5 дней</span>
              </button>
              <button
                onClick={() => scrollTable(725)}
                className="flex items-center gap-1 px-2.5 py-1 text-[11px] bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md border border-slate-300 dark:border-slate-700 transition"
              >
                <span>5 дней</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* БАННЕР РЕЖИМА ЗАМЕН */}
          {isSwapMode && (
            <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-700 px-4 py-2 flex items-center justify-between text-xs text-amber-900 dark:text-amber-200 shrink-0 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-900/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-amber-700 dark:text-amber-300">
                  <ArrowLeftRight className="w-3.5 h-3.5 animate-pulse" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 dark:text-white mr-1.5">Режим оперативной замены:</span>
                  <span>Кликните по любой паре в расписании для оформления замены или переноса слота</span>
                </div>
              </div>
              <button
                onClick={() => setIsSwapMode(false)}
                className="px-3 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/60 hover:bg-amber-200 dark:hover:bg-amber-800 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[11px] font-bold transition flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                <span>Завершить режим</span>
              </button>
            </div>
          )}

          {/* Информационная плашка при отсутствии занятий в текущем месяце */}
          {!loading && events.length === 0 && selectedTeachers.length > 0 && (
            <div className="mx-4 my-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm animate-fadeIn">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <AlertCircle className="w-4 h-4 text-sky-500 shrink-0" />
                <span>
                  В расписании за <strong className="font-semibold">{MONTH_NAMES[month]} {year}</strong> нет занятий для выбранных преподавателей ({selectedTeachers.length}).
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const targetYear = month < 8 ? year - 1 : year
                    setCurrentDate(new Date(targetYear, 8, 1))
                  }}
                  className="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-800 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <span>Перейти к сентябрю {month < 8 ? year - 1 : year}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsExcelImportModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold transition flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Импорт Excel</span>
                </button>
              </div>
            </div>
          )}

          {/* КОНТЕЙНЕР ТАБЛИЦЫ РАСПИСАНИЯ */}
          <div
            ref={tableContainerRef}
            className={`flex-1 overflow-auto bg-white dark:bg-slate-950 relative select-none ${
              scheduleFontScale === 'compact'
                ? 'font-scale-compact text-[11px]'
                : scheduleFontScale === 'large'
                ? 'font-scale-large text-sm'
                : 'font-scale-normal text-xs'
            }`}
          >
            {/* Печатный заголовок (виден только при выводе на печать) */}
            <div className="print-only pb-4 text-center">
              <h1 className="text-xl font-bold text-slate-900">
                СПО «АРГУС» — Расписание учебных занятий
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                {MONTH_NAMES[month]} {year} г. • Сформировано: {formatArgusTime(argusNow(), { dateStyle: 'short' })}
              </p>
            </div>

            {selectedTeachers.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Layers className="w-8 h-8 text-slate-400" />
                <p className="text-sm font-medium">Выберите преподавателей для отображения сетки</p>
              </div>
            ) : (
              <table className="w-max border-collapse text-left">
                {/* 1. ШАПКА ДНЕЙ С ПОДСВЕТКОЙ ДНЕЙ НЕДЕЛИ, СЕГОДНЯ И ВОСКРЕСЕНЬЯ */}
                <thead className="sticky top-0 z-30 bg-slate-100 dark:bg-slate-900 border-b-2 border-slate-300 dark:border-slate-800 shadow-sm">
                  <tr>
                    <th className="sticky left-0 top-0 z-40 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-800 w-24 min-w-[96px] max-w-[96px] p-2 text-center text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Часы / Пара
                    </th>

                    {daysList.map((d) => (
                      <th
                        key={d.day}
                        id={d.isToday ? 'today-column-header' : undefined}
                        className={`${columnWidthClass} p-2 text-center border-l transition-colors ${
                          d.isToday
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-950 dark:text-sky-100 border-x-2 border-x-sky-500 border-b-2 border-b-sky-500 shadow-sm'
                            : d.isSunday
                            ? 'bg-rose-50/70 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-slate-300 dark:border-slate-800'
                            : d.isWeekend
                            ? 'bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800'
                            : 'text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-800'
                        }`}
                      >
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <span
                            className={`text-[10px] font-mono uppercase font-bold tracking-wider ${
                              d.isToday
                                ? 'text-sky-800 dark:text-sky-300'
                                : d.isSunday
                                ? 'text-rose-700 dark:text-rose-400'
                                : d.isWeekend
                                ? 'text-rose-600/70 dark:text-rose-400/70'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {d.weekdayName}
                          </span>

                          <div className="flex items-center gap-1">
                            <span className={`text-xs font-black ${d.isToday ? 'text-sky-950 dark:text-sky-200' : 'text-slate-900 dark:text-slate-100'}`}>
                              {String(d.day).padStart(2, '0')}
                            </span>
                            {d.isToday && (
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_#0284c7] animate-pulse" />
                            )}
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* 2. ТЕЛО ТАБЛИЦЫ */}
                <tbody className="divide-y divide-slate-300 dark:divide-slate-800">
                  {selectedTeachers.map((tId) => {
                    const teacher = refs?.teachers.find((t) => t.id === tId)
                    if (!teacher) return null
                    const teacherColor = getTeacherColor(tId)
                    const isCollapsed = collapsedTeachers.has(tId)
                    const isJumpHighlighted = highlightedTeacherId === tId
                    const teacherPairsCount = teacherEventsCountMap.get(tId) || 0
                    const hours = ['1 - 2', '3 - 4', '5 - 6', '7 - 8']

                    return (
                      <React.Fragment key={tId}>
                        {/* ЗАГОЛОВОК ПРЕПОДАВАТЕЛЯ */}
                        <tr
                          id={`teacher-row-${tId}`}
                          onClick={() => toggleCollapseTeacher(tId)}
                          className={`cursor-pointer border-t-2 border-slate-300 dark:border-slate-800 transition-colors ${
                            isJumpHighlighted
                              ? 'bg-sky-100 dark:bg-sky-950/80 shadow-[inset_0_0_20px_rgba(56,189,248,0.25)] ring-2 ring-sky-500 z-10'
                              : 'bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                          }`}
                        >
                          <td colSpan={daysList.length + 1} className="px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                            <div className="flex items-center justify-between sticky left-4 w-max gap-4">
                              <div className="flex items-center gap-2">
                                <ChevronDown
                                  className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                                    isCollapsed ? '-rotate-90' : 'rotate-0'
                                  }`}
                                />
                                <span className="w-3 h-3 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: teacherColor }} />
                                <span className={`font-black ${isJumpHighlighted ? 'text-sky-900 dark:text-sky-300' : 'text-slate-900 dark:text-slate-100'}`}>
                                  {teacher.full_name}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 font-mono">
                                  {teacher.category ? `(ПМК ${teacher.category})` : ''}
                                </span>
                              </div>

                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 shadow-sm">
                                {teacherPairsCount} пар за месяц
                              </span>
                            </div>
                          </td>
                        </tr>

                        {/* СТРОКИ ЧАСОВ */}
                        {!isCollapsed &&
                          hours.map((hourName, hourIndex) => (
                            <tr key={hourIndex} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/60 transition-colors">
                              <td className="sticky left-0 z-20 bg-slate-50 dark:bg-slate-900 border-r border-b border-slate-300 dark:border-slate-800 p-1 text-center font-mono text-xs text-slate-700 dark:text-slate-300 font-black shadow-[2px_0_4px_rgba(0,0,0,0.06)]">
                                {hourName}
                              </td>

                              {daysList.map((d) => {
                                const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
                                const cellKey = `${tId}_${dateStr}_${hourIndex + 1}`

                                const cellEvents = eventsMap.get(`${tId}_${dateStr}_${hourIndex}`) || []

                                const hasPair = cellEvents.length > 0
                                const isCutItem = cellEvents.some(
                                  (e) =>
                                    clipboard?.mode === 'cut' &&
                                    (clipboard.event.schedule_id || clipboard.event.sheid) ===
                                      (e.schedule_id || e.sheid)
                                )

                                const isCellSelected =
                                  selectedCell?.teacherId === tId &&
                                  selectedCell?.date === dateStr &&
                                  selectedCell?.period === hourIndex + 1

                                const isDragTarget = dragOverCellKey === cellKey

                                return (
                                  <td
                                    key={d.day}
                                    onClick={() => setSelectedCell({ teacherId: tId, date: dateStr, period: hourIndex + 1 })}
                                    onDragOver={(e) => handleDragOver(e, cellKey)}
                                    onDragLeave={handleDragLeave}
                                    onDrop={() => handleDrop(tId, dateStr, hourIndex + 1)}
                                    className={`${columnWidthClass} p-1 border-l border-b border-slate-300 dark:border-slate-800/80 align-top relative group/cell ${
                                      isDragTarget
                                        ? 'border-2 border-dashed border-sky-500 bg-sky-50 dark:bg-sky-950/60 scale-[0.98]'
                                        : isCellSelected
                                        ? 'ring-1 ring-sky-500 bg-sky-50/50 dark:bg-sky-950/40'
                                        : d.isToday
                                        ? 'border-x-2 border-x-sky-500 bg-sky-50/30 dark:bg-sky-950/30'
                                        : d.isSunday
                                        ? 'bg-rose-50/30 dark:bg-rose-950/20 border-slate-300 dark:border-slate-800/80'
                                        : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-800/80'
                                    }`}
                                  >
                                    {hasPair ? (
                                      <div className="flex flex-col gap-1">
                                        {cellEvents.map((evt, idx) => {
                                          const isSelected =
                                            selectedEvent &&
                                            (selectedEvent.schedule_id || selectedEvent.sheid) ===
                                              (evt.schedule_id || evt.sheid)

                                          return (
                                            <ModernCard
                                              key={evt.schedule_id || evt.sheid || idx}
                                              event={evt}
                                              teacherColor={teacherColor}
                                              facultyColors={facultyColorsMap}
                                              isDense={isDense}
                                              fontScale={scheduleFontScale}
                                              isAdmin={canEditSchedule}
                                              isCut={isCutItem}
                                              isSelected={Boolean(isSelected)}
                                              isSwapMode={isSwapMode}
                                              onSelect={(e) => setSelectedEvent(e)}
                                              onDragStart={handleDragStart}
                                              onEdit={(targetEvent: ScheduleEvent) =>
                                                setLessonModalConfig({
                                                  isOpen: true,
                                                  mode: 'edit',
                                                  event: targetEvent,
                                                })
                                              }
                                              onSwap={handleOpenSwap}
                                              onCopy={handleCopy}
                                              onCut={handleCut}
                                              onDelete={handleDeleteFast}
                                            />
                                          )
                                        })}
                                      </div>
                                    ) : (
                                      <div
                                        className={`flex items-center justify-center text-slate-300 dark:text-slate-700 text-xs font-mono select-none ${
                                          isDense ? 'h-6' : 'h-8'
                                        }`}
                                      >
                                        {canEditSchedule && clipboard ? (
                                          <button
                                            onClick={() => handlePaste(tId, dateStr, hourIndex + 1)}
                                            className="opacity-0 group-hover/cell:opacity-100 flex items-center gap-1 px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold hover:bg-amber-200 transition shadow-sm"
                                            title="Вставить пару (или Ctrl+V)"
                                          >
                                            <ClipboardPaste className="w-3 h-3" />
                                            <span>Вставить</span>
                                          </button>
                                        ) : canEditSchedule ? (
                                          <button
                                            onClick={() =>
                                              setLessonModalConfig({
                                                isOpen: true,
                                                mode: 'create',
                                                event: null,
                                                defaultTeacherId: tId,
                                                defaultDate: dateStr,
                                                defaultPeriodId: hourIndex + 1,
                                              })
                                            }
                                            className="opacity-0 group-hover/cell:opacity-100 p-1 text-slate-400 dark:text-slate-500 hover:text-sky-700 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition"
                                            title="Добавить занятие"
                                          >
                                            <Plus className="w-3.5 h-3.5" />
                                          </button>
                                        ) : (
                                          '—'
                                        )}
                                      </div>
                                    )}
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                      </React.Fragment>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Нижняя панель с легендой факультетов */}
          <div className="h-10 bg-white dark:bg-slate-900 border-t border-slate-300 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-3">
              <span className="font-extrabold uppercase tracking-wider text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                Факультеты:
              </span>
              <div className="flex items-center gap-3 flex-wrap">
                {facultiesList.map((fac) => (
                  <div key={fac.idfaculty} className="flex items-center gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded shadow-sm shrink-0 border border-slate-300 dark:border-slate-700"
                      style={{ backgroundColor: fac.color }}
                    />
                    <span className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">{fac.short_name || fac.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {canManageTheming && (
              <button
                type="button"
                onClick={() => setIsColorsModalOpen(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sky-800 dark:text-sky-300 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold transition"
                title="Настроить цветовую схему факультетов"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Палитра факультетов</span>
              </button>
            )}
          </div>
        </main>
      </div>

      {/* МОДАЛЬНЫЕ ОКНА */}
      <Suspense fallback={null}>
        {isColorsModalOpen && (
          <FacultyColorsModal
            isOpen={isColorsModalOpen}
            onClose={() => setIsColorsModalOpen(false)}
            faculties={facultiesList}
            onColorsUpdated={() => {
              loadFacultyColors()
              loadSchedule()
            }}
          />
        )}

        {isAdminModalOpen && (
          <AdminPanel
            isModal={true}
            onClose={() => {
              setIsAdminModalOpen(false)
              setAdminInitialTab(undefined)
              syncMyPermissions()
            }}
            currentUser={currentUsername}
            currentUserRole={exactRole}
            userPermissions={userPermissions}
            initialTab={adminInitialTab}
          />
        )}

        {missedErrorsModal.length > 0 && (exactRole === 'root' || exactRole === 'admin') && (
          <div className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-800 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
              <div className="px-5 py-4 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600" />
                  <div>
                    <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                      Обнаружены пропущенные сбои системы ({missedErrorsModal.length})
                    </h3>
                    <p className="text-[11px] text-rose-700 dark:text-rose-300">
                      События зафиксированы в журнале аудита за время вашего отсутствия
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {missedErrorsModal.map((err) => (
                  <div key={err.id} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-rose-700 dark:text-rose-400">{err.action_type}</span>
                      <span className="font-mono text-[10px] text-slate-400">{formatArgusTimestamp(err.created_at)}</span>
                    </div>
                    <div className="text-slate-600 dark:text-slate-300">
                      {(err.details && (err.details.message || err.details.summary || err.details.reason)) ||
                        `${err.entity_type} #${err.entity_id}`}
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await ackMissedErrors().catch(() => {})
                    setMissedErrorsModal([])
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-100 transition"
                >
                  Понятно
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await ackMissedErrors().catch(() => {})
                    setMissedErrorsModal([])
                    setAdminInitialTab('audit')
                    setIsAdminModalOpen(true)
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition"
                >
                  Перейти в журнал аудита
                </button>
              </div>
            </div>
          </div>
        )}

        {notifToast && (
          <div className="fixed bottom-5 right-5 z-[110] max-w-sm bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 shadow-2xl rounded-2xl p-4 text-xs text-slate-900 dark:text-white animate-fade-in">
            <div className="flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-bold">{notifToast.title}</div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">{notifToast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setNotifToast(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {lessonModalConfig.isOpen && (
          <LessonModal
            isOpen={lessonModalConfig.isOpen}
            mode={lessonModalConfig.mode}
            event={lessonModalConfig.event}
            defaultTeacherId={lessonModalConfig.defaultTeacherId}
            defaultDate={lessonModalConfig.defaultDate}
            defaultPeriodId={lessonModalConfig.defaultPeriodId}
            refs={refs}
            onClose={() => setLessonModalConfig((prev) => ({ ...prev, isOpen: false }))}
            onSuccess={loadSchedule}
          />
        )}

        {swapModalConfig.isOpen && (
          <SwapModal
            isOpen={swapModalConfig.isOpen}
            event={swapModalConfig.event}
            refs={refs}
            onClose={() => setSwapModalConfig({ isOpen: false, event: null })}
            onSuccess={() => {
              loadSchedule()
              setIsSwapMode(false)
            }}
          />
        )}

        {isExcelImportModalOpen && (
          <ExcelImportModal
            isOpen={isExcelImportModalOpen}
            onClose={() => setIsExcelImportModalOpen(false)}
            onSuccess={loadSchedule}
            onJumpToDate={(targetDate) => {
              setCurrentDate(targetDate)
            }}
          />
        )}

        {isWorkloadModalOpen && (
          <WorkloadModal
            isOpen={isWorkloadModalOpen}
            onClose={() => setIsWorkloadModalOpen(false)}
          />
        )}
      </Suspense>
    </div>

  )
}

export default App
