import GamingProfiles from './GamingProfiles'
import { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { Activity, Bell, Settings, Shield, Users } from 'lucide-react'

const api = '/api/v1/admin/games'
const names = { tavern: 'Янтарная таверна', cs: 'Counter-Strike' }
const keys = ['tavern', 'cs'] as const
type Game = (typeof keys)[number]
type Row = {
  name: string
  owner: string
  code: string
  members: string[]
  memberIds?: string[]
  active: boolean
  bots: number
  locked?: boolean
  created?: number
  started?: number
  touched?: number
  phase?: string
}
type WindowRule = { day: number; start: string; end: string }
type Fields = Record<string, any>
const labels: Record<string, string> = {
  auto: 'Автозапуск',
  recover: 'Восстановление после сбоя',
  visible: 'Показывать в каталоге',
  create: 'Создание комнат',
  join: 'Новые участники',
  rooms: 'Комнаты',
  matches: 'Активные матчи',
  players: 'Места во всех комнатах',
  seats: 'Места в комнате',
  bots: 'Боты',
  private: 'Закрытые комнаты',
  idle: 'Неактивность, с',
  cleanup: 'Удалять неактивные комнаты',
  empty: 'Без подключений, с',
  scheduled: 'Расписание',
  force: 'Принудительная остановка по расписанию',
  enabled: 'Включено',
  first: 'Ограничивать первой',
  mode: 'Реакция',
  duration: 'Превышение, с',
  stable: 'Стабильная работа, с',
  interval: 'Проверка, с',
  only: 'Только критические',
  repeat: 'Повтор, с',
  start: 'Тишина с',
  end: 'Тишина до',
  ...names,
}
const tabs = [
  'Обзор',
  'Настройки игр',
  'Активные комнаты',
  'Защита сервера',
  'Уведомления',
  'Игровые профили',
]
const icons = [Activity, Settings, Users, Shield, Bell, Users]
const box =
  'rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-1.5 min-w-0 max-w-full'
const line = 'flex flex-wrap gap-2 items-center'
const grid = 'grid gap-3 md:grid-cols-2'
const missing = 'Нет данных'
const mb = (v?: number) =>
  v == null ? missing : Math.round(v / 1048576) + ' МБ'
const pct = (v?: number) => (v == null ? missing : v + ' %')
export default function GameManager() {
  const [data, set] = useState<Fields>(),
    [draft, edit] = useState<Fields>(),
    [page, go] = useState(0),
    [game, select] = useState<Game>('tavern'),
    [err, error] = useState(''),
    [conflict, setConflict] = useState(false),
    [feedback, showFeedback] = useState(''),
    [search, query] = useState(''),
    [filter, filterBy] = useState(''),
    [phase, status] = useState(''),
    [sort, order] = useState('name')
  const [dialog, show] = useState<{ title: string; accept: () => void }>()
  const generation = useRef(0)
  async function refresh(reload = false) {
    const requestId = ++generation.current
    try {
      const response = await axios.get(api)
      if (requestId !== generation.current) return
      set(response.data)
      if (reload) {
        edit(undefined)
        setConflict(false)
        error('')
      }
    } catch (e) {
      if (requestId !== generation.current) return
      if (
        axios.isAxiosError(e) &&
        [401, 403].includes(e.response?.status || 0)
      ) {
        show(undefined)
        showFeedback('')
        set(undefined)
        edit(undefined)
      }
      error('Не удалось получить данные. Проверьте доступ.')
    }
  }
  useEffect(() => {
    void refresh()
    const t = setInterval(() => void refresh(), 5000)
    return () => {
      ++generation.current
      clearInterval(t)
    }
  }, [])
  useEffect(() => {
    if (!draft) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [draft])
  if (!data) return <p role="status">{err || 'Загрузка…'}</p>
  const cfg = draft || data.settings,
    m = data.metrics,
    proc = m.processes || {}
  const date = (v?: number) =>
    v
      ? new Date(v).toLocaleString('ru-RU', { timeZone: data.timezone })
      : missing
  function patch(g: string, changes: Fields) {
    showFeedback('')
    edit({ ...cfg, [g]: { ...cfg[g], ...changes } })
  }
  async function request(
    g: Game,
    action: string,
    title: string,
    code = '',
    player = '',
    confirmed = false,
  ) {
    if (draft && action !== 'save') {
      error('Сохраните или отмените изменения.')
      return
    }
    if (action !== 'test' && !confirmed) {
      show({
        title,
        accept: () => {
          show(undefined)
          void request(g, action, title, code, player, true)
        },
      })
      return
    }
    try {
      error('')
      showFeedback('')
      if (action === 'save') {
        await axios.put(api, cfg)
        edit(undefined)
        setConflict(false)
      } else {
        const response = await axios.post(api + '/' + g, {
          action,
          code,
          player,
        })
        if (action === 'test') showFeedback(response.data.message)
      }
      await refresh()
    } catch (e) {
      if (
        axios.isAxiosError(e) &&
        e.response?.status === 409 &&
        action === 'save'
      ) {
        setConflict(true)
        error(e.response.data.detail)
        return
      }
      if (
        axios.isAxiosError(e) &&
        [401, 403].includes(e.response?.status || 0)
      ) {
        ++generation.current
        set(undefined)
        edit(undefined)
        error('Доступ отозван')
        return
      }
      error(
        'Команда не выполнена. Проверьте значения, доступ и состояние службы.',
      )
    }
  }
  function fields(g: string) {
    const obj = cfg[g]
    return (
      <div className={grid}>
        {Object.keys(obj).map((k) => {
          const v = obj[k]
          if (!labels[k] || (k === 'enabled' && (g === 'cs' || g === 'tavern')))
            return null
          const options: Record<string, string> | undefined =
            k === 'first'
              ? names
              : k === 'mode'
                ? {
                    warn: 'Предупреждать',
                    start: 'Запретить старт',
                    join: 'Запретить вход',
                    drain: 'Мягко отключить',
                  }
                : undefined
          return (
            <label className="flex items-center justify-between gap-2" key={k}>
              {k === 'rooms' && g === 'cs' ? 'Комнаты ожидания' : labels[k]}
              {options ? (
                <select
                  className={box}
                  value={v}
                  onChange={(e) => patch(g, { [k]: e.target.value })}
                >
                  {Object.entries(options).map(([id, l]) => (
                    <option key={id} value={id}>
                      {l}
                    </option>
                  ))}
                </select>
              ) : typeof v === 'boolean' ? (
                <input
                  type="checkbox"
                  checked={v}
                  onChange={() => patch(g, { [k]: !v })}
                />
              ) : (
                <input
                  className={box + ' w-28'}
                  type={typeof v === 'number' ? 'number' : 'time'}
                  value={v}
                  onChange={(e) =>
                    patch(g, {
                      [k]:
                        typeof v === 'number'
                          ? Number(e.target.value)
                          : e.target.value,
                    })
                  }
                />
              )}
            </label>
          )
        })}
      </div>
    )
  }
  const windows: WindowRule[] = cfg[game].windows
  const rows = keys.flatMap((g) =>
    (data.games[g].rooms || []).map((r: Row) => ({ ...r, g })),
  ) as (Row & { g: Game })[]
  return (
    <div className="grid gap-4 text-sm min-w-0">
      <a className="admin-button" href="/tavern/cell-arena/manage/">Cell Arena · Скины и настройки</a>
      <div className={line}>
        {tabs.map((t, i) => {
          const Icon = icons[i]
          return (
            <button
              key={t}
              aria-pressed={page === i}
              className={
                'admin-button ' + (page === i ? 'ring-2 ring-sky-500' : '')
              }
              onClick={() => go(i)}
            >
              <Icon size={16} />
              {t}
            </button>
          )
        })}
      </div>
      {dialog && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
          onKeyDown={(e) => {
            if (e.key === 'Escape') show(undefined)
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-label="Подтверждение"
            className="admin-card max-w-md grid gap-4"
          >
            <h2 className="text-lg font-bold">Подтвердите действие</h2>
            <p>{dialog.title}?</p>
            <div className={line}>
              <button
                autoFocus
                className="admin-button"
                onClick={() => show(undefined)}
              >
                Отменить
              </button>
              <button className="admin-button" onClick={dialog.accept}>
                Подтвердить
              </button>
            </div>
          </section>
        </div>
      )}
      {err && <p role="alert">{err}</p>}
      {data.inboxError && (
        <p role="alert">
          Не удалось сохранить уведомления. Проверьте права и свободное место.
        </p>
      )}
      {draft && (conflict || data.settings.revision !== draft.revision) && (
        <div className="admin-card grid gap-2">
          <p>
            Другая вкладка изменила настройки. Черновик сохранён на экране.
            Обновление заменит его текущими значениями сервера.
          </p>
          <button className="admin-button" onClick={() => void refresh(true)}>
            Обновить данные и сбросить черновик
          </button>
        </div>
      )}
      {m.warnings?.length > 0 && (
        <p className="admin-card text-amber-700 dark:text-amber-300">
          Повышенная нагрузка · {m.warnings.join(' · ')}
        </p>
      )}
      {draft && (
        <div className={line}>
          Есть несохранённые изменения
          <button
            className="admin-button"
            onClick={() =>
              request(
                game,
                'save',
                'Применить изменения ко всем изменённым разделам',
              )
            }
          >
            Сохранить
          </button>
          <button
            className="admin-button"
            onClick={() => {
              edit(undefined)
              setConflict(false)
              error('')
            }}
          >
            Отменить
          </button>
        </div>
      )}
      {page === 5 && <GamingProfiles />}
      {page === 0 && (
        <>
          <div className={grid}>
            {keys.map((g) => {
              const s = data.games[g],
                p = cfg[g],
                rs: Row[] | null = s.rooms,
                players = rs?.reduce((n, r) => n + r.members.length, 0),
                stats = proc[g]
              const values: Fields = {
                'Игроки онлайн': s.pid ? (s.online ?? s.connections) : missing,
                'Участники комнат': players,
                [g === 'cs' ? 'Комнаты ожидания' : 'Комнаты']: rs
                  ? (g === 'cs'
                      ? rs.filter((r) => !r.active).length
                      : rs.length) +
                    ' / ' +
                    p.rooms
                  : missing,
                Матчи: rs?.filter((r) => r.active).length,
                Боты: rs?.reduce((n, r) => n + r.bots, 0),
                CPU: pct(stats?.cpu),
                RAM: mb(stats?.rss),
                Соединения: s.connections,
                Процессы: stats?.count,
                'В работе': s.pid
                  ? Math.floor(data.now - s.started) + ' с'
                  : missing,
                Запуск: date(s.started * 1000),
                Перезапуски: s.restarts,
                'Последний сбой': s.error || 'Не зарегистрирован',
                Восстановление: p.recover ? 'Включено' : 'Выключено',
              }
              return (
                <section className="admin-card grid gap-3" key={g}>
                  <h2 className="font-bold text-lg">{names[g]}</h2>
                  <strong className="text-sky-700 dark:text-sky-300">
                    {s.status}
                  </strong>
                  <dl>
                    {Object.entries(values).map(([k, v]) => (
                      <div
                        key={k}
                        className="flex justify-between gap-2 py-1 border-b border-slate-200 dark:border-slate-700"
                      >
                        <dt>{k}</dt>
                        <dd className="text-right">{v ?? missing}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className={line}>
                    {Object.entries({
                      enable: 'Включить',
                      drain: 'Мягко отключить',
                      disable: 'Отключить принудительно',
                      restart: 'Перезапустить',
                      finish: 'Завершить все матчи',
                    }).map(([a, l]) => (
                      <button
                        key={a}
                        className="admin-button"
                        onClick={() =>
                          request(
                            g,
                            a,
                            l +
                              ' · ' +
                              names[g] +
                              ' · участников ' +
                              (players ?? missing),
                          )
                        }
                      >
                        {l}
                      </button>
                    ))}
                    <button
                      className="admin-button"
                      onClick={() => patch(g, { create: !p.create })}
                    >
                      {p.create ? 'Запретить' : 'Разрешить'} создание комнат
                    </button>
                    <button
                      className="admin-button"
                      onClick={() => {
                        select(g)
                        go(1)
                      }}
                    >
                      Настройки
                    </button>
                  </div>
                </section>
              )
            })}
          </div>
          <p>
            Нет данных — служба или источник метрик недоступны. Для CPU нужны
            два замера.
          </p>
        </>
      )}
      {page === 1 && (
        <section className="admin-card grid gap-4">
          <div className={line}>
            {keys.map((g) => (
              <button
                key={g}
                className={
                  'admin-button ' + (g === game ? 'ring-2 ring-sky-500' : '')
                }
                onClick={() => select(g)}
              >
                {names[g]}
              </button>
            ))}
          </div>
          {fields(game)}
          <h3 className="font-bold">Интервалы · {data.timezone}</h3>
          {windows.map((w, i) => {
            const change = (v: Fields) =>
              patch(game, {
                windows: windows.map((r, j) => (i === j ? { ...r, ...v } : r)),
              })
            return (
              <div key={i} className={line}>
                <select
                  className={box}
                  value={w.day}
                  onChange={(e) => change({ day: +e.target.value })}
                >
                  {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((l, d) => (
                    <option key={l} value={d}>
                      {l}
                    </option>
                  ))}
                </select>
                {(['start', 'end'] as const).map((k) => (
                  <input
                    key={k}
                    type="time"
                    className={box}
                    value={w[k]}
                    onChange={(e) => change({ [k]: e.target.value })}
                  />
                ))}
                <button
                  className="admin-button"
                  onClick={() =>
                    patch(game, {
                      windows: [
                        ...windows,
                        ...Array.from({ length: 7 }, (_, day) => ({
                          ...w,
                          day,
                        })).filter((r) => r.day !== w.day),
                      ],
                    })
                  }
                >
                  На все дни
                </button>
                <button
                  className="admin-button"
                  onClick={() =>
                    patch(game, { windows: windows.filter((r) => r !== w) })
                  }
                >
                  Удалить
                </button>
              </div>
            )
          })}
          <button
            className="admin-button"
            onClick={() =>
              patch(game, {
                windows: [...windows, { day: 0, start: '09:00', end: '18:00' }],
              })
            }
          >
            Добавить интервал
          </button>
        </section>
      )}
      {page === 2 && (
        <section className="admin-card grid gap-3">
          <div className={line}>
            <input
              className={box}
              placeholder="Комната или участник"
              value={search}
              onChange={(e) => query(e.target.value)}
            />
            <select
              className={box}
              value={filter}
              onChange={(e) => filterBy(e.target.value)}
            >
              <option value="">Все игры</option>
              {keys.map((g) => (
                <option key={g} value={g}>
                  {names[g]}
                </option>
              ))}
            </select>
            <select
              className={box}
              value={phase}
              onChange={(e) => status(e.target.value)}
            >
              <option value="">Все состояния</option>
              <option value="true">Матч</option>
              <option value="false">Вне матча</option>
            </select>
            <select
              className={box}
              value={sort}
              onChange={(e) => order(e.target.value)}
            >
              <option value="name">По названию</option>
              <option value="size">По числу игроков</option>
            </select>
          </div>
          {!rows.length && <p>Нет доступных комнат</p>}
          {rows
            .filter(
              (r) =>
                (!filter || r.g === filter) &&
                (!phase || String(r.active) === phase) &&
                [r.name, r.code, ...r.members]
                  .join(' ')
                  .toLowerCase()
                  .includes(search.toLowerCase()),
            )
            .sort((a, b) =>
              sort === 'name'
                ? a.name.localeCompare(b.name)
                : b.members.length - a.members.length,
            )
            .map((r) => (
              <details key={r.g + r.code} className="break-words">
                <summary>
                  {names[r.g]} · {r.name} ·{' '}
                  {r.active
                    ? 'Матч'
                    : r.phase === 'finished'
                      ? 'Завершена'
                      : 'Ожидание'}{' '}
                  · {r.members.length} / {cfg[r.g].seats} · ботов {r.bots}{' '}
                  {r.locked ? '· Закрытая' : ''}
                </summary>
                <p>
                  Создатель {r.owner} · Создана {date(r.created)} · Активность{' '}
                  {date(r.touched)} · Длительность{' '}
                  {r.started
                    ? Math.floor(data.now - r.started / 1000) + ' с'
                    : missing}
                </p>
                {r.members.map((user, i) => (
                  <button
                    key={r.memberIds?.[i] || user}
                    className="admin-button"
                    onClick={() =>
                      request(
                        r.g,
                        'kick',
                        'Отключить ' + user,
                        r.code,
                        r.memberIds?.[i] || user,
                      )
                    }
                  >
                    Отключить {user}
                  </button>
                ))}
                <button
                  className="admin-button"
                  onClick={() =>
                    request(r.g, 'close', 'Закрыть ' + r.name, r.code)
                  }
                >
                  {r.active ? 'Завершить матч' : 'Закрыть комнату'}
                </button>
              </details>
            ))}
        </section>
      )}
      {page === 3 && (
        <section className="admin-card grid gap-4">
          <h2 className="font-bold">
            Контейнер · CPU {pct(m.cpu)} · RAM {mb(m.used)} / {mb(m.limit)} ·
            доступно {mb(m.available)}
          </h2>
          <p>
            АРГУС · CPU {pct(proc.app?.cpu)} · RAM {mb(proc.app?.rss)}. Процесс
            матча CS · CPU {pct(proc.dedicated?.cpu)} · RAM{' '}
            {mb(proc.dedicated?.rss)}. Хост · нет данных.
          </p>
          {fields('guard')}
          {['cpu', 'ram'].map((k) => (
            <div className={line} key={k}>
              {k.toUpperCase()}{' '}
              {cfg.guard[k].map((v: number, i: number) => (
                <label key={i}>
                  {
                    [
                      'Восстановление',
                      'Предупреждение',
                      'Ограничение',
                      'Критический',
                    ][i]
                  }{' '}
                  %{' '}
                  <input
                    type="number"
                    className={box + ' w-16'}
                    value={v}
                    onChange={(e) =>
                      patch('guard', {
                        [k]: cfg.guard[k].map((n: number, j: number) =>
                          i === j ? +e.target.value : n,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
        </section>
      )}
      {page === 4 && (
        <section className="admin-card grid gap-4">
          <h2>События для root · {data.timezone}</h2>
          {fields('alerts')}
          <div className={line}>
            {keys.map((g) => (
              <button
                key={g}
                className={
                  'admin-button ' + (game === g ? 'ring-2 ring-sky-500' : '')
                }
                onClick={() => select(g)}
              >
                {names[g]}
              </button>
            ))}
          </div>
          <div className={grid}>
            {data.categories.map((c: string) => {
              const list: string[] = cfg.alerts[game + 'Events']
              return (
                <label key={c}>
                  <input
                    type="checkbox"
                    checked={list.includes(c)}
                    onChange={() =>
                      patch('alerts', {
                        [game + 'Events']: list.includes(c)
                          ? list.filter((x) => x !== c)
                          : [...list, c],
                      })
                    }
                  />{' '}
                  {c}
                </label>
              )
            })}
          </div>
          {keys.map((g) => (
            <button
              key={g}
              className="admin-button"
              onClick={() => request(g, 'test', '')}
            >
              Тест · {names[g]}
            </button>
          ))}
          {feedback && <p role="status" className="font-medium">{feedback}</p>}
          {data.history.map(
            (
              e: { game: Game; time: string; title: string; count?: number },
              i: number,
            ) => (
              <p key={i}>
                {date(Date.parse(e.time))} · {names[e.game]} · {e.title}
                {e.count && e.count > 1 ? ' × ' + e.count : ''}
              </p>
            ),
          )}
        </section>
      )}
      {[1, 3, 4].includes(page) && (
        <button
          className="admin-button"
          onClick={() => {
            const g = page === 1 ? game : page === 3 ? 'guard' : 'alerts'
            patch(g, {
              ...data.defaults[g],
              ...(page === 1 ? { enabled: cfg[g].enabled } : {}),
            })
          }}
        >
          Восстановить стандартные настройки
        </button>
      )}
    </div>
  )
}
