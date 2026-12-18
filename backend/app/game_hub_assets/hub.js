const byId = id => document.getElementById(id)
const restrictionScreen = byId("restriction-screen")
const root = restrictionScreen ? "/tavern/hub/manage" : "/tavern/hub"
const catalogStatus = byId("catalog-status")
const uploadStatus = byId("upload-status")
const uploadErrors = byId("upload-errors")
const upload = byId("upload")
const fileInput = byId("file")
const manageButton = byId("manage")
const manageStatus = byId("manage-status")
const manageGames = byId("manage-games")
const player = byId("player")
const gameTitle = byId("game-title")
const frame = byId("game-frame")
const fullscreenButton = byId("fullscreen")
const dialog = byId("edit-dialog")
const editForm = byId("edit-form")
const editTitle = byId("edit-title")
const editVersion = byId("edit-version")
const editFile = byId("edit-file")
const editStatus = byId("edit-status")
let lastPlayButton
let editing
let activeZip
let zipConnection
let requestedGame = new URLSearchParams(location.search).get("play")

function closeZip() {
  activeZip = undefined
  zipConnection?.controller.abort()
  zipConnection?.port.close()
  zipConnection = undefined
}

if (frame) window.addEventListener("message", (event) => {
  const revision = event.data?.revision
  if (!activeZip || zipConnection || event.source !== frame.contentWindow || event.origin !== "null" ||
      event.data?.type !== "argus-zip-ready" || event.data.view !== activeZip.view ||
      typeof revision !== "string" || !/^[a-f0-9]{32}$/.test(revision)) return

  const { port1, port2 } = new MessageChannel()
  const controller = new AbortController()
  zipConnection = { port: port1, controller }
  const prefix = "/tavern/hub/zip-files/" + encodeURIComponent(activeZip.gameId) + "/" + revision + "/"
  port1.onmessage = async ({ data }) => {
    if (!data || !Number.isSafeInteger(data.id) || typeof data.path !== "string") return
    const parts = data.path.split("/")
    if (parts.some(part => !part || part === "." || part === ".." || part.includes("\\"))) {
      port1.postMessage({ id: data.id, status: 404 })
      return
    }

    try {
      const response = await fetch(prefix + parts.map(encodeURIComponent).join("/"), {
        cache: "no-store", signal: controller.signal,
      })
      const body = response.ok ? await response.arrayBuffer() : null
      port1.postMessage({
        id: data.id, status: response.status, type: response.headers.get("content-type"), body,
      }, body ? [body] : [])
    } catch {
      if (!controller.signal.aborted) port1.postMessage({ id: data.id, status: 503 })
    }
  }
  event.source.postMessage({ type: "argus-zip-connected" }, "*", [port2])
})

async function request(path, options) {
  const response = await fetch(root + path, options)
  if (response.status === 404) {
    throw new Error("Игра недоступна или срок доступа истёк. Проверьте код доступа в расписании.")
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(typeof error?.detail === "string" ? error.detail : "Не удалось выполнить операцию.")
  }
  return response.status === 204 ? null : response.json()
}

