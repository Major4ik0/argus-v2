const listeners = new Set()
let socket
let timer
let failures = 0
let established = false

const adminSections = new Set([
  'users', 'roles', 'access', 'sessions', 'network', 'schedule', 'sync', 'screens', 'cameras',
  'monitoring', 'database', 'audit', 'logs', 'settings',
])
let heartbeat
let lastInteraction = 0

function currentModule() {
  const path = location.pathname.replace(/\/+$/, '')
  if (path === '') return 'schedule'
  if (path === '/admin') return 'admin'
  if (path.startsWith('/admin/') && adminSections.has(path.slice(7))) return path.slice(1)
  if (path === '/journal' || path.startsWith('/journal/')) return 'journal'
  if (path === '/kafedra' || path.startsWith('/kafedra/')) return 'kafedra'
  if (['/tavern', '/games', '/game-hub'].some(base => path === base || path.startsWith(base + '/'))) return 'games'
  return null
}

function reportPresence() {
  if (socket?.readyState !== WebSocket.OPEN) return
  socket.send(JSON.stringify({ type: 'presence', module: currentModule(), active: Date.now() - lastInteraction <= 60_000 }))
  lastInteraction = 0
}

function resumePresence() {
  reportPresence()
  connect()
}

function markActivity(event) {
  if (event.isTrusted && document.visibilityState === 'visible') lastInteraction = Date.now()
}

function startPresence(connection) {
  heartbeat = setInterval(reportPresence, 30_000)
  reportPresence()
  const interval = heartbeat
  connection.addEventListener('close', () => clearInterval(interval), { once: true })
}

function publish() {
  for (const listener of listeners) listener()
}

function connect() {
  if (!listeners.size || socket) return
  const url = new URL('/api/v1/admin/ws/access', location.origin)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  const connection = new WebSocket(url)
  socket = connection
  connection.onopen = () => {
    if (socket === connection) startPresence(connection)
  }
  connection.onmessage = event => {
    if (socket === connection && event.data === '{"type":"access"}') {
      failures = 0
      established = true
      publish()
    }
  }
  connection.onclose = event => {
    if (socket !== connection) return
    socket = undefined
    publish()
    if (event.code === 1008) return
    failures += 1
    // Repeated handshake failures can mean that the application has no cookie.
    // HTTP polling continues and a later navigation can open a fresh socket.
    if ((established || failures <= 5) && listeners.size) timer = setTimeout(connect, Math.min(20_000, 500 * 2 ** failures))
  }
}

export function watchArgusAccess(listener) {
  listeners.add(listener)
  if (listeners.size === 1) {
    failures = 0
    established = false
    for (const event of ['pointerdown', 'keydown', 'touchstart', 'wheel']) {
      document.addEventListener(event, markActivity, { passive: true })
    }
    document.addEventListener('visibilitychange', reportPresence)
    window.addEventListener('popstate', reportPresence)
    window.addEventListener('argus-section-change', reportPresence)
    window.addEventListener('online', resumePresence)
    window.addEventListener('pageshow', resumePresence)
    connect()
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    clearTimeout(timer)
    clearInterval(heartbeat)
    for (const event of ['pointerdown', 'keydown', 'touchstart', 'wheel']) {
      document.removeEventListener(event, markActivity)
    }
    document.removeEventListener('visibilitychange', reportPresence)
    window.removeEventListener('popstate', reportPresence)
    window.removeEventListener('argus-section-change', reportPresence)
    window.removeEventListener('online', resumePresence)
    window.removeEventListener('pageshow', resumePresence)
    lastInteraction = 0
    const previous = socket
    socket = undefined
    previous?.close()
  }
}

export function clearArgusIdentity() {
  for (const key of ['auth_token', 'user_role', 'exact_role', 'is_superadmin', 'current_username', 'user_permissions']) {
    localStorage.removeItem(key)
  }
}

export function leaveProtectedPage(signedOut, destination = '/') {
  if (signedOut) {
    localStorage.setItem('argus_access_revoked', String(Date.now()))
    clearArgusIdentity()
  }
  sessionStorage.setItem('argus_access_notice', 'Доступ отозван администратором')
  document.body.replaceChildren()
  location.replace(signedOut ? '/?login=1' : destination)
}
