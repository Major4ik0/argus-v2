import { inspectCell, mapViews } from './cellView.ts'
import type { MapView } from './cellView.ts'
import { editorTools } from './editor.ts'
import type { EditorTool } from './editor.ts'
import { generationKeys, mapKinds, mapSizes, settingsDefault, validSettings } from './landscape.ts'
import type { GenerationSettings } from './landscape.ts'
import { biomes, resourceNames } from './registries.ts'
import type { Resource } from './registries.ts'
import { generateWorld } from './workerClient.ts'
import type { Command } from './commands.ts'
import type { Surface } from './registries.ts'
import { spatialGrid } from './spatial.ts'
import { relationBetween, stances } from './diplomacy.ts'
import type { Stance } from './diplomacy.ts'
import { fauna, powers, season } from './ecology.ts'
import type { Power, Species } from './ecology.ts'
import { date, inspector } from './inspection.ts'
import { terrainNames, separation, stateName, villageName, stateColors } from './world.ts'
import { graphicsSettings } from './graphics.ts'
import type { Graphics, Profile } from './graphics.ts'
import { renderer } from './draw.ts'
import { portableWorld, readWorld, saveVersion } from './storage.ts'
import { importLimit, openStorage, saveError, worldStore } from './worldStore.ts'
import type { WorldInfo, WorldStore } from './worldStore.ts'
import { saveController } from './saveController.ts'
import { liveRuntime } from './runtime.ts'
import type { World, MapKind } from './world.ts'

