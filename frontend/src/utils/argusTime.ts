import { useEffect, useState } from 'react'

const DEFAULT_ZONE = 'Europe/Moscow'
let zone = DEFAULT_ZONE
let synced: { epoch: number; monotonic: number } | undefined
const formatters = new Map<string, Intl.DateTimeFormat>()

interface ServerTime {
  timezone: string
  utc: string
  version?: string
}

function format(options: Intl.DateTimeFormatOptions, locale = 'ru-RU') {
  const key = JSON.stringify([locale, zone, options])
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone })
    formatters.set(key, formatter)
  }
  return formatter
}

export function argusNow(): Date {
  return new Date(synced ? synced.epoch + performance.now() - synced.monotonic : Date.now())
}

export function formatArgusTime(value: Date, options: Intl.DateTimeFormatOptions): string {
  return format(options).format(value)
}

export function formatArgusTimestamp(value?: string | null): string {
  if (!value) return ''
  // Some stored display strings and calendar dates have no known offset.
  if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return format({ year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date)
}

export function argusDateKey(value = argusNow()): string {
  const parts = format({ year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA').formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(item => item.type === type)?.value
  return part('year') + '-' + part('month') + '-' + part('day')
}

/** Use the ARGUS calendar date with date-only UI controls that use local getters. */
export function argusCalendarDate(): Date {
  const [year, month, day] = argusDateKey().split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function useArgusClock() {
  const [clock, setClock] = useState({ timeZone: zone, ready: Boolean(synced), version: undefined as string | undefined })
  useEffect(() => {
    const controller = new AbortController()
    let syncing = false
    async function sync() {
      if (syncing || controller.signal.aborted) return
      syncing = true
      const start = performance.now()
      try {
        const response = await fetch('/api/v1/time', { signal: controller.signal, cache: 'no-store' })
        if (!response.ok) return
        const data: ServerTime = await response.json()
        const epoch = Date.parse(data.utc)
        if (!data.timezone || !Number.isFinite(epoch) || controller.signal.aborted) return
        new Intl.DateTimeFormat('ru-RU', { timeZone: data.timezone })
        const monotonic = performance.now()
        synced = { epoch: epoch + (monotonic - start) / 2, monotonic }
        zone = data.timezone
        setClock(previous => previous.ready && previous.timeZone === zone && previous.version === data.version
          ? previous : { timeZone: zone, ready: true, version: data.version })
      } catch {
        // Keep the last successful sample through network interruptions.
      } finally {
        syncing = false
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void sync()
    }
    void sync()
    const timer = window.setInterval(onVisible, 300_000)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return clock
}

export function useArgusClockSync() {
  return useArgusClock().timeZone
}
