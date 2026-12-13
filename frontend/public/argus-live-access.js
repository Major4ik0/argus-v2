const listeners = new Set()
let socket
let timer
let failures = 0

function publish() {
  for (const listener of listeners) listener()
}

function connect() {
  if (!listeners.size || socket) return
  const url = new URL('/api/v1/admin/ws/access', location.origin)
  url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  const connection = new WebSocket(url)
  socket = connection
  connection.onmessage = event => {
    if (socket === connection && event.data === '{"type":"access"}') {
      failures = 0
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
    if (failures <= 5 && listeners.size) timer = setTimeout(connect, Math.min(20_000, 500 * 2 ** failures))
  }
}

export function watchArgusAccess(listener) {
  listeners.add(listener)
  if (listeners.size === 1) {
    failures = 0
    connect()
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    clearTimeout(timer)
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
