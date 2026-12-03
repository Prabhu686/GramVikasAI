export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  MANAGER: 'cluster_manager',
  SUPERVISOR: 'supervisor',
  ARTISAN: 'artisan',
  CUSTOMER: 'customer',
}

const ALL_ROLES = Object.values(ROLES)

export const isValidRole = (role) => ALL_ROLES.includes(role)

export const ROLE_HOME = {
  super_admin: '/dashboard',
  cluster_manager: '/dashboard',
  supervisor: '/dashboard',
  artisan: '/dashboard',
  customer: '/dashboard',
}

export const roleHome = (role) => ROLE_HOME[role] || '/login'

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  cluster_manager: 'Cluster Manager',
  supervisor: 'Supervisor',
  artisan: 'Artisan',
  customer: 'Customer',
}
