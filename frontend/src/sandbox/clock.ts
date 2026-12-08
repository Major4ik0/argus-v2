const stepMs = 250
const maxSteps = 4

export function simulationClock() {
  let previous: number | undefined
  let elapsed = 0

  return {
    reset() { previous = undefined; elapsed = 0 },
    frame(now: number, speed: number) {
      const delta = previous === undefined ? 0 : Math.max(0, Math.min(now - previous, 250))
      previous = now
      if (speed <= 0) { elapsed = 0; return 0 }
      elapsed = Math.min(stepMs * maxSteps * 2, elapsed + delta * speed)
      const steps = Math.min(maxSteps, Math.floor(elapsed / stepMs))
      elapsed -= steps * stepMs
      return steps
    },
  }
}
