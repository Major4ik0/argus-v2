import axios from 'axios'
import { useCallback, useEffect, useState } from 'react'

type Device = {
  id: string
  name: string
  status: 'active' | 'pending' | 'expired' | 'revoked'
  expires_at: string
  last_seen: string | null
  video: boolean
  photos: boolean
}
const labels = { active: 'Подключено', pending: 'Ждёт подключения', expired: 'Срок истёк', revoked: 'Доступ отозван' }
const api = '/api/v1/kiosk/devices'

export function TrustedDisplays() {
  const [rows, setRows] = useState<Device[]>([])
  const [name, setName] = useState('')
  const [video, setVideo] = useState(false)
  const [photos, setPhotos] = useState(false)
  const [ticket, setTicket] = useState<{id:string, code:string} | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try {
      const {data} = await axios.get<Device[]>(api)
      setRows(data)
      setTicket(t => t && data.some(row => row.id === t.id && row.status === 'pending') ? t : null)
    } catch { setError('Не удалось получить список устройств') }
  }, [])
  useEffect(() => {
    void load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [load])

  async function change(row?: Device) {
    if (busy || (row && !confirm('Отозвать доступ устройства «' + row.name + '»?'))) return
    setBusy(true)
    setError('')
    try {
      if (row) await axios.delete(api + '/' + row.id)
      else {
        const {data} = await axios.post(api, {name, video, photos})
        setTicket(data)
        setName('')
        setVideo(false)
        setPhotos(false)
      }
      await load()
    } catch (e) {
      setError(axios.isAxiosError(e) && typeof e.response?.data?.detail === 'string'
        ? e.response.data.detail : 'Не удалось сохранить изменения')
    } finally { setBusy(false) }
  }
  return <section className="mb-5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
    <h3 className="text-lg font-bold">Доверенные устройства табло</h3>
    <p className="text-sm">Табло сможет показывать расписание при распознавании преподавателя в течение 90 дней. Для видео и миниатюр требуется право на камеру.</p>
    <form className="flex items-center flex-wrap gap-4 text-sm" onSubmit={e=>{e.preventDefault(); void change()}}>
      <input className="rounded-lg border p-2 bg-transparent" placeholder="Например, холл 1 этажа" aria-label="Название табло" value={name} onChange={e=>setName(e.target.value)} maxLength={80} required />
      <label><input type="checkbox" checked={video} onChange={e=>setVideo(e.target.checked)}/> Видео</label>
      <label><input type="checkbox" checked={photos} onChange={e=>setPhotos(e.target.checked)}/> Миниатюры фото</label>
      <button disabled={busy || !name.trim()} className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white disabled:opacity-50">Получить код</button>
    </form>
    {ticket && <div role="status" className="rounded-xl bg-blue-50 text-blue-950 p-4">
      На устройстве откройте <strong>{location.origin}/kiosk?pair=1</strong> и введите код в течение 10 минут.
      <div className="my-2 font-mono text-xl font-bold tracking-wider">{ticket.code}</div>
      Код показывается один раз. <button className="underline" onClick={()=>setTicket(null)}>Скрыть</button>
    </div>}
    {error && <p role="alert" className="text-red-500">{error}</p>}
    {rows.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
      <div><strong>{row.name}</strong> · {labels[row.status]} {row.video && ' · Видео'} {row.photos && ' · Фото'}
        <p className="text-xs opacity-75">{row.last_seen && 'Последняя связь ' + new Date(row.last_seen).toLocaleString('ru') + ' · '}
          {row.status !== 'revoked' && 'Срок до ' + new Date(row.expires_at).toLocaleString('ru')}</p>
      </div>
      {['active','pending'].includes(row.status) && <button className="text-rose-600 font-semibold" disabled={busy} onClick={()=>change(row)}>Отозвать</button>}
    </div>)}
  </section>
}

export function PairDisplay() {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function pair() {
    setBusy(true)
    try {
      await axios.post(api + '/pair', {code})
      const {data} = await axios.get('/api/v1/kiosk/media-access')
      if (!data.device) throw Error()
      location.replace('/kiosk')
    } catch (e) {
      setError(axios.isAxiosError(e) && typeof e.response?.data?.detail === 'string'
        ? e.response.data.detail : 'Проверьте соединение и разрешите cookie для табло.')
      setBusy(false)
    }
  }
  return <main className="min-h-screen bg-slate-950 text-white grid place-items-center p-4">
    <form onSubmit={e=>{e.preventDefault(); void pair()}} className="max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-8 space-y-5">
      <h1 className="text-2xl font-bold">Подключение табло</h1>
      <p className="text-slate-300">Введите одноразовый код из раздела «Доверенные устройства табло» в панели администратора.</p>
      <input aria-label="Одноразовый код" autoComplete="off" autoFocus maxLength={64} required value={code} onChange={e=>setCode(e.target.value)}
        placeholder="XXXXX-XXXXX-XXXXX-XXXXX" className="bg-slate-950 font-mono w-full rounded-xl p-3 border border-slate-600 uppercase"/>
      {error && <p className="text-red-300" role="alert">{error}</p>}
      <button disabled={busy} className="w-full bg-blue-600 rounded-xl py-3 font-semibold">Подключить табло</button>
      <a className="block text-center text-blue-300" href="/kiosk">Открыть без подключения</a>
    </form>
  </main>
}
