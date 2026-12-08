import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Layout from './components/Layout'
import PlanModal from './components/PlanModal'
import ConfirmDialog from './components/ui/ConfirmDialog'
import Toast from './components/ui/Toast'
import PlanPage from './pages/PlanPage'
import SchedulePage from './pages/SchedulePage'
import DefinitionsPage from './pages/DefinitionsPage'
import SettingsPage from './pages/SettingsPage'
import {
  calculatePlanCompletion,
  recalculateMachineQueue,
  toLocalISOString,
} from './utils/calculator'
import {
  buildSampleWorkshopData,
  clearAllStorage,
  createId,
  exportDataAsJSON,
  loadAllData,
  saveJobs,
  saveMachines,
  savePlans,
  validateImportedData,
} from './utils/storage'

export default function App() {
  const initialData = useMemo(() => loadAllData(), [])

  const [machines, setMachines] = useState(initialData.machines)
  const [jobs, setJobs] = useState(initialData.jobs)
  const [plans, setPlans] = useState(initialData.plans)

  const [activeTab, setActiveTab] = useState('plan')
  const [definitionsSubTab, setDefinitionsSubTab] = useState('machines')

  // Parça Takvimi seçimleri
  const [scheduleMachineId, setScheduleMachineId] = useState('')
  const [schedulePlanId, setSchedulePlanId] = useState('all')

  // İş Planlama / Düzenleme Modalı
  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [defaultPlanMachineId, setDefaultPlanMachineId] = useState('')

  // Onay Penceresi
  const [confirmState, setConfirmState] = useState({ open: false })

  // Toast Bildirimi
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  const notify = useCallback((message, type = 'success', action = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({
      message,
      type,
      actionLabel: action?.label,
      onAction: action?.onAction,
    })
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, action ? 5500 : 3200)
  }, [])

  // Otomatik localStorage senkronizasyonu
  useEffect(() => {
    saveMachines(machines)
  }, [machines])

  useEffect(() => {
    saveJobs(jobs)
  }, [jobs])

  useEffect(() => {
    savePlans(plans)
  }, [plans])

  const activeMachineCount = useMemo(() => {
    const busyIds = new Set(
      plans.filter((p) => p.durum === 'aktif').map((p) => p.machineId)
    )
    return busyIds.size
  }, [plans])

  // --- MAKİNE CRUD ---
  const handleSaveMachine = ({ id, tezgahNo, aciklama }) => {
    const nowISO = toLocalISOString(new Date())
    if (id) {
      setMachines((prev) =>
        prev.map((m) => (m.id === id ? { ...m, tezgahNo, aciklama } : m))
      )
      notify(`${tezgahNo} güncellendi.`)
      return null
    }
    const created = {
      id: createId('m'),
      tezgahNo,
      aciklama,
      olusturmaTarihi: nowISO,
    }
    setMachines((prev) => [...prev, created])
    notify(`${tezgahNo} eklendi.`)
    return created
  }

  const handleDeleteMachine = (machine) => {
    const relatedPlans = plans.filter((p) => p.machineId === machine.id)
    const activeOrQueued = relatedPlans.filter((p) => p.durum !== 'tamamlandi')
    const activeCnt = activeOrQueued.filter((p) => p.durum === 'aktif').length
    const queuedCnt = activeOrQueued.filter((p) => p.durum === 'sirada').length

    setConfirmState({
      open: true,
      title: `${machine.tezgahNo} silinsin mi?`,
      message: 'Bu makine kayıtlı makineler listesinden kalıcı olarak silinecek.',
      warningNote:
        activeOrQueued.length > 0
          ? `Dikkat: Bu tezgahta şu an ${activeCnt} aktif ve ${queuedCnt} sıradaki iş planı bulunuyor. Makineyi silerseniz bu tezgaha ait tüm planlar da silinir.`
          : relatedPlans.length > 0
            ? `Bu tezgaha ait ${relatedPlans.length} tamamlanmış iş geçmişi de silinecek.`
            : null,
      confirmLabel: 'Makineyi Sil',
      variant: 'danger',
      onConfirm: () => {
        setMachines((prev) => prev.filter((m) => m.id !== machine.id))
        setPlans((prev) => prev.filter((p) => p.machineId !== machine.id))
        notify(`${machine.tezgahNo} silindi.`)
      },
    })
  }

  // --- İŞ (PARÇA) CRUD ---
  const handleSaveJob = ({ id, parcaNo, parcaAdi, varsayilanSureDk }) => {
    const nowISO = toLocalISOString(new Date())
    if (id) {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === id ? { ...j, parcaNo, parcaAdi, varsayilanSureDk } : j
        )
      )
      notify(`${parcaNo} güncellendi.`)
      return null
    }
    const created = {
      id: createId('j'),
      parcaNo,
      parcaAdi,
      varsayilanSureDk,
      olusturmaTarihi: nowISO,
    }
    setJobs((prev) => [...prev, created])
    notify(`${parcaNo} eklendi.`)
    return created
  }

  const handleDeleteJob = (job) => {
    const relatedPlans = plans.filter((p) => p.jobId === job.id)
    const activeOrQueued = relatedPlans.filter((p) => p.durum !== 'tamamlandi')
    const affectedMachineIds = [...new Set(activeOrQueued.map((p) => p.machineId))]

    setConfirmState({
      open: true,
      title: `${job.parcaNo} silinsin mi?`,
      message: 'Bu iş/parça tanımı listeden kalıcı olarak silinecek.',
      warningNote:
        activeOrQueued.length > 0
          ? `Dikkat: Bu parça şu an ${affectedMachineIds.length} tezgahta toplam ${activeOrQueued.length} aktif/sıradaki planda kullanılıyor. Silerseniz ilgili planlar kaldırılır ve tezgah kuyrukları yeniden hesaplanır.`
          : relatedPlans.length > 0
            ? `Bu parçaya ait ${relatedPlans.length} tamamlanmış kayıt da silinecek.`
            : null,
      confirmLabel: 'İşi Sil',
      variant: 'danger',
      onConfirm: () => {
        setJobs((prev) => prev.filter((j) => j.id !== job.id))
        setPlans((prev) => {
          let next = prev.filter((p) => p.jobId !== job.id)
          affectedMachineIds.forEach((mId) => {
            next = recalculateMachineQueue(next, mId)
          })
          return next
        })
        notify(`${job.parcaNo} silindi.`)
      },
    })
  }

  // --- PLAN / KUYRUK CRUD ---
  const handleOpenNewPlan = (machineId = '') => {
    setEditingPlan(null)
    setDefaultPlanMachineId(machineId)
    setPlanModalOpen(true)
  }

  const handleEditPlan = (plan) => {
    setEditingPlan(plan)
    setDefaultPlanMachineId(plan.machineId)
    setPlanModalOpen(true)
  }

  const handleSavePlan = (payload) => {
    const nowISO = toLocalISOString(new Date())

    setPlans((prev) => {
      if (payload.id) {
        const existing = prev.find((p) => p.id === payload.id)
        const oldMachineId = existing?.machineId
        const movedMachine = oldMachineId && oldMachineId !== payload.machineId

        const targetQueue = prev.filter(
          (p) =>
            p.machineId === payload.machineId &&
            p.durum !== 'tamamlandi' &&
            p.id !== payload.id
        )

        const calc = calculatePlanCompletion(payload.baslangicZamani, {
          parcaSuresiDk: payload.parcaSuresiDk,
          uzerindekiKalanSureDk: payload.uzerindekiKalanSureDk,
          yerdekiParcaSayisi: payload.yerdekiParcaSayisi,
        })

        let updated = prev.map((p) => {
          if (p.id !== payload.id) return p
          return {
            ...p,
            machineId: payload.machineId,
            jobId: payload.jobId,
            siraNo: movedMachine ? targetQueue.length + 1 : p.siraNo,
            parcaSuresiDk: payload.parcaSuresiDk,
            uzerindekiKalanSureDk: payload.uzerindekiKalanSureDk,
            yerdekiParcaSayisi: payload.yerdekiParcaSayisi,
            baslangicTipi: payload.baslangicTipi,
            baslangicZamani: calc.baslangicZamani,
            tahminiBitisZamani: calc.tahminiBitisZamani,
            bitisVardiyasi: calc.bitisVardiyasi,
            guncellemeTarihi: nowISO,
          }
        })

        updated = recalculateMachineQueue(updated, payload.machineId)
        if (movedMachine) {
          updated = recalculateMachineQueue(updated, oldMachineId)
        }
        return updated
      }

      // Yeni plan ekleme
      const targetQueue = prev.filter(
        (p) => p.machineId === payload.machineId && p.durum !== 'tamamlandi'
      )
      const nextSiraNo = targetQueue.length + 1
      const calc = calculatePlanCompletion(payload.baslangicZamani, {
        parcaSuresiDk: payload.parcaSuresiDk,
        uzerindekiKalanSureDk: nextSiraNo === 1 ? payload.uzerindekiKalanSureDk : 0,
        yerdekiParcaSayisi: payload.yerdekiParcaSayisi,
      })

      const newPlan = {
        id: createId('p'),
        machineId: payload.machineId,
        jobId: payload.jobId,
        siraNo: nextSiraNo,
        durum: nextSiraNo === 1 ? 'aktif' : 'sirada',
        parcaSuresiDk: payload.parcaSuresiDk,
        uzerindekiKalanSureDk: nextSiraNo === 1 ? payload.uzerindekiKalanSureDk : 0,
        yerdekiParcaSayisi: payload.yerdekiParcaSayisi,
        baslangicTipi: payload.baslangicTipi,
        baslangicZamani: calc.baslangicZamani,
        tahminiBitisZamani: calc.tahminiBitisZamani,
        bitisVardiyasi: calc.bitisVardiyasi,
        olusturmaTarihi: nowISO,
        guncellemeTarihi: nowISO,
      }

      return recalculateMachineQueue([...prev, newPlan], payload.machineId)
    })

    notify(payload.id ? 'Plan güncellendi ve kuyruk yeniden hesaplandı.' : 'İş planı kaydedildi ve sabitlendi.')
  }

  const handleCompletePlan = (plan) => {
    const job = jobs.find((j) => j.id === plan.jobId)
    const machine = machines.find((m) => m.id === plan.machineId)
    const nextInQueue = plans
      .filter((p) => p.machineId === plan.machineId && p.durum !== 'tamamlandi' && p.id !== plan.id)
      .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))[0]

    const previousSnapshot = plans

    setConfirmState({
      open: true,
      title: 'İş tamamlandı olarak işaretlensin mi?',
      message: `${machine?.tezgahNo || 'Tezgah'} üzerindeki ${job?.parcaNo || 'iş'} tamamlananlar listesine alınacak.`,
      warningNote: nextInQueue
        ? 'Kuyruktaki sıradaki iş otomatik olarak aktif iş durumuna geçecek.'
        : null,
      confirmLabel: 'Tamamlandı İşaretle',
      variant: 'primary',
      onConfirm: () => {
        const nowISO = toLocalISOString(new Date())
        setPlans((prev) => {
          const updated = prev.map((p) =>
            p.id === plan.id
              ? { ...p, durum: 'tamamlandi', siraNo: 0, guncellemeTarihi: nowISO }
              : p
          )
          return recalculateMachineQueue(updated, plan.machineId)
        })
        notify('İş tamamlandı olarak işaretlendi.', 'success', {
          label: 'Geri Al',
          onAction: () => {
            setPlans(previousSnapshot)
            notify('İşlem geri alındı.', 'info')
          },
        })
      },
    })
  }

  const handleDeletePlan = (plan) => {
    const job = jobs.find((j) => j.id === plan.jobId)
    const machine = machines.find((m) => m.id === plan.machineId)
    const hasFollowing = plans.some(
      (p) =>
        p.machineId === plan.machineId &&
        p.durum !== 'tamamlandi' &&
        (p.siraNo || 0) > (plan.siraNo || 0)
    )

    setConfirmState({
      open: true,
      title: 'Plan silinsin mi?',
      message: `${machine?.tezgahNo || 'Tezgah'} tezgahındaki ${job?.parcaNo || 'iş'} planı silinecek.`,
      warningNote: hasFollowing
        ? 'Bu işten sonra kuyrukta bekleyen bağlı işlerin başlangıç ve bitiş saatleri otomatik olarak yeniden hesaplanacaktır.'
        : null,
      confirmLabel: 'Planı Sil',
      variant: 'danger',
      onConfirm: () => {
        setPlans((prev) => {
          const remaining = prev.filter((p) => p.id !== plan.id)
          return recalculateMachineQueue(remaining, plan.machineId)
        })
        notify('Plan silindi ve kuyruk güncellendi.')
      },
    })
  }

  const handleReorderPlan = (machineId, planId, direction) => {
    setPlans((prev) => {
      const queue = prev
        .filter((p) => p.machineId === machineId && p.durum !== 'tamamlandi')
        .sort((a, b) => (a.siraNo || 0) - (b.siraNo || 0))
      const idx = queue.findIndex((p) => p.id === planId)
      const swapIdx = idx + direction
      // Aktif iş (index 0) yerinden oynamaz; sıradaki işler kendi arasında yer değiştirir
      if (idx <= 0 || swapIdx <= 0 || swapIdx >= queue.length) return prev

      const nextQueue = [...queue]
      const temp = nextQueue[idx]
      nextQueue[idx] = nextQueue[swapIdx]
      nextQueue[swapIdx] = temp

      const renumbered = nextQueue.map((p, i) => ({ ...p, siraNo: i + 1 }))
      const others = prev.filter(
        (p) => p.machineId !== machineId || p.durum === 'tamamlandi'
      )
      return recalculateMachineQueue([...others, ...renumbered], machineId)
    })
    notify('Kuyruk sırası ve saatler güncellendi.')
  }

  const handleRestoreCompletedPlan = (plan) => {
    setPlans((prev) => {
      const targetQueue = prev.filter(
        (p) => p.machineId === plan.machineId && p.durum !== 'tamamlandi'
      )
      const nextSiraNo = targetQueue.length + 1
      const updated = prev.map((p) =>
        p.id === plan.id
          ? {
              ...p,
              durum: nextSiraNo === 1 ? 'aktif' : 'sirada',
              siraNo: nextSiraNo,
              baslangicTipi: nextSiraNo > 1 ? 'onceki_is_bitisi' : 'ozel',
            }
          : p
      )
      return recalculateMachineQueue(updated, plan.machineId)
    })
    notify('İş tezgah kuyruğuna geri alındı.')
  }

  const handleClearCompletedPlans = () => {
    setConfirmState({
      open: true,
      title: 'Tamamlanan iş geçmişi temizlensin mi?',
      message: 'Sadece tamamlandı olarak işaretlenen geçmiş kayıtlar silinecek; aktif ve sıradaki işler korunacak.',
      confirmLabel: 'Geçmişi Temizle',
      variant: 'danger',
      onConfirm: () => {
        setPlans((prev) => prev.filter((p) => p.durum !== 'tamamlandi'))
        notify('Tamamlanan iş kayıtları temizlendi.')
      },
    })
  }

  // --- YEDEKLEME / YÜKLEME / SIFIRLAMA ---
  const handleExportJSON = () => {
    exportDataAsJSON({ machines, jobs, plans })
    notify('JSON yedek dosyası indirildi.')
  }

  const handleImportJSON = (rawText) => {
    const res = validateImportedData(rawText)
    if (!res.ok) {
      notify(res.error, 'error')
      return
    }
    setConfirmState({
      open: true,
      title: 'Yedek geri yüklensin mi?',
      message: `Dosyada ${res.data.machines.length} makine, ${res.data.jobs.length} iş ve ${res.data.plans.length} plan bulundu.`,
      warningNote: 'Mevcut tarayıcı verilerinin üzerine yazılacaktır.',
      confirmLabel: 'Geri Yükle',
      variant: 'primary',
      onConfirm: () => {
        setMachines(res.data.machines)
        setJobs(res.data.jobs)
        setPlans(res.data.plans)
        notify('Yedek veriler başarıyla geri yüklendi.')
      },
    })
  }

  const handleLoadSampleData = () => {
    const hasExisting = machines.length > 0 || jobs.length > 0 || plans.length > 0
    const applySample = () => {
      const sample = buildSampleWorkshopData()
      setMachines(sample.machines)
      setJobs(sample.jobs)
      setPlans(sample.plans)
      setActiveTab('plan')
      notify('Örnek atölye verisi yüklendi.')
    }

    if (!hasExisting) {
      applySample()
      return
    }

    setConfirmState({
      open: true,
      title: 'Örnek veri yüklensin mi?',
      message: '3 örnek CNC makinesi, 4 parça ve bağlı iş kuyruğu yüklenecek.',
      warningNote: 'Mevcut kayıtlarınızın yerine örnek veriler yazılacaktır.',
      confirmLabel: 'Örnek Veriyi Yükle',
      variant: 'primary',
      onConfirm: applySample,
    })
  }

  const handleResetAllData = () => {
    setConfirmState({
      open: true,
      title: 'Tüm veriler sıfırlansın mı?',
      message: 'Kayıtlı tüm makineler, işler ve üretim planları tarayıcı hafızasından kalıcı olarak silinecek.',
      warningNote: 'Bu işlem geri alınamaz. Devam etmeden önce JSON yedeği almanız önerilir.',
      confirmLabel: 'Her Şeyi Sıfırla',
      variant: 'danger',
      onConfirm: () => {
        clearAllStorage()
        setMachines([])
        setJobs([])
        setPlans([])
        notify('Tüm veriler sıfırlandı.')
      },
    })
  }

  // Navigasyon kısayolları
  const handleOpenSchedule = (machineId, planId = 'all') => {
    setScheduleMachineId(machineId)
    setSchedulePlanId(planId)
    setActiveTab('schedule')
  }

  const handleGoToDefinitions = (sub = 'machines') => {
    setDefinitionsSubTab(sub)
    setActiveTab('definitions')
  }

  return (
    <Layout
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      activeMachineCount={activeMachineCount}
    >
      {activeTab === 'plan' && (
        <PlanPage
          machines={machines}
          jobs={jobs}
          plans={plans}
          onOpenNewPlan={handleOpenNewPlan}
          onEditPlan={handleEditPlan}
          onCompletePlan={handleCompletePlan}
          onDeletePlan={handleDeletePlan}
          onReorderPlan={handleReorderPlan}
          onRestoreCompletedPlan={handleRestoreCompletedPlan}
          onClearCompletedPlans={handleClearCompletedPlans}
          onOpenSchedule={handleOpenSchedule}
          onGoToDefinitions={handleGoToDefinitions}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeTab === 'schedule' && (
        <SchedulePage
          machines={machines}
          jobs={jobs}
          plans={plans}
          selectedMachineId={scheduleMachineId}
          selectedPlanId={schedulePlanId}
          onSelectMachine={setScheduleMachineId}
          onSelectPlan={setSchedulePlanId}
          onOpenNewPlan={handleOpenNewPlan}
          onNotify={notify}
        />
      )}

      {activeTab === 'definitions' && (
        <DefinitionsPage
          subTab={definitionsSubTab}
          onChangeSubTab={setDefinitionsSubTab}
          machines={machines}
          jobs={jobs}
          plans={plans}
          onSaveMachine={handleSaveMachine}
          onDeleteMachine={handleDeleteMachine}
          onSaveJob={handleSaveJob}
          onDeleteJob={handleDeleteJob}
          onOpenNewPlan={handleOpenNewPlan}
          onOpenSchedule={handleOpenSchedule}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          machines={machines}
          jobs={jobs}
          plans={plans}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          onLoadSampleData={handleLoadSampleData}
          onResetAllData={handleResetAllData}
        />
      )}

      {/* İş Planlama / Düzenleme Bottom-Sheet Modalı */}
      <PlanModal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        machines={machines}
        jobs={jobs}
        plans={plans}
        editingPlan={editingPlan}
        defaultMachineId={defaultPlanMachineId}
        onSavePlan={handleSavePlan}
        onQuickAddMachine={handleSaveMachine}
        onQuickAddJob={handleSaveJob}
      />

      {/* Özel Onay Penceresi */}
      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        warningNote={confirmState.warningNote}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
      />

      {/* Bildirim Toast */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </Layout>
  )
}
