import { describe, expect, it } from 'vitest'
import { applicationSchema, loginSchema, registerSchema } from './schemas'

const author = { id: 1, lastName: 'И', firstName: 'А', middleName: null, email: 'a@b.ru' }
const thesis = { novelty: 'н', goals: 'ц', methods: 'м', results: 'р', sourcesReview: 'о' }
const valid = { title: 'Работа', directionId: '2', authors: [author], thesis }

describe('applicationSchema', () => {
  it('принимает корректную заявку', () => {
    expect(applicationSchema.safeParse(valid).success).toBe(true)
  })

  it('требует название, направление и каждое поле тезисов', () => {
    expect(applicationSchema.safeParse({ ...valid, title: '   ' }).success).toBe(false)
    expect(applicationSchema.safeParse({ ...valid, directionId: '' }).success).toBe(false)
    for (const key of Object.keys(thesis)) {
      expect(applicationSchema.safeParse({ ...valid, thesis: { ...thesis, [key]: '' } }).success).toBe(false)
    }
  })

  it('допускает от одного до двух авторов', () => {
    expect(applicationSchema.safeParse({ ...valid, authors: [] }).success).toBe(false)
    expect(applicationSchema.safeParse({ ...valid, authors: [author, { ...author, id: 2 }] }).success).toBe(true)
    expect(
      applicationSchema.safeParse({ ...valid, authors: [author, { ...author, id: 2 }, { ...author, id: 3 }] }).success,
    ).toBe(false)
  })
})

describe('loginSchema и registerSchema', () => {
  it('проверяют e-mail и длину пароля', () => {
    expect(loginSchema.safeParse({ email: 'не-почта', password: 'x' }).success).toBe(false)
    expect(loginSchema.safeParse({ email: 'a@b.ru', password: 'x' }).success).toBe(true)

    const base = { lastName: 'И', firstName: 'А', middleName: '', email: 'a@b.ru' }
    expect(registerSchema.safeParse({ ...base, password: '1234567' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, password: '12345678' }).success).toBe(true)
  })
})
