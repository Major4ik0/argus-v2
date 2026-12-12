import { useCallback, useEffect, useState, type FormEvent } from 'react'
import axios from 'axios'
import { Clock, Globe, Plus, RefreshCw, Shield, UserRound } from 'lucide-react'

const endpoint = '/api/v1/admin/game-restrictions'
const kinds = [
  { id: 'all', label: 'Для всех', icon: Shield },
  { id: 'ip', label: 'IP и подсети', icon: Globe },
  { id: 'user', label: 'Пользователь', icon: UserRound },
] as const
const states = {
  active: { label: 'Действует', style: 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300' },
  scheduled: { label: 'Запланирован', style: 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300' },
  expired: { label: 'Истёк', style: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' },
  disabled: { label: 'Снят', style: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300' },
}
type Kind = (typeof kinds)[number]['id']
interface Rule {
  id: number
  kind: Kind
  target: string
  starts_at: string
  ends_at: string | null
  state: keyof typeof states
  enabled: boolean
}
interface RulesResponse {
  rules: Rule[]
  server_now: string
  timezone: string
}
const inputClass = 'mt-1 w-full min-w-0 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100'
const secondary = 'inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50'
const primary = 'inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-50'
const timeout = { timeout: 15_000 }

function dateLabel(value: string) {
  const [day, time] = value.split('T')
  return day.split('-').reverse().join('.') + ' ' + time.slice(0, 5)
}

function message(error: unknown) {
  const detail = axios.isAxiosError(error) && error.response?.data?.detail
  return typeof detail === 'string' ? detail : 'Не удалось сохранить или загрузить запреты. Повторите попытку.'
}

export default function AdminGameRestrictionsTab() {
  const [rules, setRules] = useState<Rule[]>([])
  const [timeZone, setTimeZone] = useState('')
  const [serverTime, setServerTime] = useState('')
  const [editing, setEditing] = useState<Rule | null>(null)
  const [kind, setKind] = useState<Kind>('all')
  const [target, setTarget] = useState('')
  const [starts, setStarts] = useState('')
  const [ends, setEnds] = useState('')
  const [duration, setDuration] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const { data } = await axios.get<RulesResponse>(endpoint, { ...timeout, signal })
      if (signal?.aborted) return
      setRules(data.rules)
      setTimeZone(data.timezone)
      setServerTime(data.server_now)
    } catch (error) {
      if (!signal?.aborted) setError(message(error))
    } finally {
      if (!signal?.aborted) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  function showForm(rule: Rule | null) {
    setEditing(rule)
    setKind(rule?.kind ?? 'all')
    setTarget(rule?.target ?? '')
    setStarts(rule?.starts_at.slice(0, 19) ?? '')
    setEnds(rule?.ends_at?.slice(0, 19) ?? '')
    setDuration(null)
    setError('')
  }

  async function change(action: () => Promise<unknown>, success: string, reset = false) {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      if (reset) showForm(null)
      setNotice(success)
      await load()
    } catch (error) {
      setError(message(error))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const payload = {
      kind, target,
      starts_at: editing && starts === editing.starts_at.slice(0, 19) ? editing.starts_at : starts || null,
      ends_at: editing?.ends_at && ends === editing.ends_at.slice(0, 19) ? editing.ends_at : ends || null,
      duration_minutes: duration,
    }
    void change(
      () => editing
        ? axios.put(endpoint + '/' + editing.id, payload, timeout)
        : axios.post(endpoint, payload, timeout),
      editing ? 'Запрет обновлён.' : 'Запрет добавлен.',
      true,
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 text-slate-900 dark:text-slate-100">
      <section className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-amber-300"><Shield className="h-4 w-4" /> Доступ к играм</div>
          <h2 className="text-2xl font-bold tracking-tight">Запреты</h2>
          <p className="mt-1 text-sm text-slate-300">Ограничения для всех игроков, по сети или по учётной записи.</p>
        </div>
        {serverTime && <p className="flex items-center gap-2 text-xs text-slate-300"><Clock className="h-4 w-4" /> Время сервера {dateLabel(serverTime)} ({timeZone})</p>}
      </section>

      {error && <p role="alert" className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950 p-3 text-sm text-rose-800 dark:text-rose-300">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 p-3 text-sm text-emerald-800 dark:text-emerald-300">{notice}</p>}

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5">
        <h3 className="font-bold">{editing ? 'Изменить запрет' : 'Новый запрет'}</h3>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <div role="group" aria-label="На кого действует запрет" className="flex flex-wrap gap-2">
            {kinds.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" aria-pressed={kind === id}
                onClick={() => { setKind(id); setTarget('') }}
                className={secondary + (id === kind ? ' border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950 text-sky-900 dark:text-sky-300' : '')}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          {kind === 'all' && <p className="text-xs text-slate-600 dark:text-slate-300">Закрывает игровой раздел для всех, включая главного администратора.</p>}
          {kind !== 'all' && (
            <label className="block text-xs font-semibold">
              {kind === 'ip' ? 'IP, подсеть или диапазон' : 'Доменный логин пользователя'}
              <input required value={target} onChange={event => setTarget(event.target.value)} className={inputClass}
                placeholder={kind === 'ip' ? '192.168.10.0/24 или 192.168.10.20 – 192.168.10.50' : 'ivanov.i.i'} />
            </label>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold">
              Начало · пусто для запуска сейчас
              <input type="datetime-local" step="1" value={starts} onChange={event => setStarts(event.target.value)} className={inputClass} />
            </label>
            <label className="text-xs font-semibold">
              {kind === 'ip' ? 'Окончание · пусто для запрета без срока' : 'Окончание'}
              <input type="datetime-local" step="1" aria-label="Окончание" value={ends}
                onChange={event => { setEnds(event.target.value); setDuration(null) }} className={inputClass} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Быстрый выбор срока">
            {[15, 30, 60, 90].map(minutes => (
              <button key={minutes} type="button" aria-pressed={duration === minutes}
                className={secondary + (duration === minutes ? ' border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950 text-sky-900 dark:text-sky-300' : '')}
                onClick={() => { setDuration(duration === minutes ? null : minutes); setEnds('') }}>
                {minutes} мин
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" className={primary} disabled={loading}>
              <Plus className="h-4 w-4" /> {busy ? 'Сохраняем…' : editing ? 'Сохранить изменения' : 'Добавить запрет'}
            </button>
            {editing && <button type="button" className={secondary} onClick={() => showForm(null)}>Отмена</button>}
          </div>
        </fieldset>
      </form>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm sm:p-5" aria-labelledby="rules-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="rules-heading" className="font-bold">Список запретов</h3>
          <button type="button" className={secondary} disabled={busy || loading} onClick={() => {
            setLoading(true)
            setError('')
            void load()
          }}><RefreshCw className="h-4 w-4" /> {loading ? 'Загрузка…' : 'Обновить'}</button>
        </div>
        {!loading && rules.length === 0 && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Запретов пока нет.</p>}
        <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
          {rules.map(rule => (
            <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="break-all text-sm">{rule.kind === 'all' ? 'Все игроки' : rule.target}</strong>
                  {rule.kind !== 'all' && <span className="text-xs text-slate-600 dark:text-slate-300">{rule.kind === 'ip' ? 'Сеть' : 'Пользователь'}</span>}
                  <span className={'rounded-md px-2 py-0.5 text-[11px] font-semibold ' + states[rule.state].style}>{states[rule.state].label}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{dateLabel(rule.starts_at)} — {rule.ends_at ? dateLabel(rule.ends_at) : 'без срока'}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondary} disabled={busy || loading} onClick={() => showForm(rule)}>Изменить</button>
                {(!rule.ends_at || rule.ends_at > serverTime) && (
                  <button type="button" className={secondary} disabled={busy || loading} onClick={() => void change(
                    () => axios.patch(endpoint + '/' + rule.id, { enabled: !rule.enabled }, timeout),
                    rule.enabled ? 'Запрет снят.' : 'Запрет включён.',
                  )}>{rule.enabled ? 'Снять' : 'Включить'}</button>
                )}
                <button type="button" className={secondary + ' text-rose-700 dark:text-rose-300'} disabled={busy || loading} onClick={() => {
                  if (window.confirm('Удалить этот запрет?')) void change(
                    () => axios.delete(endpoint + '/' + rule.id, timeout), 'Запрет удалён.', editing?.id === rule.id,
                  )
                }}>Удалить</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
