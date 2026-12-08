import { AlertTriangle } from 'lucide-react'
import ModalSheet from './ModalSheet'

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  warningNote,
  confirmLabel = 'Onayla',
  cancelLabel = 'Vazgeç',
  variant = 'danger',
}) {
  const isDanger = variant === 'danger'

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="sm:max-w-md"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] w-full sm:w-auto rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm?.()
              onClose?.()
            }}
            className={`min-h-[44px] w-full sm:w-auto rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-colors ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
                : 'bg-slate-900 hover:bg-slate-800 active:bg-slate-950'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        {warningNote && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>{warningNote}</span>
          </div>
        )}
      </div>
    </ModalSheet>
  )
}
