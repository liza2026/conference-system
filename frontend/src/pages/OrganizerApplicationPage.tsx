import { faArrowLeft, faCheck, faPen, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { decideApplication, deleteOrganizerApplication, getOrganizerApplication } from '../api/applications'
import CommentNote from '../components/CommentNote'
import StatusBadge from '../components/StatusBadge'
import ThesisView from '../components/ThesisView'
import type { ModerationDecision } from '../types'
import ConfirmDialog from '../components/ConfirmDialog'

const DECISIONS: { value: ModerationDecision; label: string; icon: typeof faCheck }[] = [
  { value: 'APPROVED', label: 'Утвердить', icon: faCheck },
  { value: 'REVISION', label: 'На доработку', icon: faPen },
  { value: 'REJECTED', label: 'Отклонить', icon: faXmark },
]

/** Для доработки и отказа автору нужно объяснить, что не так */
const requiresComment = (decision: ModerationDecision) => decision !== 'APPROVED'

/** Заявка целиком и решение организатора: выбрать статус, при необходимости оставить комментарий, сохранить */
export default function OrganizerApplicationPage() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [decision, setDecision] = useState<ModerationDecision | null>(null)
  const [comment, setComment] = useState('')
  const [formError, setFormError] = useState('')
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const { data, isLoading, error } = useQuery({
    queryKey: ['organizer-application', id],
    queryFn: () => getOrganizerApplication(Number(id)),
  })

  const save = useMutation({
    mutationFn: (chosen: ModerationDecision) =>
      decideApplication(Number(id), {
        decision: chosen,
        comment: requiresComment(chosen) ? comment.trim() : '',
      }),
    onSuccess: async () => {
      setDecision(null)
      setComment('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizer-application'] }),
        queryClient.invalidateQueries({ queryKey: ['organizer-applications'] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['application'] }),
      ])
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteOrganizerApplication(Number(id)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizer-applications'] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
      ])
      navigate('/organizer', { replace: true })
    },
    onError: () => setConfirmDelete(false),
  })

  function choose(chosen: ModerationDecision) {
    setDecision(chosen)
    setFormError('')
    if (!requiresComment(chosen)) setComment('')
  }

  function submit() {
    if (!decision) return
    if (requiresComment(decision) && comment.trim() === '') {
      setFormError('Оставьте комментарий к работе: автор должен знать, что не так')
      return
    }
    setFormError('')
    save.mutate(decision)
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
          <>
            <p>Заявка отозвана автором, рассматривать её нельзя.</p>
            {remove.error && <p className="error" role="alert">{remove.error.message}</p>}
            <p>
              <button type="button" className="danger" onClick={() => setConfirmDelete(true)}>
                <FontAwesomeIcon icon={faTrash} /> Удалить заявку
              </button>
            </p>
          </>
        ) : (
          <>
            <div className="decision-options" role="group" aria-label="Решение">
              {DECISIONS.map((d) => {
                const selected = decision === d.value
                return (
                  <button
                    key={d.value}
                    type="button"
                    aria-pressed={selected}
                    className={selected ? (d.value === 'REJECTED' ? 'danger' : '') : 'secondary'}
                    onClick={() => choose(d.value)}
                  >
                    <FontAwesomeIcon icon={d.icon} /> {d.label}
                  </button>
                )
              })}
            </div>
            <p className="hint">Для «На доработку» и «Отклонить» нужно будет оставить комментарий.</p>

            {decision && requiresComment(decision) && (
              <label>
                Оставьте комментарий к работе
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
                <small>Автор увидит его в заявке.</small>
              </label>
            )}

            {(formError || save.error) && (
              <p className="error" role="alert">{formError || save.error?.message}</p>
            )}

            <p>
              <button type="button" disabled={!decision || save.isPending} onClick={submit}>
                Сохранить решение
              </button>
            </p>
          </>
        )}
      </section>
      {confirmDelete && (
        <ConfirmDialog
          title="Удалить заявку?"
          message={`Заявка «${data.title}» будет удалена безвозвратно. Авторы больше не увидят её в своём списке.`}
          confirmLabel="Удалить"
          busy={remove.isPending}
          onConfirm={() => remove.mutate()}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </div>
  )
}