import { biomeAt, surfaceAt } from './registries.ts'
import type { World } from './model.ts'

export const mapSizes = [128, 256, 512, 768, 1024] as const
export const mapKinds = {
  mainland: 'Один материк', continents: 'Несколько материков', archipelago: 'Архипелаг', island: 'Большой остров',
  islets: 'Маленькие острова', ocean: 'Океанический', desert: 'Пустынный', ice: 'Ледяной', mountains: 'Горный', blank: 'Пустой',
} as const
export type MapSize = typeof mapSizes[number]
export const water = { dry: 0, salt: 1, lake: 2, river: 3, source: 4, mouth: 5 } as const
export const layerKeys = ['height', 'biome', 'temperature', 'moisture', 'fertility', 'vegetation', 'water', 'flow'] as const
export type Layer = typeof layerKeys[number]
export type Landscape = Record<Layer, Uint8Array>
export const settingsDefault = {
  land: 50, islands: 50, sea: 50, mountains: 50, rivers: 35, lakes: 35,
  humidity: 50, temperature: 50, plants: 65, resources: 60,
}
export type GenerationSettings = typeof settingsDefault & { size: MapSize }
export const generationKeys = Object.keys(settingsDefault) as (keyof typeof settingsDefault)[]
export function validSettings(value: unknown): value is GenerationSettings {
  if (!value || typeof value !== 'object') return false
  const options = value as GenerationSettings
  return mapSizes.includes(options.size) && generationKeys.every(key =>
    Number.isInteger(options[key]) && options[key] >= 0 && options[key] <= 100)
}
export const byte = (value: number) => Math.max(0, Math.min(255, Math.round(value)))
export const createLandscape = (count: number): Landscape =>
  Object.fromEntries(layerKeys.map(key => [key, new Uint8Array(count)])) as Landscape

export function legacyLandscape(terrain: Uint8Array, size: number, seed: number) {
  const layers = createLandscape(terrain.length)
  const heights = [64, 112, 132, 152, 157, 197]
  for (let at = 0; at < terrain.length; at++) {
    const tile = terrain[at]
    const variation = (Math.imul(at + seed, 2654435761) >>> 28) - 7
    layers.height[at] = (heights[tile] ?? 150) + variation
    layers.biome[at] = tile === 4 ? 1 : tile === 5 ? 9 : tile < 2 ? 15 : 0
    layers.temperature[at] = byte(130 - Math.abs(2 * (at / size | 0) / size - 1) * 55 + variation)
    layers.moisture[at] = tile === 4 ? 175 : tile < 2 ? 255 : 100 + variation
    layers.fertility[at] = tile === 3 ? 168 : tile === 4 ? 190 : tile === 2 ? 48 : 0
    layers.vegetation[at] = tile === 4 ? 214 : tile === 3 ? 38 : 0
    layers.water[at] = tile < 2 ? water.salt : water.dry
  }
  return layers
}

export const canBuild = (world: World, at: number) => Boolean(surfaceAt(world.terrain[at])?.build) &&
  (!world.generation || biomeAt(world.layers.biome[at]).settlement >= 25)
export const trees = (world: World, at: number) => world.terrain[at] === 4 ||
  Boolean(world.generation && surfaceAt(world.terrain[at])?.growth && world.layers.vegetation[at] >= 160)
export const forage = (world: World, at: number) => world.generation ?
  canBuild(world, at) && world.layers.fertility[at] >= 70 && world.layers.vegetation[at] >= 15 : world.terrain[at] === 3
export const sea = (world: World, at: number) => Boolean(surfaceAt(world.terrain[at])?.navigable) &&
  (world.layers.water[at] === water.salt || world.layers.water[at] === water.mouth ||
    (!world.generation && world.layers.water[at] === water.dry))
export const underwater = (world: World, at: number) => Boolean(surfaceAt(world.terrain[at])?.navigable)
export const rock = (id: number) => id === 5 || id === 8 || id === 9

export function setSurface(world: World, at: number, tile: number, preserveHeight = false) {
  world.terrain[at] = tile
  const l = world.layers
  const heights = [64, 112, 130, 142, 149, 166, 100, 145, 177, 205, 182, 111, 218]
  if (!preserveHeight) l.height[at] = heights[tile]
  const surface = surfaceAt(tile)
  l.flow[at] = 0
  l.water[at] = surface.navigable || tile === 11 ? water.salt : water.dry
  if (l.water[at]) {
    l.biome[at] = 15
    l.vegetation[at] = l.fertility[at] = 0
  } else {
    if (l.biome[at] === 15 || tile === 4 || rock(tile) || tile >= 10) {
      l.biome[at] = tile === 4 ? 1 : rock(tile) ? 9 : tile === 10 ? 7 : tile === 12 ? 10 : 0
    }
    l.fertility[at] = Math.min(biomeAt(l.biome[at]).fertility, Math.max(l.fertility[at], surface.growth * 2))
    l.vegetation[at] = tile === 4 ? 215 : Math.min(l.vegetation[at], surface.growth * 2)
  }
}

export function pruneFlow(world: World, at: number) {
  const { size, layers: l } = world
  const x = at % size
  const flow = l.flow[at]
  const candidate = flow === 1 && x > 0 ? at - 1 : flow === 2 && x < size - 1 ? at + 1 :
    flow === 3 && at >= size ? at - size : flow === 4 && at < size * size - size ? at + size : -1
  if (candidate < 0 || !l.water[candidate] || l.height[candidate] >= l.height[at]) l.flow[at] = 0
}
