import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import type { Role } from '../types'

interface Props {
  role?: Role
  children: ReactNode
}

/** Закрывает страницу от неавторизованных; с role - ещё и от пользователей без этой роли. */
export default function ProtectedRoute({ role, children }: Props) {
  const { user, loading, hasRole } = useAuth()
  const location = useLocation()

  if (loading) return <p>Проверка авторизации...</p>
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (role && !hasRole(role)) {
    return (
      <section className="narrow">
        <h1>Нет доступа</h1>
        <p>У вас нет прав для просмотра этой страницы.</p>
      </section>
    )
  }
  return children
}
