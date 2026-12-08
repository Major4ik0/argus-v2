import { record } from './events.ts'
import { cast, addAnimal } from './ecology.ts'
import { setStance } from './diplomacy.ts'
import { chooseTradition, isAdult } from './society.ts'
import { land, reach, settle, stepWorld, weather } from './world.ts'
import { editorSession, editorTools, isEditorValue } from './editor.ts'
import type { Edit } from './editor.ts'
import { attributes, fauna, laws, powers, professions, stances, surfaces, traditions, traits } from './registries.ts'
import type { Building, EntityRef, EventData, Law, Power, Profession, Species, Stance, Trait, Tradition, World } from './model.ts'
import type { Surface } from './registries.ts'

type Speed = 1 | 2 | 4 | 16
type Ability = Power | 'fire' | 'rain'
export type Command =
  | { type: 'spawn'; species: Species | 'human'; at: number; count: number }
  | { type: 'found'; at: number; count: number }
  | { type: 'terrain'; points: number[]; surface: Surface; radius: number }
  | ({ type: 'edit' } & Edit)
  | { type: 'undo' | 'redo' }
  | { type: 'ability'; power: Ability; at: number; radius: number }
  | { type: 'law'; law: Law; enabled: boolean }
  | { type: 'attributes'; id: number; profession: Profession; trait: Trait; health: number; workplace: number | null }
  | { type: 'tradition'; village: number; tradition: Tradition }
  | { type: 'buildingPriority'; at: number }
  | { type: 'diplomacy'; first: number; second: number; stance: Stance }
  | { type: 'speed'; speed: Speed }
  | { type: 'pause' }
  | { type: 'resume' }

const integer = (value: unknown, min: number, max: number) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
const id = (value: unknown) => integer(value, 1, Number.MAX_SAFE_INTEGER)
const isKey = (object: object, key: unknown) => typeof key === 'string' && Object.hasOwn(object, key)

export function validCommand(input: unknown, size = 1024): input is Command {
  if (!input || typeof input !== 'object') return false
  const point = (value: unknown) => integer(value, 0, size * size - 1)
  const cmd = input as Partial<Command>
  switch (cmd.type) {
    case 'spawn': return point(cmd.at) && (cmd.species === 'human' ? integer(cmd.count, 1, 4) :
      isKey(fauna, cmd.species) && cmd.count === 1)
    case 'found': return point(cmd.at) && integer(cmd.count, 1, 4)
    case 'terrain': return Array.isArray(cmd.points) && cmd.points.length > 0 && cmd.points.length <= 64 &&
      cmd.points.every(point) && integer(cmd.surface, 0, 255) && Object.hasOwn(surfaces, cmd.surface!) && integer(cmd.radius, 0, 9)
    case 'edit': return isKey(editorTools, cmd.tool) && Array.isArray(cmd.points) && cmd.points.length > 0 &&
      cmd.points.length <= 64 && cmd.points.every(point) && integer(cmd.radius, 0, 9) && isEditorValue(cmd.tool!, cmd.value!)
    case 'undo': case 'redo': return true
    case 'ability': return point(cmd.at) && integer(cmd.radius, 0, 9) &&
      (cmd.power === 'fire' || cmd.power === 'rain' || isKey(powers, cmd.power))
    case 'law': return isKey(laws, cmd.law) && typeof cmd.enabled === 'boolean'
    case 'attributes': return id(cmd.id) && isKey(professions, cmd.profession) && isKey(traits, cmd.trait) &&
      integer(cmd.health, attributes.health.min, attributes.health.max) && (cmd.workplace === null || point(cmd.workplace))
    case 'tradition': return id(cmd.village) && isKey(traditions, cmd.tradition)
    case 'buildingPriority': return point(cmd.at)
    case 'diplomacy': return id(cmd.first) && id(cmd.second) && cmd.first !== cmd.second && isKey(stances, cmd.stance)
    case 'speed': return cmd.speed === 1 || cmd.speed === 2 || cmd.speed === 4 || cmd.speed === 16
    case 'pause': case 'resume': return true
    default: return false
  }
}

export function assignable(building: Building) {
  return building.work > 0 || ['farm', 'mine', 'workshop', 'forge'].includes(building.kind)
}

type Result = { ok: true; changed: boolean; speed: Speed | 0 } | { ok: false; reason: string }
export type CommandFrame = { tick: number; command: Command }

