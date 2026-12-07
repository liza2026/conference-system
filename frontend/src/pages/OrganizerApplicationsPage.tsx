import { faEye, faTrash } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteOrganizerApplication, getOrganizerApplications, getOrganizerDirections } from '../api/applications'
import ApplicationsTable from '../components/ApplicationsTable'
import ConfirmDialog from '../components/ConfirmDialog'
import ListState from '../components/ListState'
import ListToolbar from '../components/ListToolbar'
import { useListParams } from '../hooks/useListParams'
import type { Application } from '../types'

/** Организатор направления: просмотр заявок своих направлений и удаление отозванных. */
export default function OrganizerApplicationsPage() {
  const queryClient = useQueryClient()
  const list = useListParams()
  const [directionId, setDirectionId] = useState<number | undefined>()
  const [toDelete, setToDelete] = useState<Application | null>(null)

  const directions = useQuery({ queryKey: ['organizer-directions'], queryFn: getOrganizerDirections })
  const params = { ...list.params, directionId }

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['organizer-applications', params],
    queryFn: () => getOrganizerApplications(params),
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteOrganizerApplication(id),
    onSuccess: async () => {
      setToDelete(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['organizer-applications'] }),
        queryClient.invalidateQueries({ queryKey: ['applications'] }),
        queryClient.invalidateQueries({ queryKey: ['application'] }),
      ])
    },
    onError: () => setToDelete(null),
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

      {remove.error && <p className="error" role="alert">{remove.error.message}</p>}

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
            <>
              <Link to={`/organizer/applications/${a.id}`} className="button secondary" aria-label={`Открыть заявку ${a.id}`}>
                <FontAwesomeIcon icon={faEye} /> Открыть
              </Link>
              {a.status === 'WITHDRAWN' && (
                <button
                  type="button"
                  className="danger"
                  aria-label={`Удалить заявку ${a.id}`}
                  onClick={() => setToDelete(a)}
                >
                  <FontAwesomeIcon icon={faTrash} /> Удалить
                </button>
              )}
            </>
          )}
        />
      </ListState>

      {toDelete && (
        <ConfirmDialog
          title="Удалить заявку?"
          message={`Заявка «${toDelete.title}» будет удалена безвозвратно. Авторы больше не увидят её в своём списке.`}
          confirmLabel="Удалить"
          busy={remove.isPending}
          onConfirm={() => remove.mutate(toDelete.id)}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  )
}
