import { useCallback, useState } from 'react'
import type { Room, RoomFilters } from './api/types'
import { FilterScreen } from './filters/FilterScreen'
import { NO_FILTERS } from './filters/filters'
import { ResultScreen } from './result/ResultScreen'
import { clearSession, loadSession, saveSession, type StoredSession } from './session/storage'
import { SwipeScreen } from './swipe/SwipeScreen'

/** Solo flow: filters → swipe → result. A session in progress is resumed after a reload. */
function App() {
  const [session, setSession] = useState<StoredSession | null>(loadSession)
  const [finished, setFinished] = useState<Room | null>(null)
  const [filters, setFilters] = useState<RoomFilters>(NO_FILTERS)

  const start = useCallback((next: StoredSession) => {
    saveSession(next)
    setFinished(null)
    setSession(next)
  }, [])

  /** Back to the filter screen, with `previous` filters chosen. */
  const backToFilters = useCallback((previous: RoomFilters = NO_FILTERS) => {
    clearSession()
    setFilters(previous)
    setFinished(null)
    setSession(null)
  }, [])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col items-center justify-center px-4 py-6">
      {finished ? (
        <ResultScreen room={finished} onStarted={start} onChangeFilters={backToFilters} />
      ) : session ? (
        <SwipeScreen
          key={session.code}
          code={session.code}
          memberId={session.memberId}
          memberToken={session.memberToken}
          onFinished={setFinished}
          onRestart={() => backToFilters()}
        />
      ) : (
        <FilterScreen key={JSON.stringify(filters)} initialFilters={filters} onStarted={start} />
      )}
    </main>
  )
}

export default App
