import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wrench,
} from 'lucide-react'
import ShiftBadge from '../components/ui/ShiftBadge'
import {
  calculatePlanTotalMinutes,
  calculatePlanTotalParts,
  formatDateTR,
  formatDurationTR,
  formatTimeTR,
  getDayNameTR,
  getPlanLiveProgress,
} from '../utils/calculator'

export default function PlanPage({
  machines,
  jobs,
  plans,
  onOpenNewPlan,
  onEditPlan,
  onCompletePlan,
  onDeletePlan,
  onReorderPlan,
  onRestoreCompletedPlan,
  onClearCompletedPlans,
  onOpenSchedule,
  onGoToDefinitions,
  onLoadSampleData,
}) {
  const [filter, setFilter] = useState('all') // 'all' | 'active' | 'idle'
  const [showCompleted, setShowCompleted] = useState(false)

  const jobMap = useMemo(() => {
    const map = new Map()
    jobs.forEach((j) => map.set(j.id, j))
    return map
  }, [jobs])

  const machineMap = useMemo(() => {
    const map = new Map()
    machines.forEach((m) => map.set(m.id, m))
    return map
  }, [machines])

  const machineQueues = useMemo(() => {
    return machines.map((machine) => {
      const queue = plans
        .filter((p) => p.machineId === machine.id && p.durum !== 'tamamlandi')
        .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
      const activePlan = queue[0] || null
      const queuedPlans = queue.slice(1)
      return { machine, activePlan, queuedPlans, totalQueueCount: queue.length }
    })
  }, [machines, plans])

  const completedPlans = useMemo(() => {
    return plans
      .filter((p) => p.durum === 'tamamlandi')
      .sort((a, b) => (b.guncellemeTarihi || '').localeCompare(a.guncellemeTarihi || ''))
  }, [plans])

  const stats = useMemo(() => {
    const activeMachines = machineQueues.filter((m) => m.activePlan).length
    const idleMachines = machineQueues.length - activeMachines
    const totalQueued = machineQueues.reduce((acc, m) => acc + m.queuedPlans.length, 0)
    return { activeMachines, idleMachines, totalQueued }
  }, [machineQueues])

  const filteredMachines = useMemo(() => {
    if (filter === 'active') return machineQueues.filter((m) => m.activePlan)
    if (filter === 'idle') return machineQueues.filter((m) => !m.activePlan)
    return machineQueues
  }, [machineQueues, filter])

  return (
    <div className="space-y-4">
      {/* Üst Başlık ve Ana CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Üretim Planı
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Tezgah bazlı aktif işler ve sıradaki üretim kuyruğu
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenNewPlan()}
          className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800 active:bg-slate-950 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Yeni İş Planla</span>
        </button>
      </div>

      {/* Makine yoksa başlangıç yönlendirmesi */}
      {machines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <Wrench className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base sm:text-lg font-semibold text-slate-900">
            Henüz kayıtlı tezgah yok
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Planlamaya başlamak için önce atölyenizdeki CNC makinelerini ve parçaları tanımlayın veya örnek veriyi yükleyip hemen deneyin.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onGoToDefinitions('machines')}
              className="min-h-[46px] w-full sm:w-auto rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
            >
              Makine ve İş Tanımla
            </button>
            <button
              type="button"
              onClick={onLoadSampleData}
              className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Database className="h-4 w-4" />
              <span>Örnek Atölye Verisi Yükle</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Özet Kartları + Filtreler */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-2xl border p-3 text-left transition-all shadow-[0_1px_2px_rgba(15,23,42,0.05)] ${
                filter === 'all'
                  ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                  : 'border-slate-300/80 bg-white hover:border-slate-400'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500">Toplam Tezgah</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {machines.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilter('active')}
              className={`rounded-2xl border p-3 text-left transition-all shadow-[0_1px_2px_rgba(15,23,42,0.05)] ${
                filter === 'active'
                  ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                  : 'border-slate-300/80 bg-white hover:border-slate-400'
              }`}
            >
              <div className="text-[11px] font-medium text-emerald-700">Çalışan</div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="text-xl font-bold text-slate-900 tabular-nums">
                  {stats.activeMachines}
                </span>
                {stats.totalQueued > 0 && (
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                    +{stats.totalQueued} sırada
                  </span>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilter('idle')}
              className={`rounded-2xl border p-3 text-left transition-all shadow-[0_1px_2px_rgba(15,23,42,0.05)] ${
                filter === 'idle'
                  ? 'border-slate-900 bg-white ring-1 ring-slate-900'
                  : 'border-slate-300/80 bg-white hover:border-slate-400'
              }`}
            >
              <div className="text-[11px] font-medium text-slate-500">Boşta</div>
              <div className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">
                {stats.idleMachines}
              </div>
            </button>
          </div>

          {/* Tezgah Kartları */}
          {filteredMachines.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Seçili filtreye uygun tezgah bulunmuyor.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredMachines.map(({ machine, activePlan, queuedPlans }) => {
                const activeJob = activePlan ? jobMap.get(activePlan.jobId) : null
                const progress = activePlan ? getPlanLiveProgress(activePlan) : null

                return (
                  <article
                    key={machine.id}
                    className="flex flex-col rounded-2xl border border-slate-300/80 bg-white shadow-[0_2px_6px_rgba(15,23,42,0.06)] overflow-hidden"
                  >
                    {/* Tezgah Üst Şeridi */}
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200/90 bg-slate-100/75 px-4 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-slate-900 truncate">
                            {machine.tezgahNo}
                          </h2>
                          {activePlan ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              Boşta
                            </span>
                          )}
                        </div>
                        {machine.aciklama && (
                          <p className="text-xs text-slate-500 truncate">{machine.aciklama}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenNewPlan(machine.id)}
                        className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{activePlan ? 'Sıradaki İş' : 'İş Ekle'}</span>
                      </button>
                    </div>

                    {/* Aktif İş (Yaptığı İş) */}
                    <div className="p-4 flex-1 space-y-3.5">
                      {!activePlan ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-100/75 px-4 py-5 text-center">
                          <p className="text-sm text-slate-500">Bu tezgahta planlı iş yok.</p>
                          <button
                            type="button"
                            onClick={() => onOpenNewPlan(machine.id)}
                            className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>İlk İşi Planla</span>
                          </button>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/45 p-3.5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                  Yaptığı İş
                                </span>
                                <span className="text-slate-300">·</span>
                                <span className="text-xs text-slate-500 tabular-nums">
                                  {activePlan.parcaSuresiDk} dk/parça
                                </span>
                              </div>
                              <div className="mt-0.5 text-base font-bold text-slate-900 truncate">
                                {activeJob?.parcaNo || 'Silinmiş Parça'}
                                {activeJob?.parcaAdi && (
                                  <span className="ml-1.5 font-normal text-sm text-slate-600">
                                    {activeJob.parcaAdi}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-xs font-semibold text-slate-900 tabular-nums">
                                {calculatePlanTotalParts(activePlan)} parça
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                {formatDurationTR(calculatePlanTotalMinutes(activePlan))}
                              </div>
                            </div>
                          </div>

                          {/* Detay Bilgisi: Kalan & Yerdeki */}
                          <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-600 tabular-nums">
                            {activePlan.uzerindekiKalanSureDk > 0 && (
                              <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                                Tezgahta: <strong>{activePlan.uzerindekiKalanSureDk} dk</strong>
                              </span>
                            )}
                            <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                              Yerdeki: <strong>{activePlan.yerdekiParcaSayisi} adet</strong>
                            </span>
                            <span className="rounded-lg bg-white border border-slate-200 px-2 py-0.5">
                              Başlangıç: <strong>{formatDateTR(activePlan.baslangicZamani).slice(0, 5)} {formatTimeTR(activePlan.baslangicZamani)}</strong>
                            </span>
                          </div>

                          {/* Vurgulu Tahmini Bitiş Kutusu */}
                          <div className="rounded-xl bg-white border border-emerald-200/80 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Tahmini Bitiş
                              </span>
                              <ShiftBadge shiftName={activePlan.bitisVardiyasi} compact />
                            </div>
                            <div className="mt-1 flex items-baseline justify-between gap-2">
                              <div className="text-sm font-semibold text-slate-900 tabular-nums">
                                {getDayNameTR(activePlan.tahminiBitisZamani)}, {formatDateTR(activePlan.tahminiBitisZamani)}
                              </div>
                              <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                                {formatTimeTR(activePlan.tahminiBitisZamani)}
                              </div>
                            </div>
                            {progress !== null && progress > 0 && (
                              <div className="mt-2">
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      progress >= 100 ? 'bg-emerald-500' : 'bg-slate-800'
                                    }`}
                                    style={{ width: `${progress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Aktif İş Hızlı Aksiyonları */}
                          <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                            <button
                              type="button"
                              onClick={() => onOpenSchedule(machine.id, activePlan.id)}
                              className="flex min-h-[44px] flex-col sm:flex-row items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-slate-800 hover:bg-slate-100 active:bg-slate-200"
                            >
                              <CalendarClock className="h-3.5 w-3.5" />
                              <span>Takvim</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditPlan(activePlan)}
                              className="flex min-h-[44px] flex-col sm:flex-row items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[11px] sm:text-xs font-medium text-slate-700 hover:bg-slate-100 active:bg-slate-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onCompletePlan(activePlan)}
                              className="flex min-h-[44px] flex-col sm:flex-row items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] sm:text-xs font-semibold text-emerald-800 hover:bg-emerald-100 active:bg-emerald-200"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Bitti</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePlan(activePlan)}
                              className="flex min-h-[44px] flex-col sm:flex-row items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-[11px] sm:text-xs font-medium text-rose-600 hover:bg-rose-50 hover:border-rose-200 active:bg-rose-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Sıradaki İşler (Yapacağı İşler Kuyruğu) */}
                      {queuedPlans.length > 0 && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              Yapacağı İşler ({queuedPlans.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenSchedule(machine.id, 'all')}
                              className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2"
                            >
                              Tüm Kuyruk Takvimi
                            </button>
                          </div>

                          <div className="space-y-2">
                            {queuedPlans.map((qPlan, qIdx) => {
                              const qJob = jobMap.get(qPlan.jobId)
                              return (
                                <div
                                  key={qPlan.id}
                                  className="rounded-xl border border-slate-200/95 bg-slate-100/75 p-3 space-y-2"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-2 min-w-0">
                                      <span className="mt-0.5 flex h-5 min-w-[22px] shrink-0 items-center justify-center rounded-md bg-slate-200 px-1 text-[11px] font-bold text-slate-800 tabular-nums">
                                        #{qPlan.siraNo}
                                      </span>
                                      <div className="min-w-0">
                                        <div className="text-sm font-bold text-slate-900 truncate">
                                          {qJob?.parcaNo || 'Silinmiş Parça'}
                                          {qJob?.parcaAdi && (
                                            <span className="ml-1 font-normal text-xs text-slate-500">
                                              {qJob.parcaAdi}
                                            </span>
                                          )}
                                        </div>
                                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 tabular-nums">
                                          <span>{qPlan.yerdekiParcaSayisi} adet × {qPlan.parcaSuresiDk} dk</span>
                                          <span>·</span>
                                          <span>{formatDurationTR(calculatePlanTotalMinutes(qPlan))}</span>
                                          {qPlan.baslangicTipi === 'onceki_is_bitisi' && (
                                            <span className="inline-flex items-center gap-0.5 text-slate-600 font-medium">
                                              <Link2 className="h-3 w-3" />
                                              Bağlı
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Kuyrukta yukarı/aşağı taşı */}
                                    {queuedPlans.length > 1 && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          disabled={qIdx === 0}
                                          onClick={() => onReorderPlan(machine.id, qPlan.id, -1)}
                                          aria-label="Yukarı taşı"
                                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                        >
                                          <ArrowUp className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          disabled={qIdx === queuedPlans.length - 1}
                                          onClick={() => onReorderPlan(machine.id, qPlan.id, 1)}
                                          aria-label="Aşağı taşı"
                                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                                        >
                                          <ArrowDown className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* Başlangıç -> Bitiş Satırı */}
                                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 text-xs tabular-nums">
                                    <div className="flex items-center gap-1.5 text-slate-600">
                                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                                      <span>
                                        {formatDateTR(qPlan.baslangicZamani).slice(0, 5)} {formatTimeTR(qPlan.baslangicZamani)}
                                      </span>
                                      <span className="text-slate-400">→</span>
                                      <strong className="text-slate-900">
                                        {getDayNameTR(qPlan.tahminiBitisZamani).slice(0, 3)} {formatDateTR(qPlan.tahminiBitisZamani).slice(0, 5)} {formatTimeTR(qPlan.tahminiBitisZamani)}
                                      </strong>
                                    </div>
                                    <ShiftBadge shiftName={qPlan.bitisVardiyasi} compact />
                                  </div>

                                  {/* Sıradaki İş Aksiyonları */}
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onOpenSchedule(machine.id, qPlan.id)}
                                      className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                    >
                                      <CalendarClock className="h-3.5 w-3.5" />
                                      <span>Takvim</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onEditPlan(qPlan)}
                                      className="flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                      <span>Düzenle</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePlan(qPlan)}
                                      aria-label="Sıradaki işi sil"
                                      className="flex min-h-[40px] w-[42px] items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}

          {/* Tamamlanan İşler Geçmişi (Açılır/Kapanır) */}
          {completedPlans.length > 0 && (
            <section className="rounded-2xl border border-slate-300/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCompleted((v) => !v)}
                className="flex min-h-[50px] w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="text-sm font-semibold text-slate-900">
                    Tamamlanan İşler ({completedPlans.length})
                  </span>
                </div>
                {showCompleted ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>

              {showCompleted && (
                <div className="border-t border-slate-100 p-3.5 space-y-2.5">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onClearCompletedPlans}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700 underline underline-offset-2"
                    >
                      Tamamlananları Temizle
                    </button>
                  </div>
                  {completedPlans.map((cPlan) => {
                    const m = machineMap.get(cPlan.machineId)
                    const j = jobMap.get(cPlan.jobId)
                    return (
                      <div
                        key={cPlan.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate">
                            {m?.tezgahNo || 'Makine'} · {j?.parcaNo || 'Parça'}
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {calculatePlanTotalParts(cPlan)} parça · Bitiş: {formatDateTR(cPlan.tahminiBitisZamani)} {formatTimeTR(cPlan.tahminiBitisZamani)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRestoreCompletedPlan(cPlan)}
                          title="Kuyruğa geri al"
                          className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Geri Al</span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  )
}
