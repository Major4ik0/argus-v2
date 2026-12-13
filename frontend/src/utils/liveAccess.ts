import { useEffect, useRef } from 'react'

type Client = { watchArgusAccess: (notify: () => void) => () => void }
const clientPath = '/argus-live-access.js'

export function useLiveAccessSignal(notify: () => void, enabled = true) {
  const callback = useRef(notify)
  callback.current = notify
  useEffect(() => {
    if (!enabled) return
    let disposed = false
    let unsubscribe: (() => void) | undefined
    void import(/* @vite-ignore */ clientPath).then((client: Client) => {
      if (!disposed) unsubscribe = client.watchArgusAccess(() => callback.current())
    }).catch(() => {})
    return () => {
      disposed = true
      unsubscribe?.()
    }
  }, [enabled])
}

export function clearLocalIdentity() {
  for (const key of ['auth_token', 'user_role', 'exact_role', 'is_superadmin', 'current_username', 'user_permissions']) {
    localStorage.removeItem(key)
  }
}

export const revokedText = 'Доступ отозван администратором'
