import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { application } from '../test/fixtures'
import ApplicationsTable from './ApplicationsTable'

describe('ApplicationsTable', () => {
  it('показывает основные характеристики заявки и статус словами', () => {
    render(
      <ApplicationsTable
        applications={[application(), application({ id: 11, title: 'Другая', status: 'CHANGED' }), application({ id: 12, status: 'WITHDRAWN' })]}
        renderActions={(a) => <span>действие {a.id}</span>}
      />,
    )

    expect(screen.getAllByText('Математическая модель насоса')).toHaveLength(2)
    expect(screen.getByText('Другая')).toBeInTheDocument()
    expect(screen.getByText('Подана')).toBeInTheDocument()
    expect(screen.getByText('Изменена')).toBeInTheDocument()
    expect(screen.getByText('Отозвана')).toBeInTheDocument()
    expect(screen.getAllByText('Иванова Анна')).toHaveLength(3)
    expect(screen.getByText('действие 11')).toBeInTheDocument()
  })
})
