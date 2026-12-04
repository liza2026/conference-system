import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { application } from '../test/fixtures'
import ApplicationsTable from './ApplicationsTable'

describe('ApplicationsTable: ссылка на названии и новые статусы', () => {
  it('с titleHref название работы — ссылка на заявку', () => {
    render(
      <MemoryRouter>
        <ApplicationsTable
          applications={[application()]}
          titleHref={(a) => `/applications/${a.id}`}
          renderActions={() => null}
        />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'Математическая модель насоса' })).toHaveAttribute(
      'href',
      '/applications/10',
    )
  })

  it('без titleHref (список организатора) название — обычный текст', () => {
    render(<ApplicationsTable applications={[application()]} renderActions={() => null} />)

    expect(screen.getByText('Математическая модель насоса')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('показывает статусы решений организатора словами', () => {
    render(
      <ApplicationsTable
        applications={[
          application({ id: 1, status: 'REVISION' }),
          application({ id: 2, status: 'APPROVED' }),
          application({ id: 3, status: 'REJECTED' }),
        ]}
        renderActions={() => null}
      />,
    )

    expect(screen.getByText('На доработке')).toBeInTheDocument()
    expect(screen.getByText('Утверждена')).toBeInTheDocument()
    expect(screen.getByText('Отклонена')).toBeInTheDocument()
  })

  it('отозванная заявка выделена в таблице', () => {
    render(<ApplicationsTable applications={[application({ id: 5, status: 'WITHDRAWN' })]} renderActions={() => null} />)

    expect(screen.getByText('Отозвана').closest('tr')).toHaveClass('withdrawn')
  })
})