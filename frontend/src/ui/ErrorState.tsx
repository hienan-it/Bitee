import { errorMessage, isRetryable } from '../api/messages'

interface ErrorStateProps {
  error: unknown
  /** Offered when the error may go away by itself (network, server error). */
  onRetry?: () => void
  /** A way out that always works, e.g. back to the filter screen. */
  onRestart?: () => void
  restartLabel?: string
}

/** A failed load: what went wrong in Vietnamese, and what the user can do about it. */
export function ErrorState({ error, onRetry, onRestart, restartLabel = 'Bắt đầu lại' }: ErrorStateProps) {
  const retry = onRetry && isRetryable(error)
  return (
    <div role="alert" className="flex w-full flex-col items-center gap-3 py-8 text-center">
      <p className="text-red-700">{errorMessage(error)}</p>
      <div className="flex w-full max-w-xs flex-col gap-2">
        {retry && (
          <button type="button" onClick={onRetry} className="min-h-11 rounded-xl bg-gray-900 font-medium text-white">
            Thử lại
          </button>
        )}
        {onRestart && (
          <button type="button" onClick={onRestart} className="min-h-11 rounded-xl border border-gray-300">
            {restartLabel}
          </button>
        )}
      </div>
    </div>
  )
}
