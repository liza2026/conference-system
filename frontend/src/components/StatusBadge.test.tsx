import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Status } from '../types'
import StatusBadge from './StatusBadge'

const CASES: [Status, string][] = [
  ['SUBMITTED', 'Подана'],
  ['CHANGED', 'Изменена'],
  ['REVISION', 'На доработке'],
  ['APPROVED', 'Утверждена'],
  ['REJECTED', 'Отклонена'],
  ['WITHDRAWN', 'Отозвана'],
]

describe('StatusBadge', () => {
  it.each(CASES)('статус %s показывается словами «%s» со своим стилем', (status, text) => {
    render(<StatusBadge status={status} />)

    expect(screen.getByText(text)).toHaveClass('badge', `badge-${status.toLowerCase()}`)
  })
})