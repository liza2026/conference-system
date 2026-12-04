import { faArrowLeft, faPen } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { getApplication } from '../api/applications'
import { useAuth } from '../auth/AuthContext'
import StatusBadge from '../components/StatusBadge'
import ThesisView from '../components/ThesisView'
import CommentNote from '../components/CommentNote'
import type { Status } from '../types'

/** В этих статусах автор ещё может менять заявку (если не прошло время Т1). */
const EDITABLE: Status[] = ['SUBMITTED', 'CHANGED', 'REVISION']

/** Просмотр заявки. Видят её все авторы, «Изменить» доступно только подавшему. */
export default function ApplicationViewPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data, isLoading, error } = useQuery({
    queryKey: ['application', id],
    queryFn: () => getApplication(Number(id)),
  })

  if (isLoading) return <p>Загрузка...</p>
  if (error) return <p className="error" role="alert">{error.message}</p>
  if (!data) return null

  const canEdit = data.submitterId === user?.id && EDITABLE.includes(data.status)

  return (
    <div className="narrow">
      <p>
        <Link to="/">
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

      {data.status === 'REVISION' && (
        <p>Организатор отправил заявку на доработку. Внесите изменения до окончания приёма заявок.</p>
      )}
      <CommentNote comment={data.organizerComment} />

      <ThesisView thesis={data.thesis} />

      {canEdit && (
        <p>
          <Link to={`/applications/${data.id}/edit`} className="button" aria-label={`Изменить заявку ${data.id}`}>
            <FontAwesomeIcon icon={faPen} /> Изменить
          </Link>
        </p>
      )}
    </div>
  )
}