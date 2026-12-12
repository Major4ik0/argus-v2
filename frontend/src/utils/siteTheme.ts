import { useEffect, useLayoutEffect, useState } from 'react'
import axios from 'axios'

type SiteTheme = 'light' | 'dark'

const themeKey = 'site_theme'
const readTheme = () => {
  const value = localStorage.getItem(themeKey)
  return value === 'light' || value === 'dark' ? value : null
}

export function useSiteTheme() {
  const [theme, setTheme] = useState<SiteTheme>(() => readTheme() ?? 'light')

  useEffect(() => {
    const controller = new AbortController()
    const sync = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null) setTheme(readTheme() ?? 'light')
    }
    window.addEventListener('storage', sync)
    if (!readTheme()) {
      axios.get<{ site_theme: SiteTheme }>('/api/v1/admin/settings', { signal: controller.signal, timeout: 10_000 })
        .then(({ data }) => {
          if (controller.signal.aborted || readTheme()) return
          if (data.site_theme !== 'light' && data.site_theme !== 'dark') return
          localStorage.setItem(themeKey, data.site_theme)
          setTheme(data.site_theme)
        })
        .catch(() => {})
    }
    return () => {
      controller.abort()
      window.removeEventListener('storage', sync)
    }
  }, [])

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  function toggleTheme(saveServerDefault: boolean) {
    const next = (readTheme() ?? theme) === 'dark' ? 'light' : 'dark'
    localStorage.setItem(themeKey, next)
    setTheme(next)
    if (saveServerDefault) {
      void axios.post('/api/v1/admin/settings', { site_theme: next }, { timeout: 10_000 }).catch(() => {})
    }
  }

  return { theme, toggleTheme }
}
