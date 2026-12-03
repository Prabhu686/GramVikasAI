import { useState } from 'react'
import { Eye, Package, Clock, CheckCircle2, XCircle } from 'lucide-react'
import { useApi, fmtDate, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import AnimatedNumber from '../../components/AnimatedNumber'
import Modal from '../../components/Modal'

const STAGES = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'production', label: 'In Production' },
  { key: 'quality_check', label: 'Quality Check' },
  { key: 'ready', label: 'Ready' },
  { key: 'dispatched', label: 'Dispatched' },
  { key: 'delivered', label: 'Delivered' },
]

function OrderTimeline({ order }) {
  const cancelled = order.status === 'cancelled'
  const currentIdx = STAGES.findIndex((s) => s.key === order.status)
  return (
    <div className="py-4">
      {cancelled ? (
        <div className="flex items-center gap-3 text-red-600 bg-red-50 rounded-lg p-4">
          <XCircle size={22} />
          <div>
            <div className="font-medium">Order Cancelled</div>
            <div className="text-sm text-red-500">This order was cancelled and will not be fulfilled.</div>
          </div>
        </div>
      ) : (
        <div className="flex items-start">
          {STAGES.map((stage, i) => {
            const done = i < currentIdx
            const current = i === currentIdx
            return (
              <div key={stage.key} className="flex-1 flex flex-col items-center relative">
                {i > 0 && (
                  <div
                    className={`absolute top-4 right-1/2 w-full h-0.5 ${
                      i <= currentIdx ? 'bg-primary-500' : 'bg-gray-200'
                    }`}
                  />
                )}
                <div
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                    done
                      ? 'bg-primary-500 border-primary-500 text-white'
                      : current
                      ? 'bg-white border-primary-500 text-primary-600 animate-pulse'
                      : 'bg-white border-gray-200 text-gray-300'
                  }`}
                >
                  {done ? <CheckCircle2 size={16} /> : current ? <Clock size={14} /> : <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />}
                </div>
                <div
                  className={`mt-2 text-[11px] sm:text-xs text-center leading-tight ${
                    current ? 'text-primary-700 font-medium' : done ? 'text-gray-600' : 'text-gray-400'
                  }`}
                >
                  {stage.label}
                </div>
              </div>
            )
          })}
        </div>
      )}
      <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
        <div><span className="text-gray-400">Placed on</span> <span className="text-gray-800">{fmtDate(order.createdAt)}</span></div>
        <div><span className="text-gray-400">Deadline</span> <span className="text-gray-800">{fmtDate(order.deadline)}</span></div>
        {order.approvedAt && <div><span className="text-gray-400">Approved</span> <span className="text-gray-800">{fmtDate(order.approvedAt)}</span></div>}
        {order.dispatchedAt && <div><span className="text-gray-400">Dispatched</span> <span className="text-gray-800">{fmtDate(order.dispatchedAt)}</span></div>}
        {order.deliveredAt && <div><span className="text-gray-400">Delivered</span> <span className="text-gray-800">{fmtDate(order.deliveredAt)}</span></div>}
      </div>
    </div>
  )
}

export default function MyOrders() {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const { data: orders, loading, error, lastUpdated } = useApi('/orders', { pollInterval: 15000 })

  const list = (orders || []).filter((o) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      (o.orderNumber || '').toLowerCase().includes(q) ||
      (o.items || []).some((it) => (it.productName || '').toLowerCase().includes(q)) ||
      o.status.toLowerCase().includes(q)
    )
  })

  const all = orders || []
  const stats = {
    total: all.length,
    active: all.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
    value: all.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + (o.totalAmount || 0), 0),
  }

  const columns = [
    {
      key: 'orderNumber',
      label: 'Order',
      render: (o) => (
        <div>
          <div className="font-medium text-gray-900">{o.orderNumber || '—'}</div>
          <div className="text-xs text-gray-400">{fmtDate(o.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (o) => (
        <div className="text-sm text-gray-600">
          {(o.items || []).slice(0, 3).map((it, i) => (
            <div key={i} className="truncate max-w-[220px]">
              {it.productName || 'Product'} × {it.quantity}
            </div>
          ))}
          {(o.items || []).length > 3 && <div className="text-xs text-gray-400">+{o.items.length - 3} more</div>}
        </div>
      ),
    },
    { key: 'totalAmount', label: 'Total', render: (o) => <span className="font-medium">{fmtMoney(o.totalAmount)}</span> },
    { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    { key: 'deadline', label: 'Deadline', render: (o) => <span className="text-sm text-gray-600">{fmtDate(o.deadline)}</span> },
    {
      key: 'actions',
      label: '',
      render: (o) => (
        <button onClick={() => setSelected(o)} className="btn-secondary inline-flex items-center gap-1.5 text-xs py-1.5">
          <Eye size={14} /> Track
        </button>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="My Orders"
        subtitle="Track your orders from placement to delivery"
        action={
          lastUpdated && (
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
          )
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center">
            <Package size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.total} /></div>
            <div className="text-xs text-gray-500">Total Orders</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Clock size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.active} /></div>
            <div className="text-xs text-gray-500">In Progress</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.value} prefix="₹" /></div>
            <div className="text-xs text-gray-500">Total Value</div>
          </div>
        </div>
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <DataTable
        columns={columns}
        rows={list}
        loading={loading}
        emptyText="You have not placed any orders yet"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search orders..." />}
      />

      {selected && (
        <Modal title={`Order ${selected.orderNumber || ''}`} onClose={() => setSelected(null)} size="lg">
          <OrderTimeline order={selected} />
          <div className="border-t border-gray-100 pt-4 space-y-2">
            {(selected.items || []).map((it, i) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <span className="text-gray-700">{it.productName || 'Product'} × {it.quantity}</span>
                <span className="text-gray-500">{fmtMoney(it.totalPrice ?? it.quantity * it.unitPrice)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 font-medium">
              <span>Total</span>
              <span>{fmtMoney(selected.totalAmount)}</span>
            </div>
            {selected.deliveryAddress && (
              <div className="text-sm text-gray-500 pt-2">Delivery to: {selected.deliveryAddress}</div>
            )}
            {selected.notes && <div className="text-sm text-gray-500">Notes: {selected.notes}</div>}
          </div>
        </Modal>
      )}
    </div>
  )
}
