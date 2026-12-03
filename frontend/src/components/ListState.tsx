import type { ReactNode } from 'react'

interface Props {
  loading: boolean
  error: Error | null
  isEmpty: boolean
  searching: boolean
  emptyText: string
  children: ReactNode
}

/** Загрузка, ошибка и пустой список: «Ничего не найдено» при поиске, иначе emptyText. */
export default function ListState({ loading, error, isEmpty, searching, emptyText, children }: Props) {
  if (loading) return <p>Загрузка...</p>
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (isEmpty) return <p className="empty">{searching ? 'Ничего не найдено' : emptyText}</p>
  return <>{children}</>
}
