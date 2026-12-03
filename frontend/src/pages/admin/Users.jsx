import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { Plus, ShieldCheck, UserCog, HardHat, ShoppingCart, RefreshCw, UserRound } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'
import { ROLE_LABELS } from '../../utils/roles'

const ROLE_STYLES = {
  super_admin: 'bg-purple-100 text-purple-800',
  cluster_manager: 'bg-indigo-100 text-indigo-800',
  supervisor: 'bg-blue-100 text-blue-800',
  artisan: 'bg-amber-100 text-amber-800',
  customer: 'bg-teal-100 text-teal-800',
}

const ROLE_ICONS = {
  super_admin: ShieldCheck,
  cluster_manager: UserCog,
  supervisor: UserCog,
  artisan: HardHat,
  customer: ShoppingCart,
  fallback: UserRound,
}

const CLUSTER_ROLES = ['cluster_manager', 'supervisor', 'artisan']

function RoleBadge({ role }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${ROLE_STYLES[role] || 'bg-gray-100 text-gray-700'}`}>
      {ROLE_LABELS[role] || role}
    </span>
  )
}

const EMPTY_FORM = { name: '', email: '', password: '', role: 'customer', phone: '', clusterId: '' }

export default function Users() {
  const { user: me } = useAuth()
  const { data: users, loading, refresh } = useApi('/users', { pollInterval: 60000 })
  const { data: clusters } = useApi('/clusters', { skip: !me || me.role !== 'super_admin' })
  const { mutate, loading: saving } = useMutation('post')

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const roleCounts = useMemo(() => {
    const counts = {}
    ;(users || []).forEach((u) => { counts[u.role] = (counts[u.role] || 0) + 1 })
    return counts
  }, [users])

  const filtered = useMemo(() => {
    let list = users || []
    if (roleFilter !== 'all') list = list.filter((u) => u.role === roleFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter((u) =>
        u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q) || u.phone?.includes(q)
      )
    }
    return list
  }, [users, roleFilter, search])

  const toggleActive = async (u) => {
    const res = await mutate(`/users/${u._id}/toggle`, null, { method: 'patch' })
    if (res.success) {
      toast.success(`${u.name} ${res.data?.data?.isActive ? 'activated' : 'deactivated'}`)
      refresh()
    } else {
      toast.error(res.message || 'Failed to toggle user')
    }
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    const body = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    }
    if (form.phone.trim()) body.phone = form.phone.trim()
    if (CLUSTER_ROLES.includes(form.role) && form.clusterId) body.clusterId = form.clusterId
    const res = await mutate('/users', body)
    if (res.success) {
      toast.success('User created')
      setModalOpen(false)
      setForm(EMPTY_FORM)
      refresh()
    } else {
      toast.error(res.message || 'Failed to create user')
    }
  }

  const columns = [
    {
      key: 'name', label: 'User',
      render: (u) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold shrink-0">
            {u.name?.split(' ').map((w) => w[0]).slice(0, 2).join('') || '?'}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate">{u.name}</p>
            <p className="text-xs text-gray-400 truncate">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', label: 'Role', render: (u) => <RoleBadge role={u.role} /> },
    {
      key: 'cluster', label: 'Cluster',
      render: (u) => u.clusterId ? (
        <span className="text-sm text-gray-600">{u.clusterId.name} <span className="text-xs text-gray-400 font-mono">{u.clusterId.code}</span></span>
      ) : <span className="text-sm text-gray-300">—</span>,
    },
    { key: 'phone', label: 'Phone', render: (u) => <span className="text-sm text-gray-600">{u.phone || '—'}</span> },
    { key: 'createdAt', label: 'Joined', render: (u) => <span className="text-sm text-gray-500">{fmtDate(u.createdAt)}</span> },
    {
      key: 'active', label: 'Status',
      render: (u) => {
        if (me?.role !== 'super_admin') {
          return (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${u.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
              {u.isActive ? 'Active' : 'Inactive'}
            </span>
          )
        }
        return (
        <button
          onClick={() => u._id !== me?._id && toggleActive(u)}
          disabled={u._id === me?._id}
          title={u._id === me?._id ? 'You cannot deactivate yourself' : (u.isActive ? 'Deactivate' : 'Activate')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
            u.isActive ? 'bg-green-100 text-green-800 hover:bg-green-200' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
          } ${u._id === me?._id ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
          {u.isActive ? 'Active' : 'Inactive'}
        </button>
        )
      },
    },
  ]

  const roleStat = (role) => {
    const Icon = ROLE_ICONS[role]
    return (
      <button
        key={role}
        onClick={() => setRoleFilter(roleFilter === role ? 'all' : role)}
        className={`card card-hover stat-card text-left ${roleFilter === role ? 'ring-2 ring-primary-500' : ''}`}
      >
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${ROLE_STYLES[role]}`}>
            <Icon size={18} />
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">{roleCounts[role] || 0}</p>
            <p className="text-xs font-medium text-gray-500">{ROLE_LABELS[role]}s</p>
          </div>
        </div>
      </button>
    )
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Users"
        subtitle="Manage platform accounts and role assignments"
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button className="btn-secondary" onClick={() => refresh(true)}>
              <RefreshCw size={15} className="mr-1" /> Refresh
            </button>
            {me?.role === 'super_admin' && (
              <button className="btn-primary" onClick={() => setModalOpen(true)}>
                <Plus size={16} className="mr-1" /> Add User
              </button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        {['super_admin', 'cluster_manager', 'supervisor', 'artisan', 'customer'].map(roleStat)}
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        emptyText="No users found"
        searchable={false}
        toolbar={
          <div className="flex flex-col sm:flex-row gap-3">
            <ClientSearchInput value={search} onChange={setSearch} placeholder="Search name, email, phone..." />
            <select className="input sm:w-44" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="all">All Roles</option>
              {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        }
      />

      {modalOpen && (
        <Modal title="Add User" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input className="input" value={form.name} onChange={set('name')} required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={set('email')} required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" className="input" value={form.password} onChange={set('password')} required minLength={6} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Role</label>
                <select className="input" value={form.role} onChange={set('role')} required>
                  {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input" value={form.phone} onChange={set('phone')} placeholder="+91..." />
              </div>
            </div>
            {CLUSTER_ROLES.includes(form.role) && (
              <div>
                <label className="label">Cluster</label>
                <select className="input" value={form.clusterId} onChange={set('clusterId')} required>
                  <option value="">Select cluster</option>
                  {(clusters || []).filter((c) => c.isActive !== false).map((c) => (
                    <option key={c._id} value={c._id}>{c.name} ({c.code})</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
