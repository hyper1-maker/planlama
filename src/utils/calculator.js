export const GUN_ADLARI = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
]

export const SHIFTS = [
  {
    no: 1,
    ad: '1. Vardiya (Gece)',
    kisaAd: '1. Vardiya',
    donem: 'Gece',
    saatAraligi: '00:00 - 08:00',
    molaAraligi: '04:00 - 04:30',
    molaDk: 30,
    netSaat: '7,5 Saat',
    netDk: 450,
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  {
    no: 2,
    ad: '2. Vardiya (Gündüz)',
    kisaAd: '2. Vardiya',
    donem: 'Gündüz',
    saatAraligi: '08:00 - 16:00',
    molaAraligi: '12:30 - 13:00',
    molaDk: 30,
    netSaat: '7,5 Saat',
    netDk: 450,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  {
    no: 3,
    ad: '3. Vardiya (Akşam)',
    kisaAd: '3. Vardiya',
    donem: 'Akşam',
    saatAraligi: '16:00 - 00:00',
    molaAraligi: '19:30 - 20:00',
    molaDk: 30,
    netSaat: '7,5 Saat',
    netDk: 450,
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    dotClass: 'bg-sky-500',
  },
]

export const MAX_WORK_MINUTES = 525600 // 1 yıllık güvenlik sınırı

function pad2(n) {
  return String(n).padStart(2, '0')
}

export function parseLocalDate(input) {
  if (input instanceof Date) {
    const d = new Date(input.getTime())
    d.setSeconds(0, 0)
    return d
  }

  if (typeof input === 'string' && input.trim()) {
    const match = input
      .trim()
      .match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/)
    if (match) {
      const [, y, m, d, hh, mm] = match
      return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), 0, 0)
    }
    const parsed = new Date(input)
    if (!Number.isNaN(parsed.getTime())) {
      parsed.setSeconds(0, 0)
      return parsed
    }
  }

  const now = new Date()
  now.setSeconds(0, 0)
  return now
}

export function toLocalISOString(input) {
  const d = parseLocalDate(input)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`
}

export function toDateTimeLocalValue(input) {
  const d = parseLocalDate(input)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function formatDateTR(input) {
  const d = parseLocalDate(input)
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`
}

export function formatTimeTR(input) {
  const d = parseLocalDate(input)
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export function getDayNameTR(input) {
  const d = parseLocalDate(input)
  return GUN_ADLARI[d.getDay()]
}

export function formatDateTimeSummaryTR(input) {
  const d = parseLocalDate(input)
  return `${formatDateTR(d)} ${getDayNameTR(d)} · ${formatTimeTR(d)}`
}

export function formatDurationTR(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0))
  if (mins === 0) return '0 dk'
  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  if (hours === 0) return `${remMins} dk`
  if (remMins === 0) return `${hours} sa`
  return `${hours} sa ${remMins} dk`
}

export function getShiftInfo(input, { isEndTimestamp = false } = {}) {
  const d = parseLocalDate(input)
  const minsOfDay = d.getHours() * 60 + d.getMinutes()

  // Bitiş zamanı tam vardiya sınırına denk geliyorsa (08:00, 16:00, 00:00)
  // o an tamamlanan vardiyaya aittir (örn: Cumartesi 23:59 + 1 dk = Pazar 00:00 -> 3. Vardiya Akşam).
  if (isEndTimestamp) {
    if (minsOfDay === 0) return SHIFTS[2] // 3. Vardiya (Akşam, 16:00 - 00:00) sonu
    if (minsOfDay <= 480) return SHIFTS[0] // 1. Vardiya (Gece, 00:00 - 08:00)
    if (minsOfDay <= 960) return SHIFTS[1] // 2. Vardiya (Gündüz, 08:00 - 16:00)
    return SHIFTS[2] // 3. Vardiya (Akşam, 16:00 - 00:00)
  }

  if (minsOfDay < 480) {
    return SHIFTS[0] // 00:00 - 07:59 -> 1. Vardiya (Gece)
  }
  if (minsOfDay < 960) {
    return SHIFTS[1] // 08:00 - 15:59 -> 2. Vardiya (Gündüz)
  }
  return SHIFTS[2] // 16:00 - 23:59 -> 3. Vardiya (Akşam)
}

export function getShiftInfoByName(shiftName) {
  if (!shiftName) return SHIFTS[0]
  return (
    SHIFTS.find((s) => s.ad === shiftName) ||
    SHIFTS.find((s) => shiftName.includes(s.donem)) ||
    SHIFTS.find((s) => shiftName.startsWith(s.kisaAd)) ||
    SHIFTS[0]
  )
}

