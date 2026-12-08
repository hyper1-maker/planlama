import {
  calculatePlanCompletion,
  calculatePlanTotalMinutes,
  getShiftInfo,
  recalculateMachineQueue,
  toLocalISOString,
} from './calculator'

export const STORAGE_KEYS = {
  MACHINES: 'cnc_planlama_machines_v1',
  JOBS: 'cnc_planlama_jobs_v1',
  PLANS: 'cnc_planlama_plans_v1',
}

export function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function safeParseArray(raw) {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function normalizePlanShift(plan) {
  if (!plan || !plan.tahminiBitisZamani) return plan
  const totalMins = calculatePlanTotalMinutes(plan)
  const shift = getShiftInfo(plan.tahminiBitisZamani, {
    isEndTimestamp: totalMins > 0,
  })
  if (plan.bitisVardiyasi === shift.ad) return plan
  return {
    ...plan,
    bitisVardiyasi: shift.ad,
  }
}

export function loadAllData() {
  return {
    machines: safeParseArray(localStorage.getItem(STORAGE_KEYS.MACHINES)),
    jobs: safeParseArray(localStorage.getItem(STORAGE_KEYS.JOBS)),
    plans: safeParseArray(localStorage.getItem(STORAGE_KEYS.PLANS)).map(normalizePlanShift),
  }
}

export function saveMachines(machines) {
  localStorage.setItem(STORAGE_KEYS.MACHINES, JSON.stringify(machines))
}

export function saveJobs(jobs) {
  localStorage.setItem(STORAGE_KEYS.JOBS, JSON.stringify(jobs))
}

export function savePlans(plans) {
  localStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans))
}

export function saveAllData({ machines, jobs, plans }) {
  saveMachines(machines)
  saveJobs(jobs)
  savePlans(plans)
}

export function clearAllStorage() {
  localStorage.removeItem(STORAGE_KEYS.MACHINES)
  localStorage.removeItem(STORAGE_KEYS.JOBS)
  localStorage.removeItem(STORAGE_KEYS.PLANS)
}

