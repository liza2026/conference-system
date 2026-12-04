import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Field from './Field'

describe('Field', () => {
  it('обязательное поле помечено звёздочкой и связано с подписью', () => {
    render(
      <Field label="Имя" required>
        <input />
      </Field>,
    )

    expect(screen.getByText('Имя *')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Имя/)).toBeInTheDocument()
  })

  it('необязательное поле без звёздочки', () => {
    render(
      <Field label="Отчество">
        <input />
      </Field>,
    )

    expect(screen.getByText('Отчество')).toBeInTheDocument()
    expect(screen.queryByText(/\*/)).not.toBeInTheDocument()
  })

  it('показывает ошибку как alert, а без ошибки alert нет', () => {
    const { rerender } = render(
      <Field label="Имя" error="Введите имя">
        <input />
      </Field>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Введите имя')

    rerender(
      <Field label="Имя">
        <input />
      </Field>,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})