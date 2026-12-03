import { z } from 'zod'

const thesisText = (label: string) =>
  z.string().trim().min(1, `Заполните поле «${label}»`).max(5000, 'Не более 5000 символов')

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Введите e-mail').email('Некорректный e-mail'),
  password: z.string().min(1, 'Введите пароль'),
})

export const registerSchema = z.object({
  lastName: z.string().trim().min(1, 'Введите фамилию').max(100),
  firstName: z.string().trim().min(1, 'Введите имя').max(100),
  middleName: z.string().trim().max(100),
  email: z.string().trim().min(1, 'Введите e-mail').email('Некорректный e-mail').max(255),
  password: z.string().min(8, 'Минимум 8 символов').max(72, 'Не более 72 символов'),
})

const authorSchema = z.object({
  id: z.number(),
  lastName: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  email: z.string(),
})

export const applicationSchema = z.object({
  title: z.string().trim().min(1, 'Введите название работы').max(500, 'Не более 500 символов'),
  directionId: z.string().min(1, 'Выберите направление'),
  authors: z.array(authorSchema).min(1, 'Нужен хотя бы один автор').max(2, 'Не более двух авторов'),
  thesis: z.object({
    novelty: thesisText('Научная новизна и значимость'),
    goals: thesisText('Цель и задачи'),
    methods: thesisText('Описание методов и методик'),
    results: thesisText('Результаты работы'),
    sourcesReview: thesisText('Обзор источников'),
  }),
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type ApplicationValues = z.infer<typeof applicationSchema>
