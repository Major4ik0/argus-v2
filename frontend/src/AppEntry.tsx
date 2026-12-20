import { lazy, Suspense } from 'react'
import App from './App'
import { WebSocketProvider } from './context/WebSocketContext'

import { useArgusClockSync } from './utils/argusTime'

function ArgusApp() {
  const timeZone = useArgusClockSync()
  return <App timeZone={timeZone} />
}

const SandboxPage = lazy(() => import('./sandbox/PlatformGate'))

const AdminPage = lazy(() => import('./pages/AdminPage'))

export default function AppEntry() {
  if (/^\/admin(?:\/|$)/.test(window.location.pathname)) {
    return (
      <Suspense fallback={<p role="status">Загрузка Admin 2.0…</p>}>
        <AdminPage />
      </Suspense>
    )
  }
  if (/^\/sandbox\/?$/.test(window.location.pathname)) {
    return (
      <Suspense fallback={<p role="status">Загрузка живых островов…</p>}>
        <SandboxPage />
      </Suspense>
    )
  }

  if (['/display', '/kiosk'].includes(window.location.pathname)) {
    return <ArgusApp />
  }

  return (
    <WebSocketProvider>
      <ArgusApp />
    </WebSocketProvider>
  )
}
