import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Users, Building2, Package, ShoppingCart,
  Truck, Warehouse, Factory, CheckSquare, CreditCard,
  BarChart3, Store, LogOut, ChevronDown, Leaf, ClipboardList,
  UserCheck, Hammer, Settings, Bell
} from 'lucide-react'
import { useState } from 'react'

const menuByRole = {
  super_admin: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Clusters', icon: Building2, path: '/clusters' },
    { label: 'Users', icon: Users, path: '/users' },
    { label: 'Analytics', icon: BarChart3, path: '/analytics' },
    { label: 'Audit Logs', icon: ClipboardList, path: '/audit-logs' },
  ],
  cluster_manager: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Orders', icon: ShoppingCart, path: '/orders' },
    { label: 'Artisans', icon: Hammer, path: '/artisans' },
    { label: 'Attendance', icon: UserCheck, path: '/attendance' },
    { label: 'Materials', icon: Package, path: '/materials' },
    { label: 'Production', icon: Factory, path: '/production' },
    { label: 'Payments', icon: CreditCard, path: '/payments' },
    { label: 'Analytics', icon: BarChart3, path: '/analytics' },
  ],
  supervisor: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Production', icon: Factory, path: '/production' },
    { label: 'Quality', icon: CheckSquare, path: '/quality' },
    { label: 'Attendance', icon: UserCheck, path: '/attendance' },
  ],
  artisan: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'My Tasks', icon: ClipboardList, path: '/my-tasks' },
    { label: 'Attendance', icon: UserCheck, path: '/attendance' },
    { label: 'Earnings', icon: CreditCard, path: '/earnings' },
  ],
  customer: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Marketplace', icon: Store, path: '/marketplace' },
    { label: 'My Orders', icon: ShoppingCart, path: '/my-orders' },
  ],
}

const roleLabels = {
  super_admin: 'Super Admin',
  cluster_manager: 'Cluster Manager',
  supervisor: 'Supervisor',
  artisan: 'Artisan',
  customer: 'Customer',
}

export default function Sidebar({ collapsed, onToggle }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const menu = menuByRole[user?.role] || []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={`fixed left-0 top-0 h-full bg-primary-900 flex flex-col transition-all duration-200 z-40 ${collapsed ? 'w-16' : 'w-60'}`}>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-primary-800">
        <div className="w-8 h-8 bg-gold-400 rounded-lg flex items-center justify-center flex-shrink-0">
          <Leaf size={16} className="text-primary-900" />
        </div>
        {!collapsed && (
          <div>
            <p className="text-white font-bold text-sm leading-tight">GramVikas AI</p>
            <p className="text-primary-300 text-xs">Rural ERP</p>
          </div>
        )}
      </div>

      {/* User info */}
      {!collapsed && (
        <div className="px-4 py-3 border-b border-primary-800">
          <p className="text-white text-sm font-medium truncate">{user?.name}</p>
          <p className="text-primary-300 text-xs">{roleLabels[user?.role]}</p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {menu.map(({ label, icon: Icon, path }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`
            }
            title={collapsed ? label : undefined}
          >
            <Icon size={18} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-primary-800 space-y-0.5">
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `sidebar-link ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`
          }
          title={collapsed ? 'Profile' : undefined}
        >
          <Settings size={18} className="flex-shrink-0" />
          {!collapsed && <span>Profile</span>}
        </NavLink>
        <button
          onClick={handleLogout}
          className="sidebar-link sidebar-link-inactive w-full"
          title={collapsed ? 'Logout' : undefined}
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}
