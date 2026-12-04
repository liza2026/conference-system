export type Status = 'SUBMITTED' | 'CHANGED' | 'REVISION' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN'
export type Role = 'PARTICIPANT' | 'ORGANIZER' | 'EXPERT'
export type ModerationDecision = 'APPROVED' | 'REJECTED' | 'REVISION'

export interface AuthUser {
  id: number
  lastName: string
  firstName: string
  middleName: string | null
  email: string
  roles: Role[]
}

/** Пользователь без ролей: так сервер отдаёт результаты поиска и регистрации. */
export type UserSummary = Omit<AuthUser, 'roles'>

export interface Direction {
  id: number
  name: string
}

export interface Author {
  position: number
  userId: number
  lastName: string
  firstName: string
  middleName: string | null
  email: string
}

/** Тезисы работы. Название работы хранится в самой заявке (title). */
export interface Thesis {
  novelty: string
  goals: string
  methods: string
  results: string
  sourcesReview: string
}

export interface Application {
  id: number
  title: string
  directionId: number
  directionName: string
  status: Status
  submitterId: number
  thesis: Thesis
  authors: Author[]
  createdAt: string
  updatedAt: string
  organizerComment: string | null
}

/** Данные для подачи и изменения заявки. Подающего сервер берёт из токена. */
export interface ApplicationInput {
  title: string
  directionId: number
  authors: { userId: number }[]
  thesis: Thesis
}

export type SortField = 'updatedAt' | 'id' | 'title' | 'direction' | 'status'
export type SortOrder = 'asc' | 'desc'

export interface ListParams {
  q: string
  sortBy: SortField
  order: SortOrder
  directionId?: number
}
