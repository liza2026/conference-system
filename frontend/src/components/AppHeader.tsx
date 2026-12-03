import { faArrowRightFromBracket } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const APP_TITLE = 'Система подачи и приёма заявок на конференцию для девочек'

export default function AppHeader() {
  const { user, loading, signOut, hasRole } = useAuth()

  return (
    <header className="app-header">
      <Link to="/" className="app-title">
        {APP_TITLE}
      </Link>

      {!loading && user && (
        <nav>
          <NavLink to="/" end>
            Мои заявки
          </NavLink>
          {hasRole('ORGANIZER') && <NavLink to="/organizer">Заявки направления</NavLink>}
          <span className="user-name">
            {user.lastName} {user.firstName}
          </span>
          <button type="button" className="link-button" onClick={() => void signOut()}>
            <FontAwesomeIcon icon={faArrowRightFromBracket} /> Выйти
          </button>
        </nav>
      )}
    </header>
  )
}
