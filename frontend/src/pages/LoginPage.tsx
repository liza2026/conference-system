import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/ApiError'
import { useAuth } from '../auth/AuthContext'
import Field from '../components/Field'
import { loginSchema } from '../schemas/schemas'
import type { LoginValues } from '../schemas/schemas'

export default function LoginPage() {
  const { user, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  const from = location.state?.from?.pathname || '/'
  const registered = location.state?.registered === true

  if (loading) return <p>Проверка авторизации...</p>
  if (user) return <Navigate to="/" replace />

  async function onSubmit(values: LoginValues) {
    setServerError('')
    try {
      await signIn(values.email, values.password)
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Не удалось выполнить вход')
    }
  }

  return (
    <div className="narrow">
      <h1>Вход в систему</h1>
      {registered && <p>Регистрация прошла успешно. Теперь войдите в свой аккаунт.</p>}
      {serverError && <p className="error" role="alert">{serverError}</p>}

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="E-mail" required error={errors.email?.message}>
          <input type="email" autoComplete="username" {...register('email')} />
        </Field>
        <Field label="Пароль" required error={errors.password?.message}>
          <input type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Вход...' : 'Войти'}
        </button>
      </form>

      <p>
        Ещё нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
    </div>
  )
}
