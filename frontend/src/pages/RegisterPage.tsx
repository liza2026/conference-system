import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/ApiError'
import { registerUser } from '../api/auth'
import { useAuth } from '../auth/AuthContext'
import Field from '../components/Field'
import { registerSchema } from '../schemas/schemas'
import type { RegisterValues } from '../schemas/schemas'

export default function RegisterPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { middleName: '' },
  })

  if (loading) return <p>Проверка авторизации...</p>
  if (user) return <Navigate to="/" replace />

  async function onSubmit(values: RegisterValues) {
    setServerError('')
    try {
      await registerUser({ ...values, middleName: values.middleName || null })
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Не удалось зарегистрироваться. Попробуйте позже.')
    }
  }

  return (
    <div className="narrow">
      <h1>Регистрация</h1>
      {serverError && <p className="error" role="alert">{serverError}</p>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Фамилия" required error={errors.lastName?.message}>
          <input autoComplete="family-name" {...register('lastName')} />
        </Field>
        <Field label="Имя" required error={errors.firstName?.message}>
          <input autoComplete="given-name" {...register('firstName')} />
        </Field>
        <Field label="Отчество" error={errors.middleName?.message}>
          <input {...register('middleName')} />
        </Field>
        <Field label="E-mail" required error={errors.email?.message}>
          <input type="email" autoComplete="email" {...register('email')} />
        </Field>
        <Field label="Пароль" required error={errors.password?.message}>
          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              {...register('password')}
            />
            <button
              type="button"
              className="secondary"
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
              onClick={() => setShowPassword((v) => !v)}
            >
              <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
            </button>
          </div>
          <small>Минимум 8 символов.</small>
        </Field>

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Регистрация...' : 'Зарегистрироваться'}
        </button>
      </form>

      <p>
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </div>
  )
}
