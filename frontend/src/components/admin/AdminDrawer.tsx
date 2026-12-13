import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export default function AdminDrawer({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog ref={dialog} aria-labelledby="admin-drawer-title" onCancel={event => {
      event.preventDefault()
      close()
    }} className="admin-user-drawer">
      <div className="h-full overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-base font-semibold" id="admin-drawer-title">{title}</h2>
          <button type="button" className="admin-button" aria-label="Закрыть карточку" onClick={close}><X size={17} /></button>
        </header>
        <div className="p-4">{children}</div>
      </div>
    </dialog>
  )
}
