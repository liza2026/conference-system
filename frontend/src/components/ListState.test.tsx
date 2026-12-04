import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ListState from './ListState'

const base = { loading: false, error: null, isEmpty: false, searching: false, emptyText: 'Заявок пока нет.' }

describe('ListState', () => {
  it('во время загрузки показывает «Загрузка...» и не рисует список', () => {
    render(<ListState {...base} loading><p>список</p></ListState>)

    expect(screen.getByText('Загрузка...')).toBeInTheDocument()
    expect(screen.queryByText('список')).not.toBeInTheDocument()
  })

  it('при ошибке показывает её текст как alert', () => {
    render(<ListState {...base} error={new Error('Сервер недоступен')}><p>список</p></ListState>)

    expect(screen.getByRole('alert')).toHaveTextContent('Сервер недоступен')
    expect(screen.queryByText('список')).not.toBeInTheDocument()
  })

  it('пустой список без поиска показывает emptyText', () => {
    render(<ListState {...base} isEmpty><p>список</p></ListState>)

    expect(screen.getByText('Заявок пока нет.')).toBeInTheDocument()
  })

  it('пустой результат поиска показывает «Ничего не найдено»', () => {
    render(<ListState {...base} isEmpty searching><p>список</p></ListState>)

    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument()
    expect(screen.queryByText('Заявок пока нет.')).not.toBeInTheDocument()
  })

  it('при наличии данных рисует содержимое', () => {
    render(<ListState {...base}><p>список</p></ListState>)

    expect(screen.getByText('список')).toBeInTheDocument()
  })
})