import { faEye, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getApplications, withdrawApplication } from '../api/applications'
import ApplicationsTable from '../components/ApplicationsTable'
import ConfirmDialog from '../components/ConfirmDialog'
import ListState from '../components/ListState'
import ListToolbar from '../components/ListToolbar'
import { useAuth } from '../auth/AuthContext'
import { useListParams } from '../hooks/useListParams'
import type { Application } from '../types'

/** Заявки текущего пользователя: просмотр, поиск, сортировка, изменение и отзыв. */
export default function ApplicationsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const list = useListParams()
  const [toWithdraw, setToWithdraw] = useState<Application | null>(null)

  const { data = [], isLoading, error } = useQuery({
    queryKey: ['applications', list.params],
    queryFn: () => getApplications(list.params),
  })

  const withdraw = useMutation({
    mutationFn: (id: number) => withdrawApplication(id),
    onSuccess: () => {
      setToWithdraw(null)
      return queryClient.invalidateQueries({ queryKey: ['applications'] })
    },
  })

  return (
    <>
      <h1>Мои заявки</h1>

      <p>
        <Link to="/applications/new" className="button">
          <FontAwesomeIcon icon={faPlus} /> Подать заявку
        </Link>
      </p>

      <ListToolbar
        search={list.search}
        onSearch={list.setSearch}
        sortBy={list.sortBy}
        onSortBy={list.setSortBy}
        order={list.order}
        onOrder={list.setOrder}
      />

      {withdraw.error && <p className="error" role="alert">{withdraw.error.message}</p>}

      <ListState
        loading={isLoading}
        error={error}
        isEmpty={data.length === 0}
        searching={list.params.q !== ''}
        emptyText="Заявок пока нет."
      >
      <ApplicationsTable
        applications={data}
        titleHref={(a) => `/applications/${a.id}`}
        renderActions={(a) => (
          <>
            <Link to={`/applications/${a.id}`} className="button secondary" aria-label={`Посмотреть заявку ${a.id}`}>
              <FontAwesomeIcon icon={faEye} /> Посмотреть
            </Link>
            {a.status !== 'WITHDRAWN' && a.submitterId === user?.id && (
              <button
                type="button"
                className="danger"
                aria-label={`Отозвать заявку ${a.id}`}
                onClick={() => setToWithdraw(a)}
              > 
                <FontAwesomeIcon icon={faTrash} /> Отозвать
              </button>
            )}
          </>
        )}
      />
      </ListState>

      {toWithdraw && (
        <ConfirmDialog
          title="Отозвать заявку?"
          message={`Заявка «${toWithdraw.title}» будет отозвана. Это действие нельзя отменить.`}
          confirmLabel="Отозвать"
          busy={withdraw.isPending}
          onConfirm={() => withdraw.mutate(toWithdraw.id)}
          onCancel={() => setToWithdraw(null)}
        />
      )}
    </>
  )
}