export function getWorkshopLiveStatus(nowInput = new Date()) {
  const now = parseLocalDate(nowInput)
  if (now.getDay() === 0) {
    return {
      isWorking: false,
      label: 'Pazar Tatili',
      sublabel: 'Atölye kapalı · Pzt 00:00 (1. Vardiya) başlar',
      tone: 'closed',
      time: formatTimeTR(now),
      day: getDayNameTR(now),
    }
  }

  const minsOfDay = now.getHours() * 60 + now.getMinutes()
  const shift = getShiftInfo(now)

  if (
    (minsOfDay >= 240 && minsOfDay < 270) ||
    (minsOfDay >= 750 && minsOfDay < 780) ||
    (minsOfDay >= 1170 && minsOfDay < 1200)
  ) {
    return {
      isWorking: false,
      label: 'Yemek Molası',
      sublabel: `${shift.kisaAd} · ${shift.molaAraligi}`,
      tone: 'break',
      time: formatTimeTR(now),
      day: getDayNameTR(now),
      shift,
    }
  }

  return {
    isWorking: true,
    label: shift.kisaAd,
    sublabel: shift.donem,
    tone: 'active',
    time: formatTimeTR(now),
    day: getDayNameTR(now),
    shift,
  }
}

/**
 * Dakika bazlı ilerleme algoritması:
 * - Pazar günleri tamamen kapalı (Pazartesi 00:00'a sarar)
 * - 04:00-04:30, 12:30-13:00 ve 19:30-20:00 yemek molalarını üretimden saymaz
 */
export function addWorkingMinutes(startDate, minutesToAdd) {
  const current = parseLocalDate(startDate)
  let remaining = Math.min(
    Math.max(0, Math.round(Number(minutesToAdd) || 0)),
    MAX_WORK_MINUTES
  )

  while (remaining > 0) {
    if (current.getDay() === 0) {
      current.setDate(current.getDate() + 1)
      current.setHours(0, 0, 0, 0)
      continue
    }

    const minsOfDay = current.getHours() * 60 + current.getMinutes()

    if (minsOfDay >= 240 && minsOfDay < 270) {
      current.setHours(4, 30, 0, 0)
      continue
    }
    if (minsOfDay >= 750 && minsOfDay < 780) {
      current.setHours(13, 0, 0, 0)
      continue
    }
    if (minsOfDay >= 1170 && minsOfDay < 1200) {
      current.setHours(20, 0, 0, 0)
      continue
    }

    current.setMinutes(current.getMinutes() + 1)
    remaining -= 1
  }

  return current
}

export function calculatePlanTotalMinutes(plan) {
  const kalan = Math.max(0, Math.round(Number(plan.uzerindekiKalanSureDk) || 0))
  const yerdekiAdet = Math.max(0, Math.round(Number(plan.yerdekiParcaSayisi) || 0))
  const parcaSuresi = Math.max(0, Math.round(Number(plan.parcaSuresiDk) || 0))
  return kalan + yerdekiAdet * parcaSuresi
}

export function calculatePlanTotalParts(plan) {
  const kalanVar = Math.max(0, Math.round(Number(plan.uzerindekiKalanSureDk) || 0)) > 0 ? 1 : 0
  const yerdekiAdet = Math.max(0, Math.round(Number(plan.yerdekiParcaSayisi) || 0))
  return kalanVar + yerdekiAdet
}

export function calculatePlanCompletion(startDate, { parcaSuresiDk, uzerindekiKalanSureDk, yerdekiParcaSayisi }) {
  const totalMinutes = calculatePlanTotalMinutes({
    parcaSuresiDk,
    uzerindekiKalanSureDk,
    yerdekiParcaSayisi,
  })
  const start = parseLocalDate(startDate)
  const end = addWorkingMinutes(start, totalMinutes)
  const shift = getShiftInfo(end, { isEndTimestamp: totalMinutes > 0 })

  return {
    baslangicZamani: toLocalISOString(start),
    tahminiBitisZamani: toLocalISOString(end),
    bitisVardiyasi: shift.ad,
    bitisVardiyaNo: shift.no,
    bitisGunAdi: getDayNameTR(end),
    bitisTarihStr: formatDateTR(end),
    bitisSaatDk: formatTimeTR(end),
    toplamSureDk: totalMinutes,
    toplamParcaAdedi: calculatePlanTotalParts({
      uzerindekiKalanSureDk,
      yerdekiParcaSayisi,
    }),
  }
}

