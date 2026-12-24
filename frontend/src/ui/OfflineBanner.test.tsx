import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { OfflineBanner } from './OfflineBanner'

function goOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  })
}

describe('OfflineBanner', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows only while the phone is offline', () => {
    render(<OfflineBanner />)
    expect(screen.queryByText(/offline/)).not.toBeInTheDocument()

    goOnline(false)
    expect(screen.getByRole('status')).toHaveTextContent('Bạn đang offline')

    goOnline(true)
    expect(screen.queryByText(/offline/)).not.toBeInTheDocument()
  })
})
