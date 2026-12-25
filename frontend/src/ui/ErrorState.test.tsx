import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { ErrorState } from './ErrorState'

describe('ErrorState', () => {
  it.each([
    ['no response', new ApiError(0, 'NETWORK_ERROR', '')],
    ['a server error', new ApiError(503, 'HTTP_503', '')],
  ])('offers a retry after %s', (_, error) => {
    const onRetry = vi.fn()
    render(<ErrorState error={error} onRetry={onRetry} />)

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(onRetry).toHaveBeenCalled()
  })

  it('offers only the way out when trying again cannot help', () => {
    const onRestart = vi.fn()
    render(
      <ErrorState error={new ApiError(410, 'ROOM_EXPIRED', '')} onRetry={vi.fn()} onRestart={onRestart} />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Phiên quẹt đã hết hạn.')
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu lại' }))
    expect(onRestart).toHaveBeenCalled()
  })
})
