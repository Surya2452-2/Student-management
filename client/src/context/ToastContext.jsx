import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToastContext } from './ToastContext.js'

const supportedTypes = new Set(['success', 'error', 'warning', 'info'])
const defaultDuration = 1500
const exitDuration = 210
const visibleLimit = 3

function clearTimers(timerMap, id) {
  const timers = timerMap.current.get(id)
  if (!timers) return
  if (timers.dismiss) clearTimeout(timers.dismiss)
  if (timers.remove) clearTimeout(timers.remove)
  timerMap.current.delete(id)
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const toastsRef = useRef([])
  const timersRef = useRef(new Map())
  const sequenceRef = useRef(0)

  const removeToast = useCallback((id) => {
    clearTimers(timersRef, id)
    const updated = toastsRef.current.filter((toast) => toast.id !== id)
    toastsRef.current = updated
    setToasts(updated)
  }, [])

  const dismissToast = useCallback((id) => {
    const current = toastsRef.current.find((toast) => toast.id === id)
    if (!current || current.exiting) return

    const timers = timersRef.current.get(id)
    if (timers?.dismiss) clearTimeout(timers.dismiss)

    const updated = toastsRef.current.map((toast) => (
      toast.id === id ? { ...toast, exiting: true } : toast
    ))
    toastsRef.current = updated
    setToasts(updated)

    const remove = setTimeout(() => removeToast(id), exitDuration)
    timersRef.current.set(id, { dismiss: null, remove })
  }, [removeToast])

  const showToast = useCallback(({ type = 'info', message, duration = defaultDuration, id: requestedId } = {}) => {
    const text = typeof message === 'string' ? message.trim() : ''
    if (!text) return null

    const id = requestedId || `toast-${Date.now()}-${++sequenceRef.current}`
    clearTimers(timersRef, id)

    const safeType = supportedTypes.has(type) ? type : 'info'
    const safeDuration = Number.isFinite(duration)
      ? Math.min(Math.max(duration, 1000), 2000)
      : defaultDuration
    const notification = { id, type: safeType, message: text, exiting: false }
    const next = [notification, ...toastsRef.current.filter((toast) => toast.id !== id)]
    const visible = next.slice(0, visibleLimit)

    for (const removed of next.slice(visibleLimit)) {
      clearTimers(timersRef, removed.id)
    }

    toastsRef.current = visible
    setToasts(visible)
    const dismiss = setTimeout(() => dismissToast(id), safeDuration)
    timersRef.current.set(id, { dismiss, remove: null })
    return id
  }, [dismissToast])

  useEffect(() => () => {
    for (const timers of timersRef.current.values()) {
      if (timers.dismiss) clearTimeout(timers.dismiss)
      if (timers.remove) clearTimeout(timers.remove)
    }
    timersRef.current.clear()
  }, [])

  const value = useMemo(
    () => ({ toasts, showToast, dismissToast }),
    [toasts, showToast, dismissToast],
  )

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}
