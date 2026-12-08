import { canBuild, underwater } from './landscape.ts'
import { record } from './events.ts'
import { cleanDiplomacy } from './diplomacy.ts'
import { cleanIndustry } from './industry.ts'
import { rerouteSailing } from './sailing.ts'
import { land, neighbors } from './worldPrimitives.ts'
import type { World } from './model.ts'

function cleanEcology(world: World) {
  world.animals = world.animals.filter(animal => {
    if (land(world, animal.at)) return true
    const bank = neighbors(animal.at, world.size).find(at => land(world, at))
    if (bank !== undefined) { animal.at = bank; return true }
    return false
  })
  const ids = new Set(world.people.map(p => p.id))
  for (const id of Object.keys(world.fever)) if (!ids.has(Number(id))) delete world.fever[Number(id)]
}

export function reconcile(world: World) {
  const houses = world.houses.length
  const animals = world.animals.length
  const embarked = new Set(world.ships.flatMap(s => s.passengers))
  const occupied = new Set(world.people.filter(p => land(world, p.at)).map(p => p.at))
  world.people = world.people.filter(person => {
    if (land(world, person.at)) return true
    const bank = neighbors(person.at, world.size).find(at => land(world, at) && !occupied.has(at))
    if (bank === undefined) {
      if (embarked.has(person.id)) return true
      record(world, `Житель №${person.id} погиб при изменении рельефа.`, 'death', 'world',
        [{ kind: 'person', id: person.id }], person.at, { cause: 'terrain' })
      return false
    }
    person.at = bank
    person.route = []
    person.work = null
    occupied.add(bank)
    return true
  })
  world.houses = world.houses.filter(b => land(world, b.at) && (!world.generation || canBuild(world, b.at)) &&
    (b.deposit === null || !underwater(world, b.deposit)))
  cleanIndustry(world)
  cleanEcology(world)
  if (houses > world.houses.length || animals > world.animals.length) {
    record(world, `Изменение карты: утрачено построек ${houses - world.houses.length}, животных ${animals - world.animals.length}.`,
      'disaster', 'world', [], null, { houses: houses - world.houses.length, animals: animals - world.animals.length })
  }
  rerouteSailing(world)
  world.villages = world.villages.filter(v => world.people.some(p => p.village === v.id) ||
    world.houses.some(h => h.village === v.id))
  cleanDiplomacy(world)
  for (const village of world.villages) {
    if (!land(world, village.center)) {
      village.center = world.people.find(p => p.village === village.id && land(world, p.at))?.at ??
        world.houses.find(h => h.village === village.id)?.at ?? village.center
    }
  }
}
