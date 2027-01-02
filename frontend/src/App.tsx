import { useCallback, useEffect, useState } from 'react'
import type { Dish, Room, RoomFilters } from './api/types'
import { BasketButton } from './basket/BasketButton'
import { BasketDialog } from './basket/BasketDialog'
import { useBasket } from './basket/useBasket'
import { useChooseFromBasket } from './basket/useChooseFromBasket'
import { ImageCreditsScreen } from './credits/ImageCreditsScreen'
import { FilterScreen } from './filters/FilterScreen'
import { NO_FILTERS } from './filters/filters'
import { OfflineBanner } from './ui/OfflineBanner'
import { ResultScreen } from './result/ResultScreen'
import { clearSession, loadSession, saveSession, type StoredSession } from './session/storage'
import { SwipeScreen } from './swipe/SwipeScreen'

/**
 * Solo flow: filters → swipe → result. A session in progress is resumed after a reload.
 * The image credits screen is reached from the filter screen, the basket from every other one.
 */
function App() {
  const [session, setSession] = useState<StoredSession | null>(loadSession)
  const [finished, setFinished] = useState<Room | null>(null)
  const [filters, setFilters] = useState<RoomFilters>(NO_FILTERS)
  const [showCredits, setShowCredits] = useState(false)
  const [openBasket, setOpenBasket] = useState<{ waiting: Dish | null } | null>(null)
  const basket = useBasket()
  const settleBasket = basket.settle
  const view = finished ? 'result' : session ? 'swipe' : showCredits ? 'credits' : 'filters'

  // A new screen starts at the top, not at the scroll position of the previous one.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  /** A Match empties the basket; a deck that ran out keeps it, to choose from. */
  const finish = useCallback(
    (room: Room) => {
      if (room.status === 'MATCHED') settleBasket(room.matchedDish)
      setFinished(room)
    },
    [settleBasket],
  )

  const choose = useChooseFromBasket(session, (room, usedSession) => {
    saveSession(usedSession)
    setSession(usedSession)
    setOpenBasket(null)
    finish(room)
  })

  const showBasket = useCallback((waiting?: Dish) => setOpenBasket({ waiting: waiting ?? null }), [])
  const closeBasket = () => {
    choose.reset()
    setOpenBasket(null)
  }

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
      <OfflineBanner />
      {finished ? (
        <ResultScreen
          room={finished}
          basketCount={basket.dishes.length}
          onOpenBasket={showBasket}
          onStarted={start}
          onChangeFilters={backToFilters}
        />
      ) : session ? (
        <SwipeScreen
          key={session.code}
          code={session.code}
          memberId={session.memberId}
          memberToken={session.memberToken}
          basket={basket}
          paused={openBasket !== null}
          onOpenBasket={showBasket}
          onFinished={finish}
          onRestart={() => backToFilters()}
        />
      ) : showCredits ? (
        <ImageCreditsScreen onBack={() => setShowCredits(false)} />
      ) : (
        <>
          {basket.dishes.length + basket.previous.length > 0 && (
            <div className="mb-3 self-end">
              <BasketButton count={basket.dishes.length} limited={basket.limited} onClick={() => showBasket()} />
            </div>
          )}
          <FilterScreen key={JSON.stringify(filters)} initialFilters={filters} onStarted={start} />
          <button
            type="button"
            onClick={() => setShowCredits(true)}
            className="mt-4 min-h-11 text-sm text-gray-500 underline"
          >
            Nguồn ảnh
          </button>
        </>
      )}
      {openBasket && (
        <BasketDialog
          dishes={basket.dishes}
          previous={basket.previous}
          waiting={basket.isFull ? openBasket.waiting : null}
          limited={basket.limited}
          isChoosing={choose.isPending}
          error={choose.error}
          onRemove={basket.remove}
          onRestore={basket.restore}
          onLimitedChange={basket.setLimited}
          onChoose={(dish) => choose.mutate(dish)}
          onClose={closeBasket}
        />
      )}
    </main>
  )
}

export default App
