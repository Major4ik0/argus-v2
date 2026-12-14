(() => {
  let checking = false
  let dirty = false
  let stop = () => {}
  import('/argus-live-access.js').then(client => {
    stop = client.watchArgusAccess(checkAccess)
    window.addEventListener("pagehide", event => { if (!event.persisted) stop() })
  }).catch(() => {})

  async function checkAccess() {
    if (checking) { dirty = true; return }
    checking = true
    try {
      const response = await fetch("/tavern/access-status", { cache: "no-store" })
      if ([401, 403, 404].includes(response.status)) {
        const identity = await fetch("/api/v1/admin/me/permissions?include_missed_errors=false", { cache: "no-store" })
        if (!identity.ok && identity.status !== 401) return
        const signedOut = identity.status === 401 || !(await identity.json()).authenticated
        const client = await import('/argus-live-access.js')
        stop()
        client.leaveProtectedPage(signedOut)
        return
      }
      if (response.ok) {
        const access = await response.json()
        if (access.blocked && location.pathname !== "/tavern/restricted") {
          window.location.replace("/tavern/restricted")
        } else {
          window.dispatchEvent(new CustomEvent("argus:games-access", { detail: access }))
        }
      }
    } catch {
      // The next check will retry a temporary network failure.
    } finally {
      checking = false
      if (dirty) { dirty = false; void checkAccess() }
    }
  }

  void checkAccess()
  setInterval(checkAccess, 5000)
  window.addEventListener("focus", checkAccess)
})()
