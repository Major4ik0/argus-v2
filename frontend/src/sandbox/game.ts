import { relationBetween, setStance, stances } from './diplomacy.ts'
import type { Stance } from './diplomacy.ts'
import { addAnimal, cast, fauna, powers, season } from './ecology.ts'
import type { Power, Species } from './ecology.ts'
import { date, inspector } from './inspection.ts'
import { land, makeWorld, paint, settle, size, stepWorld, terrainNames, weather, separation, stateName, villageName, stateColors } from './world.ts'
import { renderer } from './draw.ts'
import { openStorage, persist, readWorld, restore, snapshot } from './storage.ts'
import type { World, MapKind } from './world.ts'

const brushes = ['#20556e', '#388e8b', '#dabb79', '#88a853', '#4b7552', '#8e938a']
const shell = `
  <section class="li-front">
    <p>Песочница АРГУСа</p><h1>Живые острова</h1>
    <div class="li-front-actions">
      <button data-action="continue" disabled>Продолжить</button>
      <button data-action="settings" class="li-primary">Новый мир</button>
      <button data-action="import">Импорт мира</button>
    </div>
    <form class="li-settings" hidden>
      <label>Тип карты <select name="kind"><option value="archipelago">Архипелаг</option><option value="continents">Континенты</option><option value="island">Большой остров</option></select></label>
      <label>Сид <input name="seed" type="number" step="1" min="0" max="999999" placeholder="Случайный"></label>
      <button class="li-primary">Создать мир</button><small>512 × 512 клеток</small>
    </form>
    <p class="li-front-note"></p>
  </section>
  <div class="li-world" hidden>
  <header class="li-header">
    <div class="li-brand">
      <span class="li-emblem" aria-hidden="true">❖</span>
      <div><h1>Живые острова</h1><p>Песочница АРГУСа</p></div>
    </div>
    <div class="li-actions">
      <a href="/">← АРГУС</a>
      <button data-action="import">Импорт</button>
      <button data-action="export">Экспорт</button>
      <button data-action="menu">В меню</button>
    </div>
  </header>
  <div class="li-layout">
    <aside class="li-sidebar">
      <h2>Редактор мира</h2>
      <div class="li-tools" aria-label="Инструменты">
        <button data-tool="look" aria-pressed="true"><span>◎</span> Осмотр</button>
        <button data-tool="move" aria-pressed="false"><span>✥</span> Камера</button>
        <button data-tool="people" aria-pressed="false"><span>♟</span> Поселить людей</button>
      </div>
      <div class="li-segment li-sizes"><button data-amount="1" aria-pressed="false">Один</button><button data-amount="4" aria-pressed="true">Группа</button></div>
      <h2>Природа</h2>
      <div class="li-segment"><button data-tool="fire" aria-pressed="false">Огонь</button><button data-tool="rain" aria-pressed="false">Дождь</button></div>
      <details class="li-report li-nature"><summary>Животные и явления</summary>
        <div class="li-tools">
          ${Object.entries({...fauna, ...powers}).map(([id, name]) => `<button data-tool="${id}" aria-pressed="false">${name}</button>`).join('')}
        </div>
      </details>
      <details class="li-report li-nature"><summary>Законы мира</summary>
        <label><input type="checkbox" data-law="regrowth" checked> Рост лесов</label>
        <label><input type="checkbox" data-law="weather" checked> Погода</label>
      </details>
      <h2>Ландшафт</h2>
      <div class="li-brushes" aria-label="Кисти">
        ${terrainNames.map((name, tile) => `<button data-tool="${tile}" aria-pressed="false"><i style="--swatch:${brushes[tile]}"></i>${name}</button>`).join('')}
      </div>
      <h2>Размер кисти</h2>
      <div class="li-segment li-sizes" aria-label="Размер кисти">
        <button data-radius="1" aria-pressed="false">Малая</button>
        <button data-radius="4" aria-pressed="true">Средняя</button>
        <button data-radius="9" aria-pressed="false">Большая</button>
      </div>
      <p class="li-tip">Выбери «Поселить людей» и коснись суши.</p>
    </aside>
    <main class="li-stage">
      <div class="li-map">
        <canvas tabindex="0" aria-label="Карта живых островов"></canvas>
        <div class="li-map-label"><i></i> <b class="li-map-kind">Мир</b> <span class="li-map-seed"></span><span data-value="season"></span></div>
        <div class="li-zoom" aria-label="Управление камерой">
          <button data-action="plus" aria-label="Приблизить">＋</button>
          <button data-action="minus" aria-label="Отдалить">−</button>
          <button data-action="village" aria-label="К деревне" title="К деревне">⚑</button>
          <button data-action="fit" aria-label="Показать весь мир">⌂</button>
        </div>
      </div>
      <section class="li-inspect" aria-label="Обзор" hidden></section>
      <div class="li-under">
        <div class="li-clock">
          <div class="li-segment" aria-label="Скорость симуляции">
            <button data-speed="0" aria-label="Пауза" aria-pressed="false"><i class="li-pause" aria-hidden="true"></i></button>
            <button data-speed="1" aria-pressed="true">1×</button>
            <button data-speed="2" aria-pressed="false">2×</button>
            <button data-speed="4" aria-pressed="false">4×</button>
            <button data-speed="16" aria-pressed="false" title="Быстрая смена лет">16×</button>
          </div>
          <span data-value="time"></span>
        </div>
        <span class="li-save" role="status">Загрузка мира…</span>
      </div>
      <details class="li-report"><summary>Поселения</summary><div class="li-villages"></div></details>
      <details class="li-report"><summary>Дипломатия</summary>
        <div class="li-diplomacy">
          <label>Первый союз <select data-state="first"></select></label>
          <label>Второй союз <select data-state="second"></select></label>
          <p data-relations></p>
          <div class="li-segment">
            <button data-stance="alliance">Заключить союз</button>
            <button data-stance="war">Начать войну</button>
            <button data-stance="truce">Перемирие</button>
          </div>
          <ul data-campaigns></ul>
        </div>
      </details>
      <details class="li-report"><summary>Журнал событий</summary><ol class="li-log"></ol></details>
      <div class="li-stats" aria-label="Статистика мира">
        <div><i class="li-stat-people">♟</i><span>Жители<strong data-value="people">0</strong></span></div>
        <div><i class="li-stat-homes">⌂</i><span>Дома<strong data-value="houses">0</strong></span></div>
        <div><i class="li-stat-wood">▥</i><span>Древесина<strong data-value="wood">0</strong></span></div>
        <div><i class="li-stat-food">✿</i><span>Еда<strong data-value="food">0</strong></span></div>
      </div>
    </main>
  </div></div>
  <dialog class="li-editor">
    <form>
      <h2>Изменить жителя</h2>
      <label>Профессия<select name="profession"></select></label>
      <label>Черта<select name="trait"></select></label>
      <p class="li-trait-effect"></p>
      <label>Здоровье<input name="health" type="number" min="1" max="100" step="1" required></label>
      <label>Рабочее место<select name="workplace"></select></label>
      <div class="li-front-actions"><button type="submit" class="li-primary">Применить</button><button type="button" data-cancel>Отмена</button></div>
    </form>
  </dialog>
  <input type="file" accept=".json,application/json" hidden aria-label="Файл мира">
`

