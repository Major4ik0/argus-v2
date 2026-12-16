import { lazy, memo, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react'
import axios from 'axios'
import { clearLocalIdentity, revokedText, useLiveAccessSignal } from '../utils/liveAccess'
import {
  Activity, ArrowLeft, Calendar, Camera, ClipboardList, Database, GitPullRequest,
  House, Gamepad2, Laptop, Monitor, Network, PanelLeftClose, PanelLeftOpen, RotateCcw, Settings, Shield, Terminal, Users,
} from 'lucide-react'
import { reloadKioskScreens } from '../api'
import { InlineNotice } from '../components/InlineNotice'
import { ArgusBrand } from '../components/ArgusBrand'
import { SiteThemeButton } from '../components/SiteThemeButton'
import { useSiteTheme } from '../utils/siteTheme'
import { roleNames } from '../components/admin/accessControl'
import type { AdminPermissions, AdminTabKey } from '../components/admin/types'
import { argusNow, formatArgusTime, useArgusClock } from '../utils/argusTime'
import '../components/admin/adminLayout.css'

const AdminPanel = lazy(() => import('./AdminPanel'))
const AccessRoles = lazy(() => import('../components/admin/AccessRoles'))
const AdminUserManager = lazy(() => import('../components/admin/AdminUserManager'))
const GameManager = lazy(() => import('../components/admin/GameManager'))
const AdminNetwork = lazy(() => import('../components/admin/AdminNetwork'))
const AdminSessions = lazy(() => import('../components/admin/AdminSessions'))
const AdminOverview = lazy(() => import('../components/admin/AdminOverview'))

interface Identity {
  authenticated: true
  username: string
  full_name: string
  role: string
  role_name?: string
  permissions: AdminPermissions
}

interface NavigationItem {
  path: string
  label: string
  icon: typeof House
  tab?: AdminTabKey | 'sessions' | 'network' | 'games'
  permission?: keyof AdminPermissions
}

const groups: Array<{ title: string; items: NavigationItem[] }> = [
  { title: 'Обзор', items: [
    { path: '/admin', label: 'Главная', icon: House },
  ] },
  { title: 'Пользователи и доступ', items: [
    { path: '/admin/users', label: 'Пользователи', icon: Users, tab: 'security', permission: 'tab_security' },
    { path: '/admin/sessions', label: 'Сессии', icon: Laptop, tab: 'sessions', permission: 'tab_sessions' },
    { path: '/admin/network', label: 'Сеть', icon: Network, tab: 'network', permission: 'tab_network' },
    { path: '/admin/games', label: 'Управление играми', icon: Gamepad2, tab: 'games' },
    { path: '/admin/roles', label: 'Роли и шаблоны', icon: Shield, tab: 'roles', permission: 'tab_security' },
    { path: '/admin/access', label: 'Ограничения доступа и игр', icon: Shield, tab: 'gameRestrictions' },
  ] },
  { title: 'Учебный процесс', items: [
    { path: '/admin/schedule', label: 'Расписание', icon: Calendar, tab: 'schedule', permission: 'tab_schedule' },
    { path: '/admin/sync', label: 'Импорт и синхронизация', icon: GitPullRequest, tab: 'sync', permission: 'tab_sync' },
  ] },
  { title: 'Оборудование', items: [
    { path: '/admin/screens', label: 'Информационные табло', icon: Monitor, tab: 'screen', permission: 'tab_screen' },
    { path: '/admin/cameras', label: 'Камеры и биометрия', icon: Camera, tab: 'camera', permission: 'tab_camera' },
  ] },
  { title: 'Система', items: [
    { path: '/admin/monitoring', label: 'Мониторинг', icon: Activity, tab: 'monitoring', permission: 'tab_monitoring' },
    { path: '/admin/database', label: 'База данных', icon: Database, tab: 'tables', permission: 'tab_tables' },
    { path: '/admin/audit', label: 'Журнал аудита', icon: ClipboardList, tab: 'audit', permission: 'tab_audit' },
    { path: '/admin/logs', label: 'Системные логи', icon: Terminal, tab: 'logs', permission: 'tab_logs' },
  ] },
  { title: 'Настройки', items: [
    { path: '/admin/settings', label: 'LDAP и PostgreSQL', icon: Settings, tab: 'settings' },
  ] },
]

function pathName() {
  const path = location.pathname.replace(/\/+$/, '')
  return path
}

type Access = Identity | 'loading' | 'signedOut' | 'unavailable'

function useAdminAccess() {
  const [access, setAccess] = useState<Access>('loading')
  const liveRefresh = useRef<() => void>(() => {})
  useLiveAccessSignal(() => liveRefresh.current(), typeof access === 'object')
  useEffect(() => {
    let request: AbortController | undefined
    let signedOut = false
    let dirty = false
    let heldAdmin = false
    function endSession(redirect: boolean) {
      signedOut = true
      setAccess('signedOut')
      if (redirect) {
        localStorage.setItem('argus_access_revoked', String(Date.now()))
        clearLocalIdentity()
        sessionStorage.setItem('argus_access_notice', revokedText)
        location.replace('/?login=1')
      }
    }
    function refresh(force = false) {
      if (signedOut || (!force && document.visibilityState === 'hidden')) return
      if (request) {
        if (force) dirty = true
        return
      }
      const current = new AbortController()
      request = current
      axios.get<Identity | { authenticated: false }>('/api/v1/admin/me/permissions', {
        params: { include_missed_errors: false }, signal: current.signal, timeout: 10_000,
      }).then(({ data }) => {
        if (current.signal.aborted) return
        if (!data.authenticated || !data.permissions) {
          endSession(heldAdmin)
          return
        }
        const allowed = data.role === 'root' || data.permissions.can_view_admin
        if (heldAdmin && !allowed) {
          sessionStorage.setItem('argus_access_notice', revokedText)
          location.replace('/')
        }
        heldAdmin = Boolean(allowed)
        setAccess(previous => JSON.stringify(previous) === JSON.stringify(data) ? previous : data)
      }).catch(error => {
        if (current.signal.aborted) return
        if (error.response?.status === 401) endSession(heldAdmin)
        else setAccess(previous => typeof previous === 'object' ? previous : 'unavailable')
      }).finally(() => {
        if (request !== current) return
        request = undefined
        if (dirty) {
          dirty = false
          refresh(true)
        }
      })
    }
    function onStorage(event: StorageEvent) {
      if (event.key === 'argus_access_revoked' && !signedOut && location.search !== '?login=1') {
        signedOut = true
        request?.abort()
        setAccess('signedOut')
        sessionStorage.setItem('argus_access_notice', revokedText)
        location.replace('/?login=1')
        return
      }
      if (event.key !== 'auth_token' && event.key !== 'argus_signed_out' && event.key !== null) return
      request?.abort()
      request = undefined
      if (!event.newValue || event.newValue === 'guest_session' || event.key === 'argus_signed_out') endSession(false)
      else {
        signedOut = false
        setAccess('loading')
        refresh(true)
      }
    }
    const fallback = () => refresh()
    liveRefresh.current = () => refresh(true)
    refresh(true)
    const timer = window.setInterval(fallback, 30_000)
    window.addEventListener('focus', fallback)
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', fallback)
    return () => {
      signedOut = true
      request?.abort()
      liveRefresh.current = () => {}
      window.clearInterval(timer)
      window.removeEventListener('focus', fallback)
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', fallback)
    }
  }, [])
  return access
}

const ServerClock = memo(function ServerClock({ ready, timeZone }: { ready: boolean; timeZone: string }) {
  const [now, setNow] = useState(argusNow)
  useEffect(() => {
    if (!ready) return
    const tick = () => setNow(argusNow())
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [ready, timeZone])
  return (
    <div className="text-right" title={timeZone}>
      <div className="text-xs text-slate-500 dark:text-slate-400">Серверное время</div>
      <time className="text-sm font-semibold tabular-nums" dateTime={ready ? now.toISOString() : undefined}>
        {ready ? formatArgusTime(now, { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'}
      </time>
    </div>
  )
})

function ReloadScreens() {
  const [pending, setPending] = useState(false)
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string }>()
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(undefined), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])
  async function reload() {
    setPending(true)
    setNotice(undefined)
    try {
      const result = await reloadKioskScreens()
      setNotice({ type: 'success', text: `Команда перезагрузки отправлена (${result.screens_notified} экранов)` })
    } catch {
      setNotice({ type: 'error', text: 'Ошибка отправки команды перезагрузки' })
    } finally {
      setPending(false)
    }
  }
  return (
    <div className="relative">
      <button type="button" className="admin-button" title="Перезагрузить табло"
        aria-label="Перезагрузить табло" disabled={pending} onClick={reload}>
        <RotateCcw size={17} aria-hidden="true" />
      </button>
      {notice && <div className="absolute right-0 top-full mt-2 w-56">
        <InlineNotice type={notice.type}>{notice.text}</InlineNotice>
      </div>}
    </div>
  )
}

function AdminWorkspace({ identity, siteTheme }: {
  identity: Identity
  siteTheme: ReturnType<typeof useSiteTheme>
}) {
  const [path, setPath] = useState(pathName)
  const [revoked, setRevoked] = useState(false)
  const lastAllowedPath = useRef<string | undefined>(undefined)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('argus_admin_sidebar') === 'collapsed')
  const { timeZone, ready, version } = useArgusClock()
  const root = identity.role === 'root'
  const allows = (key: keyof AdminPermissions) => root || identity.permissions[key] === true
  const allowedGroups = groups.map(group => ({
    ...group,
    items: group.items.filter(item => {
      if (!item.tab) return true
      if (!item.permission) return root
      if (item.tab === 'tables') return allows(item.permission) && allows('can_view_admin')
      return allows(item.permission)
    }),
  })).filter(group => group.items.length > 0)

  useEffect(() => {
    const onPopState = () => setPath(pathName())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function navigate(event: MouseEvent<HTMLAnchorElement>, next: string) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (location.pathname !== next) history.pushState(null, '', next)
    setPath(pathName())
  }

  const group = allowedGroups.find(group => group.items.some(item => item.path === path))
  const item = group?.items.find(item => item.path === path)
  const tab = item?.tab
  const known = groups.some(group => group.items.some(item => item.path === path))
  const title = item?.label ?? (known ? 'Доступ запрещён' : 'Раздел недоступен')
  const contentKey = JSON.stringify([identity.username, identity.role, identity.permissions, path])
  useEffect(() => {
    if (item) lastAllowedPath.current = path
    else if (lastAllowedPath.current === path && known) {
      history.replaceState(null, '', '/admin')
      setPath('/admin')
      setRevoked(true)
    }
  }, [item, known, path])

  useEffect(() => {
    document.title = title + ' | АРГУС Admin 2.0'
    window.dispatchEvent(new Event('argus-section-change'))
  }, [path, title])

  return (
    <div className={'admin-shell' + (collapsed ? ' admin-shell-collapsed' : '')}>
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <ArgusBrand caption="Admin 2.0" />
        </div>
        <nav id="admin-navigation" aria-label="Администрирование">
          {allowedGroups.map(group => (
            <div className="admin-nav-group" key={group.title}>
              <div className="admin-nav-heading">{group.title}</div>
              {group.items.map(({ path: href, label, icon: Icon }) => (
                <a key={href} href={href} title={label} aria-label={label}
                  aria-current={href === path ? 'page' : undefined} onClick={event => navigate(event, href)}>
                  <Icon size={18} aria-hidden="true" /><span>{label}</span>
                </a>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-button admin-collapse" aria-controls="admin-navigation" aria-expanded={!collapsed}
            aria-label={collapsed ? 'Развернуть меню' : 'Свернуть меню'}
            onClick={() => {
              localStorage.setItem('argus_admin_sidebar', collapsed ? 'expanded' : 'collapsed')
              setCollapsed(!collapsed)
            }}>
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <nav className="admin-crumbs" aria-label="Хлебные крошки">
            <a href="/admin" onClick={event => navigate(event, '/admin')}>Admin 2.0</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{path === '/admin' ? 'Главная' : group?.title ?? title}</span>
          </nav>
          <div className="admin-profile">
            <ServerClock ready={ready} timeZone={timeZone} />
            <div className="admin-identity">
              <strong title={identity.username}>{identity.full_name || identity.username}</strong>
              <span>{identity.role_name || roleNames[identity.role] || identity.role}</span>
            </div>
            <SiteThemeButton theme={siteTheme.theme} onToggle={() => siteTheme.toggleTheme(allows('can_manage_theming'))} />
            {allows('can_manage_kiosk') && <ReloadScreens />}
            <a href="/" className="admin-return"><ArrowLeft size={16} aria-hidden="true" /> Расписание</a>
          </div>
        </header>
        <main className="admin-workspace" key={contentKey}>
          {revoked && <div className="mb-3"><InlineNotice type="error">{revokedText}</InlineNotice></div>}
          <h1 className="admin-page-title">{title}</h1>
          <Suspense fallback={<p role="status">Загрузка раздела…</p>}>
            {tab === 'security' && <AdminUserManager isRoot={identity.role === 'root'} canAudit={allows('tab_audit')} />}
            {tab === 'games' && root && <GameManager />}
            {tab === 'network' && <AdminNetwork canManage={allows('can_manage_network')} canSeeSessions={allows('tab_sessions')} />}
            {tab === 'sessions' && <AdminSessions username={identity.username} canManage={allows('can_manage_sessions')}
              canOpenUsers={allows('tab_security')} isRoot={root} />}
            {tab === 'roles' && <AccessRoles isRoot={root} />}
            {tab && tab !== 'security' && tab !== 'roles' && tab !== 'sessions' && tab !== 'games' && tab !== 'network' && <AdminPanel selectedTab={tab} effectiveRole={identity.role}
              canEditSchedule={allows('can_edit_schedule')} canManageKiosk={allows('can_manage_kiosk')}
              canManageTheming={allows('can_manage_theming')} />}
            {path === '/admin' && <AdminOverview version={version}
              canSeeUserCount={allows('tab_security')} canMonitor={allows('tab_monitoring')} />}
            {!item && <p role="alert" className="admin-card">
              {known ? 'У вашей учётной записи нет доступа к этому разделу.' : 'Этот раздел не подключён.'}
            </p>}
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default function AdminPage() {
  const siteTheme = useSiteTheme()
  const access = useAdminAccess()
  if (typeof access === 'object' && (access.role === 'root' || access.permissions.can_view_admin)) {
    return <AdminWorkspace identity={access} siteTheme={siteTheme} />
  }

  const message = {
    loading: 'Проверка сессии…',
    signedOut: 'Сессия завершена. Войдите в АРГУС.',
    unavailable: 'Не удалось проверить сессию. Проверьте подключение к серверу.',
  }
  return (
    <main className="admin-gate">
      <div className="admin-card">
        <h1 className="admin-page-title">АРГУС Admin 2.0</h1>
        <p role={access === 'loading' ? 'status' : 'alert'}>
          {typeof access === 'object' ? 'У вашей учётной записи нет доступа к администрированию.' : message[access]}
        </p>
        <a href="/">Перейти к расписанию</a>
      </div>
    </main>
  )
}
