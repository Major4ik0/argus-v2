import { useKioskEvent } from '../../context/WebSocketContext'
import React from 'react'
import {
  AlertCircle,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import type {
  TeacherBiometricStatus,
  TeacherPhoto,
  UnifiedKioskConfig,
} from '../../types/schedule'
import { getPhotoUrl } from './types'

interface AdminCameraTabProps {
  canManage: boolean
  config: UnifiedKioskConfig
  setConfig: React.Dispatch<React.SetStateAction<UnifiedKioskConfig>>
  savingConfig: boolean
  handleSaveConfig: (patch?: Partial<UnifiedKioskConfig>) => Promise<void> | void
  streamKey: number
  setStreamKey: React.Dispatch<React.SetStateAction<number>>
  hasStreamError: boolean
  setHasStreamError: React.Dispatch<React.SetStateAction<boolean>>
  teachers: TeacherBiometricStatus[]
  filteredTeachers: TeacherBiometricStatus[]
  loadingTeachers: boolean
  loadTeachersList: () => Promise<void> | void
  teacherSearch: string
  setTeacherSearch: (val: string) => void
  teacherActionMsg: { text: string; type: 'success' | 'error' } | null
  expandedTeacherId: number | null
  toggleTeacherAccordion: (teacherId: number) => Promise<void> | void
  teacherPhotosMap: Record<number, TeacherPhoto[]>
  loadingPhotosId: number | null
  actionPhotoId: number | null
  galleryFileInputRef: React.RefObject<HTMLInputElement | null>
  galleryUploadTeacherId: number | null
  setGalleryUploadTeacherId: React.Dispatch<React.SetStateAction<number | null>>
  handleUploadGalleryPhoto: (teacherId: number, file: File, forceConfirm?: boolean) => Promise<void> | void
  handleCaptureGallerySnapshot: (teacherId: number, forceConfirm?: boolean) => Promise<void> | void
  handleSetPrimaryPhoto: (teacherId: number, photoId: number) => Promise<void> | void
  handleDeletePhoto: (teacherId: number, photoId: number) => Promise<void> | void
  lightboxPhoto: { url: string; title: string } | null
  setLightboxPhoto: React.Dispatch<React.SetStateAction<{ url: string; title: string } | null>>
  snapshotModalTeacher: TeacherBiometricStatus | null
  setSnapshotModalTeacher: React.Dispatch<React.SetStateAction<TeacherBiometricStatus | null>>
  snapshotPreview: string | null
  setSnapshotPreview: React.Dispatch<React.SetStateAction<string | null>>
  takingSnapshot: boolean
  handleCaptureSnapshotModal: () => Promise<void> | void
  handleSaveSnapshotForTeacher: () => Promise<void> | void
}

export const AdminCameraTab: React.FC<AdminCameraTabProps> = ({
  canManage,
  config,
  setConfig,
  savingConfig,
  handleSaveConfig,
  streamKey,
  setStreamKey,
  hasStreamError,
  setHasStreamError,
  teachers,
  filteredTeachers,
  loadingTeachers,
  loadTeachersList,
  teacherSearch,
  setTeacherSearch,
  teacherActionMsg,
  expandedTeacherId,
  toggleTeacherAccordion,
  teacherPhotosMap,
  loadingPhotosId,
  actionPhotoId,
  galleryFileInputRef,
  galleryUploadTeacherId,
  setGalleryUploadTeacherId,
  handleUploadGalleryPhoto,
  handleCaptureGallerySnapshot,
  handleSetPrimaryPhoto,
  handleDeletePhoto,
  lightboxPhoto,
  setLightboxPhoto,
  snapshotModalTeacher,
  setSnapshotModalTeacher,
  snapshotPreview,
  setSnapshotPreview,
  takingSnapshot,
  handleCaptureSnapshotModal,
  handleSaveSnapshotForTeacher,
}) => {
  const faceMessage = useKioskEvent('FACE_RECOGNITION')
  const faceRecStatus = {
    recognized: Boolean(faceMessage?.recognized),
    name: faceMessage?.name ?? null,
    similarity: Number(faceMessage?.similarity) || 0,
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Живой видеопоток с камеры</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">MJPEG трансляция с наложением рамок детектора SCRFD</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                30 FPS
              </span>
              <button
                onClick={() => {
                  setHasStreamError(false)
                  setStreamKey(Date.now())
                }}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
                title="Переподключить поток"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
            {hasStreamError ? (
              <div className="flex flex-col items-center gap-2 text-slate-400 p-6 text-center">
                <AlertCircle className="w-10 h-10 text-rose-500 dark:text-rose-300" />
                <span className="text-xs font-semibold text-slate-200">Видеопоток недоступен</span>
                <span className="text-[11px] text-slate-400">
                  Проверьте подключение USB-камеры или RTSP URL
                </span>
                <button
                  onClick={() => {
                    setHasStreamError(false)
                    setStreamKey(Date.now())
                  }}
                  className="mt-2 px-3 py-1 bg-sky-700 hover:bg-sky-700 text-white rounded-lg text-xs font-bold transition"
                >
                  Повторить попытку
                </button>
              </div>
            ) : (
              <img
                key={streamKey}
                src={`/api/v1/kiosk/admin/video-feed?key=${streamKey}`}
                alt="Камера терминала"
                onError={() => setHasStreamError(true)}
                className={`w-full h-full object-cover ${config.camera_mirror ? 'scale-x-[-1]' : ''}`}
              />
            )}
          </div>

          <div
            className={`mt-2 p-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold transition-all ${
              faceRecStatus.recognized
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : faceRecStatus.name === 'Я не знаю такого'
                ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              <div
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                  faceRecStatus.recognized
                    ? 'bg-emerald-500 animate-pulse'
                    : faceRecStatus.name === 'Я не знаю такого'
                    ? 'bg-amber-500'
                    : 'bg-slate-400'
                }`}
              />
              <span className="truncate">
                {faceRecStatus.recognized
                  ? `Лицо: ${faceRecStatus.name}`
                  : faceRecStatus.name === 'Я не знаю такого'
                  ? 'Я не знаю такого'
                  : 'Ожидание лица...'}
              </span>
            </div>
            {faceRecStatus.recognized && faceRecStatus.similarity > 0 && (
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                {(faceRecStatus.similarity * 100).toFixed(0)}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                Источник камеры (Индекс 0, 1 или RTSP-ссылка)
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={config.camera_source}
                onChange={(e) => setConfig({ ...config, camera_source: e.target.value })}
                placeholder="0 или rtsp://admin:pass@192.168.1.10:554/ch1"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => handleSaveConfig({ camera_source: config.camera_source })}
              disabled={!canManage || savingConfig}
              className="mt-5 px-4 py-2 bg-sky-700 hover:bg-sky-700 text-white font-bold text-xs rounded-lg transition disabled:opacity-50"
            >
              Применить
            </button>
          </div>
        </div>

        <fieldset disabled={!canManage} className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Параметры нейросети и калибровка</h3>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">Порог схожести ArcFace</label>
                <span className="font-mono font-bold text-xs text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950 border border-sky-200 dark:border-sky-800">
                  {config.camera_similarity_threshold.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.70"
                step="0.02"
                value={config.camera_similarity_threshold}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    camera_similarity_threshold: Number(e.target.value),
                  })
                }
                className="w-full accent-sky-700"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>0.30 (чувствительно)</span>
                <span className="text-emerald-600 dark:text-emerald-300 font-bold">0.45 (рекомендовано)</span>
                <span>0.70 (строго)</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="font-semibold text-xs text-slate-900 dark:text-slate-100">Зеркалирование видео (Flip)</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Отразить по горизонтали (как в зеркале)</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.camera_mirror}
                  onChange={(e) => setConfig({ ...config, camera_mirror: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200">Загруженные модели:</div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Детектор лиц:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">SCRFD 10G ONNX</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Экстрактор вектора:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">ArcFace w600k_r50 (512-D)</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSaveConfig()}
            disabled={!canManage || savingConfig}
            className="w-full flex items-center justify-center gap-2 py-2.5 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-xl transition disabled:opacity-50"
          >
            {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Сохранить настройки камеры</span>
          </button>
        </fieldset>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">Картотека биометрических профилей преподавателей</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Всего в базе: {teachers.length} чел. (с биометрией: {teachers.filter((t) => t.has_photo).length})
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Поиск по ФИО..."
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                className="w-full min-w-0 sm:w-56 pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <button
              onClick={loadTeachersList}
              disabled={loadingTeachers}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition"
              title="Обновить список"
            >
              <RefreshCw className={`w-4 h-4 ${loadingTeachers ? 'animate-spin text-sky-700 dark:text-sky-300' : ''}`} />
            </button>
          </div>
        </div>

        {teacherActionMsg && (
          <div
            className={`px-4 py-2 rounded-lg text-xs font-medium border ${
              teacherActionMsg.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
            }`}
          >
            {teacherActionMsg.text}
          </div>
        )}

        <input
          type="file"
          ref={galleryFileInputRef}
          accept="image/jpeg,image/png,image/jpg"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f && galleryUploadTeacherId !== null) {
              handleUploadGalleryPhoto(galleryUploadTeacherId, f)
            }
            e.target.value = ''
          }}
        />

        <div className="admin-records border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-2.5 px-4">Фото</th>
                <th className="py-2.5 px-4">Преподаватель</th>
                <th className="py-2.5 px-4">Кафедра / Звание</th>
                <th className="py-2.5 px-4">Статус профиля</th>
                <th className="py-2.5 px-4">Визиты (сегодня / неделя)</th>
                <th className="py-2.5 px-4 text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTeachers.map((t) => (
                <React.Fragment key={t.teacher_id}>
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/80 transition">
                    <td data-label="Фото" className="py-2 px-4">
                      <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 overflow-hidden shrink-0 flex items-center justify-center font-bold text-slate-500 dark:text-slate-400">
                        {t.photo_url || t.has_photo ? (
                          <img
                            src={
                              t.photo_url
                                ? getPhotoUrl(t.photo_url)
                                : `/api/v1/kiosk/photos/${t.teacher_id}?v=${Date.now()}`
                            }
                            alt={t.full_name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                              const sibling = e.currentTarget.nextElementSibling as HTMLElement | null
                              if (sibling) sibling.style.display = 'inline'
                            }}
                          />
                        ) : null}
                        <span className={t.photo_url || t.has_photo ? 'hidden' : ''}>
                          {t.lastname.slice(0, 1)}
                        </span>
                      </div>
                    </td>

                    <td data-label="Преподаватель" className="py-2 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{t.full_name}</div>
                      <div className="text-[11px] text-slate-400">ID #{t.teacher_id}</div>
                    </td>

                    <td data-label="Кафедра / Звание" className="py-2 px-4 text-slate-600 dark:text-slate-300">
                      <div>{t.cathedra_name || 'Кафедра АСУ'}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.military_rank || t.degree_short || 'Преподаватель'}
                      </div>
                    </td>

                    <td data-label="Статус профиля" className="py-2 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {t.has_photo ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-300" />
                            Обучен
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            Нет профиля
                          </span>
                        )}
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                          {t.photos_count ?? (t.has_photo ? 1 : 0)} фото
                        </span>
                      </div>
                    </td>

                    <td data-label="Визиты" className="py-2 px-4 text-slate-700 dark:text-slate-200 font-medium">
                      <span className="font-bold text-sky-700 dark:text-sky-300">{t.visits_today}</span> /{' '}
                      <span>{t.visits_week}</span>
                    </td>

                    <td data-label="Действия" className="py-2 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleTeacherAccordion(t.teacher_id)}
                        className={`px-3 py-1.5 border rounded-lg font-bold text-xs transition flex items-center gap-1.5 shadow-sm active:scale-95 ml-auto ${
                          expandedTeacherId === t.teacher_id
                            ? 'bg-sky-700 text-white border-sky-600'
                            : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                        title="Управление фотографиями и ракурсами"
                      >
                        <span>Фотографии</span>
                        {expandedTeacherId === t.teacher_id ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </td>
                  </tr>

                  {expandedTeacherId === t.teacher_id && (
                    <tr className="bg-slate-50/70 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700">
                      <td colSpan={6} className="p-4">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div>
                              <div className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-2">
                                <span>Галерея ракурсов биометрии:</span>
                                <span className="text-sky-700 dark:text-sky-300">{t.full_name}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Нейросеть ArcFace сравнивает лицо со всеми эталонными ракурсами в базе.
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setGalleryUploadTeacherId(t.teacher_id)
                                  galleryFileInputRef.current?.click()
                                }}
                                disabled={!canManage || loadingPhotosId === t.teacher_id}
                                className="px-3 py-1.5 bg-sky-700 hover:bg-sky-700 active:scale-95 text-white font-bold text-xs rounded-lg transition flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Загрузить фото</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCaptureGallerySnapshot(t.teacher_id)}
                                disabled={!canManage || loadingPhotosId === t.teacher_id}
                                className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-lg transition flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 disabled:opacity-50"
                              >
                                <Camera className="w-3.5 h-3.5 text-sky-700 dark:text-sky-300" />
                                <span>Снимок с камеры</span>
                              </button>
                            </div>
                          </div>

                          {loadingPhotosId === t.teacher_id ? (
                            <div className="flex items-center justify-center py-8 text-slate-400 text-xs">
                              <Loader2 className="w-5 h-5 animate-spin mr-2 text-sky-700 dark:text-sky-300" />
                              <span>Загрузка фотографий...</span>
                            </div>
                          ) : (teacherPhotosMap[t.teacher_id] || []).length === 0 ? (
                            <div className="text-center py-8 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-800/50">
                              <Camera className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Нет загруженных фотографий</p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Загрузите снимок с диска или сделайте моментальное фото с камеры
                              </p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                              {(teacherPhotosMap[t.teacher_id] || []).map((photo) => (
                                <div
                                  key={photo.id}
                                  className={`relative group bg-white dark:bg-slate-900 rounded-xl overflow-hidden border transition shadow-sm flex flex-col ${
                                    photo.is_primary ? 'border-sky-500 ring-2 ring-sky-500/20' : 'border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  <div className="relative w-full h-56 bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center border-b border-slate-200 dark:border-slate-700">
                                    <img
                                      src={getPhotoUrl(photo.url)}
                                      alt="Фото"
                                      className="w-full h-full object-cover transition duration-200 group-hover:scale-105"
                                      onError={(e) => {
                                        const target = e.currentTarget
                                        target.style.display = 'none'
                                        const parent = target.parentElement
                                        if (parent) {
                                          const fallback = parent.querySelector('.photo-fallback-error')
                                          if (fallback) {
                                            ;(fallback as HTMLElement).style.display = 'flex'
                                          }
                                        }
                                      }}
                                    />
                                    <div className="photo-fallback-error hidden flex-col items-center justify-center p-3 text-center text-slate-400">
                                      <Camera className="w-6 h-6 mb-1 text-slate-300" />
                                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Ошибка загрузки</span>
                                      <span className="text-[9px] text-slate-400">Файл не найден (404)</span>
                                    </div>
                                  </div>

                                  {photo.is_primary && (
                                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-700 text-white shadow-sm flex items-center gap-1 z-10">
                                      <Check className="w-3 h-3" />
                                      <span>Основное</span>
                                    </span>
                                  )}

                                  <div className="p-1.5 bg-white dark:bg-slate-900 flex items-center justify-between gap-1 mt-auto">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLightboxPhoto({
                                          url: getPhotoUrl(photo.url),
                                          title: `${t.full_name} (Фото #${photo.id})`,
                                        })
                                      }
                                      className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950 rounded-lg transition"
                                      title="Просмотреть в полный размер"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>

                                    <div className="flex items-center gap-1">
                                      {!photo.is_primary && (
                                        <button
                                          type="button"
                                          onClick={() => handleSetPrimaryPhoto(t.teacher_id, photo.id)}
                                          disabled={!canManage || actionPhotoId === photo.id}
                                          className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950 rounded-lg transition"
                                          title="Сделать основным фото"
                                        >
                                          <Star className="w-3.5 h-3.5" />
                                        </button>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => handleDeletePhoto(t.teacher_id, photo.id)}
                                        disabled={!canManage || actionPhotoId === photo.id}
                                        className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950 rounded-lg transition"
                                        title="Удалить снимок"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              ))}

                              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-sky-400 rounded-xl p-3 flex flex-col items-center justify-center gap-2 bg-slate-50/50 dark:bg-slate-800/50 hover:bg-sky-50/20 dark:hover:bg-sky-950/20 transition group h-full min-h-[224px]">
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 group-hover:text-blue-600">
                                  Новый снимок
                                </span>
                                <div className="flex flex-col gap-1.5 w-full">
                                  <button
                                    type="button"
                                    disabled={!canManage}
                                    onClick={() => {
                                      setGalleryUploadTeacherId(t.teacher_id)
                                      galleryFileInputRef.current?.click()
                                    }}
                                    className="w-full py-1.5 px-2 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-semibold text-[11px] transition shadow-sm flex items-center justify-center gap-1"
                                  >
                                    <Upload className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                                    <span>С диска</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!canManage}
                                    onClick={() => handleCaptureGallerySnapshot(t.teacher_id)}
                                    className="w-full py-1.5 px-2 bg-sky-50 dark:bg-sky-950 hover:bg-sky-100 dark:hover:bg-sky-950 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 rounded-lg font-semibold text-[11px] transition flex items-center justify-center gap-1"
                                  >
                                    <Camera className="w-3 h-3 text-sky-700 dark:text-sky-300" />
                                    <span>Камера</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {snapshotModalTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                  Снимок с камеры: {snapshotModalTeacher.full_name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Захват чистой фотографии для вычисления вектора ArcFace</p>
              </div>
              <button
                onClick={() => {
                  setSnapshotModalTeacher(null)
                  setSnapshotPreview(null)
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative aspect-video bg-slate-900 rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
              {takingSnapshot ? (
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin text-sky-500 dark:text-sky-300" />
                  <span className="text-xs">Захват кадра с камеры...</span>
                </div>
              ) : snapshotPreview ? (
                <img src={snapshotPreview} alt="Захваченный кадр" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-slate-400">Нет кадра</span>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleCaptureSnapshotModal}
                disabled={takingSnapshot}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl font-bold text-xs transition"
              >
                Переснять кадр
              </button>

              <button
                type="button"
                onClick={handleSaveSnapshotForTeacher}
                disabled={takingSnapshot || !snapshotPreview}
                className="px-5 py-2 bg-sky-700 hover:bg-sky-700 text-white rounded-xl font-bold text-xs transition disabled:opacity-50"
              >
                Привязать к преподавателю
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
              <span className="font-bold text-xs">{lightboxPhoto.title}</span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-auto max-h-[85vh]">
              <img
                src={getPhotoUrl(lightboxPhoto.url)}
                alt={lightboxPhoto.title}
                className="max-w-full max-h-[80vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminCameraTab
