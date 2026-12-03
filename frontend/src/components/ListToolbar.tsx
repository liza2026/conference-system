import { faArrowDownWideShort, faArrowUpWideShort, faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import type { ReactNode } from 'react'
import type { SortField, SortOrder } from '../types'

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: 'updatedAt', label: 'Дате изменения' },
  { value: 'id', label: 'Номеру' },
  { value: 'title', label: 'Названию' },
  { value: 'direction', label: 'Направлению' },
  { value: 'status', label: 'Статусу' },
]

interface Props {
  search: string
  onSearch: (value: string) => void
  sortBy: SortField
  onSortBy: (value: SortField) => void
  order: SortOrder
  onOrder: (value: SortOrder) => void
  extra?: ReactNode
}

/** Поиск (с задержкой 500 мс - в useListParams) и сортировка списка. */
export default function ListToolbar({ search, onSearch, sortBy, onSortBy, order, onOrder, extra }: Props) {
  return (
    <div className="toolbar">
      <label className="search">
        <FontAwesomeIcon icon={faMagnifyingGlass} />
        <input
          type="search"
          aria-label="Поиск"
          placeholder="Название, направление или автор"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </label>

      {extra}

      <label className="sort">
        Сортировать по
        <select value={sortBy} onChange={(e) => onSortBy(e.target.value as SortField)}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="button"
        className="secondary"
        aria-label={order === 'asc' ? 'По возрастанию' : 'По убыванию'}
        onClick={() => onOrder(order === 'asc' ? 'desc' : 'asc')}
      >
        <FontAwesomeIcon icon={order === 'asc' ? faArrowUpWideShort : faArrowDownWideShort} />
      </button>
    </div>
  )
}
