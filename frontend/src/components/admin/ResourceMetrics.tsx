import { Clock, Cpu, HardDrive, MemoryStick, Server } from 'lucide-react'
import type { ReactNode } from 'react'
import { fetchAdminResourceStatus, type ResourceLevel } from '../../api'
import { useMonitoringPoll } from './useMonitoringPoll'

const missing = 'Недоступно'
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 })
const size = (value?: number | null) => value == null ? missing : `${number.format(value / 1024 ** 3)} ГиБ`
const percent = (value?: number | null) => value == null ? missing : `${number.format(value)}%`
const count = (value?: number | null) => value == null ? missing : number.format(value)
const uptime = (seconds: number | null) => {
  if (seconds == null) return missing
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor(seconds / 3600) % 24
  const minutes = Math.floor(seconds / 60) % 60
  return `${days} д ${hours} ч ${minutes} мин`
}
const levelText: Record<ResourceLevel, string> = {
  ok: 'Норма', warning: 'Предупреждение', critical: 'Критический уровень', unavailable: missing,
}
const levelStyle: Record<ResourceLevel, string> = {
  ok: 'text-emerald-700 dark:text-emerald-300',
  warning: 'text-amber-800 dark:text-amber-300',
  critical: 'text-rose-700 dark:text-rose-300',
  unavailable: 'text-slate-600 dark:text-slate-400',
}

function Metric({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-3 border-t border-slate-200 py-1.5 dark:border-slate-700">
      <dt className="text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className="break-words font-medium tabular-nums">{children}</dd>
    </div>
  )
}

function Usage({ value, label, level }: { value?: number | null; label: string; level?: ResourceLevel }) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap justify-between gap-x-3 text-sm">
        <strong className="font-semibold tabular-nums">{percent(value)}</strong>
        {level && value != null && <span className={levelStyle[level]}>{levelText[level]}</span>}
      </div>
      {value != null && <progress className="admin-resource-progress" data-level={level} aria-label={label} max={100} value={value} />}
    </div>
  )
}

export default function ResourceMetrics({ interval = 5000, detailed = false }: { interval?: number; detailed?: boolean }) {
  const { data, error, denied } = useMonitoringPoll(fetchAdminResourceStatus, interval)
  const sample = data?.sample
  const notice = denied ? 'Доступ к показателям отозван.'
    : sample && (error || data?.status === 'stale') ? 'Показан устаревший снимок ресурсов.'
    : error || data?.status === 'unavailable' ? 'Показатели ресурсов недоступны.'
    : !sample ? 'Загрузка показателей ресурсов…' : null

  if (!sample) return <p className="admin-card text-sm" role="status">{notice}</p>

  const { host: { cpu, memory, ...host }, container, disks, clock } = sample
  const quota = container.cpu_quota
  const limit = container.memory_limit

  return (
    <div className="space-y-4">
      {notice && <p className="admin-card text-sm text-amber-800 dark:text-amber-300" role="status">{notice}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="admin-card space-y-2" aria-label="CPU виртуальной машины">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Cpu size={17} /> CPU виртуальной машины</h2>
          <Usage label="Загрузка CPU виртуальной машины" value={cpu.percent} />
          {detailed && <dl className="text-xs">
            <Metric label="Модель">{cpu.model ?? missing}</Metric>
            <Metric label="Логические / физические ядра">{count(cpu.logical_cores)} / {count(cpu.physical_cores)}</Metric>
            <Metric label="Средняя нагрузка 1 / 5 / 15 мин">{cpu.load?.map(count).join(' / ') ?? missing}</Metric>
          </dl>}
        </section>
        <section className="admin-card space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><MemoryStick size={17} /> RAM виртуальной машины</h2>
          <Usage label="Использование RAM виртуальной машины" value={memory.percent} level={memory.status} />
          <dl className="text-xs">
            <Metric label="Используется / всего">{size(memory.used_bytes)} / {size(memory.total_bytes)}</Metric>
            {detailed && <>
              <Metric label="Доступно">{size(memory.available_bytes)}</Metric>
              <Metric label="SWAP используется / всего">{size(memory.swap_used_bytes)} / {size(memory.swap_total_bytes)}</Metric>
            </>}
          </dl>
        </section>
      </div>

      <section className="admin-card space-y-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><HardDrive size={17} /> Файловые системы</h2>
        {!sample.disk_config_valid && <p role="status" className="text-xs text-rose-700 dark:text-rose-300">Проверьте конфигурацию файловых систем.</p>}
        {sample.disk_config_valid && !disks.length && <p className="text-xs text-slate-600 dark:text-slate-400">Файловые системы не настроены.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {disks.map(disk => (
            <div className="min-w-0 space-y-2 rounded-md border border-slate-200 p-3 dark:border-slate-700" key={disk.id}>
              <h3 className="break-words text-sm font-medium">{disk.name}</h3>
              <Usage value={disk.percent} label={`Заполнение: ${disk.name}`} level={disk.status} />
              {detailed && <dl className="text-xs">
                <Metric label="Точка монтирования на ВМ">{disk.mount_point}</Metric>
                <Metric label="Тип файловой системы">{disk.filesystem ?? missing}</Metric>
                <Metric label="Занято / доступно / всего">{size(disk.used_bytes)} / {size(disk.available_bytes)} / {size(disk.total_bytes)}</Metric>
              </dl>}
            </div>
          ))}
        </div>
      </section>

      {detailed && <div className="grid gap-4 md:grid-cols-2">
        <section className="admin-card space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Server size={17} /> Docker-контейнер</h2>
          <dl className="text-xs">
            <Metric label="ОС образа">{container.os ?? missing}</Metric>
            <Metric label="Доступно логических ядер (affinity)">{count(container.logical_cores)}</Metric>
            <Metric label="Квота CPU (cgroup)">{quota.status === 'unlimited' ? 'Без ограничения' : count(quota.value)}</Metric>
            <Metric label="Лимит RAM (cgroup)">{limit.status === 'unlimited' ? 'Без ограничения' : size(limit.value)}</Metric>
            <Metric label="Занято RAM (cgroup)">{size(container.memory_used_bytes)}</Metric>
          </dl>
          {container.memory_percent != null && <Usage value={container.memory_percent} label="Использование лимита RAM" level={container.memory_status} />}
        </section>
        <section className="admin-card space-y-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Clock size={17} /> Сервер и приложение</h2>
          <dl className="text-xs">
            <Metric label="ОС ВМ (os-release)">{host.os ?? missing}</Metric>
            <Metric label="Архитектура / ядро (Linux)">{host.architecture ?? missing} / {host.kernel ?? missing}</Metric>
            <Metric label="Время работы ВМ (ядро)">{uptime(host.uptime_seconds)}</Metric>
            <Metric label="Время работы АРГУСа (процесс)">{uptime(sample.app_uptime_seconds)}</Metric>
            <Metric label="Версия приложения">{data?.version ?? missing}</Metric>
            <Metric label="Время сервера (АРГУС)">{clock.local.replace('T', ' ').split('.')[0]} · {clock.timezone}</Metric>
          </dl>
        </section>
      </div>}
    </div>
  )
}