const generationLabels = {
  land: 'Доля суши', islands: 'Число островов', sea: 'Уровень моря', mountains: 'Высота гор', rivers: 'Реки',
  lakes: 'Озёра', humidity: 'Влажность', temperature: 'Температура', plants: 'Растительность', resources: 'Ресурсы',
}
const options = (values: Record<string, string>) => Object.entries(values).map(([id, name]) =>
  `<option value="${id}">${name}</option>`).join('')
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
      <label>Название <input name="name" maxlength="60" placeholder="Новый мир"></label>
      <label>Тип карты <select name="kind">${options(mapKinds)}</select></label>
      <label>Сид <input name="seed" type="number" step="1" min="0" max="999999" placeholder="Случайный"></label>
      <label>Размер карты <select name="worldSize">${mapSizes.map(size =>
        `<option value="${size}" ${size === 512 ? 'selected' : ''}>${size} × ${size}${size === 1024 ? ' (эксперимент)' : ''}</option>`).join('')}</select></label>
      <details class="li-generation"><summary>Параметры генерации</summary>
        ${generationKeys.map(key => `<label>${generationLabels[key]} <input name="${key}" type="number" min="0" max="100" step="1" value="${settingsDefault[key]}" required></label>`).join('')}
      </details>
      <button class="li-primary" type="submit" disabled>Создать мир</button>
      <progress data-generation max="100" value="0" hidden aria-label="Генерация мира"></progress>
      <button type="button" data-action="cancel-generation" hidden>Отменить генерацию</button>
    </form>
    <p class="li-front-note" role="status"></p>
    <section class="li-worlds" aria-label="Сохранённые миры"></section>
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
      <button data-action="save">Сохранить</button>
      <button data-action="save-copy" hidden>Сохранить как копию</button>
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
      <button data-tool="found" aria-pressed="false">Основать поселение</button>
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
        ${terrainNames.map((name, tile) => `<button data-tool="${tile}" aria-pressed="false"><i style="--swatch:${brushes[tile] ?? '#b1ae9b'}"></i>${name}</button>`).join('')}
      </div>
      <details class="li-report li-land-tools"><summary>Слои и ресурсы</summary>
        <div class="li-tools">${Object.entries(editorTools).filter(([id]) => id !== 'surface').map(([id, name]) =>
          `<button data-tool="edit:${id}">${name}</button>`).join('')}</div>
        <label data-for-editor="biome" hidden>Биом <select data-edit-biome>${options(Object.fromEntries(Object.entries(biomes).map(([id, data]) => [id, data.name])))}</select></label>
        <label data-for-editor="deposit" hidden>Ресурс <select data-edit-resource>${options(resourceNames)}</select></label>
        <label data-for-editor="climate" hidden>Значение (0–255) <input data-edit-value type="number" min="0" max="255" value="128"></label>
        <div class="li-segment"><button data-action="undo" title="Ctrl+Z">Отменить правку</button>
          <button data-action="redo" title="Ctrl+Y">Повторить правку</button></div>
      </details>
      <h2>Размер кисти</h2>
      <div class="li-segment li-sizes" aria-label="Размер кисти">
        <button data-radius="1" aria-pressed="false">Малая</button>
        <button data-radius="4" aria-pressed="true">Средняя</button>
        <button data-radius="9" aria-pressed="false">Большая</button>
      </div>
      <p class="li-tip">Выбери «Поселить людей» и щёлкни по суше. Стрелки двигают карту, + и − меняют масштаб.</p>
    </aside>
    <main class="li-stage">
      <div class="li-map">
        <canvas tabindex="0" aria-label="Карта живых островов"></canvas>
        <label class="li-map-view">Слой карты <select data-map-view>${options(mapViews)}</select></label>
        <div class="li-map-label"><i></i> <b class="li-map-kind">Мир</b> <span class="li-map-seed"></span><span data-value="season"></span></div>
        <div class="li-zoom" aria-label="Управление камерой">
          <button data-action="plus" aria-label="Приблизить">＋</button>
          <button data-action="minus" aria-label="Отдалить">−</button>
          <button data-action="village" aria-label="К деревне" title="К деревне">⚑</button>
          <button data-action="fit" aria-label="Показать весь мир">⌂</button>
        </div>
      </div>
      <section class="li-cell-inspect" aria-label="Клетка мира" hidden></section>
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
      <details class="li-report li-graphics"><summary>Графика</summary>
        <label>Профиль <select data-graphics-profile>
          <option value="auto">Автоматический</option><option value="minimal">Минимальный</option><option value="low">Низкий</option>
          <option value="medium">Средний</option><option value="high">Высокий</option>
        </select></label>
        <output data-graphics-active></output>
        <label>Предел кадров <select data-graphics="fps"><option>30</option><option>60</option></select></label>
        <label>Детализация <select data-graphics="detail"><option value="0">Точки</option><option value="1">Простая</option><option value="2">Обычная</option><option value="3">Полная</option></select></label>
        <label>Эффекты <select data-graphics="effects"><option value="0">Без эффектов</option><option value="1">Статические</option><option value="2">Анимация</option></select></label>
        <label>Обновление панелей <select data-graphics="ui"><option>2</option><option>4</option><option>6</option><option>10</option></select> Гц</label>
        <label>Дальность <select data-graphics="distance"><option value="4">Ближняя</option><option value="2.5">Средняя</option><option value="1.5">Дальняя</option><option value="0">Весь экран</option></select></label>
        <label><input type="checkbox" data-graphics="names"> Имена жителей</label>
      </details>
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
      <details class="li-report li-history"><summary>История мира</summary>
        <label>Категория <select data-history-category>
          <option value="all">Все события</option><option value="population">Население</option>
          <option value="civilization">Цивилизация</option><option value="nature">Природа</option>
          <option value="player">Действия игрока</option><option value="legacy">Старый журнал</option>
        </select></label>
        <div class="li-front-actions"><button data-action="history-refresh">Обновить</button>
          <button data-action="history-more" disabled>Раньше</button><button data-action="history-export">Экспорт истории</button></div>
        <ol data-history-items></ol>
      </details>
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
  const worldList = get('.li-worlds')
  const conflictCopy = get('[data-action=save-copy]')
  const villageList = get('.li-villages')
  const journal = get('.li-log')
  const historyPanel = get<HTMLDetailsElement>('.li-history')
  const historyItems = get('[data-history-items]')
  const historyFilter = get<HTMLSelectElement>('[data-history-category]')
  const historyMore = get<HTMLButtonElement>('[data-action=history-more]')
  let historyBefore: number | null = null
  let historyRequest = 0
  const firstState = get<HTMLSelectElement>('[data-state=first]')
  const secondState = get<HTMLSelectElement>('[data-state=second]')
  const relationsReadout = get('[data-relations]')
  const campaignsReadout = get('[data-campaigns]')
  let stateKey = ''
  let campaignKey = ''
  const status = get('.li-save')
  const editor = get<HTMLDialogElement>('.li-editor')
  const inspect = inspector(get('.li-inspect'), editor, dispatch)
  const readouts = new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-value]'),
    item => [item.dataset.value, item]))
  const draw = renderer(canvas)
  const graphics = graphicsSettings(navigator)
  const graphicsForm = get<HTMLSelectElement>('[data-graphics-profile]')
  const graphicsFields = [...root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-graphics]')]
  let renderOptions = graphics.values
  let lastDraw = -Infinity
  function updateGraphics() {
    renderOptions = graphics.values
    graphicsForm.value = graphics.selected
    get('[data-graphics-active]').textContent = graphicsForm.querySelector(`option[value="${graphics.effective}"]`)?.textContent ?? ''
    for (const field of graphicsFields) {
      const value = renderOptions[field.dataset.graphics as keyof Graphics]
      if (field instanceof HTMLInputElement) field.checked = Boolean(value)
      else field.value = String(value)
    }
    drawn = ''
  }
  const events = new AbortController()
  const listen = { signal: events.signal }
  let world: World | undefined
  let engine: ReturnType<typeof liveRuntime> | undefined
  let store: WorldStore | undefined
  let saves: ReturnType<typeof saveController> | undefined
  let worlds: WorldInfo[] = []
  let busy = false
  let refreshRevision = 0
  let selected: number | undefined
  let tool = 'look'
  let radius = 4
  let amount = 4
  let playing = false
  let ready = false
  let villageKey = ''
  let logKey = ''
  let frame = 0
  let lastSave = 0
  let lastReadout = 0
  let drawn = ''
  let visualRevision = 0
  let readoutDirty = true
  let zoom = 1
  let size = 512
  let chosenCell: number | undefined
  let generationAbort: AbortController | undefined
  const generationProgress = get<HTMLProgressElement>('[data-generation]')
  const cancelGeneration = get<HTMLButtonElement>('[data-action=cancel-generation]')
  const cellPanel = get('.li-cell-inspect')

  function updateCell() {
    if (!world || chosenCell === undefined) { cellPanel.hidden = true; return }
    const info = inspectCell(world, chosenCell)
    const title = document.createElement('strong')
    title.textContent = info.title
    cellPanel.replaceChildren(title, ...info.detail.map(line => {
      const row = document.createElement('div')
      row.textContent = line
      return row
    }))
    cellPanel.hidden = false
  }

  function editPoints(points: number[]) {
    const id = tool.slice(5) as EditorTool
    const value = id === 'biome' ? Number(get<HTMLSelectElement>('[data-edit-biome]').value) :
      id === 'deposit' ? get<HTMLSelectElement>('[data-edit-resource]').value as Resource :
      Number(get<HTMLInputElement>('[data-edit-value]').value)
    for (let from = 0; from < points.length; from += 64) {
      const batch = points.slice(from, from + 64)
      if (tool.startsWith('edit:')) void dispatch({ type: 'edit', tool: id, value, points: batch, radius })
      else void dispatch({ type: 'terrain', points: batch, radius, surface: Number(tool) as Surface })
    }
  }
  let center: CameraPoint = { x: size / 2, y: size / 2 }
  let hover: CameraPoint | undefined
  let stroke: Stroke | undefined
  let pinchDistance = 0
  const touches = new Map<number, CameraPoint>()

  async function dispatch(command: Command) {
    const current = engine
    const result = await current?.dispatch(command)
    if (engine !== current) return 'Мир закрыт.'
    if (!result?.ok) {
      const error = result?.reason ?? 'Мир не загружен.'
      message(error)
      return error
    }
    if (command.type === 'speed' || command.type === 'pause' || command.type === 'resume') pressed('speed', String(result.speed))
  }

  function changed() {
    saves?.change()
    visualRevision++
    readoutDirty = true
  }

  function refreshReadout() { readoutDirty = true }

  function message(text: string) {
    status.textContent = text
    if (!playing) menuNote.textContent = text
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
    if (Object.hasOwn(fauna, tool) || tool === 'people' || tool === 'found') {
      void dispatch(tool === 'found' ? { type: 'found', at, count: amount } :
        { type: 'spawn', species: tool === 'people' ? 'human' : tool as Species, at, count: tool === 'people' ? amount : 1 })
      return
    }
    if (Object.hasOwn(powers, tool) || tool === 'fire' || tool === 'rain') {
      dispatch({ type: 'ability', power: tool as Power | 'fire' | 'rain', at, radius })
      return
    }
    if (tool === 'look') {
      chosenCell = at
      updateCell()
      const match = spatialGrid(world.houses, b => b.at, world.size).nearest(at, Math.max(1, 6 / camera().scale))
      const building = match && { at: match.at, distance: separation(match.at, at, size) }
      const village = spatialGrid(world.villages, v => v.center, world.size).nearest(at, Math.max(2, 8 / camera().scale))
      const person = spatialGrid(world.people, p => p.at, world.size).nearest(at, Math.max(1, 6 / camera().scale))
      const best = person ? separation(person.at, at, size) : Infinity
      selected = person?.id

      if (building && (selected === undefined || building.distance <= best)) {
        selected = undefined
        inspect.select({ kind: 'building', at: building.at })
      } else if (selected !== undefined) inspect.select({ kind: 'person', id: selected })
      else if (village) inspect.select({ kind: 'village', id: village.id })
      else inspect.select()
      refreshReadout()
      return
    }
    if (tool !== 'move') {
      editPoints([at])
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
    updateCell()
    updateDiplomacy()
  }

  function replace(next: World) {
    world = next
    size = next.size
    engine?.stop()
    delete root.dataset.runtime
    engine = liveRuntime(next, draw.mark, changed, message, mode => { root.dataset.runtime = mode })
    for (const input of root.querySelectorAll<HTMLInputElement>('[data-law]')) {
      input.checked = next.laws[input.dataset.law as keyof World['laws']]
    }
    get('.li-map-kind').textContent = mapKinds[next.kind]
    get('.li-map-seed').textContent = `${size} × ${size} · сид ${next.seed}`
    selected = undefined
    chosenCell = undefined
    inspect.select()
    engine?.resetClock()
    zoom = 1
    center = { x: size / 2, y: size / 2 }
    hover = undefined
    visualRevision++
    readoutDirty = true
    draw.reset(world)
    updateReadouts()
  }

  async function save(now: number) {
    lastSave = now
    const current = saves
    await engine?.sync()
    return current?.flush() ?? true
  }

  function loop(now: number) {
    if (world && playing && !document.hidden) {
      engine?.frame(now, !editor.open && !busy)
      if (graphics.sample(now, Boolean(engine?.speed) && !busy)) updateGraphics()
      const view = camera()
      const cursor = hover && (isBrush(tool) || Object.hasOwn(powers, tool)) && !touches.size ? { ...hover, radius } : undefined
      const key = `${visualRevision}:${view.x}:${view.y}:${view.scale}:${canvas.clientWidth}:${canvas.clientHeight}:${window.devicePixelRatio}:${selected}:${cursor?.x}:${cursor?.y}:${cursor?.radius}`
      if ((drawn !== key || draw.pending) && now - lastDraw >= 1000 / renderOptions.fps - 1) {
        draw.draw(world, view.x, view.y, view.scale, selected, cursor, renderOptions)
        lastDraw = now
        drawn = key
      }
      if (readoutDirty && now - lastReadout >= 1000 / renderOptions.ui) {
        updateReadouts()
        readoutDirty = false
        lastReadout = now
      }
    }
    if (saves?.dirty && !saves.conflict && now - lastSave >= 900) void save(now)
    frame = requestAnimationFrame(loop)
  }

  function attach(info: WorldInfo, next: World) {
    if (!store) return
    replace(next)
    const runtime = engine!
    const repository = store
    saves = saveController(store, info, next, error => {
      if (events.signal.aborted) return
      conflictCopy.hidden = !saves?.conflict
      message(error ? saveError(error) : 'Мир сохранён на устройстве')
    }, current => runtime.persist(repository, current))
    conflictCopy.hidden = true
    ++historyRequest
    historyBefore = null
    historyItems.replaceChildren()
    historyMore.disabled = true
    if (historyPanel.open) void refreshHistory(false)
  }

  async function refreshHistory(append: boolean, exporting = false) {
    const current = saves
    if (!current || !store || !world) return
    const request = ++historyRequest
    const page = append ? historyBefore : null
    const category = historyFilter.value
    try {
      const committed = await save(performance.now())
      const result = committed ? await store.historyPage(current.info.id, page, exporting ? 'all' : category, exporting ? 2048 : 30) :
        { entries: world.history.filter(e => category === 'all' || e.category === category).slice().reverse(), next: null }
      if (events.signal.aborted || current !== saves || request !== historyRequest) return
      if (exporting) { downloadJson(`living-islands-history-${current.info.seed}.json`, result.entries); return }
      const items = result.entries.map(event => {
        const item = document.createElement('li')
        item.textContent = `${date(event.tick)} · ${event.label}`
        return item
      })
      if (append) historyItems.append(...items)
      else historyItems.replaceChildren(...items)
      historyBefore = result.next
      historyMore.disabled = result.next === null
    } catch (error) {
      if (!events.signal.aborted && current === saves) message(saveError(error))
    }
  }

  historyPanel.addEventListener('toggle', () => { if (historyPanel.open) void refreshHistory(false) }, listen)
  historyFilter.addEventListener('change', () => { void refreshHistory(false) }, listen)

  async function refreshWorlds() {
    if (!store) return
    const revision = ++refreshRevision
    const listed = await store.list()
    if (events.signal.aborted || revision !== refreshRevision) return
    worlds = listed
    proceed.disabled = !worlds.length
    const nodes = worlds.map(info => {
      const card = document.createElement('article')
      const title = document.createElement('strong')
      title.textContent = info.name
      const meta = document.createElement('p')
      const timestamp = (ms: number) => new Date(ms).toLocaleString('ru')
      meta.textContent = `Сид ${info.seed} · ${date(info.tick)} · v${info.version} · создан ${timestamp(info.created)} · изменён ${timestamp(info.updated)}`
      const actions = document.createElement('div')
      actions.className = 'li-front-actions'
      for (const [action, label] of [['load', 'Загрузить'], ['rename', 'Переименовать'],
        ['duplicate', 'Дублировать'], ['export-world', 'Экспорт'], ['recover', 'Восстановить копию'], ['delete', 'Удалить']]) {
        if (action === 'recover' && !info.hasBackup) continue
        const button = document.createElement('button')
        button.dataset.action = action
        button.dataset.world = info.id
        button.textContent = label
        actions.append(button)
      }
      card.append(title, meta, actions)
      return card
    })
    worldList.replaceChildren(...nodes)
  }

  async function perform(task: () => Promise<void>) {
    if (busy) return
    busy = true
    try { await task() }
    catch (error) {
      if (!events.signal.aborted) message(saveError(error))
    } finally { busy = false }
  }

  async function loadWorld(info: WorldInfo, backup = false) {
    if (!store || !await save(performance.now())) return
    const loaded = await store.load(info.id, backup)
    if (events.signal.aborted) return
    attach(loaded.info, loaded.world)
    showGame()
    if (loaded.recovered || loaded.info.version < saveVersion) {
      changed()
      if (!await save(performance.now())) return
    }
    message(loaded.recovered ? 'Восстановлена резервная копия.' : 'Мир загружен.')
  }

  async function newWorld(name: string, next: World) {
    if (!store) return
    if (events.signal.aborted) return
    const info = await store.create(name, next)
    if (events.signal.aborted) return
    attach(info, next)
    showGame()
    message('Мир сохранён на устройстве')
  }

  function downloadJson(filename: string, value: unknown) {
    const blob = new Blob([JSON.stringify(value)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function exportFile(next: World) {
    downloadJson(`living-islands-${next.seed}.json`, portableWorld(next))
  }

  function isBrush(value: string) { return /^\d+$/.test(value) || value.startsWith('edit:') || value === 'fire' || value === 'rain' }

  function showGame() {
    playing = true
    front.hidden = true
    worldScreen.hidden = false
    dispatch({ type: 'pause' })
  }

  settings.addEventListener('submit', event => {
    event.preventDefault()
    if (!ready) return
    void perform(async () => {
      if (!await save(performance.now())) return
      const fields = new FormData(settings)
      const seed = String(fields.get('seed') ?? '')
      const title = String(fields.get('name') ?? '').trim() || 'Новый мир'
      const options = Object.fromEntries(generationKeys.map(key => [key, Number(fields.get(key))])) as GenerationSettings
      options.size = Number(fields.get('worldSize')) as GenerationSettings['size']
      if (!validSettings(options)) throw new Error('Проверь размер и параметры генерации.')
      const controller = new AbortController()
      generationAbort = controller
      const abort = () => controller.abort()
      events.signal.addEventListener('abort', abort, { once: true })
      const submit = settings.querySelector<HTMLButtonElement>('button[type=submit]')!
      submit.disabled = true
      generationProgress.hidden = cancelGeneration.hidden = false
      generationProgress.value = 0
      try {
        const next = await generateWorld(seed ? Number(seed) : undefined, fields.get('kind') as MapKind, options,
          controller.signal, progress => { generationProgress.value = progress })
        if (!controller.signal.aborted) {
          await newWorld(title, next)
          settings.reset()
        }
      } catch (error) {
        if (!controller.signal.aborted) throw error
        message('Генерация отменена.')
      } finally {
        events.signal.removeEventListener('abort', abort)
        generationAbort = undefined
        generationProgress.hidden = cancelGeneration.hidden = true
        submit.disabled = false
      }
    })
  }, listen)

  root.addEventListener('change', event => {
    refreshReadout()
    const input = event.target as HTMLInputElement
    if (input === (graphicsForm as HTMLElement)) { graphics.update(graphicsForm.value as Profile | 'auto'); updateGraphics() }
    if (input.hasAttribute('data-map-view')) {
      draw.view(input.value as MapView)
      drawn = ''
    }
    const key = input.dataset.graphics
    if (key) {
      graphics.update(graphics.selected, { [key]: key === 'names' ? input.checked : Number(input.value) })
      updateGraphics()
    }
    const law = input.dataset.law as keyof World['laws'] | undefined
    if (world && law && Object.hasOwn(world.laws, law)) {
      dispatch({ type: 'law', law, enabled: input.checked })
      void save(performance.now())
    }
  }, listen)

  root.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!button) return
    const { action, radius: brushSize, speed: rate, tool: nextTool } = button.dataset
    if (button.dataset.amount) { amount = Number(button.dataset.amount); pressed('amount', button.dataset.amount) }
    if (action === 'cancel-generation') generationAbort?.abort()
    if (action === 'undo' || action === 'redo') void dispatch({ type: action })
    if (action === 'settings') settings.hidden = !settings.hidden
    if (action === 'continue' && worlds.length) void perform(() => loadWorld(worlds[0]))
    const entry = button.dataset.world && worlds.find(item => item.id === button.dataset.world)
    if (entry && store) {
      const repository = store
      void perform(async () => {
        if (action === 'load') return loadWorld(entry)
        if (action === 'recover' && window.confirm('Восстановить предыдущую копию этого мира?')) return loadWorld(entry, true)
        if (action === 'rename') {
          const name = window.prompt('Название мира', entry.name)
          if (name !== null) await repository.rename(entry, name)
        }
        if (action === 'duplicate') {
          const loaded = await repository.load(entry.id)
          await repository.create(`${entry.name.slice(0, 52)} · копия`, loaded.world)
        }
        if (action === 'export-world') exportFile((await repository.load(entry.id)).world)
        if (action === 'delete' && window.confirm(`Удалить мир «${entry.name}» и его резервную копию?`)) {
          await repository.remove(entry)
          if (saves?.info.id === entry.id) { saves = undefined; world = undefined }
        }
        await refreshWorlds()
      })
      return
    }
    if (action === 'import' && ready) file.click()
    if (action === 'menu') {
      void perform(async () => {
        dispatch({ type: 'pause' })
        if (!await save(performance.now()) && !window.confirm('Изменения не сохранены. Вернуться в меню?')) return
        saves = undefined
        world = undefined
        engine?.stop()
        engine = undefined
        playing = false
        front.hidden = false
        worldScreen.hidden = true
        settings.hidden = true
        await refreshWorlds()
      })
      return
    }
    if (action === 'save') void save(performance.now())
    if (action === 'history-refresh') void refreshHistory(false)
    if (action === 'history-more') void refreshHistory(true)
    if (action === 'history-export') void refreshHistory(false, true)
    if (action === 'save-copy' && world) {
      const runtime = engine!
      const title = saves?.info.name ?? 'Новый мир'
      void perform(async () => newWorld(`${title.slice(0, 52)} · копия`, await runtime.capture()))
    }
    refreshReadout()
    if (nextTool !== undefined) {
      tool = nextTool
      const id = tool.slice(5)
      for (const field of root.querySelectorAll<HTMLElement>('[data-for-editor]')) {
        field.hidden = field.dataset.forEditor === 'climate' ? !['temperature', 'moisture', 'fertility'].includes(id) :
          field.dataset.forEditor !== id
      }
      if (tool !== 'look') { chosenCell = undefined; updateCell() }
      if (tool !== 'look') { selected = undefined; inspect.select() }
      canvas.dataset.tool = tool
      pressed('tool', tool)
    }
    if (brushSize) { radius = Number(brushSize); pressed('radius', brushSize) }
    if (rate !== undefined) {
      const value = Number(rate)
      if (value === 0) dispatch({ type: 'pause' })
      else if (value === 1 || value === 2 || value === 4 || value === 16) dispatch({ type: 'speed', speed: value })
    }
    if (action === 'plus') magnify(1.5)
    if (action === 'minus') magnify(1 / 1.5)
    if (action === 'fit') { zoom = 1; center = { x: size / 2, y: size / 2 } }
    if (!world) return
    if (button.dataset.stance && Object.hasOwn(stances, button.dataset.stance)) {
      void dispatch({ type: 'diplomacy', first: Number(firstState.value),
        second: Number(secondState.value), stance: button.dataset.stance as Stance }).then(error => {
        if (!error) void save(performance.now())
      })
    }
    if (action === 'village' || button.dataset.village) {
      const firstVillage = button.dataset.village ? world.villages.find(v => v.id === Number(button.dataset.village)) : world.villages[0]
      if (!firstVillage) message('Сначала посели людей на суше')
      else {
        selected = undefined
        inspect.select({ kind: 'village', id: firstVillage.id })
        const { center: at } = firstVillage
        center = { x: at % size + .5, y: (at / size | 0) + .5 }
        zoom = Math.max(zoom, Math.min(20, 7 * size / Math.min(canvas.clientWidth, canvas.clientHeight)))
      }
    }
    if (action === 'export' && engine) {
      const runtime = engine
      void perform(async () => exportFile(await runtime.capture()))
    }
  }, listen)

  file.addEventListener('change', () => {
    const picked = file.files?.[0]
    file.value = ''
    if (!picked) return
    void perform(async () => {
      if (picked.size > importLimit) throw new Error('Файл превышает 24 МБ')
      const next = readWorld(JSON.parse(await picked.text()))
      if (events.signal.aborted || !await save(performance.now())) return
      await newWorld(picked.name.replace(/\.json$/i, '').slice(0, 60).trim() || 'Импортированный мир', next)
    })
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
      const steps = Math.max(Math.abs(dx), Math.abs(dy))
      const points: number[] = []
      for (let i = 1; i <= steps; i++) {
        const x = Math.round(stroke.cell.x + dx * i / steps)
        const y = Math.round(stroke.cell.y + dy * i / steps)
        if (x < 0 || y < 0 || x >= size || y >= size) continue
        if (/^\d+$/.test(tool) || tool.startsWith('edit:')) points.push(y * size + x)
        else apply({ x, y })
      }
      editPoints(points)
    }
    stroke.screen = point
    stroke.cell = next
  }, listen)

  function end(event: PointerEvent) {
    if (stroke?.id === event.pointerId) {
      if (event.type === 'pointerup' && event.button === 0 && tool !== 'move' && (!isBrush(tool) || event.pointerType === 'touch')) apply(cell(screen(event)))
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
    if (event.ctrlKey && (key.toLowerCase() === 'z' || key.toLowerCase() === 'y')) {
      void dispatch({ type: key.toLowerCase() === 'y' || event.shiftKey ? 'redo' : 'undo' })
    } else if (key === ' ') void dispatch({ type: engine?.speed ? 'pause' : 'resume' })
    else if (key === '+' || key === '=') magnify(1.5)
    else if (key === '-') magnify(1 / 1.5)
    else if (key === 'ArrowLeft') pan(50, 0)
    else if (key === 'ArrowRight') pan(-50, 0)
    else if (key === 'ArrowUp') pan(0, 50)
    else if (key === 'ArrowDown') pan(0, -50)
    else return
    event.preventDefault()
  }, listen)
  document.addEventListener('visibilitychange', () => {
    engine?.resetClock()
    if (document.hidden) void save(performance.now())
    else { drawn = ''; refreshReadout() }
  }, listen)
  window.addEventListener('pagehide', () => { void save(performance.now()) }, listen)
  window.addEventListener('focus', () => {
    if (!playing) void refreshWorlds().catch(error => message(saveError(error)))
  }, listen)
  root.addEventListener('click', refreshReadout, listen)

  async function start() {
    try {
      const db = await openStorage()
      if (events.signal.aborted) { db.close(); return }
      store = worldStore(db)
      try { await store.migrate() }
      catch (error) { message(`Прежнее сохранение не изменено. ${saveError(error)}`) }
      await refreshWorlds()
      const estimate = await navigator.storage?.estimate?.().catch(() => undefined)
      if (estimate?.quota && (estimate.usage ?? 0) / estimate.quota >= .8) message('Хранилище почти заполнено. Экспортируй старые миры.')
    } catch (error) {
      if (!events.signal.aborted) message(saveError(error))
    }
    if (events.signal.aborted) return
    ready = Boolean(store)
    get<HTMLButtonElement>('.li-settings button').disabled = !ready
    frame = requestAnimationFrame(loop)
  }
  updateGraphics()
  void start()

  return () => {
    const pending = save(performance.now())
    events.abort()
    cancelAnimationFrame(frame)
    void pending.finally(() => { engine?.stop(); store?.close() })
    root.replaceChildren()
  }
}
