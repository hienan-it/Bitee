import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

/**
 * Tells the user the phone has no connection. Queries refetch by themselves when it comes back
 * (TanStack Query's refetchOnReconnect), so there is nothing to press.
 */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine)
  if (online) return null
  return (
    <p role="status" className="mb-4 w-full rounded-xl bg-amber-100 px-3 py-2 text-center text-sm text-amber-900">
      Bạn đang offline. Kết nối lại để tiếp tục.
    </p>
  )
}
