import { useToast } from '../../hooks/useToast.js'
import Toast from './Toast.jsx'
import './Toast.css'

function ToastViewport({ className = '' }) {
  const { toasts, dismissToast } = useToast()

  return (
    <div className={`toast-viewport ${className}`} role="region" aria-label="Notifications">
      {toasts.map((item) => (
        <Toast key={item.id} item={item} onDismiss={dismissToast} />
      ))}
    </div>
  )
}

export default ToastViewport
