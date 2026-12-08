import { useMemo, useState } from 'react'
import {
  CalendarClock,
  ChevronRight,
  Clock,
  Cpu,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import ModalSheet from '../components/ui/ModalSheet'
import ShiftBadge from '../components/ui/ShiftBadge'
import {
  calculatePlanTotalMinutes,
  calculatePlanTotalParts,
  formatDateTR,
  formatDurationTR,
  formatTimeTR,
  getDayNameTR,
} from '../utils/calculator'

export default function DefinitionsPage({
  subTab,
  onChangeSubTab,
  machines,
  jobs,
  plans,
  onSaveMachine,
  onDeleteMachine,
  onSaveJob,
  onDeleteJob,
  onOpenNewPlan,
  onOpenSchedule,
}) {
  const [searchQuery, setSearchQuery] = useState('')

  // Makine Ekle / Düzenle Modal durumu
  const [machineModalOpen, setMachineModalOpen] = useState(false)
  const [editingMachine, setEditingMachine] = useState(null)
  const [tezgahNo, setTezgahNo] = useState('')
  const [aciklama, setAciklama] = useState('')
  const [machineError, setMachineError] = useState('')

  // İş Ekle / Düzenle Modal durumu
  const [jobModalOpen, setJobModalOpen] = useState(false)
  const [editingJob, setEditingJob] = useState(null)
  const [parcaNo, setParcaNo] = useState('')
  const [parcaAdi, setParcaAdi] = useState('')
  const [varsayilanSureDk, setVarsayilanSureDk] = useState('')
  const [jobError, setJobError] = useState('')

  // Detay Görünümleri
  const [selectedMachineDetailId, setSelectedMachineDetailId] = useState(null)
  const [selectedJobDetailId, setSelectedJobDetailId] = useState(null)

  const machineMap = useMemo(() => {
    const map = new Map()
    machines.forEach((m) => map.set(m.id, m))
    return map
  }, [machines])

  const jobMap = useMemo(() => {
    const map = new Map()
    jobs.forEach((j) => map.set(j.id, j))
    return map
  }, [jobs])

  const activePlans = useMemo(
    () => plans.filter((p) => p.durum !== 'tamamlandi'),
    [plans]
  )

  const filteredMachines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return machines
    return machines.filter(
      (m) =>
        m.tezgahNo.toLowerCase().includes(q) ||
        (m.aciklama || '').toLowerCase().includes(q)
    )
  }, [machines, searchQuery])

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return jobs
    return jobs.filter(
      (j) =>
        j.parcaNo.toLowerCase().includes(q) ||
        (j.parcaAdi || '').toLowerCase().includes(q)
    )
  }, [jobs, searchQuery])

  const openNewMachineModal = () => {
    setEditingMachine(null)
    setTezgahNo('')
    setAciklama('')
    setMachineError('')
    setMachineModalOpen(true)
  }

  const openEditMachineModal = (machine) => {
    setEditingMachine(machine)
    setTezgahNo(machine.tezgahNo)
    setAciklama(machine.aciklama || '')
    setMachineError('')
    setMachineModalOpen(true)
  }

  const handleMachineSubmit = (e) => {
    e?.preventDefault()
    const cleanCode = tezgahNo.trim()
    if (!cleanCode) {
      setMachineError('Tezgah No boş bırakılamaz.')
      return
    }
    const duplicate = machines.some(
      (m) =>
        m.tezgahNo.toLowerCase() === cleanCode.toLowerCase() &&
        m.id !== editingMachine?.id
    )
    if (duplicate) {
      setMachineError('Bu Tezgah No zaten kayıtlı.')
      return
    }
    onSaveMachine({
      id: editingMachine?.id || null,
      tezgahNo: cleanCode,
      aciklama: aciklama.trim(),
    })
    setMachineModalOpen(false)
  }

  const openNewJobModal = () => {
    setEditingJob(null)
    setParcaNo('')
    setParcaAdi('')
    setVarsayilanSureDk('')
    setJobError('')
    setJobModalOpen(true)
  }

  const openEditJobModal = (job) => {
    setEditingJob(job)
    setParcaNo(job.parcaNo)
    setParcaAdi(job.parcaAdi || '')
    setVarsayilanSureDk(String(job.varsayilanSureDk ?? ''))
    setJobError('')
    setJobModalOpen(true)
  }

  const handleJobSubmit = (e) => {
    e?.preventDefault()
    const cleanCode = parcaNo.trim()
    const parsedDur = Math.round(Number(varsayilanSureDk) || 0)
    if (!cleanCode) {
      setJobError('Parça No boş bırakılamaz.')
      return
    }
    if (parsedDur <= 0) {
      setJobError('Varsayılan parça süresi en az 1 dakika olmalıdır.')
      return
    }
    const duplicate = jobs.some(
      (j) =>
        j.parcaNo.toLowerCase() === cleanCode.toLowerCase() &&
        j.id !== editingJob?.id
    )
    if (duplicate) {
      setJobError('Bu Parça No zaten kayıtlı.')
      return
    }
    onSaveJob({
      id: editingJob?.id || null,
      parcaNo: cleanCode,
      parcaAdi: parcaAdi.trim(),
      varsayilanSureDk: parsedDur,
    })
    setJobModalOpen(false)
  }

  // Seçili Makine Detay verisi
  const detailMachine = selectedMachineDetailId
    ? machineMap.get(selectedMachineDetailId)
    : null
  const detailMachineQueue = useMemo(() => {
    if (!detailMachine) return []
    return activePlans
      .filter((p) => p.machineId === detailMachine.id)
      .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
  }, [detailMachine, activePlans])

  // Seçili İş (Çapraz Sorgulama) Detay verisi
  const detailJob = selectedJobDetailId ? jobMap.get(selectedJobDetailId) : null
  const detailJobPlans = useMemo(() => {
    if (!detailJob) return []
    return activePlans
      .filter((p) => p.jobId === detailJob.id)
      .sort((a, b) => {
        if (a.durum !== b.durum) return a.durum === 'aktif' ? -1 : 1
        return (a.tahminiBitisZamani || '').localeCompare(b.tahminiBitisZamani || '')
      })
  }, [detailJob, activePlans])

  return (
    <div className="space-y-4">
      {/* Üst Başlık */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Tanımlar
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Makineleri ve parçaları bir kez tanımlayın, planlamada hızla seçin
          </p>
        </div>

        <button
          type="button"
          onClick={subTab === 'machines' ? openNewMachineModal : openNewJobModal}
          className="flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800 active:bg-slate-950 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>{subTab === 'machines' ? 'Yeni Makine Ekle' : 'Yeni İş Ekle'}</span>
        </button>
      </div>

      {/* 2 Sade Alt Sekme */}
      <div className="grid grid-cols-2 rounded-2xl border border-slate-300/70 bg-slate-300/55 p-1">
        <button
          type="button"
          onClick={() => {
            onChangeSubTab('machines')
            setSearchQuery('')
          }}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'machines'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Cpu className="h-4 w-4" />
          <span>Makineler ({machines.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onChangeSubTab('jobs')
            setSearchQuery('')
          }}
          className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all ${
            subTab === 'jobs'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Package className="h-4 w-4" />
          <span>İşler / Parçalar ({jobs.length})</span>
        </button>
      </div>

      {/* Arama Kutusu (Liste uzadığında kolay erişim) */}
      {((subTab === 'machines' && machines.length > 3) ||
        (subTab === 'jobs' && jobs.length > 3)) && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              subTab === 'machines'
                ? 'Tezgah no veya açıklama ara...'
                : 'Parça no veya parça adı ara...'
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
      )}

      {/* ALT SEKME 1: MAKİNELER */}
      {subTab === 'machines' && (
        <div className="space-y-2.5">
          {filteredMachines.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center">
              <p className="text-sm text-slate-500">
                {machines.length === 0
                  ? 'Henüz makine tanımlanmadı.'
                  : 'Aramanızla eşleşen makine bulunamadı.'}
              </p>
              {machines.length === 0 && (
                <button
                  type="button"
                  onClick={openNewMachineModal}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  <span>İlk Makineyi Ekle</span>
                </button>
              )}
            </div>
          ) : (
            filteredMachines.map((machine) => {
              const queue = activePlans
                .filter((p) => p.machineId === machine.id)
                .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
              const activePlan = queue[0] || null
              const activeJob = activePlan ? jobMap.get(activePlan.jobId) : null
              const queuedCount = Math.max(0, queue.length - 1)

              return (
                <div
                  key={machine.id}
                  className="flex items-stretch rounded-2xl border border-slate-300/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedMachineDetailId(machine.id)}
                    className="flex flex-1 items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-slate-900">
                          {machine.tezgahNo}
                        </span>
                        {activePlan ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                            1 Aktif{queuedCount > 0 ? ` · ${queuedCount} Sırada` : ''}
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            Boşta
                          </span>
                        )}
                      </div>
                      {machine.aciklama && (
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          {machine.aciklama}
                        </p>
                      )}
                      {activePlan && (
                        <p className="mt-1 text-xs text-slate-700 truncate tabular-nums">
                          Aktif: <strong>{activeJob?.parcaNo}</strong> · Bitiş{' '}
                          {formatDateTR(activePlan.tahminiBitisZamani).slice(0, 5)}{' '}
                          {formatTimeTR(activePlan.tahminiBitisZamani)}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>

                  <div className="flex items-center gap-1 border-l border-slate-200/80 px-2 bg-slate-100/75">
                    <button
                      type="button"
                      onClick={() => openEditMachineModal(machine)}
                      aria-label={`${machine.tezgahNo} düzenle`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-white hover:text-slate-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMachine(machine)}
                      aria-label={`${machine.tezgahNo} sil`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* ALT SEKME 2: İŞLER / PARÇALAR */}
      {subTab === 'jobs' && (
        <div className="space-y-2.5">
          {filteredJobs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-7 text-center">
              <p className="text-sm text-slate-500">
                {jobs.length === 0
                  ? 'Henüz iş / parça tanımlanmadı.'
                  : 'Aramanızla eşleşen iş bulunamadı.'}
              </p>
              {jobs.length === 0 && (
                <button
                  type="button"
                  onClick={openNewJobModal}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  <span>İlk İşi Ekle</span>
                </button>
              )}
            </div>
          ) : (
            filteredJobs.map((job) => {
              const jobPlans = activePlans.filter((p) => p.jobId === job.id)
              const activeCount = jobPlans.filter((p) => p.durum === 'aktif').length
              const queuedCount = jobPlans.filter((p) => p.durum === 'sirada').length

              return (
                <div
                  key={job.id}
                  className="flex items-stretch rounded-2xl border border-slate-300/80 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedJobDetailId(job.id)}
                    className="flex flex-1 items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 active:bg-slate-100/70 transition-colors min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-slate-900">
                          {job.parcaNo}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                          <Clock className="h-3 w-3" />
                          {job.varsayilanSureDk} dk
                        </span>
                      </div>
                      {job.parcaAdi && (
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          {job.parcaAdi}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                        {activeCount > 0 && (
                          <span className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-semibold text-emerald-800">
                            {activeCount} tezgahta aktif
                          </span>
                        )}
                        {queuedCount > 0 && (
                          <span className="rounded-md bg-sky-50 border border-sky-200 px-1.5 py-0.5 font-semibold text-sky-800">
                            {queuedCount} tezgahta sırada
                          </span>
                        )}
                        {activeCount === 0 && queuedCount === 0 && (
                          <span className="text-slate-400">Planlı tezgah yok</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>

                  <div className="flex items-center gap-1 border-l border-slate-200/80 px-2 bg-slate-100/75">
                    <button
                      type="button"
                      onClick={() => openEditJobModal(job)}
                      aria-label={`${job.parcaNo} düzenle`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-white hover:text-slate-900"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteJob(job)}
                      aria-label={`${job.parcaNo} sil`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* MAKİNE EKLE / DÜZENLE MODALI */}
      <ModalSheet
        open={machineModalOpen}
        onClose={() => setMachineModalOpen(false)}
        title={editingMachine ? 'Makineyi Düzenle' : 'Yeni Makine Ekle'}
        maxWidthClass="sm:max-w-md"
        footer={
          <button
            type="button"
            onClick={handleMachineSubmit}
            className="min-h-[46px] w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {editingMachine ? 'Değişiklikleri Kaydet' : 'Makineyi Kaydet'}
          </button>
        }
      >
        <form onSubmit={handleMachineSubmit} className="space-y-4">
          {machineError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {machineError}
            </div>
          )}
          <div>
            <label htmlFor="m-code" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Tezgah No *
            </label>
            <input
              id="m-code"
              type="text"
              autoFocus
              value={tezgahNo}
              onChange={(e) => setTezgahNo(e.target.value)}
              placeholder="örn: CNC-01"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="m-desc" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Açıklama (Opsiyonel)
            </label>
            <input
              id="m-desc"
              type="text"
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="örn: 3 Eksen Dik İşleme Merkezi"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </form>
      </ModalSheet>

      {/* İŞ EKLE / DÜZENLE MODALI */}
      <ModalSheet
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        title={editingJob ? 'İşi (Parçayı) Düzenle' : 'Yeni İş (Parça) Ekle'}
        maxWidthClass="sm:max-w-md"
        footer={
          <button
            type="button"
            onClick={handleJobSubmit}
            className="min-h-[46px] w-full rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {editingJob ? 'Değişiklikleri Kaydet' : 'İşi Kaydet'}
          </button>
        }
      >
        <form onSubmit={handleJobSubmit} className="space-y-4">
          {jobError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              {jobError}
            </div>
          )}
          <div>
            <label htmlFor="j-code" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Parça No *
            </label>
            <input
              id="j-code"
              type="text"
              autoFocus
              value={parcaNo}
              onChange={(e) => setParcaNo(e.target.value)}
              placeholder="örn: PRC-4502"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="j-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Parça Adı (Opsiyonel)
            </label>
            <input
              id="j-name"
              type="text"
              value={parcaAdi}
              onChange={(e) => setParcaAdi(e.target.value)}
              placeholder="örn: Flanş Gövde"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="j-dur" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Varsayılan Parça Süresi (dk) *
            </label>
            <input
              id="j-dur"
              type="number"
              inputMode="numeric"
              min="1"
              value={varsayilanSureDk}
              onChange={(e) => setVarsayilanSureDk(e.target.value)}
              placeholder="örn: 45"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              Yeni iş planlarken otomatik dolar; istenirse o plana özel değiştirilebilir.
            </p>
          </div>
        </form>
      </ModalSheet>

      {/* MAKİNE DETAY GÖRÜNÜMÜ (Yaptığı + Yapacağı İşler Zaman Çizelgesi) */}
      <ModalSheet
        open={Boolean(detailMachine)}
        onClose={() => setSelectedMachineDetailId(null)}
        title={detailMachine ? `${detailMachine.tezgahNo} — İş Kuyruğu` : ''}
        subtitle={detailMachine?.aciklama || 'Tezgah üretim zaman çizelgesi'}
        footer={
          detailMachine && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const mId = detailMachine.id
                  setSelectedMachineDetailId(null)
                  onOpenNewPlan(mId)
                }}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                <span>İş Planla</span>
              </button>
              {detailMachineQueue.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const mId = detailMachine.id
                    setSelectedMachineDetailId(null)
                    onOpenSchedule(mId, 'all')
                  }}
                  className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>Takvim</span>
                </button>
              )}
            </div>
          )
        }
      >
        {detailMachineQueue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Bu makinede şu an aktif veya sıradaki iş bulunmuyor.
          </div>
        ) : (
          <div className="relative pl-5 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
            {detailMachineQueue.map((plan) => {
              const job = jobMap.get(plan.jobId)
              const isAktif = plan.durum === 'aktif'
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-xl border p-3.5 ${
                    isAktif
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <span
                    className={`absolute -left-[18px] top-4 h-3 w-3 rounded-full border-2 border-white ${
                      isAktif ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          isAktif ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {isAktif ? 'Yaptığı İş (Aktif)' : `Sıradaki İş #${plan.siraNo}`}
                      </span>
                      <div className="mt-0.5 text-sm font-bold text-slate-900">
                        {job?.parcaNo || 'Parça'}
                        {job?.parcaAdi && (
                          <span className="ml-1 font-normal text-slate-600">
                            — {job.parcaAdi}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                      {calculatePlanTotalParts(plan)} parça
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                    <div>
                      <div>
                        Başlangıç: <strong>{formatDateTR(plan.baslangicZamani)} {formatTimeTR(plan.baslangicZamani)}</strong>
                      </div>
                      <div>
                        Bitiş: <strong className="text-slate-900">{formatDateTR(plan.tahminiBitisZamani)} {getDayNameTR(plan.tahminiBitisZamani)} · {formatTimeTR(plan.tahminiBitisZamani)}</strong>
                      </div>
                    </div>
                    <ShiftBadge shiftName={plan.bitisVardiyasi} compact />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </ModalSheet>

      {/* İŞ DETAY GÖRÜNÜMÜ (Çapraz Sorgulama: Bu Parça Hangi Makinelerde?) */}
      <ModalSheet
        open={Boolean(detailJob)}
        onClose={() => setSelectedJobDetailId(null)}
        title={detailJob ? `${detailJob.parcaNo} — Tezgah Dağılımı` : ''}
        subtitle={
          detailJob
            ? `${detailJob.parcaAdi ? `${detailJob.parcaAdi} · ` : ''}Varsayılan süre: ${detailJob.varsayilanSureDk} dk/parça`
            : ''
        }
      >
        {detailJobPlans.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            Bu parça şu an hiçbir makinede aktif veya sırada değil.
          </div>
        ) : (
          <div className="space-y-2.5">
            {detailJobPlans.map((plan) => {
              const machine = machineMap.get(plan.machineId)
              const isAktif = plan.durum === 'aktif'
              return (
                <div
                  key={plan.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-slate-900">
                        {machine?.tezgahNo || 'Makine'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          isAktif
                            ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                            : 'bg-sky-50 border border-sky-200 text-sky-800'
                        }`}
                      >
                        {isAktif ? 'Aktif (İşleniyor)' : `Sırada (#${plan.siraNo})`}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 tabular-nums">
                      {calculatePlanTotalParts(plan)} parça · {formatDurationTR(calculatePlanTotalMinutes(plan))}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500">Tahmini Bitiş: </span>
                      <strong className="text-slate-900">
                        {formatDateTR(plan.tahminiBitisZamani)} {getDayNameTR(plan.tahminiBitisZamani)} · {formatTimeTR(plan.tahminiBitisZamani)}
                      </strong>
                    </div>
                    <ShiftBadge shiftName={plan.bitisVardiyasi} compact />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedJobDetailId(null)
                      onOpenSchedule(plan.machineId, plan.id)
                    }}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    <span>Parça Bitiş Takvimini Gör</span>
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </ModalSheet>
    </div>
  )
}
