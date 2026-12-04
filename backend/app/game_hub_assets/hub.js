const root = "/tavern/hub"
const catalogStatus = document.getElementById("catalog-status")
const uploadStatus = document.getElementById("upload-status")
const uploadErrors = document.getElementById("upload-errors")
const library = document.getElementById("library")
const games = document.getElementById("games")
const upload = document.getElementById("upload")
const fileInput = document.getElementById("file")
const player = document.getElementById("player")
const gameTitle = document.getElementById("game-title")
const frame = document.getElementById("game-frame")
let lastPlayButton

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

function action(text, handler, className = "") {
  const button = document.createElement("button")
  button.type = "button"
  button.textContent = text
  button.className = className
  button.addEventListener("click", handler)
  return button
}

function play(game, button) {
  lastPlayButton = button
  gameTitle.textContent = game.title
  frame.title = game.title
  frame.src = root + "/play/" + encodeURIComponent(game.id)
  library.hidden = true
  player.hidden = false
  gameTitle.focus()
}

document.getElementById("back").addEventListener("click", () => {
  player.hidden = true
  frame.removeAttribute("src")
  library.hidden = false
  lastPlayButton?.focus()
})

async function removeGame(game, button) {
  if (!window.confirm("Удалить игру «" + game.title + "»?")) return
  button.disabled = true
  try {
    await request("/catalog/" + encodeURIComponent(game.id), { method: "DELETE" })
    await loadCatalog()
    catalogStatus.textContent = "Игра удалена."
  } catch (error) {
    catalogStatus.textContent = error.message
  } finally {
    button.disabled = false
  }
}

async function loadCatalog() {
  const catalog = await request("/catalog")
  games.querySelectorAll("[data-uploaded]").forEach(card => card.remove())
  const cards = document.createDocumentFragment()
  for (const game of catalog.games) {
    const card = document.createElement("li")
    card.className = "card"
    card.dataset.uploaded = ""
    const title = document.createElement("h2")
    title.textContent = game.title
    const actions = document.createElement("div")
    actions.className = "actions"
    const playButton = action("Играть", () => play(game, playButton), "primary")
    actions.append(playButton)
    if (catalog.can_manage) {
      const deleteButton = action("Удалить", () => removeGame(game, deleteButton), "danger")
      deleteButton.setAttribute("aria-label", "Удалить игру " + game.title)
      actions.append(deleteButton)
    }
    card.append(title, actions)
    cards.append(card)
  }
  games.append(cards)
  upload.hidden = !catalog.can_manage
  catalogStatus.textContent = ""
}

upload.addEventListener("submit", async event => {
  event.preventDefault()
  const files = Array.from(fileInput.files)
  const button = upload.querySelector("button")
  if (!files.length || button.disabled) return

  button.disabled = true
  fileInput.disabled = true
  uploadErrors.replaceChildren()
  uploadErrors.hidden = true
  let uploaded = 0

  try {
    for (const [index, file] of files.entries()) {
      uploadStatus.textContent = `Загрузка ${index + 1} из ${files.length}…`
      try {
        await request("/catalog?" + new URLSearchParams({ filename: file.name }), {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: file,
        })
        uploaded += 1
      } catch (error) {
        const item = document.createElement("li")
        item.textContent = `${file.name} — ${error.message}`
        uploadErrors.append(item)
        uploadErrors.hidden = false
      }
    }

    upload.reset()
    uploadStatus.textContent = uploaded === 1 && files.length === 1
      ? "Игра добавлена."
      : `Загружено игр: ${uploaded} из ${files.length}.`
    if (uploaded) {
      await loadCatalog().catch(error => { catalogStatus.textContent = error.message })
    }
  } finally {
    button.disabled = false
    fileInput.disabled = false
  }
})

loadCatalog().catch(error => { catalogStatus.textContent = error.message })
