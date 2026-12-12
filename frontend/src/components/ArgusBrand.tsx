import { Sparkles } from 'lucide-react'

export function ArgusBrand({ caption }: { caption?: string }) {
  return (
    <div className="flex items-center gap-2" aria-label={caption ? 'АРГУС ' + caption : undefined}>
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky-300 bg-sky-100 dark:border-sky-800 dark:bg-sky-950/80">
        <Sparkles aria-hidden="true" className="h-4 w-4 text-sky-600 dark:text-sky-400" />
      </div>
      <div className="argus-brand-label flex flex-col leading-tight">
        <span className="text-sm font-black tracking-wide text-slate-900 dark:text-white">АРГУС</span>
        {caption && <span className="text-xs text-slate-600 dark:text-slate-400">{caption}</span>}
      </div>
    </div>
  )
}
