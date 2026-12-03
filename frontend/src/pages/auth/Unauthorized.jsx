import { Link, useNavigate } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS, roleHome } from '../../utils/roles'

export default function Unauthorized() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const home = roleHome(user?.role)

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <ShieldX size={48} className="text-red-400 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
        <p className="text-gray-500 mb-2">You don't have permission to view this page.</p>
        {user && (
          <p className="text-sm text-gray-400 mb-6">
            You are signed in as <span className="font-medium text-gray-600">{ROLE_LABELS[user.role] || user.role}</span>.
            This module is restricted to other roles.
          </p>
        )}
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-secondary">Go Back</button>
          <Link to={home} className="btn-primary">Go to My Home</Link>
        </div>
      </div>
    </div>
  )
}
