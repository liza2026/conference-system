import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ListToolbar from './ListToolbar'

function setup(over: Partial<React.ComponentProps<typeof ListToolbar>> = {}) {
  const handlers = { onSearch: vi.fn(), onSortBy: vi.fn(), onOrder: vi.fn() }
  render(<ListToolbar search="" sortBy="updatedAt" order="desc" {...handlers} {...over} />)
  return handlers
}

describe('ListToolbar', () => {
  it('ввод в поиск передаёт текст наружу', () => {
    const { onSearch } = setup()

    fireEvent.change(screen.getByLabelText('Поиск'), { target: { value: 'насос' } })

    expect(onSearch).toHaveBeenCalledWith('насос')
  })

  it('выбор поля сортировки передаёт его наружу', async () => {
    const { onSortBy } = setup()

    await userEvent.selectOptions(screen.getByRole('combobox'), 'status')

    expect(onSortBy).toHaveBeenCalledWith('status')
  })

  it('кнопка порядка переключает убывание на возрастание', async () => {
    const { onOrder } = setup({ order: 'desc' })

    await userEvent.click(screen.getByRole('button', { name: 'По убыванию' }))

    expect(onOrder).toHaveBeenCalledWith('asc')
  })

  it('и возрастание на убывание', async () => {
    const { onOrder } = setup({ order: 'asc' })

    await userEvent.click(screen.getByRole('button', { name: 'По возрастанию' }))

    expect(onOrder).toHaveBeenCalledWith('desc')
  })

  it('показывает дополнительные элементы (фильтр направления)', () => {
    setup({ extra: <span>фильтр</span> })

    expect(screen.getByText('фильтр')).toBeInTheDocument()
  })
})