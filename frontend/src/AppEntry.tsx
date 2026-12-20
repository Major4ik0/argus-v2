import { lazy, Suspense } from 'react'
import App from './App'
import { WebSocketProvider } from './context/WebSocketContext'

import { useArgusClockSync } from './utils/argusTime'

function ArgusApp() {
  const timeZone = useArgusClockSync()
  return <App timeZone={timeZone} />
}

const SandboxPage = lazy(() => import('./sandbox/PlatformGate'))

const PairDisplay = lazy(() => import('./components/admin/TrustedDisplays').then(m => ({ default: m.PairDisplay })))
const AdminPage = lazy(() => import('./pages/AdminPage'))

export default function AppEntry() {
  if (location.pathname === '/kiosk' && new URLSearchParams(location.search).get('pair') === '1') {
    return <Suspense fallback={null}><PairDisplay /></Suspense>
  }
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
