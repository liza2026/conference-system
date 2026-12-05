import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import type { Path } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createApplication,
  getApplication,
  getDirections,
  updateApplication,
} from '../api/applications'
import { ApiError } from '../api/ApiError'
import { useAuth } from '../auth/AuthContext'
import AuthorPicker from '../components/AuthorPicker'
import Field from '../components/Field'
import ThesisFields from '../components/ThesisFields'
import { applicationSchema } from '../schemas/schemas'
import type { ApplicationValues } from '../schemas/schemas'
import type { Application, ApplicationInput } from '../types'

const EMPTY: ApplicationValues = {
  title: '',
  directionId: '',
  authors: [],
  thesis: { novelty: '', goals: '', methods: '', results: '', sourcesReview: '' },
}

function toValues(a: Application): ApplicationValues {
  return {
    title: a.title,
    directionId: String(a.directionId),
    authors: a.authors.map((x) => ({
      id: x.userId,
      lastName: x.lastName,
      firstName: x.firstName,
      middleName: x.middleName,
      email: x.email,
    })),
    thesis: a.thesis,
  }
}

function toInput(v: ApplicationValues): ApplicationInput {
  return {
    title: v.title,
    directionId: Number(v.directionId),
    authors: v.authors.map((a) => ({ userId: a.id })),
    thesis: v.thesis,
  }
}

/** Подача (Create) и изменение (Update) заявки: одна форма, при изменении поля уже заполнены. */
export default function ApplicationFormPage() {
  const { user } = useAuth()
  const { id } = useParams()
  const editing = id !== undefined
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ApplicationValues>({ resolver: zodResolver(applicationSchema), defaultValues: EMPTY })

  const directions = useQuery({ queryKey: ['directions'], queryFn: getDirections })
  const existing = useQuery({
    queryKey: ['application', id],
    queryFn: () => getApplication(Number(id)),
    enabled: editing,
  })

  // Автоматически подставляем текущие значения заявки, а при подаче - текущего пользователя как автора.
  useEffect(() => {
    if (editing && existing.data) {
      reset(toValues(existing.data))
    } else if (!editing && user) {
      reset({ ...EMPTY, authors: [{ ...user }] })
    }
  }, [editing, existing.data, user, reset])

  const save = useMutation({
    mutationFn: (values: ApplicationValues) =>
      editing ? updateApplication(Number(id), toInput(values)) : createApplication(toInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['applications'] })
      await queryClient.invalidateQueries({ queryKey: ['application'] })
      navigate('/')
    },
    onError: (err) => {
      setServerError(err.message)
      if (err instanceof ApiError) {
        Object.entries(err.fieldErrors).forEach(([field, message]) =>
          setError(field as Path<ApplicationValues>, { message }),
        )
      }
      window.scrollTo({ top: 0 })
    },
  })

  if (!user) return null
  if ((editing && existing.isLoading) || directions.isLoading) return <p>Загрузка...</p>
  if (editing && existing.error) return <p className="error" role="alert">{existing.error.message}</p>
  if (directions.error) return <p className="error" role="alert">{directions.error.message}</p>

  return (
    <div className="narrow">
      <h1>{editing ? `Изменение заявки №${id}` : 'Подача заявки'}</h1>

      {serverError && <p className="error" role="alert">{serverError}</p>}

      <form onSubmit={handleSubmit((v) => { setServerError(''); save.mutate(v) })} noValidate>
        <Field label="Название работы" required error={errors.title?.message}>
          <input maxLength={500} aria-invalid={!!errors.title} {...register('title')} />
        </Field>

        <Field label="Направление" required error={errors.directionId?.message}>
          <select aria-invalid={!!errors.directionId} {...register('directionId')}>
            <option value="">— выберите —</option>
            {directions.data?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id}. {d.name}
              </option>
            ))}
          </select>
        </Field>

        <Controller
          control={control}
          name="authors"
          render={({ field }) => (
            <AuthorPicker
              value={field.value}
              onChange={field.onChange}
              currentUserId={user.id}
              error={errors.authors?.message ?? errors.authors?.root?.message}
            />
          )}
        />

        <ThesisFields register={register} errors={errors} />

        <p>
          <button type="submit" disabled={save.isPending}>
            {editing ? 'Сохранить' : 'Подать заявку'}
          </button>{' '}
          <Link to="/" className="button secondary">
            Отменить
          </Link>
        </p>
      </form>
    </div>
  )
}
