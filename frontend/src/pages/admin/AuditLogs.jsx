import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../../services/api'
import { ChevronLeft, ChevronRight, RefreshCw, ScrollText } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import { ROLE_LABELS } from '../../utils/roles'

const ROLE_STYLES = {
  super_admin: 'bg-purple-100 text-purple-800',
  cluster_manager: 'bg-indigo-100 text-indigo-800',
  supervisor: 'bg-blue-100 text-blue-800',
  artisan: 'bg-amber-100 text-amber-800',
  customer: 'bg-teal-100 text-teal-800',
}

function RoleBadge({ role }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_STYLES[role] || 'bg-gray-100 text-gray-700'}`}>
      {ROLE_LABELS[role] || role || '—'}
    </span>
  )
}

const fmtDateTime = (d) =>
  d
    ? `${new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} · ${new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    : '—'

const PAGE_SIZE = 50

export default function AuditLogs() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [logs, setLogs] = useState(null)
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)

  // GET /audit-logs returns { success, data: [...], pagination: {...} } —
  // the pagination field lives outside `data`, so we fetch directly to keep it.
  const load = useCallback(async (silent = false, pageArg) => {
    if (!silent) setLoading(true)
    try {
      const { data: body } = await api.get('/audit-logs', { params: { page: pageArg ?? page, limit: PAGE_SIZE } })
      setLogs(body.data || [])
      setPagination(body.pagination || null)
      setError(null)
      setLastUpdated(new Date())
    } catch (err) {
      setError(err.response?.data?.message || err.message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const id = setInterval(() => load(true), 60000)
    return () => clearInterval(id)
  }, [load])

  const actions = useMemo(() => {
    const set = new Set((logs || []).map((l) => l.action).filter(Boolean))
    return [...set].sort()
  }, [logs])

  const [actionFilter, setActionFilter] = useState('all')

  const filtered = useMemo(() => {
    let list = logs || []
    if (actionFilter !== 'all') list = list.filter((l) => l.action === actionFilter)
    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (l) =>
          l.action?.toLowerCase().includes(q) ||
          l.resource?.toLowerCase().includes(q) ||
          l.resourceId?.toLowerCase().includes(q) ||
          l.userId?.name?.toLowerCase().includes(q) ||
          l.userId?.email?.toLowerCase().includes(q) ||
          l.ip?.toLowerCase().includes(q)
      )
    }
    return list
  }, [logs, actionFilter, search])

  const columns = [
    {
      key: 'createdAt', label: 'Timestamp',
      render: (l) => <span className="text-xs text-gray-500 whitespace-nowrap tabular-nums">{fmtDateTime(l.createdAt)}</span>,
    },
    {
      key: 'user', label: 'User',
      render: (l) => l.userId ? (
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{l.userId.name}</p>
          <p className="text-xs text-gray-400 truncate">{l.userId.email}</p>
        </div>
      ) : <span className="text-sm text-gray-300">System</span>,
    },
    { key: 'role', label: 'Role', render: (l) => l.userId ? <RoleBadge role={l.userId.role} /> : <span className="text-sm text-gray-300">—</span> },
    {
      key: 'action', label: 'Action',
      render: (l) => (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-primary-50 text-primary-700 text-xs font-medium">
          <ScrollText size={12} /> {l.action || '—'}
        </span>
      ),
    },
    {
      key: 'resource', label: 'Resource',
      render: (l) => (
        <span className="text-sm text-gray-600">
          {l.resource || l.resourceType || '—'}
          {l.resourceId ? <span className="block text-xs text-gray-400 font-mono">{l.resourceId}</span> : null}
        </span>
      ),
    },
    { key: 'ip', label: 'IP', render: (l) => <span className="text-xs text-gray-500 font-mono">{l.ip || '—'}</span> },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Audit Logs"
        subtitle="System activity trail — who did what and when"
        action={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-gray-400">
                Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button className="btn-secondary" onClick={() => load(true)}>
              <RefreshCw size={15} className="mr-1" /> Refresh
            </button>
          </div>
        }
      />

      {error && (
        <div className="card p-4 mb-4 border border-red-200 text-sm text-red-600">{error}</div>
      )}

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading && !logs}
        emptyText="No audit entries found"
        searchable={false}
        toolbar={
          <div className="flex flex-col sm:flex-row gap-3">
            <ClientSearchInput value={search} onChange={setSearch} placeholder="Search user, action, IP..." />
            <select className="input sm:w-44" value={actionFilter} onChange={(e) => setActionFilter(e.target.value)}>
              <option value="all">All Actions</option>
              {actions.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 text-sm text-gray-500">
        <span>
          Page {page}{pagination?.pages ? ` of ${pagination.pages}` : ''}
          {pagination?.total != null ? ` · ${pagination.total} total entries` : ''}
        </span>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary !py-1.5 !px-3"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={15} /> Prev
          </button>
          <span className="px-2 tabular-nums font-medium">{page}</span>
          <button
            className="btn-secondary !py-1.5 !px-3"
            disabled={loading || (pagination?.pages ? page >= pagination.pages : true)}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}
