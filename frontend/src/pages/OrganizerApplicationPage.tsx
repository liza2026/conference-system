import { faArrowLeft, faCheck, faPen, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { decideApplication, getOrganizerApplication } from '../api/applications'
import CommentNote from '../components/CommentNote'
import StatusBadge from '../components/StatusBadge'
import ThesisView from '../components/ThesisView'
import type { ModerationDecision } from '../types'

/** Заявка целиком и решение организатора: утвердить, отправить на доработку или отклонить. */
export default function OrganizerApplicationPage() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [comment, setComment] = useState('')
  const [formError, setFormError] = useState('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['organizer-application', id],
    queryFn: () => getOrganizerApplication(Number(id)),
  })

  const decide = useMutation({
    mutationFn: (decision: ModerationDecision) =>
      decideApplication(Number(id), { decision, comment: comment.trim() }),
    onSuccess: async () => {
      setComment('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizer-application'] }),
        queryClient.invalidateQueries({ queryKey: ['organizer-applications'] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['application'] }),
      ])
    },
  })

  function submit(decision: ModerationDecision) {
    setFormError('')
    if (decision !== 'APPROVED' && comment.trim() === '') {
      setFormError('Опишите, что нужно исправить или почему заявка отклонена')
      return
    }
    decide.mutate(decision)
  }

  if (isLoading) return <p>Загрузка...</p>
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (!data) return null

  return (
    <div className="narrow">
      <p>
        <Link to="/organizer">
          <FontAwesomeIcon icon={faArrowLeft} /> К списку заявок
        </Link>
      </p>

      <h1>{data.title}</h1>
      <p>
        Заявка №{data.id} · <StatusBadge status={data.status} />
      </p>
      <p>
        Направление: {data.directionId}. {data.directionName}
      </p>
      <p>
        Авторы:{' '}
        {data.authors.map((a) => `${a.lastName} ${a.firstName} ${a.middleName ?? ''}`.trim()).join(', ')}
      </p>

      <CommentNote comment={data.organizerComment} />

      <ThesisView thesis={data.thesis} />

      <section className="moderation">
        <h2>Решение по заявке</h2>

        {data.status === 'WITHDRAWN' ? (
          <p>Заявка отозвана автором, рассматривать её нельзя.</p>
        ) : (
          <>
            <label>
              Комментарий организатора
              <textarea
                rows={4}
                maxLength={2000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <small>Обязателен, если заявка отклоняется или отправляется на доработку.</small>
            </label>

            {(formError || decide.error) && (
              <p className="error" role="alert">{formError || decide.error?.message}</p>
            )}

            <p className="actions">
              <button type="button" disabled={decide.isPending} onClick={() => submit('APPROVED')}>
                <FontAwesomeIcon icon={faCheck} /> Утвердить
              </button>{' '}
              <button type="button" className="secondary" disabled={decide.isPending} onClick={() => submit('REVISION')}>
                <FontAwesomeIcon icon={faPen} /> На доработку
              </button>{' '}
              <button type="button" className="danger" disabled={decide.isPending} onClick={() => submit('REJECTED')}>
                <FontAwesomeIcon icon={faXmark} /> Отклонить
              </button>
            </p>
          </>
        )}
      </section>
    </div>
  )
}