import { faEye } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getOrganizerApplications, getOrganizerDirections } from '../api/applications'
import ApplicationsTable from '../components/ApplicationsTable'
import ListState from '../components/ListState'
import ListToolbar from '../components/ListToolbar'
import { useListParams } from '../hooks/useListParams'

/** Организатор направления: просмотр поданных, изменённых и отозванных заявок своих направлений. */
export default function OrganizerApplicationsPage() {
  const list = useListParams()
  const [directionId, setDirectionId] = useState<number | undefined>()

  const directions = useQuery({ queryKey: ['organizer-directions'], queryFn: getOrganizerDirections })
  const params = { ...list.params, directionId }

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['organizer-applications', params],
    queryFn: () => getOrganizerApplications(params),
  })

  return (
    <>
      <h1>Заявки направления</h1>

      <ListToolbar
        search={list.search}
        onSearch={list.setSearch}
        sortBy={list.sortBy}
        onSortBy={list.setSortBy}
        order={list.order}
        onOrder={list.setOrder}
        extra={
          <label className="sort">
            Направление
            <select
              value={directionId ?? ''}
              onChange={(e) => setDirectionId(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">Все мои направления</option>
              {directions.data?.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id}. {d.name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <ListState
        loading={isLoading}
        error={error}
        isEmpty={data.length === 0}
        searching={params.q !== ''}
        emptyText="По вашим направлениям заявок пока нет."
      >
        <ApplicationsTable
          applications={data}
          renderActions={(a) => (
            <Link to={`/organizer/applications/${a.id}`} className="button secondary" aria-label={`Открыть заявку ${a.id}`}>
              <FontAwesomeIcon icon={faEye} /> Открыть
            </Link>
          )}
        />
      </ListState>
    </>
  )
}
