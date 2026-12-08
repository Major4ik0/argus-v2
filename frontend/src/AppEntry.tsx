import { lazy, Suspense } from 'react'
import App from './App'
import { WebSocketProvider } from './context/WebSocketContext'

const SandboxPage = lazy(() => import('./sandbox/PlatformGate'))

export default function AppEntry() {
  if (/^\/sandbox\/?$/.test(window.location.pathname)) {
    return (
      <Suspense fallback={<p role="status">Загрузка живых островов…</p>}>
        <SandboxPage />
      </Suspense>
    )
  }

  return (
    <WebSocketProvider>
      <App />
    </WebSocketProvider>
  )
}
