import axios from 'axios'
import { useEffect, useRef, useState } from 'react'

export function useMonitoringPoll<T>(
  fetchSnapshot: (signal: AbortSignal) => Promise<T>,
  interval: number,
  enabled = true,
) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [denied, setDenied] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const manual = useRef<() => void>(() => {})

  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let forbidden = false
    let timer: ReturnType<typeof setTimeout> | undefined

    function schedule(delay: number) {
      clearTimeout(timer)
      if (!stopped && !forbidden && !document.hidden) timer = setTimeout(poll, delay)
    }

    async function poll() {
      if (stopped || forbidden || document.hidden) return
      if (pending.current) {
        schedule(100)
        return
      }
      const request = new AbortController()
      pending.current = request
      setLoading(true)
      try {
        const snapshot = await fetchSnapshot(request.signal)
        if (!stopped && !request.signal.aborted) {
          setData(snapshot)
          setError(false)
          setDenied(false)
        }
      } catch (failure) {
        if (!stopped && !request.signal.aborted) {
          const status = axios.isAxiosError(failure) ? failure.response?.status : undefined
          forbidden = status === 401 || status === 403
          if (forbidden) setData(undefined)
          setDenied(forbidden)
          setError(true)
        }
      } finally {
        pending.current = null
        if (!stopped) {
          setLoading(false)
          schedule(request.signal.aborted ? 0 : interval)
        }
      }
    }

    function visibility() {
      if (document.hidden) {
        clearTimeout(timer)
        pending.current?.abort()
      } else {
        schedule(0)
      }
    }

    manual.current = () => schedule(0)
    document.addEventListener('visibilitychange', visibility)
    schedule(0)
    return () => {
      stopped = true
      clearTimeout(timer)
      pending.current?.abort()
      document.removeEventListener('visibilitychange', visibility)
      manual.current = () => {}
    }
  }, [enabled, fetchSnapshot, interval])

  return { data: enabled ? data : undefined, error, loading, denied, refresh: () => manual.current() }
}
