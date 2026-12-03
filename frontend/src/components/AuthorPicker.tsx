import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { searchUsers } from '../api/auth'
import { useDebounce } from '../hooks/useDebounce'
import type { UserSummary } from '../types'

export type PickedAuthor = UserSummary

interface Props {
  value: PickedAuthor[]
  onChange: (authors: PickedAuthor[]) => void
  currentUserId: number
  error?: string
}

/** Список авторов (до двух). Текущий пользователь, подающий заявку, всегда остаётся автором. */
export default function AuthorPicker({ value, onChange, currentUserId, error }: Props) {
  const [query, setQuery] = useState('')
  const debounced = useDebounce(query.trim(), 500)

  const { data: found = [], isFetching } = useQuery({
    queryKey: ['users', debounced],
    queryFn: () => searchUsers(debounced),
    enabled: debounced.length >= 2,
  })

  const candidates = found.filter((u) => !value.some((a) => a.id === u.id))

  return (
    <div>
      <h2>Авторы</h2>

      {value.map((author) => (
        <div key={author.id} className="author-item">
          <p>
            <strong>
              {author.lastName} {author.firstName} {author.middleName ?? ''}
            </strong>
            <br />
            {author.email}
            {author.id === currentUserId && ' (вы, подающий заявку)'}
          </p>
          {author.id !== currentUserId && (
            <button
              type="button"
              className="secondary"
              aria-label={`Убрать автора ${author.lastName}`}
              onClick={() => onChange(value.filter((a) => a.id !== author.id))}
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          )}
        </div>
      ))}

      {value.length < 2 && (
        <label>
          Найти соавтора
          <input
            type="search"
            value={query}
            placeholder="Фамилия, имя или e-mail"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}

      {isFetching && <p>Поиск...</p>}
      {debounced.length >= 2 && !isFetching && candidates.length === 0 && <p>Ничего не найдено</p>}

      {candidates.length > 0 && value.length < 2 && (
        <ul className="candidates">
          {candidates.map((u) => (
            <li key={u.id}>
              {u.lastName} {u.firstName} {u.middleName ?? ''} — {u.email}{' '}
              <button
                type="button"
                aria-label={`Добавить автора ${u.lastName}`}
                onClick={() => {
                  onChange([...value, u])
                  setQuery('')
                }}
              >
                <FontAwesomeIcon icon={faPlus} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="field-error" role="alert">{error}</p>}
      <p>В заявке может быть не более двух авторов.</p>
    </div>
  )
}
