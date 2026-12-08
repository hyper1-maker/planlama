import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
        ? Info
        : CheckCircle2

  const toneClass =
    toast.type === 'error'
      ? 'bg-rose-900 text-white border-rose-700'
      : 'bg-slate-900 text-white border-slate-700'

  return (
    <div className="fixed left-3 right-3 bottom-24 md:bottom-6 sm:left-auto sm:right-6 sm:max-w-sm z-50 pointer-events-none">
      <div
        className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 shadow-lg animate-sheet-up ${toneClass}`}
        role="status"
      >
        <Icon className="h-4 w-4 shrink-0 text-emerald-400" />
        <p className="flex-1 text-sm font-medium leading-snug">{toast.message}</p>
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={() => {
              toast.onAction()
              onDismiss()
            }}
            className="min-h-[36px] rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25 transition-colors"
          >
            {toast.actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Bildirimi kapat"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
