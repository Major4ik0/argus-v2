import { useEffect, useRef } from 'react'
import { mountSandbox } from './game.ts'
import './sandbox.css'

export default function SandboxPage() {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!root.current) return
    const title = document.title
    const language = document.documentElement.lang
    document.title = 'Живые острова · АРГУС'
    document.documentElement.lang = 'ru'
    const unmount = mountSandbox(root.current)
    return () => {
      unmount()
      document.title = title
      document.documentElement.lang = language
    }
  }, [])
  return <div ref={root} />
}