export function exportDataAsJSON({ machines, jobs, plans }) {
  const payload = {
    app: 'CNC Atölyesi İmalat Planlama',
    version: 1,
    exportedAt: toLocalISOString(new Date()),
    machines,
    jobs,
    plans,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const today = toLocalISOString(new Date()).slice(0, 10)
  a.href = url
  a.download = `cnc-plan-yedek-${today}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function validateImportedData(rawText) {
  let parsed
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'Geçersiz JSON dosyası. Dosya formatını kontrol edin.' }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Yedek dosyası beklenen formatta değil.' }
  }

  const { machines, jobs, plans } = parsed
  if (!Array.isArray(machines) || !Array.isArray(jobs) || !Array.isArray(plans)) {
    return {
      ok: false,
      error: 'Dosyada "machines", "jobs" ve "plans" listeleri bulunmalıdır.',
    }
  }

  const validMachines = machines.filter((m) => m && m.id && m.tezgahNo)
  const validJobs = jobs.filter((j) => j && j.id && j.parcaNo)
  const machineIds = new Set(validMachines.map((m) => m.id))
  const jobIds = new Set(validJobs.map((j) => j.id))

  const validPlans = plans
    .filter((p) => p && p.id && machineIds.has(p.machineId) && jobIds.has(p.jobId))
    .map(normalizePlanShift)

  return {
    ok: true,
    data: {
      machines: validMachines,
      jobs: validJobs,
      plans: validPlans,
    },
  }
}

export function buildSampleWorkshopData() {
  const now = new Date()
  now.setSeconds(0, 0)
  const nowISO = toLocalISOString(now)

  const machines = [
    {
      id: 'm-sample-1',
      tezgahNo: 'CNC-01',
      aciklama: '3 Eksen Dik İşleme Merkezi',
      olusturmaTarihi: nowISO,
    },
    {
      id: 'm-sample-2',
      tezgahNo: 'CNC-02',
      aciklama: '5 Eksen Freze',
      olusturmaTarihi: nowISO,
    },
    {
      id: 'm-sample-3',
      tezgahNo: 'CNC-03',
      aciklama: 'CNC Torna (C Eksen)',
      olusturmaTarihi: nowISO,
    },
  ]

  const jobs = [
    {
      id: 'j-sample-1',
      parcaNo: 'PRC-4502',
      parcaAdi: 'Flanş Gövde',
      varsayilanSureDk: 45,
      olusturmaTarihi: nowISO,
    },
    {
      id: 'j-sample-2',
      parcaNo: 'PRC-1088',
      parcaAdi: 'Rulman Yatağı',
      varsayilanSureDk: 30,
      olusturmaTarihi: nowISO,
    },
    {
      id: 'j-sample-3',
      parcaNo: 'PRC-7720',
      parcaAdi: 'Hidrolik Kapak',
      varsayilanSureDk: 60,
      olusturmaTarihi: nowISO,
    },
    {
      id: 'j-sample-4',
      parcaNo: 'PRC-2315',
      parcaAdi: 'Tahrik Mili',
      varsayilanSureDk: 25,
      olusturmaTarihi: nowISO,
    },
  ]

  const p1Calc = calculatePlanCompletion(nowISO, {
    parcaSuresiDk: 45,
    uzerindekiKalanSureDk: 20,
    yerdekiParcaSayisi: 10,
  })

  const p3Calc = calculatePlanCompletion(nowISO, {
    parcaSuresiDk: 60,
    uzerindekiKalanSureDk: 35,
    yerdekiParcaSayisi: 8,
  })

  let plans = [
    {
      id: 'p-sample-1',
      machineId: 'm-sample-1',
      jobId: 'j-sample-1',
      siraNo: 1,
      durum: 'aktif',
      parcaSuresiDk: 45,
      uzerindekiKalanSureDk: 20,
      yerdekiParcaSayisi: 10,
      baslangicTipi: 'guncel',
      baslangicZamani: p1Calc.baslangicZamani,
      tahminiBitisZamani: p1Calc.tahminiBitisZamani,
      bitisVardiyasi: p1Calc.bitisVardiyasi,
      olusturmaTarihi: nowISO,
      guncellemeTarihi: nowISO,
    },
    {
      id: 'p-sample-2',
      machineId: 'm-sample-1',
      jobId: 'j-sample-2',
      siraNo: 2,
      durum: 'sirada',
      parcaSuresiDk: 30,
      uzerindekiKalanSureDk: 0,
      yerdekiParcaSayisi: 14,
      baslangicTipi: 'onceki_is_bitisi',
      baslangicZamani: p1Calc.tahminiBitisZamani,
      tahminiBitisZamani: p1Calc.tahminiBitisZamani,
      bitisVardiyasi: p1Calc.bitisVardiyasi,
      olusturmaTarihi: nowISO,
      guncellemeTarihi: nowISO,
    },
    {
      id: 'p-sample-3',
      machineId: 'm-sample-2',
      jobId: 'j-sample-3',
      siraNo: 1,
      durum: 'aktif',
      parcaSuresiDk: 60,
      uzerindekiKalanSureDk: 35,
      yerdekiParcaSayisi: 8,
      baslangicTipi: 'guncel',
      baslangicZamani: p3Calc.baslangicZamani,
      tahminiBitisZamani: p3Calc.tahminiBitisZamani,
      bitisVardiyasi: p3Calc.bitisVardiyasi,
      olusturmaTarihi: nowISO,
      guncellemeTarihi: nowISO,
    },
    {
      id: 'p-sample-4',
      machineId: 'm-sample-2',
      jobId: 'j-sample-1',
      siraNo: 2,
      durum: 'sirada',
      parcaSuresiDk: 45,
      uzerindekiKalanSureDk: 0,
      yerdekiParcaSayisi: 6,
      baslangicTipi: 'onceki_is_bitisi',
      baslangicZamani: p3Calc.tahminiBitisZamani,
      tahminiBitisZamani: p3Calc.tahminiBitisZamani,
      bitisVardiyasi: p3Calc.bitisVardiyasi,
      olusturmaTarihi: nowISO,
      guncellemeTarihi: nowISO,
    },
  ]

  plans = recalculateMachineQueue(plans, 'm-sample-1')
  plans = recalculateMachineQueue(plans, 'm-sample-2')

  return { machines, jobs, plans }
}
