export const profiles = {
  minimal: { fps: 30, detail: 0, effects: 0, ui: 2, names: false, distance: 4, dpr: 1 },
  low: { fps: 30, detail: 1, effects: 1, ui: 4, names: false, distance: 2.5, dpr: 1 },
  medium: { fps: 60, detail: 2, effects: 2, ui: 6, names: false, distance: 1.5, dpr: 1.5 },
  high: { fps: 60, detail: 3, effects: 2, ui: 10, names: true, distance: 0, dpr: 2 },
} as const

export type Profile = keyof typeof profiles
export type Graphics = { fps: 30 | 60; detail: number; effects: number; ui: number; names: boolean; distance: number; dpr: number }

export function graphicsSettings(hardware: Navigator & { deviceMemory?: number }) {
  const keys: Profile[] = ['minimal', 'low', 'medium', 'high']
  const key = 'argus-sandbox-graphics'
  let selected: Profile | 'auto' = 'auto'
  let values: Partial<Graphics> = {}
  let effective: Profile = (hardware.deviceMemory ?? 4) <= 2 ? 'minimal' : hardware.hardwareConcurrency <= 2 ? 'low' : 'medium'
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (saved && (saved.selected === 'auto' || Object.hasOwn(profiles, saved.selected))) {
      selected = saved.selected
      values = {
        ...(saved.values?.fps === 30 || saved.values?.fps === 60 ? { fps: saved.values.fps } : {}),
        ...([0, 1, 2, 3].includes(saved.values?.detail) ? { detail: saved.values.detail } : {}),
        ...([0, 1, 2].includes(saved.values?.effects) ? { effects: saved.values.effects } : {}),
        ...([2, 4, 6, 10].includes(saved.values?.ui) ? { ui: saved.values.ui } : {}),
        ...(typeof saved.values?.names === 'boolean' ? { names: saved.values.names } : {}),
        ...([0, 1.5, 2.5, 4].includes(saved.values?.distance) ? { distance: saved.values.distance } : {}),
      }
    }
  } catch { /* Settings are optional on restricted origins. */ }

  let previous = 0, samples = 0, slow = 0
  return {
    get selected() { return selected },
    get effective() { return selected === 'auto' ? effective : selected },
    get values(): Graphics { return { ...profiles[this.effective], ...values } },
    update(profile: Profile | 'auto', overrides?: Partial<Graphics>) {
      selected = profile
      values = overrides ? { ...values, ...overrides } : {}
      try { localStorage.setItem(key, JSON.stringify({ selected, values })) }
      catch { /* Apply the choice for this session. */ }
    },
    sample(now: number, active: boolean) {
      const elapsed = now - previous
      previous = now
      if (!active || selected !== 'auto' || elapsed > 1000) { samples = slow = 0; return false }
      samples++
      if (elapsed > 42) slow++
      if (samples < 120) return false
      const next = slow >= 18 ? keys[Math.max(0, keys.indexOf(effective) - 1)] : effective
      samples = slow = 0
      if (next === effective) return false
      effective = next
      return true
    },
  }
}
