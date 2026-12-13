import React from 'react'
import { Loader2, Save, Volume2 } from 'lucide-react'
import type { UnifiedKioskConfig } from '../../types/schedule'

interface AdminScreenTabProps {
  canManage: boolean
  config: UnifiedKioskConfig
  setConfig: React.Dispatch<React.SetStateAction<UnifiedKioskConfig>>
  scheduleVariants: Array<{ sh_var_id: number; sh_var_name: string }>
  savingConfig: boolean
  handleSaveConfig: (patch?: Partial<UnifiedKioskConfig>) => Promise<void> | void
}

export const AdminScreenTab: React.FC<AdminScreenTabProps> = ({
  canManage,
  config,
  setConfig,
  scheduleVariants,
  savingConfig,
  handleSaveConfig,
}) => {
  return (
    <fieldset disabled={!canManage} className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Автопрокрутка расписания (Карусель)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Циклический показ расписания кафедры на экране табло</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={config.carousel_active}
              onChange={(e) => setConfig({ ...config, carousel_active: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Интервал смены страницы: {config.carousel_interval} сек
            </label>
            <input
              type="range"
              min="3"
              max="30"
              step="1"
              value={config.carousel_interval}
              onChange={(e) => setConfig({ ...config, carousel_interval: Number(e.target.value) })}
              className="w-full accent-sky-700"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>3 сек (быстро)</span>
              <span>15 сек</span>
              <span>30 сек (медленно)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-3">
        <div>
          <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Вариант расписания для табло</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Управление тем, какое расписание отображается на главном информационном табло
          </p>
        </div>
        <div className="max-w-md">
          <select
            value={config.active_schedule_variant_id ?? ''}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : null
              setConfig({ ...config, active_schedule_variant_id: val })
              handleSaveConfig({ active_schedule_variant_id: val })
            }}
            className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-2.5 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-sky-500 font-medium"
          >
            <option value="">Автоматически (по текущей дате недели / последнее расписание)</option>
            {scheduleVariants.map((v) => (
              <option key={v.sh_var_id} value={v.sh_var_id}>
                #{v.sh_var_id} {v.sh_var_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Режим отображения дней недели</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">Формат колонок в матрице расписания на инфостойке</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => setConfig({ ...config, start_day_mode: 'monday' })}
            className={`p-3 rounded-lg border text-left transition ${
              config.start_day_mode === 'monday'
                ? 'border-sky-600 bg-sky-50/50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <div className="font-bold text-xs">Полная неделя (Пн - Вс)</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Фиксированный порядок с понедельника по воскресенье</div>
          </button>

          <button
            type="button"
            onClick={() => setConfig({ ...config, start_day_mode: 'today' })}
            className={`p-3 rounded-lg border text-left transition ${
              config.start_day_mode === 'today'
                ? 'border-sky-600 bg-sky-50/50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-300'
                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            <div className="font-bold text-xs">6 дней начиная с сегодняшнего</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Первой колонкой всегда идет текущий день недели</div>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Масштабирование текста</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Размер шрифта для инфостойки (/display)
            </label>
            <select
              value={config.font_scale_display}
              onChange={(e) => setConfig({ ...config, font_scale_display: e.target.value as any })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              <option value="compact">Мелкий (компактный)</option>
              <option value="normal">Стандартный (рекомендуется)</option>
              <option value="large">Крупный (для больших экранов)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Размер шрифта расписания кафедры
            </label>
            <select
              value={config.font_scale_schedule}
              onChange={(e) => setConfig({ ...config, font_scale_schedule: e.target.value as any })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            >
              <option value="compact">Мелкий</option>
              <option value="normal">Стандартный</option>
              <option value="large">Крупный</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Бегущая строка (Объявления)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Текстовая строка в нижней части экрана над футером</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={config.ticker_active}
              onChange={(e) => setConfig({ ...config, ticker_active: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
            Текст объявления для табло
          </label>
          <input
            type="text"
            value={config.ticker_text}
            onChange={(e) => setConfig({ ...config, ticker_text: e.target.value })}
            placeholder="Например: Внимание! Собрание кафедры состоится в пятницу в 15:00 в ауд. 302."
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
          />
        </div>

        {config.ticker_active && config.ticker_text.trim() && (
          <div className="pt-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
              Предпросмотр на экране:
            </div>
            <div className="h-9 px-4 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg flex items-center overflow-hidden">
              <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-bold text-xs uppercase shrink-0 pr-3">
                <Volume2 className="w-4 h-4 text-amber-600 dark:text-amber-300 animate-pulse" />
                <span>Объявление:</span>
              </div>
              <div className="relative overflow-hidden w-full whitespace-nowrap text-xs text-amber-900 dark:text-amber-300 font-medium">
                <div className="inline-block animate-marquee">{config.ticker_text}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Ночной режим / Энергосбережение</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Автоматическое отключение подсветки табло в нерабочие часы</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={config.night_mode_enabled}
              onChange={(e) => setConfig({ ...config, night_mode_enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Время выключения (по умолчанию 21:00)
            </label>
            <input
              type="time"
              value={config.night_mode_start}
              onChange={(e) => setConfig({ ...config, night_mode_start: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
              Время включения (по умолчанию 07:30)
            </label>
            <input
              type="time"
              value={config.night_mode_end}
              onChange={(e) => setConfig({ ...config, night_mode_end: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={() => handleSaveConfig()}
          disabled={savingConfig}
          className="flex items-center gap-2 px-6 py-2.5 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
        >
          {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Сохранить параметры экрана</span>
        </button>
      </div>
    </fieldset>
  )
}

export default AdminScreenTab
