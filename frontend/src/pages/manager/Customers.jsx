import { useMemo, useState } from 'react'
import { Users, UserCheck, IndianRupee, Eye, RefreshCw } from 'lucide-react'
import { useApi, fmtDate, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable from '../../components/DataTable'
import { ClientSearchInput } from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import AnimatedNumber from '../../components/AnimatedNumber'

const ACTIVE_STATUSES = ['pending', 'approved', 'production', 'quality_check', 'ready', 'dispatched']

export default function Customers() {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  const { data: customers, loading, error, refresh, lastUpdated } = useApi('/users', {
    pollInterval: 30000,
    params: { role: 'customer' },
  })
  const { data: ordersData } = useApi('/orders', { pollInterval: 30000 })

  const customerList = customers || []
  const orders = ordersData || []

  // Group order stats per customer via populated customerId
  const orderStats = useMemo(() => {
    const map = {}
    orders.forEach((o) => {
      const id = o.customerId?._id
      if (!id) return
      if (!map[id]) map[id] = { total: 0, spend: 0, active: 0, last: null, list: [] }
      map[id].total += 1
      map[id].spend += o.status !== 'cancelled' ? (o.totalAmount || 0) : 0
      if (ACTIVE_STATUSES.includes(o.status)) map[id].active += 1
      if (!map[id].last || new Date(o.createdAt) > new Date(map[id].last)) map[id].last = o.createdAt
      map[id].list.push(o)
    })
    return map
  }, [orders])

  const stats = useMemo(() => {
    const withActive = customerList.filter((c) => (orderStats[c._id]?.active || 0) > 0).length
    const totalSpend = Object.values(orderStats).reduce((s, v) => s + v.spend, 0)
    const orderCount = Object.values(orderStats).reduce((s, v) => s + v.total, 0)
    return {
      total: customerList.length,
      withActive,
      avgOrderValue: orderCount ? totalSpend / orderCount : 0,
    }
  }, [customerList, orderStats])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customerList.filter((c) => {
      if (!q) return true
      return [c.name, c.email, c.phone].some((v) => (v || '').toLowerCase().includes(q))
    })
  }, [customerList, search])

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      render: (c) => (
        <div>
          <div className="font-medium text-gray-900">{c.name || '—'}</div>
          <div className="text-xs text-gray-400">{c.email || '—'}</div>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone', render: (c) => <span className="text-sm text-gray-600">{c.phone || '—'}</span> },
    {
      key: 'orders',
      label: 'Orders',
      render: (c) => <span className="font-medium">{orderStats[c._id]?.total || 0}</span>,
    },
    {
      key: 'spend',
      label: 'Total Spend',
      render: (c) => <span className="font-medium">{fmtMoney(orderStats[c._id]?.spend || 0)}</span>,
    },
    {
      key: 'last',
      label: 'Last Order',
      render: (c) => <span className="text-sm text-gray-600">{orderStats[c._id]?.last ? fmtDate(orderStats[c._id].last) : '—'}</span>,
    },
    {
      key: 'active',
      label: 'Active',
      render: (c) => {
        const n = orderStats[c._id]?.active || 0
        return <StatusBadge status={n > 0 ? 'in_progress' : 'on_hold'} label={n > 0 ? `${n} active` : 'None'} />
      },
    },
    {
      key: 'actions',
      label: '',
      render: (c) => (
        <button className="btn-secondary inline-flex items-center gap-1.5" onClick={() => setSelected(c)}>
          <Eye size={14} /> View
        </button>
      ),
    },
  ]

  const selectedOrders = selected ? (orderStats[selected._id]?.list || []) : []

  return (
    <div className="page-enter">
      <PageHeader
        title="Customers"
        subtitle="Customer directory with order history and engagement"
        action={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
              </span>
            )}
            <button className="btn-secondary flex items-center gap-2" onClick={() => { refresh(); }}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        }
      />

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-primary-50 text-primary-600"><Users size={22} /></div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={stats.total} />
            </div>
            <div className="text-xs text-gray-500">Total Customers</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600"><UserCheck size={22} /></div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={stats.withActive} />
            </div>
            <div className="text-xs text-gray-500">With Active Orders</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-5 flex items-center gap-4">
          <div className="p-3 rounded-lg bg-green-50 text-green-600"><IndianRupee size={22} /></div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={Math.round(stats.avgOrderValue)} prefix="₹" />
            </div>
            <div className="text-xs text-gray-500">Avg Order Value</div>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        emptyText="No customers found"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search customers..." />}
      />

      {selected && (
        <Modal title={`${selected.name || 'Customer'} — Order History`} onClose={() => setSelected(null)} size="lg">
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div><span className="text-gray-400">Email:</span> {selected.email || '—'}</div>
              <div><span className="text-gray-400">Phone:</span> {selected.phone || '—'}</div>
              <div><span className="text-gray-400">Orders:</span> {selectedOrders.length}</div>
              <div><span className="text-gray-400">Spend:</span> {fmtMoney(orderStats[selected._id]?.spend || 0)}</div>
            </div>
            {selectedOrders.length ? (
              <div className="border border-gray-100 rounded-lg overflow-hidden">
                {selectedOrders.map((o) => (
                  <div key={o._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {(o.items || []).map((it) => it.productName || it.productId?.name || 'Product').join(', ') || o.orderNumber || 'Order'}
                      </div>
                      <div className="text-xs text-gray-400">
                        {o.orderNumber} · Qty {o.items?.reduce((s, it) => s + it.quantity, 0) || 0} · {fmtDate(o.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">{fmtMoney(o.totalAmount)}</span>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-gray-400">No orders yet</div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
