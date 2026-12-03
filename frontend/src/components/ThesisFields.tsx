import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import type { ApplicationValues } from '../schemas/schemas'
import Field from './Field'

const FIELDS = [
  { name: 'novelty', label: 'Научная новизна и значимость' },
  { name: 'goals', label: 'Цель и задачи' },
  { name: 'methods', label: 'Описание методов и методик' },
  { name: 'results', label: 'Результаты работы' },
  { name: 'sourcesReview', label: 'Обзор источников' },
] as const

interface Props {
  register: UseFormRegister<ApplicationValues>
  errors: FieldErrors<ApplicationValues>
}

/** Раздел «Тезисы работы» формы заявки. Название работы вводится в начале формы один раз. */
export default function ThesisFields({ register, errors }: Props) {
  return (
    <>
      <h2>Тезисы работы</h2>
      {FIELDS.map((f) => (
        <Field key={f.name} label={f.label} required error={errors.thesis?.[f.name]?.message}>
          <textarea
            rows={4}
            maxLength={5000}
            aria-invalid={!!errors.thesis?.[f.name]}
            {...register(`thesis.${f.name}`)}
          />
        </Field>
      ))}
    </>
  )
}
