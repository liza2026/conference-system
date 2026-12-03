import { useState } from 'react'
import type { ListParams, SortField, SortOrder } from '../types'
import { useDebounce } from './useDebounce'

/** Состояние поиска и сортировки списка. Запрос на сервер уходит через 500 мс после последнего ввода. */
export function useListParams() {
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortField>('updatedAt')
  const [order, setOrder] = useState<SortOrder>('desc')
  const q = useDebounce(search.trim(), 500)

  const params: ListParams = { q, sortBy, order }

  return { params, search, setSearch, sortBy, setSortBy, order, setOrder }
}
