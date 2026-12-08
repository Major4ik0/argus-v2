// Compact fixtures for every decoder boundary. v1–v6 reconstruct the documented
// DTOs because the pre-audit snapshots were never committed. v7 follows a60b218.
import { makeWorld, settle } from '../../src/sandbox/world.ts'
import { newBuilding } from '../../src/sandbox/industry.ts'
import { snapshot } from '../../src/sandbox/storage.ts'
import { tile } from './fixtures.mjs'

export function historical(version) {
  const world = makeWorld(42, 'island')
  const town = settle(world, tile(213, 250), 4)
  world.terrain[tile(215, 250)] = 3
  world.houses.push(newBuilding(tile(215, 250), town.id, 'house', 0))
  const save = snapshot(world)
  save.version = version
  save.tick = 144
  save.terrain = Array.from(save.terrain)
  if (version <= 7) delete save.voyages
  for (const key of ['size', 'layers', 'generation']) delete save[key]
  if (version <= 8) for (const key of ['history', 'nextEventId', 'nextObjectId']) delete save[key]
  for (const collection of [save.houses, save.animals, save.deposits, save.ships, save.campaigns]) {
    for (const object of collection) if (version <= 8) delete object.objectId
  }
  for (const person of save.people) {
    if (version <= 6) for (const key of ['startingAge', 'parents', 'partner', 'lastChild']) delete person[key]
    if (version <= 2) for (const key of ['born', 'health', 'profession', 'trait', 'skills', 'tool', 'work', 'assigned']) delete person[key]
  }
  for (const village of save.villages) {
    if (version <= 6) delete village.culture
    if (version <= 2) {
      for (const key of ['stone', 'ore', 'gem', 'tools', 'stonePick', 'crafted']) delete village[key]
      village.farms = 1
    }
    if (version === 1) delete village.state
  }
  if (version <= 2) {
    delete save.deposits
    save.houses = save.houses.map(({ at, village }) => ({ at, village }))
  }
  if (version <= 3) for (const key of ['animals', 'fever', 'laws']) delete save[key]
  if (version <= 4) delete save.ships
  if (version <= 5) { delete save.relations; delete save.campaigns }
  if (version === 1) { delete save.kind; delete save.events; delete save.fire }
  return save
}
