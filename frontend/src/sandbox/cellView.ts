import { biomeAt, resourceNames, surfaceAt } from './registries.ts'
import { canBuild, sea, water } from './landscape.ts'
import { depositAt } from './spatial.ts'
import { stateName } from './worldPrimitives.ts'
import type { World } from './model.ts'

export const mapViews = {
  normal: 'Обычная', biome: 'Биомы', height: 'Высота', temperature: 'Температура',
  moisture: 'Влажность', fertility: 'Плодородие', resources: 'Ресурсы', territory: 'Государства',
} as const
export type MapView = keyof typeof mapViews

export const influenceRadius = 24
export function ownerAt(world: World, at: number) {
  if (!surfaceAt(world.terrain[at]).walkable) return undefined
  let best = influenceRadius ** 2 + 1
  let owner: number | undefined
  const x = at % world.size, y = at / world.size | 0
  for (const town of world.villages) {
    const distance = (x - town.center % world.size) ** 2 + (y - (town.center / world.size | 0)) ** 2
    if (distance < best) { best = distance; owner = town.state }
  }
  return owner
}

export function inspectCell(world: World, at: number) {
  const { size, layers } = world
  const surface = surfaceAt(world.terrain[at])
  const biome = biomeAt(layers.biome[at])
  const deposit = depositAt(world, at)
  const owner = ownerAt(world, at)
  const detail = [
    `Высота ${layers.height[at]}/255 · ${surface.name} · ${biome.name}`,
    `Температура ${Math.round(layers.temperature[at] * .32 - 40)} °C · Влажность ${percent(layers.moisture[at])}% · Плодородие ${percent(layers.fertility[at])}%`,
    `Растительность: ${layers.vegetation[at] ? `${biome.vegetation} (${percent(layers.vegetation[at])}%)` : 'нет'}`,
    `Ресурсы: ${deposit ? deposit.revealed ? `${resourceNames[deposit.kind]} · ${deposit.remaining}` : 'не разведаны' : 'нет'}`,
    `Строительство: ${canBuild(world, at) ? 'да' : 'нет'} · Проходимость: ${surface.walkable ? `да (стоимость ${surface.cost})` : 'нет'} · ${owner ? stateName(owner) : 'без государства'}`,
  ]
  if (layers.water[at] !== water.dry) detail.push(
    `Вода: ${['', 'солёная', 'пресное озеро', 'пресная река', 'исток', 'устье'][layers.water[at]]} · Назначение: ${sea(world, at) ? 'судоходная' : 'вне морского фарватера'}`,
    ...(layers.flow[at] ? [`Течение: ${['', 'запад', 'восток', 'север', 'юг'][layers.flow[at]]}`] : []))
  return { title: `Клетка ${at % size}, ${at / size | 0}`, detail }
}
const percent = (value: number) => Math.round(value * 100 / 255)
