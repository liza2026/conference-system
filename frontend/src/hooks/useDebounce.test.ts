import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDebounce } from './useDebounce'

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('обновляет значение только через 500 мс после последнего изменения', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 500), { initialProps: { v: 'а' } })

    rerender({ v: 'ab' })
    act(() => vi.advanceTimersByTime(499))
    expect(result.current).toBe('а')

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBe('ab')
  })

  it('каждое новое изменение сбрасывает ожидание', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 500), { initialProps: { v: '1' } })

    rerender({ v: '2' })
    act(() => vi.advanceTimersByTime(400))
    rerender({ v: '3' })
    act(() => vi.advanceTimersByTime(400))
    expect(result.current).toBe('1')

    act(() => vi.advanceTimersByTime(100))
    expect(result.current).toBe('3')
  })
})
