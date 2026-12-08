import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarClock,
  Clock,
  Link2,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react'
import ModalSheet from './ui/ModalSheet'
import ShiftBadge from './ui/ShiftBadge'
import {
  calculatePlanCompletion,
  formatDateTimeSummaryTR,
  formatDurationTR,
  toDateTimeLocalValue,
  toLocalISOString,
} from '../utils/calculator'

function getActiveQueueForMachine(plans, mId) {
  if (!mId) return []
  return plans
    .filter((p) => p.machineId === mId && p.durum !== 'tamamlandi')
    .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
}

function PlanModalContent({
  onClose,
  machines,
  jobs,
  plans,
  editingPlan,
  defaultMachineId,
  onSavePlan,
  onQuickAddMachine,
  onQuickAddJob,
}) {
  const isEditing = Boolean(editingPlan)

  const [initialState] = useState(() => {
    const now = new Date()
    const nowISO = toLocalISOString(now)
    const nowLocalInput = toDateTimeLocalValue(now)

    if (editingPlan) {
      const queue = getActiveQueueForMachine(plans, editingPlan.machineId)
      const idx = queue.findIndex((p) => p.id === editingPlan.id)
      const hasPrev = idx > 0
      return {
        machineId: editingPlan.machineId,
        jobId: editingPlan.jobId,
        parcaSuresiDk: String(editingPlan.parcaSuresiDk ?? ''),
        uzerindekiKalanSureDk: String(editingPlan.uzerindekiKalanSureDk ?? 0),
        yerdekiParcaSayisi: String(editingPlan.yerdekiParcaSayisi ?? 0),
        baslangicTipi:
          editingPlan.baslangicTipi === 'onceki_is_bitisi' && hasPrev
            ? 'onceki_is_bitisi'
            : 'ozel',
        ozelBaslangic: toDateTimeLocalValue(editingPlan.baslangicZamani),
        nowISO,
      }
    }

    const initialMachineId = defaultMachineId || machines[0]?.id || ''
    const initialJob = jobs[0] || null
    const queue = getActiveQueueForMachine(plans, initialMachineId)

    return {
      machineId: initialMachineId,
      jobId: initialJob?.id || '',
      parcaSuresiDk: initialJob ? String(initialJob.varsayilanSureDk) : '',
      uzerindekiKalanSureDk: '0',
      yerdekiParcaSayisi: '1',
      baslangicTipi: queue.length > 0 ? 'onceki_is_bitisi' : 'guncel',
      ozelBaslangic: nowLocalInput,
      nowISO,
    }
  })

  const [machineId, setMachineId] = useState(initialState.machineId)
  const [jobId, setJobId] = useState(initialState.jobId)
  const [parcaSuresiDk, setParcaSuresiDk] = useState(initialState.parcaSuresiDk)
  const [uzerindekiKalanSureDk, setUzerindekiKalanSureDk] = useState(
    initialState.uzerindekiKalanSureDk
  )
  const [yerdekiParcaSayisi, setYerdekiParcaSayisi] = useState(
    initialState.yerdekiParcaSayisi
  )
  const [baslangicTipi, setBaslangicTipi] = useState(initialState.baslangicTipi)
  const [ozelBaslangic, setOzelBaslangic] = useState(initialState.ozelBaslangic)
  const [liveNowISO, setLiveNowISO] = useState(initialState.nowISO)
  const [error, setError] = useState('')

  // Hızlı makine / iş ekleme mini formları
  const [showQuickMachine, setShowQuickMachine] = useState(false)
  const [quickTezgahNo, setQuickTezgahNo] = useState('')
  const [quickTezgahAciklama, setQuickTezgahAciklama] = useState('')

  const [showQuickJob, setShowQuickJob] = useState(false)
  const [quickParcaNo, setQuickParcaNo] = useState('')
  const [quickParcaAdi, setQuickParcaAdi] = useState('')
  const [quickVarsayilanSure, setQuickVarsayilanSure] = useState('30')

  // Güncel saat önizlemesini her 15 saniyede bir tazele
  useEffect(() => {
    if (baslangicTipi !== 'guncel') return undefined
    const timer = setInterval(() => {
      setLiveNowISO(toLocalISOString(new Date()))
    }, 15000)
    return () => clearInterval(timer)
  }, [baslangicTipi])

  const getMachineQueue = useCallback(
    (mId) => getActiveQueueForMachine(plans, mId),
    [plans]
  )

  const prevPlanForSelection = useMemo(() => {
    if (!machineId) return null
    const queue = getMachineQueue(machineId)
    if (isEditing && editingPlan && editingPlan.machineId === machineId) {
      const idx = queue.findIndex((p) => p.id === editingPlan.id)
      return idx > 0 ? queue[idx - 1] : null
    }
    return queue.length > 0 ? queue[queue.length - 1] : null
  }, [machineId, getMachineQueue, isEditing, editingPlan])

  const willBeActiveJob = !prevPlanForSelection

  const handleMachineChange = (nextMachineId) => {
    setMachineId(nextMachineId)
    const queue = getMachineQueue(nextMachineId)
    const hasPrev =
      isEditing && editingPlan && editingPlan.machineId === nextMachineId
        ? queue.findIndex((p) => p.id === editingPlan.id) > 0
        : queue.length > 0

    if (hasPrev) {
      if (!isEditing) {
        setBaslangicTipi('onceki_is_bitisi')
        setUzerindekiKalanSureDk('0')
      }
    } else if (baslangicTipi === 'onceki_is_bitisi') {
      setBaslangicTipi(isEditing ? 'ozel' : 'guncel')
    }
  }

  const handleJobChange = (nextJobId) => {
    setJobId(nextJobId)
    const found = jobs.find((j) => j.id === nextJobId)
    if (found && found.varsayilanSureDk > 0) {
      setParcaSuresiDk(String(found.varsayilanSureDk))
    }
  }

  const effectiveStartISO = useMemo(() => {
    if (baslangicTipi === 'onceki_is_bitisi' && prevPlanForSelection) {
      return prevPlanForSelection.tahminiBitisZamani
    }
    if (baslangicTipi === 'ozel' && ozelBaslangic) {
      return toLocalISOString(ozelBaslangic)
    }
    return liveNowISO
  }, [baslangicTipi, prevPlanForSelection, ozelBaslangic, liveNowISO])

  const preview = useMemo(() => {
    const parsedParcaSure = Math.max(0, Math.round(Number(parcaSuresiDk) || 0))
    const parsedKalan = willBeActiveJob
      ? Math.max(0, Math.round(Number(uzerindekiKalanSureDk) || 0))
      : 0
    const parsedAdet = Math.max(0, Math.round(Number(yerdekiParcaSayisi) || 0))

    return calculatePlanCompletion(effectiveStartISO, {
      parcaSuresiDk: parsedParcaSure,
      uzerindekiKalanSureDk: parsedKalan,
      yerdekiParcaSayisi: parsedAdet,
    })
  }, [
    effectiveStartISO,
    parcaSuresiDk,
    uzerindekiKalanSureDk,
    yerdekiParcaSayisi,
    willBeActiveJob,
  ])

  const handleQuickMachineSave = () => {
    const code = quickTezgahNo.trim()
    if (!code) {
      setError('Hızlı ekleme için Tezgah No girin.')
      return
    }
    const existing = machines.find(
      (m) => m.tezgahNo.toLowerCase() === code.toLowerCase()
    )
    if (existing) {
      setError(`"${existing.tezgahNo}" zaten kayıtlı; listeden seçildi.`)
      handleMachineChange(existing.id)
      setShowQuickMachine(false)
      return
    }
    setError('')
    const created = onQuickAddMachine({
      tezgahNo: code,
      aciklama: quickTezgahAciklama.trim(),
    })
    if (created) {
      handleMachineChange(created.id)
      setQuickTezgahNo('')
      setQuickTezgahAciklama('')
      setShowQuickMachine(false)
    }
  }

  const handleQuickJobSave = () => {
    const code = quickParcaNo.trim()
    const dur = Math.round(Number(quickVarsayilanSure) || 0)
    if (!code) {
      setError('Hızlı ekleme için Parça No girin.')
      return
    }
    if (dur <= 0) {
      setError('Varsayılan parça süresi en az 1 dakika olmalıdır.')
      return
    }
    const existing = jobs.find(
      (j) => j.parcaNo.toLowerCase() === code.toLowerCase()
    )
    if (existing) {
      setError(`"${existing.parcaNo}" zaten kayıtlı; listeden seçildi.`)
      handleJobChange(existing.id)
      setShowQuickJob(false)
      return
    }
    setError('')
    const created = onQuickAddJob({
      parcaNo: code,
      parcaAdi: quickParcaAdi.trim(),
      varsayilanSureDk: dur,
    })
    if (created) {
      setJobId(created.id)
      setParcaSuresiDk(String(created.varsayilanSureDk))
      setQuickParcaNo('')
      setQuickParcaAdi('')
      setQuickVarsayilanSure('30')
      setShowQuickJob(false)
    }
  }

  const handleSubmit = (e) => {
    e?.preventDefault()
    setError('')

    if (!machineId) {
      setError('Lütfen bir tezgah (makine) seçin.')
      return
    }
    if (!jobId) {
      setError('Lütfen üretilecek işi (parçayı) seçin.')
      return
    }

    const parsedParcaSure = Math.max(0, Math.round(Number(parcaSuresiDk) || 0))
    const parsedKalan = willBeActiveJob
      ? Math.max(0, Math.round(Number(uzerindekiKalanSureDk) || 0))
      : 0
    const parsedAdet = Math.max(0, Math.round(Number(yerdekiParcaSayisi) || 0))

    if (parsedAdet > 0 && parsedParcaSure <= 0) {
      setError('Yerdeki parçalar için parça süresi en az 1 dakika olmalıdır.')
      return
    }
    if (parsedKalan === 0 && parsedAdet === 0) {
      setError('En az 1 yerdeki parça veya tezgahtaki kalan süre girmelisiniz.')
      return
    }

    const finalStartISO =
      baslangicTipi === 'onceki_is_bitisi' && prevPlanForSelection
        ? prevPlanForSelection.tahminiBitisZamani
        : baslangicTipi === 'ozel' && ozelBaslangic
          ? toLocalISOString(ozelBaslangic)
          : toLocalISOString(new Date())

    onSavePlan({
      id: editingPlan?.id || null,
      machineId,
      jobId,
      parcaSuresiDk: parsedParcaSure,
      uzerindekiKalanSureDk: parsedKalan,
      yerdekiParcaSayisi: parsedAdet,
      baslangicTipi:
        baslangicTipi === 'onceki_is_bitisi' && !prevPlanForSelection
          ? 'ozel'
          : baslangicTipi,
      baslangicZamani: finalStartISO,
    })
    onClose()
  }

  const adjustPieceCount = (delta) => {
    const curr = Math.max(0, Math.round(Number(yerdekiParcaSayisi) || 0))
    setYerdekiParcaSayisi(String(Math.max(0, curr + delta)))
  }

  return (
    <ModalSheet
      open
      onClose={onClose}
      title={isEditing ? 'Planı Düzenle' : 'Yeni İş Planla'}
      subtitle={
        isEditing
          ? 'Değişiklik sonrası bağlı sıradaki işler otomatik güncellenir.'
          : willBeActiveJob
            ? 'Bu tezgahın aktif işi olarak planlanacak.'
            : 'Tezgahın iş kuyruğuna sıradaki iş olarak eklenecek.'
      }
      footer={
        <div className="space-y-2.5">
          {/* Canlı Önizleme Özeti */}
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Tahmini Bitiş ({preview.toplamParcaAdedi} parça ·{' '}
                {formatDurationTR(preview.toplamSureDk)})
              </span>
              <ShiftBadge shiftName={preview.bitisVardiyasi} compact />
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                {preview.bitisTarihStr} {preview.bitisGunAdi}
              </div>
              <div className="text-lg font-extrabold text-slate-900 tabular-nums">
                {preview.bitisSaatDk}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:bg-slate-950 transition-colors shadow-xs"
          >
            <CalendarClock className="h-4 w-4" />
            <span>{isEditing ? 'Güncelle ve Sabitle' : 'Kaydet ve Sabitle'}</span>
          </button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {/* Makine Seçimi */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="plan-machine"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Tezgah (Makine)
            </label>
            <button
              type="button"
              onClick={() => setShowQuickMachine((v) => !v)}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2"
            >
              {showQuickMachine ? 'İptal' : '+ Hızlı Makine Ekle'}
            </button>
          </div>

          {showQuickMachine ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <input
                type="text"
                placeholder="Tezgah No (örn: CNC-04)"
                value={quickTezgahNo}
                onChange={(e) => setQuickTezgahNo(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Açıklama (opsiyonel)"
                value={quickTezgahAciklama}
                onChange={(e) => setQuickTezgahAciklama(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleQuickMachineSave}
                className="min-h-[44px] w-full rounded-xl bg-slate-900 px-3 text-sm font-semibold text-white"
              >
                Makineyi Ekle ve Seç
              </button>
            </div>
          ) : (
            <select
              id="plan-machine"
              value={machineId}
              onChange={(e) => handleMachineChange(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {machines.length === 0 ? (
                <option value="">Önce makine ekleyin...</option>
              ) : (
                machines.map((m) => {
                  const qCount = getMachineQueue(m.id).length
                  return (
                    <option key={m.id} value={m.id}>
                      {m.tezgahNo}
                      {m.aciklama ? ` — ${m.aciklama}` : ''}
                      {qCount > 0 ? ` (${qCount} iş)` : ' (Boşta)'}
                    </option>
                  )
                })
              )}
            </select>
          )}
        </div>

        {/* İş (Parça) Seçimi */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="plan-job"
              className="text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              İş / Parça
            </label>
            <button
              type="button"
              onClick={() => setShowQuickJob((v) => !v)}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2"
            >
              {showQuickJob ? 'İptal' : '+ Hızlı İş Ekle'}
            </button>
          </div>

          {showQuickJob ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Parça No (PRC-101)"
                  value={quickParcaNo}
                  onChange={(e) => setQuickParcaNo(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  placeholder="Süre (dk)"
                  value={quickVarsayilanSure}
                  onChange={(e) => setQuickVarsayilanSure(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Parça Adı (opsiyonel)"
                value={quickParcaAdi}
                onChange={(e) => setQuickParcaAdi(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleQuickJobSave}
                className="min-h-[44px] w-full rounded-xl bg-slate-900 px-3 text-sm font-semibold text-white"
              >
                İşi Ekle ve Seç
              </button>
            </div>
          ) : (
            <select
              id="plan-job"
              value={jobId}
              onChange={(e) => handleJobChange(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {jobs.length === 0 ? (
                <option value="">Önce iş / parça ekleyin...</option>
              ) : (
                jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.parcaNo}
                    {j.parcaAdi ? ` — ${j.parcaAdi}` : ''} ({j.varsayilanSureDk} dk)
                  </option>
                ))
              )}
            </select>
          )}
        </div>

        {/* Süre ve Adetler */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="plan-cycle"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Parça Süresi (dk)
            </label>
            <input
              id="plan-cycle"
              type="number"
              inputMode="numeric"
              min="0"
              value={parcaSuresiDk}
              onChange={(e) => setParcaSuresiDk(e.target.value)}
              placeholder="örn: 45"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="plan-qty"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Yerdeki Parça Sayısı
            </label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustPieceCount(-1)}
                aria-label="Adet azalt"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="plan-qty"
                type="number"
                inputMode="numeric"
                min="0"
                value={yerdekiParcaSayisi}
                onChange={(e) => setYerdekiParcaSayisi(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-center font-semibold text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => adjustPieceCount(1)}
                aria-label="Adet artır"
                className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tezgahtaki Parça Kalan Süre */}
        {willBeActiveJob ? (
          <div>
            <label
              htmlFor="plan-remaining"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Tezgahtaki Parça Kalan Süre (dk)
            </label>
            <input
              id="plan-remaining"
              type="number"
              inputMode="numeric"
              min="0"
              value={uzerindekiKalanSureDk}
              onChange={(e) => setUzerindekiKalanSureDk(e.target.value)}
              placeholder="0 (Tezgahta parça yoksa)"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              Şu an tezgahta işlenen bir parça varsa kalan dakikasını girin; yoksa 0 bırakın.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
            <Sparkles className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              Sıradaki iş olarak eklendiği için tezgahtaki kalan süre otomatik 0 dk kabul edilir.
            </span>
          </div>
        )}

        {/* Başlangıç Zamanı Seçimi */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Başlangıç Zamanı
          </span>

          <div className="space-y-2">
            {prevPlanForSelection && (
              <button
                type="button"
                onClick={() => setBaslangicTipi('onceki_is_bitisi')}
                className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                  baslangicTipi === 'onceki_is_bitisi'
                    ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Link2 className="h-4 w-4 shrink-0 text-slate-700" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      Önceki İşin Bitişinden Başlat
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums truncate">
                      {formatDateTimeSummaryTR(prevPlanForSelection.tahminiBitisZamani)}
                    </div>
                  </div>
                </div>
                <span
                  className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                    baslangicTipi === 'onceki_is_bitisi'
                      ? 'border-slate-900 bg-slate-900'
                      : 'border-slate-300'
                  }`}
                />
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setLiveNowISO(toLocalISOString(new Date()))
                  setBaslangicTipi('guncel')
                }}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${
                  baslangicTipi === 'guncel'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Clock className="h-4 w-4" />
                <span>Güncel Saat</span>
              </button>

              <button
                type="button"
                onClick={() => setBaslangicTipi('ozel')}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${
                  baslangicTipi === 'ozel'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarClock className="h-4 w-4" />
                <span>Özel Tarih/Saat</span>
              </button>
            </div>

            {baslangicTipi === 'ozel' && (
              <div className="pt-1">
                <input
                  type="datetime-local"
                  value={ozelBaslangic}
                  onChange={(e) => setOzelBaslangic(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 tabular-nums focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}

            <p className="text-xs text-slate-500 tabular-nums">
              Sabitlenecek başlangıç:{' '}
              <span className="font-medium text-slate-700">
                {formatDateTimeSummaryTR(effectiveStartISO)}
              </span>
            </p>
          </div>
        </div>
      </form>
    </ModalSheet>
  )
}

export default function PlanModal(props) {
  if (!props.open) return null
  return <PlanModalContent {...props} />
}
