import { useEffect, useState } from 'react'

/** Значение, которое обновляется только после паузы в delay мс (по умолчанию 500). */
export function useDebounce<T>(value: T, delay = 500): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return debounced
}
