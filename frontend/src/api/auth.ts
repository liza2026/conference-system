import type { AuthUser, UserSummary } from '../types'
import { http } from './http'

export const login = (email: string, password: string) =>
  http<AuthUser>('/api/auth/login', { method: 'POST', body: { email, password } })

export const logout = () => http<void>('/api/auth/logout', { method: 'POST' })

export const getCurrentUser = () => http<AuthUser>('/api/auth/me')

export interface RegisterData {
  lastName: string
  firstName: string
  middleName: string | null
  email: string
  password: string
}

export const registerUser = (data: RegisterData) =>
  http<UserSummary>('/api/users', { method: 'POST', body: data })

export const searchUsers = (query: string) =>
  http<UserSummary[]>(`/api/users/search?${new URLSearchParams({ q: query })}`)
