import { Navigate, Route, Routes } from 'react-router-dom'
import AppHeader from './components/AppHeader'
import ProtectedRoute from './components/ProtectedRoute'
import ApplicationFormPage from './pages/ApplicationFormPage'
import ApplicationsPage from './pages/ApplicationsPage'
import LoginPage from './pages/LoginPage'
import OrganizerApplicationPage from './pages/OrganizerApplicationPage'
import OrganizerApplicationsPage from './pages/OrganizerApplicationsPage'
import RegisterPage from './pages/RegisterPage'
import ApplicationViewPage from './pages/ApplicationViewPage'

export default function App() {
  return (
    <>
      <AppHeader />
      <main>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route path="/" element={<ProtectedRoute><ApplicationsPage /></ProtectedRoute>} />
          <Route path="/applications/new" element={<ProtectedRoute><ApplicationFormPage /></ProtectedRoute>} />
          <Route path="/applications/:id/edit" element={<ProtectedRoute><ApplicationFormPage /></ProtectedRoute>} />
          <Route path="/applications/:id" element={<ProtectedRoute><ApplicationViewPage /></ProtectedRoute>} />

          <Route path="/organizer" element={<ProtectedRoute role="ORGANIZER"><OrganizerApplicationsPage /></ProtectedRoute>} />
          <Route
            path="/organizer/applications/:id"
            element={<ProtectedRoute role="ORGANIZER"><OrganizerApplicationPage /></ProtectedRoute>}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}
