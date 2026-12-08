import { lazy, Suspense, useEffect, useState } from 'react'
import { platformAvailable } from './platform.ts'

const Game = lazy(() => import('./SandboxPage'))

export default function PlatformGate() {
  const [available, setAvailable] = useState<boolean>()
  useEffect(() => {
    let mounted = true
    void platformAvailable(navigator).then(result => { if (mounted) setAvailable(result) })
    return () => { mounted = false }
  }, [])

  if (available === false) return <main lang="ru" style={{ maxWidth: '42rem', padding: '2rem', margin: '3rem auto' }}>
    <h1>Живые острова недоступны на этом устройстве</h1>
    <p>Игра рассчитана на компьютеры с Windows 7 или Windows 10, клавиатурой и мышью.</p>
    <a href="/">Вернуться в АРГУС</a>
  </main>
  return <Suspense fallback={<p role="status">Загрузка живых островов…</p>}>
    {available ? <Game /> : <p role="status">Проверка платформы…</p>}
  </Suspense>
}
