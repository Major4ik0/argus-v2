import { useRef, useState, type FormEvent } from 'react'
import { KeyRound, Loader2, X } from 'lucide-react'

export type ApprovalAction = 'grant_root' | 'revoke_root' | 'disable_root' | 'delete_root' | 'database' | 'source_database' | 'ldap'

const TITLES: Record<ApprovalAction, string> = {
  grant_root: 'Подтверждение назначения роли ROOT',
  revoke_root: 'Подтверждение снятия роли ROOT',
  disable_root: 'Подтверждение отключения ROOT',
  delete_root: 'Подтверждение удаления ROOT',
  database: 'Подтверждение изменения основной PostgreSQL',
  source_database: 'Подтверждение изменения источника PostgreSQL',
  ldap: 'Подтверждение изменения LDAP/AD',
}

interface Props {
  username?: string
  action?: ApprovalAction
  summary?: string
  onClose: () => void
  onConfirm: (code: string, verificationPassword: string) => Promise<boolean>
}

export function RootCodeDialog({ username, action = 'grant_root', summary, onClose, onConfirm }: Props) {
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState('')
  const pending = useRef(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending.current || !code.trim()) return
    pending.current = true
    setSubmitting(true)
    setFailure('')
    try {
      if (await onConfirm(code.trim(), password)) onClose()
      else setFailure('Действие отклонено. Проверьте код и параметры операции.')
    } finally {
      pending.current = false
      setSubmitting(false)
      setCode('')
      setPassword('')
    }
  }

  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4">
    <form role="dialog" aria-modal="true" aria-labelledby="root-code-title" onSubmit={submit}
      className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <h4 id="root-code-title" className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound size={17} />{TITLES[action]}
        </h4>
        <button type="button" className="admin-button" aria-label="Закрыть" onClick={onClose} disabled={submitting}><X size={15} /></button>
      </div>
      {summary && <p className="break-all text-xs text-slate-600 dark:text-slate-300">{summary}</p>}
      {username && <p className="break-all text-xs text-slate-600 dark:text-slate-300">{username}</p>}
      <p className="text-xs">Получите одноразовый код в консоли сервера. Срок действия по умолчанию — 5 минут.</p>
      <code className="block rounded bg-slate-100 p-2 text-xs dark:bg-slate-800">
        python -m app.cli get-approval-code --action {action} --actor "$ROOT_LOGIN"
            {username ? ' --target "$TARGET_LOGIN"' : ' < "$PROTECTED_JSON"'}
      </code>
      <label className="grid gap-1 text-xs font-medium">Одноразовый код
        <input type="password" autoComplete="off" required autoFocus value={code} maxLength={50}
          placeholder="ARGUS-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" onChange={event => setCode(event.target.value)}
          className="rounded border border-slate-300 bg-white p-2 font-mono dark:border-slate-700 dark:bg-slate-950" />
      </label>
      {action === 'ldap' && <label className="grid gap-1 text-xs font-medium">Доменный пароль инициатора ROOT
        <input type="password" autoComplete="current-password" required value={password}
          onChange={event => setPassword(event.target.value)}
          className="rounded border border-slate-300 bg-white p-2 dark:border-slate-700 dark:bg-slate-950" />
      </label>}
      {failure && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{failure}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" disabled={submitting} onClick={onClose} className="admin-button">Отмена</button>
        <button type="submit" disabled={submitting || !code.trim()}
          className="flex items-center gap-2 rounded bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
          {submitting && <Loader2 className="animate-spin" size={15} />}Подтвердить
        </button>
      </div>
    </form>
  </div>
}
