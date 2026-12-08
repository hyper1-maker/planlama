import { useRef } from 'react'
import {
  CalendarOff,
  Clock,
  Database,
  Download,
  Info,
  Link2,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react'
import ShiftBadge from '../components/ui/ShiftBadge'
import { SHIFTS } from '../utils/calculator'

export default function SettingsPage({
  machines,
  jobs,
  plans,
  onExportJSON,
  onImportJSON,
  onLoadSampleData,
  onResetAllData,
}) {
  const fileInputRef = useRef(null)

  const activeCount = plans.filter((p) => p.durum === 'aktif').length
  const queuedCount = plans.filter((p) => p.durum === 'sirada').length
  const completedCount = plans.filter((p) => p.durum === 'tamamlandi').length

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      onImportJSON(String(reader.result || ''))
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    reader.readAsText(file, 'utf-8')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
          Ayarlar & Referanslar
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Çalışma düzeni kuralları, vardiya tablosu ve tarayıcı veri yönetimi
        </p>
      </div>

      {/* Vardiya ve Mola Referans Tablosu */}
      <section className="rounded-2xl border border-slate-300/80 bg-white overflow-hidden shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
        <div className="flex items-center gap-2 border-b border-slate-200/90 bg-slate-100/80 px-4 py-3.5">
          <Clock className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Vardiya ve Yemek Molası Referans Tablosu
          </h2>
        </div>

        {/* Mobil Kart Görünümü */}
        <div className="divide-y divide-slate-100 sm:hidden">
          {SHIFTS.map((shift) => (
            <div key={shift.no} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <ShiftBadge shiftNo={shift.no} />
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  Net: {shift.netSaat} ({shift.netDk} dk)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <div className="text-slate-500">Vardiya Saatleri</div>
                  <div className="mt-0.5 font-semibold text-slate-900">{shift.saatAraligi}</div>
                </div>
                <div className="rounded-xl bg-amber-50/70 px-3 py-2">
                  <div className="text-amber-800">Yemek Molası</div>
                  <div className="mt-0.5 font-semibold text-amber-950">
                    {shift.molaAraligi} ({shift.molaDk} dk)
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Masaüstü Tablo Görünümü */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3">Vardiya Adı</th>
                <th className="px-4 py-3">Başlangıç - Bitiş</th>
                <th className="px-4 py-3">Yemek Molası (Üretim Durur)</th>
                <th className="px-4 py-3 text-right">Net Çalışma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {SHIFTS.map((shift) => (
                <tr key={shift.no}>
                  <td className="px-4 py-3">
                    <ShiftBadge shiftNo={shift.no} />
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{shift.saatAraligi}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {shift.molaAraligi}{' '}
                    <span className="text-slate-400">({shift.molaDk} dk)</span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {shift.netSaat} <span className="text-xs font-normal text-slate-500">({shift.netDk} dk)</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tatil ve Hesaplama Kuralı Özeti */}
      <section className="rounded-2xl border border-slate-300/80 bg-white overflow-hidden shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
        <div className="flex items-center gap-2 border-b border-slate-200/90 bg-slate-100/80 px-4 py-3.5">
          <Info className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Tatil ve Hesaplama Kuralları
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 text-xs sm:text-sm text-slate-600">
          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-100/75 p-3">
            <CalendarOff className="h-4 w-4 shrink-0 text-slate-700 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900">Hafta Başlangıcı ve Pazar Tatili</div>
              <p className="mt-0.5 leading-relaxed">
                Hafta, Pazartesi <span className="font-medium text-slate-800">00:00</span>&apos;da{' '}
                <span className="font-medium text-slate-800">1. Vardiya (Gece)</span> ile başlar ve Cumartesi{' '}
                <span className="font-medium text-slate-800">16:00-00:00 (3. Vardiya)</span> sonunda biter. Pazar günü atölye tamamen kapalıdır.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-100/75 p-3">
            <Clock className="h-4 w-4 shrink-0 text-slate-700 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900">Dakika Bazlı Mola Atlaması</div>
              <p className="mt-0.5 leading-relaxed">
                Hesaplama motoru dakika bazlı ilerler; 04:00-04:30, 12:30-13:00 ve 19:30-20:00 yemek molaları üretim süresinden düşülmeden otomatik atlanır.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-100/75 p-3">
            <Link2 className="h-4 w-4 shrink-0 text-slate-700 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900">Zincirleme İş Kuyruğu</div>
              <p className="mt-0.5 leading-relaxed">
                &ldquo;Önceki İşin Bitişinden Başlat&rdquo; ile eklenen işler birbirine bağlıdır. Önceki iş düzenlendiğinde veya silindiğinde sıradaki tüm işlerin saatleri otomatik güncellenir.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-100/75 p-3">
            <Lock className="h-4 w-4 shrink-0 text-slate-700 mt-0.5" />
            <div>
              <div className="font-semibold text-slate-900">Sabitlenen Zamanlar</div>
              <p className="mt-0.5 leading-relaxed">
                Kaydedilen planların başlangıç ve tahmini bitiş saatleri tarayıcı hafızasında sabitlenir; uygulama daha sonra açıldığında güncel saate göre kaymaz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Veri Yönetimi */}
      <section className="rounded-2xl border border-slate-300/80 bg-white overflow-hidden shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
        <div className="flex items-center gap-2 border-b border-slate-200/90 bg-slate-100/80 px-4 py-3.5">
          <Database className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            Veri Yönetimi (Tarayıcı Hafızası)
          </h2>
        </div>

        <div className="p-4 space-y-4">
        {/* Kayıt Özeti */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
          <div className="rounded-xl border border-slate-200/80 bg-slate-100/80 p-2.5">
            <div className="text-lg font-bold text-slate-900">{machines.length}</div>
            <div className="text-[11px] text-slate-500">Makine</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-100/80 p-2.5">
            <div className="text-lg font-bold text-slate-900">{jobs.length}</div>
            <div className="text-[11px] text-slate-500">İş / Parça</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-100/80 p-2.5">
            <div className="text-lg font-bold text-slate-900">{activeCount + queuedCount}</div>
            <div className="text-[11px] text-slate-500">Aktif + Sırada</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-100/80 p-2.5">
            <div className="text-lg font-bold text-slate-900">{completedCount}</div>
            <div className="text-[11px] text-slate-500">Tamamlanan</div>
          </div>
        </div>

        {/* Aksiyon Butonları */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onExportJSON}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            <Download className="h-4 w-4" />
            <span>Yedekle (JSON Dışa Aktar)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span>Geri Yükle (JSON İçe Aktar)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadSampleData}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Database className="h-4 w-4" />
            <span>Örnek Atölye Verisi Yükle</span>
          </button>

          <button
            type="button"
            onClick={onResetAllData}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 active:bg-rose-200 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Tüm Verileri Sıfırla</span>
          </button>
        </div>
        </div>
      </section>
    </div>
  )
}
