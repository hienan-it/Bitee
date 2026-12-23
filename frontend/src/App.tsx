import { useCallback, useState } from 'react'
import type { Room } from './api/types'
import { SessionEnd } from './session/SessionEnd'
import { StartScreen } from './session/StartScreen'
import { clearSession, loadSession, saveSession, type StoredSession } from './session/storage'
import { SwipeScreen } from './swipe/SwipeScreen'

/** Solo flow: start → swipe → end. A session in progress is resumed after a reload. */
function App() {
  const [session, setSession] = useState<StoredSession | null>(loadSession)
  const [finished, setFinished] = useState<Room | null>(null)

  const start = useCallback((next: StoredSession) => {
    saveSession(next)
    setFinished(null)
    setSession(next)
  }, [])

  const restart = useCallback(() => {
    clearSession()
    setFinished(null)
    setSession(null)
  }, [])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col items-center justify-center px-4 py-6">
      {finished ? (
        <SessionEnd room={finished} onRestart={restart} />
      ) : session ? (
        <SwipeScreen
          key={session.code}
          code={session.code}
          memberId={session.memberId}
          memberToken={session.memberToken}
          onFinished={setFinished}
          onRestart={restart}
        />
      ) : (
        <StartScreen onStarted={start} />
      )}
    </main>
  )
}

export default App
