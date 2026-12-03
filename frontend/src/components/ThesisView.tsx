import type { Application } from '../types'

const SECTIONS: { key: keyof Application['thesis']; label: string }[] = [
  { key: 'novelty', label: 'Научная новизна и значимость' },
  { key: 'goals', label: 'Цель и задачи' },
  { key: 'methods', label: 'Описание методов и методик' },
  { key: 'results', label: 'Результаты работы' },
  { key: 'sourcesReview', label: 'Обзор источников' },
]

/** Тезисы работы только для чтения. Название работы показывает страница (оно в заявке). */
export default function ThesisView({ thesis }: { thesis: Application['thesis'] }) {
  return (
    <>
      {SECTIONS.map((s) => (
        <section key={s.key} className="thesis-section">
          <h3>{s.label}</h3>
          <p>{thesis[s.key]}</p>
        </section>
      ))}
    </>
  )
}