function el(tag, text = "", className = "") {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

function action(text, handler, className = "secondary") {
  const button = el("button", text, className)
  button.type = "button"
  button.addEventListener("click", handler)
  return button
}

function show(view) {
  document.body.classList.toggle("is-playing", view === "player")
  document.body.classList.toggle("is-managing", view === "manager")
  for (const id of ["library", "manager", "player", "restriction-screen"]) {
    const section = byId(id)
    if (section) section.hidden = id !== view
  }
}

function play(game, button) {
  closeZip()
  if (game.kind === "zip") {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const view = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("")
    activeZip = { gameId: game.id, view }
  }
  lastPlayButton = button
  gameTitle.textContent = game.title
  frame.title = game.title
  frame.src = root + "/play/" + encodeURIComponent(game.id) + (activeZip ? "?view=" + activeZip.view : "")
  show("player")
  gameTitle.focus()
}

byId("back")?.addEventListener("click", async () => {
  if (document.fullscreenElement === player) await document.exitFullscreen().catch(() => {})
  closeZip()
  frame.removeAttribute("src")
  show("library")
  lastPlayButton?.focus()
})

if (document.fullscreenEnabled && player?.requestFullscreen) {
  fullscreenButton.hidden = false
  fullscreenButton.addEventListener("click", () => {
    const change = document.fullscreenElement === player
      ? document.exitFullscreen()
      : player.requestFullscreen()
    change.catch(() => {})
  })
  document.addEventListener("fullscreenchange", () => {
    fullscreenButton.textContent = document.fullscreenElement === player ? "Выйти из режима" : "Во весь экран"
  })
}

manageButton.addEventListener("click", () => {
  show("manager")
  byId("manager-title").focus()
  if (restrictionScreen) void refresh()
})

byId("library-link").addEventListener("click", () => {
  show(restrictionScreen ? "restriction-screen" : "library")
  manageButton.focus()
  if (restrictionScreen) window.dispatchEvent(new Event("game-manager-closed"))
})

function openEdit(game) {
  editing = game
  editForm.reset()
  editTitle.value = game.title
  editVersion.value = game.manual_version || ""
  byId("edit-version-help").textContent = game.version
    ? "Текущая версия: " + game.version + ". Оставьте поле пустым для автоматического определения."
    : "Оставьте поле пустым, чтобы взять версию из метаданных или имени файла."
  editStatus.textContent = ""
  dialog.showModal()
}

byId("edit-close").addEventListener("click", () => dialog.close())

async function removeGame(game, button) {
  if (!window.confirm("Удалить игру «" + game.title + "»?")) return
  button.disabled = true
  try {
    await request("/catalog/" + encodeURIComponent(game.id), { method: "DELETE" })
    await refresh()
    manageStatus.textContent = "Игра удалена."
  } catch (error) {
    manageStatus.textContent = error.message
  } finally {
    button.disabled = false
  }
}

function gameCard(game) {
  const card = el("li", "", "card")
  const top = el("div", "", "card-top")
  top.append(el("span", game.kind.toUpperCase(), "tag"))
  if (game.version) top.append(el("span", game.version, "version"))
  const body = el("div", "", "card-body")
  const button = action("Играть", () => play(game, button), "primary")
  button.setAttribute("aria-label", "Играть в " + game.title)
  body.append(el("h3", game.title), button)
  card.append(top, body)
  return card
}

function managementRow(game) {
  const row = el("li", "", "manage-row")
  const buttons = el("div", "", "actions")
  const edit = action("Настроить", () => openEdit(game))
  const remove = action("Удалить", () => removeGame(game, remove), "danger")
  edit.setAttribute("aria-label", "Настроить игру " + game.title)
  remove.setAttribute("aria-label", "Удалить игру " + game.title)
  buttons.append(edit, remove)
  row.append(el("h3", game.title), el("small", game.kind.toUpperCase() + " · " + (game.version || "без версии")), buttons)
  return row
}

async function loadCatalog() {
  const catalog = await request("/catalog")
  manageGames.replaceChildren(...(catalog.can_manage ? catalog.games.map(managementRow) : []))
  manageButton.hidden = !catalog.can_manage
  manageStatus.textContent = catalog.games.length ? "" : "Пока нет загруженных игр."
  if (restrictionScreen) return
  byId("games").replaceChildren(...catalog.games.map(gameCard))
  if (!catalog.can_manage && !byId("manager").hidden) show("library")
  catalogStatus.textContent = catalog.games.length ? "" : "Загруженные игры появятся здесь."
  const version = byId("tavern-version")
  version.textContent = catalog.builtin_version || ""
  version.hidden = !catalog.builtin_version
  if (requestedGame) {
    const index = catalog.games.findIndex(game => game.id === requestedGame)
    requestedGame = null
    if (index >= 0) play(catalog.games[index], byId("games").children[index].querySelector("button"))
  }
}

async function refresh() {
  try {
    await loadCatalog()
  } catch (error) {
    if (catalogStatus) catalogStatus.textContent = error.message
    manageStatus.textContent = error.message
  }
}

function uploadFile(path, method, file, details) {
  const query = new URLSearchParams({ filename: file.name, ...details })
  return request(path + "?" + query, {
    method,
    headers: { "Content-Type": "application/octet-stream" },
    body: file,
  })
}

upload.addEventListener("submit", async event => {
  event.preventDefault()
  const files = Array.from(fileInput.files)
  const button = upload.querySelector("button")
  const versionInput = byId("upload-version")
  if (!files.length || button.disabled) return

  button.disabled = fileInput.disabled = versionInput.disabled = true
  uploadErrors.replaceChildren()
  uploadErrors.hidden = true
  let uploaded = 0

  try {
    for (const [index, file] of files.entries()) {
      uploadStatus.textContent = `Загрузка ${index + 1} из ${files.length}…`
      try {
        await uploadFile("/catalog", "POST", file, { version: versionInput.value })
        uploaded += 1
      } catch (error) {
        uploadErrors.append(el("li", `${file.name} — ${error.message}`))
        uploadErrors.hidden = false
      }
    }
    upload.reset()
    uploadStatus.textContent = `Загружено игр: ${uploaded} из ${files.length}.`
    if (uploaded) await refresh()
  } finally {
    button.disabled = fileInput.disabled = versionInput.disabled = false
  }
})

editForm.addEventListener("submit", async event => {
  event.preventDefault()
  const button = editForm.querySelector('button[type="submit"]')
  if (!editing || button.disabled) return

  const path = "/catalog/" + encodeURIComponent(editing.id)
  const details = { title: editTitle.value, version: editVersion.value }
  const file = editFile.files[0]
  button.disabled = true
  editStatus.textContent = "Сохраняем…"
  try {
    if (file) await uploadFile(path, "PUT", file, details)
    else await request(path, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(details),
    })
    dialog.close()
    await refresh()
    manageStatus.textContent = "Изменения сохранены."
  } catch (error) {
    editStatus.textContent = error.message
  } finally {
    button.disabled = false
  }
})

