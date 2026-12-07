const root = "/tavern/hub"
const byId = id => document.getElementById(id)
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
  for (const id of ["library", "manager", "player"]) byId(id).hidden = id !== view
}

function play(game, button) {
  lastPlayButton = button
  gameTitle.textContent = game.title
  frame.title = game.title
  frame.src = root + "/play/" + encodeURIComponent(game.id)
  show("player")
  gameTitle.focus()
}

byId("back").addEventListener("click", async () => {
  if (document.fullscreenElement === player) await document.exitFullscreen().catch(() => {})
  frame.removeAttribute("src")
  show("library")
  lastPlayButton?.focus()
})

if (document.fullscreenEnabled && player.requestFullscreen) {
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
})

byId("library-link").addEventListener("click", () => {
  show("library")
  manageButton.focus()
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
  byId("games").replaceChildren(...catalog.games.map(gameCard))
  manageGames.replaceChildren(...(catalog.can_manage ? catalog.games.map(managementRow) : []))
  manageButton.hidden = !catalog.can_manage
  if (!catalog.can_manage && !byId("manager").hidden) show("library")
  catalogStatus.textContent = catalog.games.length ? "" : "Загруженные игры появятся здесь."
  manageStatus.textContent = catalog.games.length ? "" : "Пока нет загруженных игр."
  const version = byId("tavern-version")
  version.textContent = catalog.builtin_version || ""
  version.hidden = !catalog.builtin_version
}

async function refresh() {
  try {
    await loadCatalog()
  } catch (error) {
    catalogStatus.textContent = error.message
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

refresh()
