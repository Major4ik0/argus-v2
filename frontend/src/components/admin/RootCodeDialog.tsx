import { useRef, useState, type FormEvent } from 'react'
import { KeyRound, Loader2, X } from 'lucide-react'

interface Props {
  username: string
  onClose: () => void
  onConfirm: (code: string) => Promise<boolean>
}

export function RootCodeDialog({ username, onClose, onConfirm }: Props) {
  const [rootCodeInput, setRootCodeInput] = useState('')
  const [rootCodeSubmitting, setRootCodeSubmitting] = useState(false)
  const pending = useRef(false)

  async function handleConfirmRootCode(event: FormEvent) {
    event.preventDefault()
    if (pending.current || !rootCodeInput.trim()) return
    pending.current = true
    setRootCodeSubmitting(true)
    try {
      if (await onConfirm(rootCodeInput.trim())) onClose()
    } finally {
      pending.current = false
      setRootCodeSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="root-code-title"
        onSubmit={handleConfirmRootCode}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-300">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h4 id="root-code-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">Подтверждение назначения роли ROOT</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Пользователь: {username}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            disabled={rootCodeSubmitting}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 space-y-1.5">
          <div>Для выдачи максимальных прав выполните в консоли сервера команду:</div>
          <code className="block px-2.5 py-1.5 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px]">
            python -m app.cli get-root-code
          </code>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Полученный одноразовый код действует 10 минут.
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Одноразовый код подтверждения</label>
          <input
            type="text"
            required
            autoFocus
            placeholder="ARGUS-XXXX-XXXX-XXXX"
            value={rootCodeInput}
            onChange={(e) => setRootCodeInput(e.target.value)}
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-rose-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={rootCodeSubmitting}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={rootCodeSubmitting || !rootCodeInput.trim()}
            className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition disabled:opacity-50 flex items-center gap-1.5"
          >
            {rootCodeSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Подтвердить и выдать ROOT</span>
          </button>
        </div>
      </form>
    </div>
  )
}
