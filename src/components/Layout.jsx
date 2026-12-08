import { useEffect, useRef, useState } from 'react'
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

function shouldIgnoreSwipe(target) {
  if (!(target instanceof Element)) return false
  if (target.closest('[role="dialog"], input, select, textarea, [data-no-swipe]')) {
    return true
  }

  let el = target
  while (el && el !== document.body) {
    if (el.scrollWidth > el.clientWidth + 2) {
      const style = window.getComputedStyle(el)
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true
      }
    }
    el = el.parentElement
  }
  return false
}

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
  const [dragX, setDragX] = useState(0)
  const [slideDir, setSlideDir] = useState(null) // 'left' | 'right' | null
  const swipeRef = useRef({
    active: false,
    locked: null, // 'horizontal' | 'vertical' | null
    startX: 0,
    startY: 0,
    startTime: 0,
  })

  const currentTabIndex = TABS.findIndex((t) => t.id === activeTab)

  const navigateToTab = (nextTabId, direction = null) => {
    if (nextTabId === activeTab) return
    setSlideDir(direction)
    onChangeTab(nextTabId)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return
    if (shouldIgnoreSwipe(e.target)) return
    const touch = e.touches[0]
    swipeRef.current = {
      active: true,
      locked: null,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: Date.now(),
    }
  }

  const handleTouchMove = (e) => {
    const state = swipeRef.current
    if (!state.active || e.touches.length !== 1) return

    const touch = e.touches[0]
    const dx = touch.clientX - state.startX
    const dy = touch.clientY - state.startY

    if (!state.locked) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      if (Math.abs(dy) > Math.abs(dx) * 0.85) {
        state.locked = 'vertical'
        state.active = false
        setDragX(0)
        return
      }
      if (Math.abs(dx) > Math.abs(dy) * 1.2) {
        state.locked = 'horizontal'
      } else {
        return
      }
    }

    if (state.locked === 'horizontal') {
      const goingNext = dx < 0
      const atEdge =
        (goingNext && currentTabIndex >= TABS.length - 1) ||
        (!goingNext && currentTabIndex <= 0)
      const damping = atEdge ? 0.14 : 0.38
      const clamped = Math.max(-52, Math.min(52, dx * damping))
      setDragX(clamped)
    }
  }

  const handleTouchEnd = (e) => {
    const state = swipeRef.current
    if (!state.active) {
      setDragX(0)
      return
    }

    const touch = e.changedTouches[0]
    const dx = touch ? touch.clientX - state.startX : 0
    const dy = touch ? touch.clientY - state.startY : 0
    const elapsed = Date.now() - state.startTime
    const wasHorizontal = state.locked === 'horizontal'

    state.active = false
    state.locked = null
    setDragX(0)

    if (!wasHorizontal) return

    const isStrongSwipe = Math.abs(dx) >= 58 || (Math.abs(dx) >= 34 && elapsed < 260)
    if (!isStrongSwipe || Math.abs(dx) < Math.abs(dy) * 1.35) return

    if (dx < 0 && currentTabIndex < TABS.length - 1) {
      navigateToTab(TABS[currentTabIndex + 1].id, 'right')
    } else if (dx > 0 && currentTabIndex > 0) {
      navigateToTab(TABS[currentTabIndex - 1].id, 'left')
    }
  }

  const handleTouchCancel = () => {
    swipeRef.current.active = false
    swipeRef.current.locked = null
    setDragX(0)
  }

  const slideAnimClass =
    slideDir === 'right'
      ? 'animate-slide-from-right'
      : slideDir === 'left'
        ? 'animate-slide-from-left'
        : ''

  return (
    <div className="min-h-dvh flex flex-col bg-[#e5eaf0] text-slate-900">
      {/* Üst Bar (Hem mobil hem masaüstü) */}
      <header className="sticky top-0 z-30 border-b border-slate-300/80 bg-white/95 backdrop-blur-md shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="mx-auto flex h-14 md:h-16 max-w-5xl items-center justify-between gap-3 px-4">
          {/* Logo & Başlık */}
          <button
            type="button"
            onClick={() => navigateToTab('plan')}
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
                  onClick={() => navigateToTab(tab.id)}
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

      {/* Ana İçerik (Mobilde sağa/sola kaydırma destekli) */}
      <main
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className="mx-auto w-full max-w-5xl flex-1 px-3.5 pt-4 pb-28 md:px-6 md:pt-6 md:pb-10 touch-pan-y overflow-x-clip"
      >
        <div
          key={activeTab}
          className={slideAnimClass}
          style={
            dragX !== 0
              ? { transform: `translateX(${dragX}px)`, transition: 'none' }
              : { transition: 'transform 160ms ease-out' }
          }
        >
          {children}
        </div>
      </main>

      {/* Mobil Alt Navigasyon Çubuğu */}
      <nav
        aria-label="Mobil Navigasyon"
        className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-300/80 bg-white/95 backdrop-blur-md md:hidden pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.08)]"
      >
        <div className="grid grid-cols-4 px-1 pt-1.5">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateToTab(tab.id)}
                className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-400 active:bg-slate-100'
                }`}
              >
                <span
                  className={`text-[11px] leading-none ${
                    isActive ? 'font-bold text-slate-900' : 'font-medium text-slate-500'
                  }`}
                >
                  {tab.label}
                </span>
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
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