export function simulationSession(world: World, onTile: (at: number) => void = () => {}) {
  const editor = editorSession(world, onTile)
  const { size } = world
  let speed: Speed | 0 = 0
  let chosen: Speed = 1
  let revision = 0
  const invalid = (reason = 'Недопустимая команда.'): Result => ({ ok: false, reason })

  function dispatch(input: unknown): Result {
    if (!validCommand(input, size)) return invalid()
    switch (input.type) {
      case 'speed': chosen = speed = input.speed; return { ok: true, changed: false, speed }
      case 'pause': speed = 0; return { ok: true, changed: false, speed }
      case 'resume': speed = chosen; return { ok: true, changed: false, speed }
    }
    const refs: EntityRef[] = []
    let at = 'at' in input ? input.at : null
    let changed = true
    let detail: EventData = {}
    switch (input.type) {
      case 'spawn':
      case 'found': {
        if (!land(world, input.at)) return invalid('Выбери песок, траву или лес')
        const before = world.people.length
        if (input.type === 'spawn' && input.species !== 'human') {
          if (!addAnimal(world, input.at, input.species)) return invalid('Клетка занята или достигнут предел животных')
          refs.push({ kind: 'animal', id: world.animals.at(-1)!.objectId! })
          detail = { species: input.species, count: 1 }
        } else {
          const town = settle(world, input.at, input.count, input.type === 'found')
          if (!town) return invalid('Поселение недоступно или достигнут предел населения')
          refs.push({ kind: 'village', id: town.id })
          detail = { species: 'human', count: world.people.length - before }
        }
        break
      }
      case 'terrain':
      case 'edit': {
        const edit = input.type === 'terrain' ? { ...input, tool: 'surface' as const, value: input.surface } : input
        changed = editor.edit(edit, speed === 0)
        at = input.points[0]
        detail = { tool: edit.tool, value: edit.value, radius: edit.radius, points: edit.points.length }
        break
      }
      case 'undo': case 'redo':
        if (speed !== 0) return invalid('Для отмены поставь симуляцию на паузу.')
        changed = editor.move(input.type === 'redo')
        if (!changed) return invalid('Нет безопасных изменений в истории кистей.')
        break
      case 'ability': {
        const { power, at, radius } = input
        if (power === 'fire' || power === 'rain') weather(world, at % size, Math.floor(at / size), radius, power === 'fire')
        else changed = cast(world, power, at, radius, onTile)
        detail = { power, radius }
        break
      }
      case 'law':
        changed = world.laws[input.law] !== input.enabled
        if (changed) world.laws[input.law] = input.enabled
        detail = { law: input.law, enabled: input.enabled }
        break
      case 'attributes': {
        const person = world.people.find(p => p.id === input.id)
        if (!person || !isAdult(world, person)) return invalid('Житель недоступен.')
        const target = input.workplace
        if (target !== null && (!world.houses.some(b => b.at === target && b.village === person.village && assignable(b)) ||
            !reach(world, person.at, 34, point => point === target))) {
          return invalid('Рабочее место недоступно. Выбери другое или оставь автовыбор.')
        }
        person.profession = input.profession
        person.trait = input.trait
        person.health = input.health
        person.assigned = target
        person.route = []
        person.work = null
        at = person.at
        refs.push({ kind: 'person', id: person.id })
        detail = { profession: input.profession, trait: input.trait, health: input.health, workplace: target }
        break
      }
      case 'tradition': {
        const town = world.villages.find(v => v.id === input.village)
        if (!town) return invalid('Поселение недоступно.')
        changed = chooseTradition(world, town, input.tradition)
        refs.push({ kind: 'village', id: town.id })
        at = town.center
        detail = { tradition: input.tradition }
        break
      }
      case 'buildingPriority': {
        const building = world.houses.find(b => b.at === input.at && b.work)
        if (!building) return invalid('Стройка недоступна.')
        building.priority = !building.priority
        if (building.objectId) refs.push({ kind: 'building', id: building.objectId })
        detail = { priority: building.priority }
        break
      }
      case 'diplomacy':
        changed = setStance(world, input.first, input.second, input.stance, 'Вмешательство игрока.')
        refs.push({ kind: 'state', id: input.first }, { kind: 'state', id: input.second })
        detail = { stance: input.stance }
        break
    }
    if (changed) {
      revision++
      if (!['terrain', 'edit', 'undo', 'redo'].includes(input.type)) editor.clear()
      const labels = { spawn: 'Созданы существа', found: 'Основано поселение', terrain: 'Изменён рельеф',
        edit: 'Ландшафт отредактирован', undo: 'Действие отменено', redo: 'Действие повторено',
        ability: 'Применена способность', law: 'Изменён закон мира', attributes: 'Изменён житель',
        tradition: 'Выбрана традиция', buildingPriority: 'Изменён приоритет стройки', diplomacy: 'Изменена дипломатия' }
      // Preserve the short feed for older consumers; player commands live in paged history.
      record(world, labels[input.type], 'player', 'player', refs, at, { command: input.type, ...detail }, false)
    }
    return { ok: true, changed, speed }
  }

  return {
    get world() { return world },
    get speed() { return speed },
    get revision() { return revision },
    dispatch,
    advance(steps: number) {
      if (!integer(steps, 0, 100_000)) throw new Error('Недопустимое число шагов.')
      if (steps) editor.clear()
      for (let index = 0; index < steps; index++) stepWorld(world, onTile)
      revision += steps
    },
  }
}

export function replay(world: World, frames: readonly CommandFrame[], endTick: number) {
  const session = simulationSession(world)
  if (!integer(endTick, world.tick, world.tick + 100_000)) throw new Error('Неверный конец повтора.')
  for (const { tick, command } of frames) {
    if (!integer(tick, world.tick, endTick)) throw new Error('Команды должны идти по порядку тика.')
    session.advance(tick - world.tick)
    const result = session.dispatch(command)
    if (!result.ok) throw new Error(result.reason)
  }
  session.advance(endTick - world.tick)
  return world
}
