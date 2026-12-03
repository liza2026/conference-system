import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Application } from '../types'
import StatusBadge from './StatusBadge'

interface Props {
  applications: Application[]
  renderActions: (application: Application) => ReactNode
  /** Если задано, название работы становится ссылкой. */
  titleHref?: (application: Application) => string
}

export default function ApplicationsTable({ applications, renderActions, titleHref }: Props) {
  return (
    <table>
      <thead>
        <tr>
          <th>№</th>
          <th>Название</th>
          <th>Направление</th>
          <th>Авторы</th>
          <th>Статус</th>
          <th>Действия</th>
        </tr>
      </thead>
      <tbody>
        {applications.map((a) => (
          <tr key={a.id} className={a.status === 'WITHDRAWN' ? 'withdrawn' : ''}>
            <td>{a.id}</td>
            <td>{titleHref ? <Link to={titleHref(a)}>{a.title}</Link> : a.title}</td>
            <td>
              {a.directionId}. {a.directionName}
            </td>
            <td>{a.authors.map((x) => `${x.lastName} ${x.firstName}`).join(', ')}</td>
            <td>
              <StatusBadge status={a.status} />
            </td>
            <td className="actions">{renderActions(a)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
