import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { getOrganizerApplication } from '../api/applications'
import StatusBadge from '../components/StatusBadge'
import ThesisView from '../components/ThesisView'

/** Заявка целиком, только для чтения. */
export default function OrganizerApplicationPage() {
  const { id } = useParams()
  const { data, isLoading, error } = useQuery({
    queryKey: ['organizer-application', id],
    queryFn: () => getOrganizerApplication(Number(id)),
  })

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

      <ThesisView thesis={data.thesis} />
    </div>
  )
}
