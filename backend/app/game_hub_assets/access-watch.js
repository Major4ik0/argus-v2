(() => {
  let checking = false

  async function checkAccess() {
    if (checking) return
    checking = true
    try {
      const response = await fetch("/tavern/access-status", { cache: "no-store" })
      if (response.status === 404) {
        window.location.replace("/")
        return
      }
      if (response.ok && (await response.json()).blocked) {
        window.location.replace("/tavern/restricted")
      }
    } catch {
      // The next check will retry a temporary network failure.
    } finally {
      checking = false
    }
  }

  void checkAccess()
  setInterval(checkAccess, 5000)
  window.addEventListener("focus", checkAccess)
})()
