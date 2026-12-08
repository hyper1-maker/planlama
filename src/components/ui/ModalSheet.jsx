import { useEffect } from 'react'
import { X } from 'lucide-react'

export default function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'sm:max-w-lg',
}) {
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div
        className={`relative z-10 flex w-full ${maxWidthClass} max-h-[92dvh] flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200/80 animate-sheet-up overflow-hidden`}
      >
        {/* Mobilde tutamaç çubuğu */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Başlık */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs sm:text-sm text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 transition-colors -mr-1.5 -mt-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* İçerik */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">{children}</div>

        {/* Sabit alt alan */}
        {footer && (
          <div className="border-t border-slate-100 bg-slate-50/90 px-4 py-3 sm:px-5 pb-safe">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
