import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const toastIcons = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
}

function Toast({ item, onDismiss }) {
  const Icon = toastIcons[item.type]
  const isUrgent = item.type === 'error' || item.type === 'warning'

  return (
    <div
      className={`app-toast app-toast-${item.type} ${item.exiting ? 'is-exiting' : ''}`}
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <Icon className="app-toast-icon" size={18} aria-hidden="true" />
      <span className="app-toast-message">{item.message}</span>
      <button
        className="app-toast-dismiss"
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(item.id)}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  )
}

export default Toast
