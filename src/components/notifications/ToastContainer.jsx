import { useNotificationStore } from '../../stores/notificationStore'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'

const ICONS = {
  success: <CheckCircle size={16} className="text-em3" />,
  error:   <AlertCircle size={16} className="text-red-400" />,
  info:    <Info        size={16} className="text-blue-400" />,
}

const BORDERS = {
  success: 'border-em',
  error:   'border-red-400',
  info:    'border-blue-400',
}

export default function ToastContainer() {
  const toasts       = useNotificationStore(s => s.toasts)
  const dismissToast = useNotificationStore(s => s.dismissToast)

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`flex items-center gap-3 bg-card border ${BORDERS[t.type] ?? 'border-border'} rounded-xl px-4 py-3 shadow-xl min-w-[240px] max-w-xs animate-fade-in`}
        >
          {ICONS[t.type]}
          <div className="flex-1">
            <div className="text-[13px] font-semibold text-tx">{t.title}</div>
            {t.message && <div className="text-[12px] text-tx2 mt-0.5">{t.message}</div>}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-tx3 hover:text-tx transition-colors ml-1"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
