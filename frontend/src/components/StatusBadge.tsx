import type { Status } from '../types'

const STATUS_TEXT: Record<Status, string> = {
  SUBMITTED: 'Подана',
  CHANGED: 'Изменена',
  REVISION: 'На доработке',
  APPROVED: 'Утверждена',
  REJECTED: 'Отклонена',
  WITHDRAWN: 'Отозвана',
}

export default function StatusBadge({ status }: { status: Status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_TEXT[status]}</span>
}