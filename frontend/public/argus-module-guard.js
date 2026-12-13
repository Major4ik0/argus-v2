import { leaveProtectedPage, watchArgusAccess } from '/argus-live-access.js'

const path = location.pathname
const permission = path.startsWith('/journal/') ? 'can_view_journal'
  : path.startsWith('/kafedra/') ? 'can_view_kafedra' : null

if (permission) {
  const notice = sessionStorage.getItem('argus_access_notice')
  if (notice) {
    sessionStorage.removeItem('argus_access_notice')
    const message = document.createElement('p')
    message.setAttribute('role', 'status')
    message.className = 'mx-auto my-2 max-w-5xl rounded border border-sky-600 px-4 py-2 text-sm'
    message.textContent = notice
    document.body.prepend(message)
  }
  let checking = false
  let dirty = false
  let departed = false
  let previousManage

  const check = async () => {
    if (departed) return
    if (checking) {
      dirty = true
      return
    }
    checking = true
    try {
      const response = await fetch('/api/v1/admin/me/permissions?include_missed_errors=false', { cache: 'no-store' })
      if (!response.ok && response.status !== 401) return
      const user = response.ok ? await response.json() : null
      if (!user?.authenticated || !user.permissions?.[permission]) {
        departed = true
        stop()
        leaveProtectedPage(!user?.authenticated)
        return
      }
      if (permission === 'can_view_journal') {
        const status = await fetch('/journal/access-status', { cache: 'no-store' })
        if (!status.ok) return
        const { can_manage: canManage } = await status.json()
        const elevatedPage = /\/(admins|upload)\/?$/.test(path)
        const wasManager = previousManage ?? document.body.dataset.argusJournalAdmin === 'true'
        if (!canManage && (elevatedPage || wasManager)) {
          departed = true
          stop()
          leaveProtectedPage(false, '/journal/')
          return
        }
        if (canManage && !wasManager && !elevatedPage) {
          departed = true
          stop()
          location.reload()
          return
        }
        previousManage = canManage
      }
    } catch {
      // Retry the authenticated HTTP read on the next signal or fallback poll.
    } finally {
      checking = false
      if (dirty) {
        dirty = false
        void check()
      }
    }
  }

  const unsubscribe = watchArgusAccess(check)
  const timer = setInterval(check, 15_000)
  function stop() {
    unsubscribe()
    clearInterval(timer)
    window.removeEventListener('focus', check)
  }
  window.addEventListener('pagehide', event => {
    if (!event.persisted) stop()
  })
  window.addEventListener('focus', check)
  void check()
}
