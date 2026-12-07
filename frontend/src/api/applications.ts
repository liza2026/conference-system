import type { Application, ApplicationInput, Direction, ListParams, ModerationDecision } from '../types'
import { http } from './http'

function toQuery(params: ListParams): string {
  const query = new URLSearchParams()
  if (params.q) query.set('q', params.q)
  query.set('sortBy', params.sortBy)
  query.set('order', params.order)
  if (params.directionId) query.set('directionId', String(params.directionId))
  return query.toString()
}

// CRUD заявок участника
export const getApplications = (params: ListParams) =>
  http<Application[]>(`/api/applications?${toQuery(params)}`)

export const getApplication = (id: number) => http<Application>(`/api/applications/${id}`)

export const createApplication = (data: ApplicationInput) =>
  http<Application>('/api/applications', { method: 'POST', body: data })

export const updateApplication = (id: number, data: ApplicationInput) =>
  http<Application>(`/api/applications/${id}`, { method: 'PUT', body: data })

export const withdrawApplication = (id: number) =>
  http<Application>(`/api/applications/${id}/withdraw`, { method: 'POST' })

export const getDirections = () => http<Direction[]>('/api/directions')

// Просмотр заявок организатором направления
export const getOrganizerApplications = (params: ListParams) =>
  http<Application[]>(`/api/organizer/applications?${toQuery(params)}`)

export const getOrganizerApplication = (id: number) =>
  http<Application>(`/api/organizer/applications/${id}`)

export const getOrganizerDirections = () => http<Direction[]>('/api/organizer/directions')

export const decideApplication = (id: number, data: { decision: ModerationDecision; comment: string }) =>
  http<Application>(`/api/organizer/applications/${id}/decision`, { method: 'POST', body: data })

export const deleteOrganizerApplication = (id: number) =>
  http<void>(`/api/organizer/applications/${id}`, { method: 'DELETE' })