type CameraPoint = { x: number; y: number }
type Stroke = { id: number; screen: CameraPoint; cell: CameraPoint }

export function mountSandbox(root: HTMLElement) {
  root.classList.add('li-root')
  root.innerHTML = shell
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const canvas = get<HTMLCanvasElement>('canvas')
  const file = get<HTMLInputElement>('input[type=file]')
  const front = get('.li-front')
  const worldScreen = get('.li-world')
  const settings = get<HTMLFormElement>('.li-settings')
  const proceed = get<HTMLButtonElement>('[data-action=continue]')
  const menuNote = get('.li-front-note')
  const villageList = get('.li-villages')
  const journal = get('.li-log')
  const firstState = get<HTMLSelectElement>('[data-state=first]')
  const secondState = get<HTMLSelectElement>('[data-state=second]')
  const relationsReadout = get('[data-relations]')
  const campaignsReadout = get('[data-campaigns]')
  let stateKey = ''
  let campaignKey = ''
  const status = get('.li-save')
  const editor = get<HTMLDialogElement>('.li-editor')
  const inspect = inspector(get('.li-inspect'), editor, () => { needsSave = true })
  const readouts = new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-value]'),
    item => [item.dataset.value, item]))
  const draw = renderer(canvas)
  const events = new AbortController()
  const listen = { signal: events.signal }
  let world: World | undefined
  let db: IDBDatabase | undefined
  let selected: number | undefined
  let tool = 'look'
  let radius = 4
  let speed = 0
  let amount = 4
  let playing = false
  let ready = false
  let villageKey = ''
  let logKey = ''
  let frame = 0
  let previous = 0
  let elapsed = 0
  let needsSave = false
  let saving = false
  let lastSave = 0
  let statusUntil = 0
  let zoom = 1
  let center: CameraPoint = { x: size / 2, y: size / 2 }
  let hover: CameraPoint | undefined
  let stroke: Stroke | undefined
  let pinchDistance = 0
  const touches = new Map<number, CameraPoint>()

  function message(text: string, hold = 0) {
    status.textContent = text
    if (!playing) menuNote.textContent = text
    statusUntil = performance.now() + hold
  }

  function pressed(group: string, value: string) {
    for (const button of root.querySelectorAll<HTMLButtonElement>(`[data-${group}]`)) {
      button.setAttribute('aria-pressed', String(button.dataset[group] === value))
    }
  }

  function camera() {
    const scale = Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight)) / size * zoom
    return {
      x: canvas.clientWidth / 2 - center.x * scale,
      y: canvas.clientHeight / 2 - center.y * scale,
      scale,
    }
  }

  function screen(event: PointerEvent | WheelEvent) {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function location(point: CameraPoint) {
    const { x, y, scale } = camera()
    return { x: (point.x - x) / scale, y: (point.y - y) / scale }
  }

  function cell(point: CameraPoint) {
    const position = location(point)
    return { x: Math.floor(position.x), y: Math.floor(position.y) }
  }

  function pan(dx: number, dy: number) {
    const { scale } = camera()
    center.x = Math.min(size, Math.max(0, center.x - dx / scale))
    center.y = Math.min(size, Math.max(0, center.y - dy / scale))
  }

  function magnify(ratio: number, focus = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }) {
    const anchor = location(focus)
    zoom = Math.min(20, Math.max(1, zoom * ratio))
    const after = location(focus)
    center.x = Math.min(size, Math.max(0, center.x + anchor.x - after.x))
    center.y = Math.min(size, Math.max(0, center.y + anchor.y - after.y))
  }

  function apply(point: CameraPoint) {
    if (!world || point.x < 0 || point.y < 0 || point.x >= size || point.y >= size) return
    const at = point.y * size + point.x
    if (Object.hasOwn(fauna, tool)) {
      if (addAnimal(world, at, tool as Species)) needsSave = true
      else if (!land(world, at)) message('Животным нужна суша', 2600)
      return
    }
    if (Object.hasOwn(powers, tool)) {
      if (cast(world, tool as Power, at, radius, draw.mark)) needsSave = true
      return
    }
    if (tool === 'people') {
      if (settle(world, at, amount)) needsSave = true
      else if (!land(world, at)) message('Выбери песок, траву или лес', 2600)
      else message('Достигнут предел населения', 2600)
      return
    }
    if (tool === 'fire' || tool === 'rain') {
      weather(world, point.x, point.y, radius, tool === 'fire')
      needsSave = true
      return
    }
    if (tool === 'look') {
      const building = world.houses.reduce<{ at: number; distance: number } | undefined>((pick, b) => {
        const distance = separation(b.at, at)
        return distance <= Math.max(1, 6 / camera().scale) && (!pick || distance < pick.distance) ? { at: b.at, distance } : pick
      }, undefined)
      const village = world.villages.find(v => separation(v.center, at) < Math.max(2, 8 / camera().scale))
      let best = Math.max(1, 6 / camera().scale)
      selected = undefined
      for (const person of world.people) {
        const distance = separation(person.at, at)
        if (distance > best) continue
        selected = person.id
        best = distance
      }
      if (building && (selected === undefined || building.distance <= best)) {
        selected = undefined
        inspect.select({ kind: 'building', at: building.at })
      } else if (selected !== undefined) inspect.select({ kind: 'person', id: selected })
      else if (village) inspect.select({ kind: 'village', id: village.id })
      else inspect.select()
      return
    }
    if (tool !== 'move') {
      paint(world, point.x, point.y, radius, Number(tool), draw.mark)
      needsSave = true
    }
  }

  function updateDiplomacy() {
    if (!world) return
    const states = [...new Set(world.villages.map(v => v.state))]
    const key = states.join(',')
    if (key !== stateKey) {
      stateKey = key
      const previous = [firstState.value, secondState.value]
      for (const [index, select] of [firstState, secondState].entries()) {
        select.replaceChildren(...states.map(id => new Option(stateName(id), String(id))))
        select.value = states.map(String).includes(previous[index]) ? previous[index] : String(states[index] ?? '')
      }
    }
    if (firstState.value === secondState.value && states.length > 1) {
      secondState.value = String(states.find(id => id !== Number(firstState.value)))
    }
    const available = states.length >= 2
    const pair = available ? relationBetween(world, Number(firstState.value), Number(secondState.value)) : undefined
    const summary = available ? `${stances[pair?.stance ?? 'neutral']} · доверие ${pair?.trust ?? 0}${pair?.stance === 'truce' ? ` · ещё ${Math.max(0, Math.ceil((pair.until - world.tick) / 12))} дн.` : ''}` :
      'Для дипломатии нужны два независимых поселения.'
    if (relationsReadout.textContent !== summary) relationsReadout.textContent = summary
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-stance]')) {
      button.disabled = !available || button.dataset.stance === pair?.stance
    }
    const lines = world.campaigns.map(c => `№${c.home} → №${c.target} · ${c.siege ? `осада ${c.siege}/4` : `в пути, ${c.route.length} клеток`} · силы ${c.strength}`)
    const signature = lines.join('|')
    if (signature !== campaignKey) {
      campaignKey = signature
      campaignsReadout.replaceChildren(...lines.map(line => {
        const item = document.createElement('li')
        item.textContent = line
        return item
      }))
    }
  }

  function updateReadouts() {
    if (!world) return
    const values = {
      people: world.people.length,
      houses: world.houses.filter(h => h.kind === 'house' && h.level).length,
      wood: world.villages.reduce((total, v) => total + v.wood, 0),
      food: world.villages.reduce((total, v) => total + v.food, 0),
      time: date(world.tick),
      season: `${season(world.tick)} · зверей ${world.animals.length} · судов ${world.ships.length}`,
    }
    for (const [name, value] of Object.entries(values)) {
      const field = readouts.get(name)!
      if (field.textContent !== String(value)) field.textContent = String(value)
    }
    const listKey = world.villages.map(v => `${v.id}:${v.state}`).join(',')
    if (listKey !== villageKey) {
      villageKey = listKey
      villageList.replaceChildren(...world.villages.map(v => {
        const button = document.createElement('button')
        button.dataset.village = String(v.id)
        button.style.borderColor = stateColors[v.state % stateColors.length]
        button.textContent = `${villageName(v.id)} · ${stateName(v.state)}`
        return button
      }))
    }
    const nextLog = world.events.join('\u001f')
    if (nextLog !== logKey) {
      logKey = nextLog
      journal.replaceChildren(...world.events.map(line => {
        const item = document.createElement('li')
        item.textContent = line
        return item
      }))
    }
    inspect.render(world)
    updateDiplomacy()
  }

  function replace(next: World) {
    world = next
    for (const input of root.querySelectorAll<HTMLInputElement>('[data-law]')) {
      input.checked = next.laws[input.dataset.law as keyof World['laws']]
    }
    get('.li-map-kind').textContent = { archipelago: 'Архипелаг', continents: 'Континенты', island: 'Большой остров' }[next.kind]
    get('.li-map-seed').textContent = `512 × 512 · сид ${next.seed}`
    selected = undefined
    inspect.select()
    elapsed = 0
    zoom = 1
    center = { x: size / 2, y: size / 2 }
    hover = undefined
    needsSave = true
    draw.reset(world)
    updateReadouts()
  }

  async function save(now: number) {
    if (!world || !db || !needsSave || saving) return
    needsSave = false
    saving = true
    lastSave = now
    try {
      await persist(db, world)
      if (!events.signal.aborted && performance.now() > statusUntil) message('Мир сохранён на устройстве')
    } catch {
      needsSave = true
      if (!events.signal.aborted) message('Ошибка сохранения · доступен экспорт', 4000)
    } finally {
      saving = false
    }
  }

  function loop(now: number) {
    const delta = previous ? Math.min(now - previous, 250) : 0
    previous = now
    if (world && playing) {
      if (!editor.open) elapsed += delta * speed
      while (speed > 0 && elapsed >= 250) {
        stepWorld(world, draw.mark)
        elapsed -= 250
        needsSave = true
      }
      const view = camera()
      const cursor = hover && (isBrush(tool) || Object.hasOwn(powers, tool)) && !touches.size ? { ...hover, radius } : undefined
      draw.draw(world, view.x, view.y, view.scale, selected, cursor)
      updateReadouts()
    }
    if (now - lastSave >= 1200) void save(now)
    frame = requestAnimationFrame(loop)
  }

  function isBrush(value: string) { return /^\d$/.test(value) || value === 'fire' || value === 'rain' }

  function showGame() {
    playing = true
    front.hidden = true
    worldScreen.hidden = false
    speed = 0
    elapsed = 0
    pressed('speed', '0')
  }

  settings.addEventListener('submit', event => {
    event.preventDefault()
    if (!ready || (world && !window.confirm('Заменить текущий мир?'))) return
    const fields = new FormData(settings)
    const seed = String(fields.get('seed') ?? '')
    replace(makeWorld(seed ? Number(seed) : undefined, fields.get('kind') as MapKind))
    showGame()
    void save(performance.now())
  }, listen)

  root.addEventListener('change', event => {
    const input = event.target as HTMLInputElement
    const law = input.dataset.law as keyof World['laws'] | undefined
    if (world && law && Object.hasOwn(world.laws, law)) {
      world.laws[law] = input.checked
      needsSave = true
      void save(performance.now())
    }
  }, listen)

  root.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button) return
    const { action, radius: brushSize, speed: rate, tool: nextTool } = button.dataset
    if (button.dataset.amount) { amount = Number(button.dataset.amount); pressed('amount', button.dataset.amount) }
    if (action === 'settings') settings.hidden = !settings.hidden
    if (action === 'continue' && world) showGame()
    if (action === 'import' && ready) file.click()
    if (action === 'menu') {
      playing = false
      front.hidden = false
      worldScreen.hidden = true
      settings.hidden = true
      proceed.disabled = !world
      void save(performance.now())
      return
    }
    if (nextTool !== undefined) {
      tool = nextTool
      if (tool !== 'look') { selected = undefined; inspect.select() }
      canvas.dataset.tool = tool
      pressed('tool', tool)
    }
    if (brushSize) { radius = Number(brushSize); pressed('radius', brushSize) }
    if (rate !== undefined) { speed = Number(rate); elapsed = 0; pressed('speed', rate) }
    if (action === 'plus') magnify(1.5)
    if (action === 'minus') magnify(1 / 1.5)
    if (action === 'fit') { zoom = 1; center = { x: size / 2, y: size / 2 } }
    if (!world) return
    if (button.dataset.stance && Object.hasOwn(stances, button.dataset.stance)) {
      if (setStance(world, Number(firstState.value), Number(secondState.value), button.dataset.stance as Stance, 'Вмешательство игрока.')) {
        needsSave = true
        void save(performance.now())
      }
    }
    if (action === 'village' || button.dataset.village) {
      const firstVillage = button.dataset.village ? world.villages.find(v => v.id === Number(button.dataset.village)) : world.villages[0]
      if (!firstVillage) message('Сначала посели людей на суше', 2600)
      else {
        selected = undefined
        inspect.select({ kind: 'village', id: firstVillage.id })
        const { center: at } = firstVillage
        center = { x: at % size + .5, y: (at / size | 0) + .5 }
        zoom = Math.max(zoom, Math.min(20, 7 * size / Math.min(canvas.clientWidth, canvas.clientHeight)))
      }
    }
    if (action === 'export') {
      const saved = snapshot(world)
      const blob = new Blob([JSON.stringify({ ...saved, terrain: Array.from(saved.terrain) })],
        { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `living-islands-${world.seed}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }
  }, listen)

  file.addEventListener('change', async () => {
    const picked = file.files?.[0]
    file.value = ''
    if (!picked) return
    try {
      if (picked.size > 4_000_000) throw new Error('Файл превышает 4 МБ')
      const next = readWorld(JSON.parse(await picked.text()))
      if (events.signal.aborted) return
      if (world && !window.confirm('Заменить текущий мир импортированным?')) return
      replace(next)
      showGame()
      message('Мир импортирован', 3000)
      void save(performance.now())
    } catch (error) {
      if (!events.signal.aborted) message(`Импорт не удался: ${error instanceof Error ? error.message : 'неверный файл'}`, 6500)
    }
  }, listen)

  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    magnify(Math.exp(-event.deltaY * .002), screen(event))
  }, { ...listen, passive: false })

  canvas.addEventListener('contextmenu', event => event.preventDefault(), listen)
  canvas.addEventListener('pointerdown', event => {
    if (!world || event.button > 2) return
    const point = screen(event)
    canvas.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, point)
    if (touches.size > 1) { stroke = undefined; pinchDistance = 0; return }
    stroke = { id: event.pointerId, screen: point, cell: cell(point) }
    if (event.button === 0 && isBrush(tool) && event.pointerType !== 'touch') apply(stroke.cell)
  }, listen)

  canvas.addEventListener('pointermove', event => {
    const point = screen(event)
    const next = cell(point)
    hover = next
    if (touches.has(event.pointerId)) touches.set(event.pointerId, point)
    if (touches.size > 1) {
      const [a, b] = Array.from(touches.values())
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDistance && distance > 0) magnify(distance / pinchDistance, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
      pinchDistance = distance
      return
    }
    if (!stroke || stroke.id !== event.pointerId) return
    if (tool === 'move' || (event.buttons & 6)) pan(point.x - stroke.screen.x, point.y - stroke.screen.y)
    else if (isBrush(tool)) {
      const dx = next.x - stroke.cell.x, dy = next.y - stroke.cell.y
      const steps = Math.max(Math.abs(dx), Math.abs(dy), 1)
      for (let i = 0; i <= steps; i++) {
        apply({ x: Math.round(stroke.cell.x + dx * i / steps), y: Math.round(stroke.cell.y + dy * i / steps) })
      }
    }
    stroke.screen = point
    stroke.cell = next
  }, listen)

  function end(event: PointerEvent) {
    if (stroke?.id === event.pointerId) {
      if (event.type === 'pointerup' && event.button === 0 && tool !== 'move') apply(cell(screen(event)))
      stroke = undefined
    }
    touches.delete(event.pointerId)
    pinchDistance = 0
    if (event.pointerType === 'touch') hover = undefined
    if (event.type === 'pointerup') void save(performance.now())
  }

  canvas.addEventListener('pointerup', end, listen)
  canvas.addEventListener('pointercancel', end, listen)
  canvas.addEventListener('lostpointercapture', end, listen)
  canvas.addEventListener('pointerleave', () => { hover = undefined }, listen)
  canvas.addEventListener('keydown', event => {
    const key = event.key
    if (key === '+' || key === '=') magnify(1.5)
    else if (key === '-') magnify(1 / 1.5)
    else if (key === 'ArrowLeft') pan(50, 0)
    else if (key === 'ArrowRight') pan(-50, 0)
    else if (key === 'ArrowUp') pan(0, 50)
    else if (key === 'ArrowDown') pan(0, -50)
    else return
    event.preventDefault()
  }, listen)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void save(performance.now())
  }, listen)

  async function start() {
    let saved: World | undefined
    try {
      const connection = await openStorage()
      if (events.signal.aborted) { connection.close(); return }
      db = connection
      saved = await restore(connection)
      if (!events.signal.aborted) message(saved ? 'Сохранённый мир доступен' : 'Создай первый мир', 1900)
    } catch {
      if (!events.signal.aborted) message(db ? 'Сохранение не прочитано · открыт новый мир' :
        'Локальное хранилище недоступно · доступен экспорт', 5000)
    }
    if (events.signal.aborted) return
    if (saved) replace(saved)
    needsSave = false
    ready = true
    proceed.disabled = !saved
    frame = requestAnimationFrame(loop)
  }
  void start()

  return () => {
    void save(performance.now())
    events.abort()
    cancelAnimationFrame(frame)
    db?.close()
    root.replaceChildren()
  }
}
