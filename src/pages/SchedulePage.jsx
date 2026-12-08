import { useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  Check,
  Copy,
  Layers,
  Plus,
} from 'lucide-react'
import ShiftBadge from '../components/ui/ShiftBadge'
import {
  calculatePlanTotalMinutes,
  formatDateTR,
  formatDurationTR,
  formatTimeTR,
  generatePartSchedule,
  getDayNameTR,
  SHIFTS,
} from '../utils/calculator'

export default function SchedulePage({
  machines,
  jobs,
  plans,
  selectedMachineId,
  selectedPlanId,
  onSelectMachine,
  onSelectPlan,
  onOpenNewPlan,
  onNotify,
}) {
  const [shiftFilter, setShiftFilter] = useState('all') // 'all' | 1 | 2 | 3
  const [copied, setCopied] = useState(false)

  const jobMap = useMemo(() => {
    const map = new Map()
    jobs.forEach((j) => map.set(j.id, j))
    return map
  }, [jobs])

  // Varsayılan tezgah seçimi (aktif işi olan ilk tezgah veya ilk kayıtlı tezgah)
  useEffect(() => {
    if (machines.length === 0) return
    const exists = machines.some((m) => m.id === selectedMachineId)
    if (!exists) {
      const firstBusy = machines.find((m) =>
        plans.some((p) => p.machineId === m.id && p.durum !== 'tamamlandi')
      )
      onSelectMachine((firstBusy || machines[0]).id)
    }
  }, [machines, selectedMachineId, plans, onSelectMachine])

  const activeMachine = useMemo(
    () => machines.find((m) => m.id === selectedMachineId) || null,
    [machines, selectedMachineId]
  )

  const machineQueue = useMemo(() => {
    if (!selectedMachineId) return []
    return plans
      .filter((p) => p.machineId === selectedMachineId && p.durum !== 'tamamlandi')
      .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
  }, [plans, selectedMachineId])

  // Seçili plan geçerli mi kontrol et
  useEffect(() => {
    if (machineQueue.length === 0) return
    if (selectedPlanId === 'all') return
    const exists = machineQueue.some((p) => p.id === selectedPlanId)
    if (!exists) {
      onSelectPlan(machineQueue.length > 1 ? 'all' : machineQueue[0].id)
    }
  }, [machineQueue, selectedPlanId, onSelectPlan])

  const targetPlans = useMemo(() => {
    if (machineQueue.length === 0) return []
    if (selectedPlanId === 'all') return machineQueue
    const found = machineQueue.find((p) => p.id === selectedPlanId)
    return found ? [found] : [machineQueue[0]]
  }, [machineQueue, selectedPlanId])

  const allScheduleItems = useMemo(() => {
    const list = []
    let globalIndex = 1
    targetPlans.forEach((plan) => {
      const job = jobMap.get(plan.jobId)
      const items = generatePartSchedule(plan, job)
      items.forEach((item) => {
        list.push({
          ...item,
          globalSiraNo: globalIndex++,
          planSiraNo: plan.siraNo,
          planDurum: plan.durum,
        })
      })
    })
    return list
  }, [targetPlans, jobMap])

  const filteredItems = useMemo(() => {
    if (shiftFilter === 'all') return allScheduleItems
    return allScheduleItems.filter((item) => item.vardiyaNo === shiftFilter)
  }, [allScheduleItems, shiftFilter])

  // Gün bazlı gruplama (mobilde uzun listeleri okumayı çok kolaylaştırır)
  const groupedByDay = useMemo(() => {
    const groups = []
    const map = new Map()
    filteredItems.forEach((item) => {
      const key = `${item.tarihStr}|${item.gunAdi}`
      if (!map.has(key)) {
        const group = { key, tarihStr: item.tarihStr, gunAdi: item.gunAdi, items: [] }
        map.set(key, group)
        groups.push(group)
      }
      map.get(key).items.push(item)
    })
    return groups
  }, [filteredItems])

  const summary = useMemo(() => {
    if (targetPlans.length === 0) return null
    const totalMinutes = targetPlans.reduce((sum, p) => sum + calculatePlanTotalMinutes(p), 0)
    const lastPlan = targetPlans[targetPlans.length - 1]
    const firstJob = jobMap.get(targetPlans[0].jobId)
    const title =
      targetPlans.length === 1
        ? `${firstJob?.parcaNo || 'Parça'}${firstJob?.parcaAdi ? ` — ${firstJob.parcaAdi}` : ''}`
        : `Tüm Kuyruk (${targetPlans.length} İş)`

    return {
      title,
      totalParts: allScheduleItems.length,
      totalMinutes,
      endISO: lastPlan.tahminiBitisZamani,
      endShift: lastPlan.bitisVardiyasi,
    }
  }, [targetPlans, allScheduleItems.length, jobMap])

  const handleCopySummary = async () => {
    if (!activeMachine || !summary) return
    const activeShiftObj =
      shiftFilter === 'all' ? null : SHIFTS.find((s) => s.no === shiftFilter)
    const lines = [
      `📌 ${activeMachine.tezgahNo} — ${summary.title}${activeShiftObj ? ` (${activeShiftObj.ad})` : ''}`,
      `Toplam: ${filteredItems.length} parça${shiftFilter === 'all' ? ` (${formatDurationTR(summary.totalMinutes)})` : ''}`,
      `Genel Bitiş: ${formatDateTR(summary.endISO)} ${getDayNameTR(summary.endISO)} ${formatTimeTR(summary.endISO)} (${summary.endShift})`,
      '',
      ...filteredItems.map(
        (item) =>
          `${item.etiket}${targetPlans.length > 1 ? ` [${item.parcaNo}]` : ''}: ${item.tarihStr} ${item.gunAdi} · ${item.saatDk} (${item.vardiyaKisa})`
      ),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      onNotify?.('Takvim listesi panoya kopyalandı.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      onNotify?.('Panoya kopyalanamadı.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      {/* Başlık */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Parça Bazlı Takvim
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Her parçanın gün, vardiya ve saat bazlı bitiş çizelgesi
          </p>
        </div>

        {summary && (
          <button
            type="button"
            onClick={handleCopySummary}
            className="flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 active:bg-slate-100"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">{copied ? 'Kopyalandı' : 'Listeyi Kopyala'}</span>
            <span className="sm:hidden">{copied ? 'Tamam' : 'Kopyala'}</span>
          </button>
        )}
      </div>

      {machines.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Takvimi görüntülemek için önce tezgah ve iş planı ekleyin.
        </div>
      ) : (
        <>
          {/* Tezgah Seçim Şeridi (Mobilde tek parmak yatay kaydırmalı chipler) */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
              {machines.map((m) => {
                const count = plans.filter(
                  (p) => p.machineId === m.id && p.durum !== 'tamamlandi'
                ).length
                const isSelected = m.id === selectedMachineId
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onSelectMachine(m.id)
                      onSelectPlan(count > 1 ? 'all' : '')
                      setShiftFilter('all')
                    }}
                    className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{m.tezgahNo}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : count > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Tezgahta birden fazla iş varsa iş seçici */}
            {machineQueue.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
                <button
                  type="button"
                  onClick={() => onSelectPlan('all')}
                  className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    selectedPlanId === 'all'
                      ? 'border-slate-800 bg-slate-800 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Tüm Kuyruk ({machineQueue.length})</span>
                </button>

                {machineQueue.map((p) => {
                  const j = jobMap.get(p.jobId)
                  const isSel = selectedPlanId === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectPlan(p.id)}
                      className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        isSel
                          ? 'border-slate-800 bg-slate-800 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{p.siraNo === 1 ? 'Aktif:' : `#${p.siraNo}:`}</span>
                      <span>{j?.parcaNo || 'Parça'}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Seçili tezgahta iş yoksa */}
          {!summary ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2.5 text-sm font-medium text-slate-700">
                {activeMachine?.tezgahNo} için aktif veya sıradaki iş planı yok.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewPlan(activeMachine?.id)}
                className="mt-3.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                <span>Bu Tezgaha İş Planla</span>
              </button>
            </div>
          ) : (
            <>
              {/* Özet Şeridi */}
              <div className="rounded-2xl border border-slate-300/80 bg-white p-4 shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-500">
                      {activeMachine?.tezgahNo}
                      {activeMachine?.aciklama ? ` · ${activeMachine.aciklama}` : ''}
                    </div>
                    <div className="mt-0.5 text-base font-bold text-slate-900 truncate">
                      {summary.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                      <span className="rounded-lg bg-slate-100 border border-slate-200/80 px-2 py-0.5 font-semibold text-slate-800">
                        {summary.totalParts} Parça
                      </span>
                      <span>Net Süre: {formatDurationTR(summary.totalMinutes)}</span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-100/90 px-3.5 py-2.5 sm:text-right shrink-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Genel Bitiş
                    </div>
                    <div className="mt-0.5 flex sm:flex-col items-baseline sm:items-end justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatDateTR(summary.endISO)} {getDayNameTR(summary.endISO)} · {formatTimeTR(summary.endISO)}
                      </span>
                      <ShiftBadge shiftName={summary.endShift} compact />
                    </div>
                  </div>
                </div>
              </div>

              {/* Vardiya Filtresi */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setShiftFilter('all')}
                  className={`min-h-[38px] shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    shiftFilter === 'all'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Tümü ({allScheduleItems.length})
                </button>
                {SHIFTS.map((s) => {
                  const cnt = allScheduleItems.filter((i) => i.vardiyaNo === s.no).length
                  return (
                    <button
                      key={s.no}
                      type="button"
                      onClick={() => setShiftFilter(s.no)}
                      className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                        shiftFilter === s.no
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`h-2 w-2 rounded-full ${s.dotClass}`} />
                      <span>{s.kisaAd}</span>
                      <span className="opacity-70 tabular-nums">({cnt})</span>
                    </button>
                  )
                })}
              </div>

              {/* Parça Bitiş Listesi (Gün bazlı gruplanmış) */}
              {groupedByDay.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                  Seçili vardiyada biten parça yok.
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedByDay.map((group) => (
                    <div
                      key={group.key}
                      className="rounded-2xl border border-slate-300/80 bg-white overflow-hidden shadow-[0_2px_6px_rgba(15,23,42,0.06)]"
                    >
                      {/* Gün Başlığı */}
                      <div className="flex items-center justify-between border-b border-slate-200/90 bg-slate-100/90 px-4 py-2.5">
                        <div className="text-xs sm:text-sm font-bold text-slate-800 tabular-nums">
                          {group.gunAdi}, {group.tarihStr}
                        </div>
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          {group.items.length} parça
                        </span>
                      </div>

                      {/* Satırlar */}
                      <div className="divide-y divide-slate-100">
                        {group.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2.5 px-3.5 py-3 sm:px-4"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`text-sm font-semibold ${
                                    item.isTezgahtaki ? 'text-emerald-800' : 'text-slate-900'
                                  }`}
                                >
                                  {item.etiket}
                                </span>
                                {targetPlans.length > 1 && (
                                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                    {item.parcaNo}
                                  </span>
                                )}
                                <span className="text-xs text-slate-400 tabular-nums">
                                  ({item.sureDk} dk)
                                </span>
                              </div>
                              <div className="mt-1 flex items-center gap-2 sm:hidden">
                                <ShiftBadge shiftNo={item.vardiyaNo} compact />
                              </div>
                            </div>

                            <div className="hidden sm:block">
                              <ShiftBadge shiftNo={item.vardiyaNo} />
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-base sm:text-lg font-bold text-slate-900 tabular-nums">
                                {item.saatDk}
                              </div>
                              <div className="text-[11px] text-slate-400 tabular-nums sm:hidden">
                                {item.tarihStr.slice(0, 5)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
