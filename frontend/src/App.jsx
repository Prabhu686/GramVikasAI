import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute, PublicRoute } from './routes/Guards'
import AppLayout from './layouts/AppLayout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Unauthorized from './pages/auth/Unauthorized'
import Dashboard from './pages/admin/Dashboard'
import Orders from './pages/manager/Orders'
import MyOrders from './pages/customer/MyOrders'
import Marketplace from './pages/customer/Marketplace'
import Profile from './pages/shared/Profile'
import Artisans from './pages/manager/Artisans'
import Attendance from './pages/manager/Attendance'
import MyTasks from './pages/artisan/MyTasks'
import Earnings from './pages/artisan/Earnings'
import Customers from './pages/manager/Customers'
import Suppliers from './pages/manager/Suppliers'
import Materials from './pages/manager/Materials'
import Inventory from './pages/manager/Inventory'
import Procurement from './pages/manager/Procurement'
import Bom from './pages/manager/Bom'
import Payments from './pages/manager/Payments'
import Products from './pages/manager/Products'
import Plans from './pages/production/Plans'
import Quality from './pages/production/Quality'
import Clusters from './pages/admin/Clusters'
import Users from './pages/admin/Users'
import Analytics from './pages/admin/Analytics'
import AuditLogs from './pages/admin/AuditLogs'

// Lazy placeholder for modules not yet built
import { useAuth } from './context/AuthContext'
import { roleHome } from './utils/roles'

// Sends the user to the landing page for their role
function RoleHomeRedirect() {
  const { user, loading } = useAuth()
  if (loading) return null
  return <Navigate to={user ? roleHome(user.role) : '/login'} replace />
}

const ROLES = {
  ADMIN: ['super_admin'],
  MANAGER: ['super_admin', 'cluster_manager'],
  SUPERVISOR: ['super_admin', 'cluster_manager', 'supervisor'],
  ALL_STAFF: ['super_admin', 'cluster_manager', 'supervisor', 'artisan'],
  ALL: ['super_admin', 'cluster_manager', 'supervisor', 'artisan', 'customer'],
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>

        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Protected app routes */}
        <Route element={<ProtectedRoute allowedRoles={ROLES.ALL} />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />

            {/* Admin */}
            <Route element={<ProtectedRoute allowedRoles={ROLES.ADMIN} />}>
              <Route path="/clusters" element={<Clusters />} />
              <Route path="/users" element={<Users />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
            </Route>

            {/* Manager+ */}
            <Route element={<ProtectedRoute allowedRoles={ROLES.MANAGER} />}>
              <Route path="/artisans" element={<Artisans />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/suppliers" element={<Suppliers />} />
              <Route path="/materials" element={<Materials />} />
              <Route path="/procurement" element={<Procurement />} />
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/bom" element={<Bom />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/products" element={<Products />} />
            </Route>

            {/* Supervisor+ */}
            <Route element={<ProtectedRoute allowedRoles={ROLES.SUPERVISOR} />}>
              <Route path="/production" element={<Plans />} />
              <Route path="/quality" element={<Quality />} />
            </Route>

            {/* All staff */}
            <Route element={<ProtectedRoute allowedRoles={ROLES.ALL_STAFF} />}>
              <Route path="/attendance" element={<Attendance />} />
            </Route>

            {/* Artisan */}
            <Route element={<ProtectedRoute allowedRoles={['artisan']} />}>
              <Route path="/my-tasks" element={<MyTasks />} />
              <Route path="/earnings" element={<Earnings />} />
            </Route>

            {/* Analytics */}
            <Route element={<ProtectedRoute allowedRoles={ROLES.MANAGER} />}>
              <Route path="/analytics" element={<Analytics />} />
            </Route>

            {/* Customer */}
            <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/my-orders" element={<MyOrders />} />
            </Route>
          </Route>
        </Route>

        {/* Redirects */}
        <Route path="/" element={<RoleHomeRedirect />} />
        <Route path="*" element={<RoleHomeRedirect />} />
      </Routes>
    </AuthProvider>
  )
}
