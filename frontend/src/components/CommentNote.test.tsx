import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import CommentNote from './CommentNote'

describe('CommentNote', () => {
  it('показывает комментарий организатора с заголовком', () => {
    render(<CommentNote comment="Уточните цель работы" />)

    expect(screen.getByRole('heading', { name: 'Комментарий организатора' })).toBeInTheDocument()
    expect(screen.getByText('Уточните цель работы')).toBeInTheDocument()
  })

  it('без комментария ничего не рисует', () => {
    const { container } = render(<CommentNote comment={null} />)

    expect(container).toBeEmptyDOMElement()
  })
})