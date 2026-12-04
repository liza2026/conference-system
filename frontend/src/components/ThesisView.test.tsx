import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ThesisView from './ThesisView'

describe('ThesisView', () => {
  it('показывает все пять разделов тезисов', () => {
    render(
      <ThesisView
        thesis={{
          novelty: 'Текст новизны',
          goals: 'Текст целей',
          methods: 'Текст методов',
          results: 'Текст результатов',
          sourcesReview: 'Текст обзора',
        }}
      />,
    )

    const sections: [string, string][] = [
      ['Научная новизна и значимость', 'Текст новизны'],
      ['Цель и задачи', 'Текст целей'],
      ['Описание методов и методик', 'Текст методов'],
      ['Результаты работы', 'Текст результатов'],
      ['Обзор источников', 'Текст обзора'],
    ]
    for (const [heading, text] of sections) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })
})