if (!restrictionScreen) void profilePanel()


window.addEventListener("argus:games-access", event => {
  const available = Boolean(event.detail.can_manage)
  const wasAvailable = !manageButton.hidden
  if (available === wasAvailable) return
  if (!available) {
    manageButton.hidden = true
    manageGames.replaceChildren()
    if (!byId("manager").hidden) show("library")
  } else {
    void loadCatalog().catch(() => {})
  }
})

if (byId("cs-play")) {
  const link = byId("cs-play")
  const label = byId("cs-invitations")
  const initial = label.textContent
  const refresh = async () => {
    if (document.hidden || byId("library").hidden) return
    try {
      const response = await fetch("/tavern/cs/lobby", { cache: "no-store" })
      if (!response.ok) return
      const { rooms } = await response.json()
      const invites = rooms.filter(room => room.invited)
      label.textContent = invites.length ? "Приглашения в комнаты — " + invites.map(room => room.name).join(", ") : initial
      link.href = invites.length ? "/tavern/cs/?invites=1" : "/tavern/cs/"
      link.textContent = invites.length ? "Посмотреть приглашения" : "Играть"
    } catch { /* Retry on the next poll. */ }
  }
  document.addEventListener("argus:profile-ready",refresh)
  setInterval(refresh, 8000)
  document.addEventListener("visibilitychange", refresh)
}
async function profilePanel() {
  const panel = byId("identity")
  const library = byId("library")
  library.hidden = true
  const error = el("p")
  panel.replaceChildren(error)
  try {
    const p = await request("/profile", {cache:"no-store"})
    const choosing = !p.nick || p.grant
    const status = {pending:"Заявка на рассмотрении",approved:"Заявка одобрена",rejected:"Заявка отклонена"}
    const header = el("div", "", "row")
    header.append(el("strong", p.nick || "Выберите единый игровой ник"))
    if (p.nick) header.append(el("span","Смен имени — "+p.changes))
    panel.prepend(header)
    if (p.request) panel.append(el("p",status[p.request.status]))
    const form = el("form")
    const name = el("input")
    name.maxLength=16
    name.placeholder=choosing?"Игровой ник":"Желаемый ник (необязательно)"
    name.setAttribute("aria-label",name.placeholder)
    name.required=choosing
    const reason = el("input")
    reason.placeholder="Причина смены"
    reason.setAttribute("aria-label",reason.placeholder)
    reason.required=true
    reason.maxLength=300
    if (choosing) form.append(el("span","3–16 букв, цифр, дефисов или подчёркиваний. Без пробелов."))
    else form.append(reason)
    const send = el("button",choosing?(p.nick?"Сменить ник":"Подтвердить ник"):"Отправить заявку","primary")
    form.append(name,send)
    form.onsubmit=async event=>{
      event.preventDefault()
      send.disabled=true
      try {
        await request("/profile",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({action:choosing?"choose":"request",name:name.value,reason:reason.value,revision:p.revision})})
        await profilePanel()
      } catch(e){error.textContent=e.message;send.disabled=false}
    }
    if (choosing) panel.append(form)
    else if (p.request?.status!=="pending") {
      const details=el("details")
      details.append(el("summary","Запросить смену ника"),form)
      panel.append(details)
    }
    if(!p.nick)return
    const scores=el("details")
    scores.append(el("summary","Рейтинг и мои результаты"))
    scores.ontoggle=async()=>{
      if(!scores.open||scores.children.length>1)return
      try {
        const {games}=await request("/ratings",{cache:"no-store"})
        for(const game of Object.values(games)){
          scores.append(el("h3",game.title))
          if(!game.players){scores.append(el("p","Рейтинг не поддерживается"));continue}
          const list=el("ol"), mine=game.players.find(row=>row.nick===p.nick)
          const line=row=>row.nick+" · очки "+row.points+" · матчи "+row.games+" · победы "+row.wins
          scores.append(el("p",mine?"Мой результат · "+line(mine):"У вас пока нет результатов"))
          for(const row of game.players) list.append(el("li",line(row)))
          scores.append(list)
        }
      } catch(e){error.textContent=e.message}
    }
    panel.append(scores)
    library.hidden=false
    document.dispatchEvent(new Event("argus:profile-ready"))
    await refresh()
  } catch(e){error.textContent=e.message}
}
