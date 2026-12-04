import type { Application, AuthUser } from '../types'

export const participant: AuthUser = {
  id: 1,
  lastName: 'Иванова',
  firstName: 'Анна',
  middleName: null,
  email: 'anna@mail.ru',
  roles: ['PARTICIPANT'],
}

export const organizer: AuthUser = { ...participant, id: 2, lastName: 'Петрова', roles: ['PARTICIPANT', 'ORGANIZER'] }

export function application(over: Partial<Application> = {}): Application {
  return {
    id: 10,
    title: 'Математическая модель насоса',
    directionId: 2,
    directionName: 'Прогрессивные технологии в машиностроении',
    status: 'SUBMITTED',
    submitterId: 1,
    thesis: { novelty: 'н', goals: 'ц', methods: 'м', results: 'р', sourcesReview: 'о' },
    authors: [{ position: 1, userId: 1, lastName: 'Иванова', firstName: 'Анна', middleName: null, email: 'anna@mail.ru' }],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    organizerComment: null,
    ...over,
  }
}
