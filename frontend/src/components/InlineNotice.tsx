import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

const tones = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  error: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-300',
}

export function InlineNotice({ type, children }: { type: keyof typeof tones; children: ReactNode }) {
  const Icon = type === 'error' ? AlertCircle : CheckCircle2
  return (
    <div role={type === 'error' ? 'alert' : 'status'}
      className={'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ' + tones[type]}>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}