export function generatePartSchedule(plan, job = null) {
  if (!plan) return []
  const items = []
  let cursor = parseLocalDate(plan.baslangicZamani)
  const kalan = Math.max(0, Math.round(Number(plan.uzerindekiKalanSureDk) || 0))
  const yerdekiAdet = Math.max(0, Math.round(Number(plan.yerdekiParcaSayisi) || 0))
  const parcaSuresi = Math.max(0, Math.round(Number(plan.parcaSuresiDk) || 0))

  let siraCounter = 1

  if (kalan > 0) {
    cursor = addWorkingMinutes(cursor, kalan)
    const shift = getShiftInfo(cursor, { isEndTimestamp: true })
    items.push({
      id: `${plan.id}-on-machine`,
      planId: plan.id,
      parcaNo: job?.parcaNo || 'Bilinmeyen Parça',
      parcaAdi: job?.parcaAdi || '',
      siraNo: siraCounter++,
      etiket: 'Tezgahtaki Parça',
      isTezgahtaki: true,
      sureDk: kalan,
      bitisTarihi: toLocalISOString(cursor),
      tarihStr: formatDateTR(cursor),
      gunAdi: getDayNameTR(cursor),
      vardiya: shift.ad,
      vardiyaKisa: shift.kisaAd,
      vardiyaNo: shift.no,
      saatDk: formatTimeTR(cursor),
    })
  }

  for (let i = 1; i <= yerdekiAdet; i += 1) {
    cursor = addWorkingMinutes(cursor, parcaSuresi)
    const shift = getShiftInfo(cursor, { isEndTimestamp: parcaSuresi > 0 })
    items.push({
      id: `${plan.id}-part-${i}`,
      planId: plan.id,
      parcaNo: job?.parcaNo || 'Bilinmeyen Parça',
      parcaAdi: job?.parcaAdi || '',
      siraNo: siraCounter++,
      etiket: `${i}. Parça`,
      isTezgahtaki: false,
      sureDk: parcaSuresi,
      bitisTarihi: toLocalISOString(cursor),
      tarihStr: formatDateTR(cursor),
      gunAdi: getDayNameTR(cursor),
      vardiya: shift.ad,
      vardiyaKisa: shift.kisaAd,
      vardiyaNo: shift.no,
      saatDk: formatTimeTR(cursor),
    })
  }

  return items
}

/**
 * Bir makinenin aktif + sıradaki iş kuyruğunu yeniden sıralar ve
 * "onceki_is_bitisi" olarak bağlı olan tüm işlerin başlangıç/bitiş saatlerini zincirleme günceller.
 */
export function recalculateMachineQueue(allPlans, machineId) {
  const nowISO = toLocalISOString(new Date())

  const otherPlans = allPlans.filter(
    (p) => p.machineId !== machineId || p.durum === 'tamamlandi'
  )

  const queuePlans = allPlans
    .filter((p) => p.machineId === machineId && p.durum !== 'tamamlandi')
    .sort((a, b) => {
      if ((a.siraNo || 0) !== (b.siraNo || 0)) {
        return (a.siraNo || 0) - (b.siraNo || 0)
      }
      return (a.olusturmaTarihi || '').localeCompare(b.olusturmaTarihi || '')
    })

  const recalculated = []

  for (let idx = 0; idx < queuePlans.length; idx += 1) {
    const plan = queuePlans[idx]
    const prevPlan = idx > 0 ? recalculated[idx - 1] : null
    const newSiraNo = idx + 1
    const newDurum = idx === 0 ? 'aktif' : 'sirada'

    let newBaslangicTipi = plan.baslangicTipi
    let newBaslangicZamani = plan.baslangicZamani

    if (idx === 0) {
      // Aktif işin önünde başka iş kalmadıysa önceki sabit başlangıcını koru
      if (newBaslangicTipi === 'onceki_is_bitisi') {
        newBaslangicTipi = 'ozel'
      }
    } else if (newBaslangicTipi === 'onceki_is_bitisi' && prevPlan) {
      newBaslangicZamani = prevPlan.tahminiBitisZamani
    }

    const uzerindekiKalan =
      newDurum === 'aktif' ? Math.max(0, Math.round(Number(plan.uzerindekiKalanSureDk) || 0)) : 0

    const calc = calculatePlanCompletion(newBaslangicZamani, {
      parcaSuresiDk: plan.parcaSuresiDk,
      uzerindekiKalanSureDk: uzerindekiKalan,
      yerdekiParcaSayisi: plan.yerdekiParcaSayisi,
    })

    const changed =
      plan.siraNo !== newSiraNo ||
      plan.durum !== newDurum ||
      plan.baslangicTipi !== newBaslangicTipi ||
      plan.baslangicZamani !== calc.baslangicZamani ||
      plan.tahminiBitisZamani !== calc.tahminiBitisZamani ||
      plan.bitisVardiyasi !== calc.bitisVardiyasi ||
      plan.uzerindekiKalanSureDk !== uzerindekiKalan

    recalculated.push({
      ...plan,
      siraNo: newSiraNo,
      durum: newDurum,
      uzerindekiKalanSureDk: uzerindekiKalan,
      baslangicTipi: newBaslangicTipi,
      baslangicZamani: calc.baslangicZamani,
      tahminiBitisZamani: calc.tahminiBitisZamani,
      bitisVardiyasi: calc.bitisVardiyasi,
      guncellemeTarihi: changed ? nowISO : plan.guncellemeTarihi || nowISO,
    })
  }

  return [...otherPlans, ...recalculated]
}

/**
 * Bir planın şu anki zamana göre yaklaşık ilerleme yüzdesini hesaplar (görsel destek için)
 */
export function getPlanLiveProgress(plan, nowInput = new Date()) {
  if (!plan || plan.durum !== 'aktif') return null
  const now = parseLocalDate(nowInput)
  const start = parseLocalDate(plan.baslangicZamani)
  const end = parseLocalDate(plan.tahminiBitisZamani)
  if (now <= start) return 0
  if (now >= end) return 100
  const totalSpan = end.getTime() - start.getTime()
  if (totalSpan <= 0) return 100
  return Math.min(99, Math.max(1, Math.round(((now.getTime() - start.getTime()) / totalSpan) * 100)))
}
