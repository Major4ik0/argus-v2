const title = document.getElementById("title")
const statusMessage = document.getElementById("status")
const countdown = document.getElementById("countdown")
let deadline = null
let loading = false
let expiryChecked = false

async function refreshAccess() {
  if (loading) return
  loading = true
  try {
    const response = await fetch("/tavern/access-status", { cache: "no-store" })
    if (response.status === 404) {
      window.location.replace("/")
      return
    }
    if (!response.ok) throw new Error("Status unavailable")
    const access = await response.json()
    if (!access.blocked) {
      if (document.getElementById("manager")?.hidden === false) {
        deadline = null
        countdown.hidden = true
        return
      }
      window.location.replace("/tavern/hub/")
      return
    }
    if (!access.until) {
      deadline = null
      countdown.hidden = true
      title.textContent = "Игры закрыты"
      statusMessage.textContent = "Для вашего входа действует ограничение."
      return
    }
    deadline = performance.now() + Math.max(0, Date.parse(access.until) - Date.parse(access.server_now))
    expiryChecked = false
    title.textContent = "Игры временно закрыты"
    const [day, time] = access.until_display.split(" ")
    statusMessage.textContent = "Игры будут доступны " + day.split("-").reverse().join(".") + " в " + time.slice(0, 5)
    drawCountdown()
  } catch {
    if (deadline === null) statusMessage.textContent = "Не удалось проверить доступ. Повторяем попытку…"
  } finally {
    loading = false
  }
}

function drawCountdown() {
  if (deadline === null) return
  const seconds = Math.max(0, Math.ceil((deadline - performance.now()) / 1000))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor(seconds / 3600) % 24
  const minutes = Math.floor(seconds / 60) % 60
  const parts = [days && days + " д", (days || hours) && hours + " ч", minutes + " мин", seconds % 60 + " сек"].filter(Boolean)
  countdown.hidden = false
  countdown.textContent = seconds ? "Осталось " + parts.join(" ") : "Проверяем доступ…"
  if (!seconds && !loading && !expiryChecked) {
    expiryChecked = true
    void refreshAccess()
  }
}

void refreshAccess()
setInterval(drawCountdown, 250)
setInterval(refreshAccess, 5000)
window.addEventListener("focus", refreshAccess)
window.addEventListener("game-manager-closed", refreshAccess)
