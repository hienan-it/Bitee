import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PHOTO_CREDIT, dish } from '../test/fixtures'
import { fakeApi } from '../test/fakeApi'
import { renderWithClient } from '../test/render'
import { ImageCreditsScreen } from './ImageCreditsScreen'

const DISHES = [
  dish(1, 'Phở bò', { imageCredit: PHOTO_CREDIT }),
  dish(2, 'Chả cá', { imageCredit: { ...PHOTO_CREDIT, author: null, license: 'Public domain', licenseUrl: null } }),
  dish(3, 'Xôi xéo'),
]

describe('ImageCreditsScreen', () => {
  it('lists every credited photo with its author, licence and source, skipping placeholders', async () => {
    fakeApi({ 'GET /dishes': () => ({ body: DISHES }) })
    renderWithClient(<ImageCreditsScreen onBack={vi.fn()} />)

    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(screen.queryByText('Xôi xéo')).not.toBeInTheDocument()

    const pho = within(items[0])
    expect(pho.getByText('Phở bò')).toBeInTheDocument()
    expect(pho.getByText(/Beelerb/)).toBeInTheDocument()
    expect(pho.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', PHOTO_CREDIT.licenseUrl)
    expect(pho.getByRole('link', { name: 'Nguồn' })).toHaveAttribute('href', PHOTO_CREDIT.sourceUrl)

    const chaCa = within(items[1])
    expect(chaCa.getByText(/Không rõ tác giả · Public domain/)).toBeInTheDocument()
    expect(chaCa.queryByRole('link', { name: 'Public domain' })).not.toBeInTheDocument()
  })

  it('goes back', async () => {
    fakeApi({ 'GET /dishes': () => ({ body: DISHES }) })
    const onBack = vi.fn()
    renderWithClient(<ImageCreditsScreen onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))

    expect(onBack).toHaveBeenCalled()
  })

  it('says so when the list cannot be loaded', async () => {
    fakeApi({ 'GET /dishes': () => ({ status: 503, body: { code: 'UNAVAILABLE', message: 'down' } }) })
    renderWithClient(<ImageCreditsScreen onBack={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được danh sách ảnh')
  })
})
