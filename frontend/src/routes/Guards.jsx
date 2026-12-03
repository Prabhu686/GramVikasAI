import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { isValidRole, roleHome } from '../utils/roles'

export function ProtectedRoute({ allowedRoles }) {
  const { user, loading, logout } = useAuth()
  const location = useLocation()

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-4 border-primary-700 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-500">Loading GramVikas AI...</p>
      </div>
    </div>
  )

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />

  // Corrupt or outdated session (unknown role) - clear it instead of
  // showing a dead-end Unauthorized page on every route.
  if (!isValidRole(user.role)) {
    logout()
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }

  return <Outlet />
}

export function PublicRoute() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to={roleHome(user.role)} replace />
  return <Outlet />
}
