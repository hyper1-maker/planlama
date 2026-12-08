import { useEffect, useState } from 'react'
import {
  CalendarClock,
  Cog,
  Cpu,
  Layers,
  SlidersHorizontal,
} from 'lucide-react'
import { getWorkshopLiveStatus } from '../utils/calculator'

const TABS = [
  { id: 'plan', label: 'Plan', fullLabel: 'Üretim Planı', icon: Layers },
  { id: 'schedule', label: 'Takvim', fullLabel: 'Parça Takvimi', icon: CalendarClock },
  { id: 'definitions', label: 'Tanımlar', fullLabel: 'Tanımlar', icon: Cpu },
  { id: 'settings', label: 'Ayarlar', fullLabel: 'Ayarlar', icon: SlidersHorizontal },
]

function LiveStatusPill() {
  const [status, setStatus] = useState(() => getWorkshopLiveStatus(new Date()))

  useEffect(() => {
    const id = setInterval(() => {
      setStatus(getWorkshopLiveStatus(new Date()))
    }, 15000)
    return () => clearInterval(id)
  }, [])

  const dotClass =
    status.tone === 'active'
      ? 'bg-emerald-500'
      : status.tone === 'break'
        ? 'bg-amber-500'
        : 'bg-slate-400'

  const pillClass =
    status.tone === 'active'
      ? 'bg-emerald-50/90 text-emerald-900 border-emerald-200'
      : status.tone === 'break'
        ? 'bg-amber-50/90 text-amber-900 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tabular-nums ${pillClass}`}
      title={`${status.day} · ${status.sublabel}`}
    >
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
      <span>{status.label}</span>
      <span className="text-slate-400">·</span>
      <span className="font-semibold">{status.time}</span>
    </div>
  )
}

export default function Layout({ activeTab, onChangeTab, activeMachineCount, children }) {
  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-900">
      {/* Üst Bar (Hem mobil hem masaüstü) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 md:h-16 max-w-5xl items-center justify-between gap-3 px-4">
          {/* Logo & Başlık */}
          <button
            type="button"
            onClick={() => onChangeTab('plan')}
            className="flex items-center gap-2.5 text-left min-h-[44px]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <Cog className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm sm:text-base font-bold tracking-tight text-slate-900 leading-tight">
                CNC Atölye
              </div>
              <div className="text-[11px] text-slate-500 leading-tight hidden sm:block">
                İmalat Planlama
              </div>
            </div>
          </button>

          {/* Masaüstü Sekme Menüsü */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 p-1" aria-label="Ana Menü">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeTab(tab.id)}
                  className={`flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.fullLabel}</span>
                  {tab.id === 'plan' && activeMachineCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-slate-900 px-1.5 py-0.2 text-[11px] font-semibold text-white tabular-nums">
                      {activeMachineCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Canlı Vardiya / Saat Göstergesi */}
          <LiveStatusPill />
        </div>
      </header>

      {/* Ana İçerik */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-4 pb-24 md:px-6 md:pt-6 md:pb-10">
        {children}
      </main>

      {/* Mobil Alt Navigasyon Çubuğu */}
      <nav
        aria-label="Mobil Navigasyon"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-md md:hidden pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.04)]"
      >
        <div className="grid grid-cols-4 px-1 pt-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-400 active:bg-slate-100'
                }`}
              >
                <div
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-slate-900 text-white' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.9} />
                  {tab.id === 'plan' && activeMachineCount > 0 && !isActive && (
                    <span className="absolute -top-0.5 right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white tabular-nums">
                      {activeMachineCount}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] leading-none ${
                    isActive ? 'font-semibold text-slate-900' : 'font-medium text-slate-500'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
