import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the app name and tagline', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Bitee' })).toBeInTheDocument()
    expect(screen.getByText('Quẹt món, chọn ăn gì trong 2 phút.')).toBeInTheDocument()
  })
})
