import { useMemo, useState } from 'react'
import { Plus, RefreshCw, ShoppingCart, Factory, IndianRupee, X } from 'lucide-react'
import { useApi, useMutation, fmtDate, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import AnimatedNumber from '../../components/AnimatedNumber'
import { toast } from 'react-hot-toast'

const TRANSITIONS = {
  pending: ['approved', 'cancelled'],
  approved: ['production', 'cancelled'],
  production: ['quality_check'],
  quality_check: ['ready'],
  ready: ['dispatched'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
}

const NEXT_LABELS = {
  approved: 'Approve',
  production: 'Start Production',
  quality_check: 'Send to QC',
  ready: 'Mark Ready',
  dispatched: 'Dispatch',
  delivered: 'Deliver',
  cancelled: 'Cancel',
}

const emptyItem = () => ({ productId: '', quantity: 1, unitPrice: '' })

export default function Orders() {
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal, setShowModal] = useState(false)

  const { data: orders, loading, error, refresh, lastUpdated } = useApi('/orders', {
    pollInterval: 15000,
    params: statusFilter ? { status: statusFilter } : undefined,
  })
  const { mutate: mutateStatus } = useMutation('put')
  const { mutate: createOrder, loading: creating } = useMutation('post')

  const list = orders || []

  const stats = useMemo(() => {
    const active = list.filter((o) => o.status !== 'cancelled')
    return {
      total: list.length,
      inProduction: list.filter((o) => o.status === 'production').length,
      revenue: active.reduce((s, o) => s + (o.totalAmount || 0), 0),
    }
  }, [list])

  const knownCustomers = useMemo(() => {
    const map = new Map()
    list.forEach((o) => {
      const c = o.customerId
      if (c?._id) map.set(c._id, { id: c._id, name: c.name, email: c.email })
    })
    return [...map.values()]
  }, [list])

  async function advance(order, next) {
    if (next === 'cancelled' && !window.confirm('Cancel this order?')) return
    const res = await mutateStatus(`/orders/${order._id}/status`, { status: next })
    if (res.success) {
      toast.success(`Order ${order.orderNumber} ${next === 'cancelled' ? 'cancelled' : 'updated to ' + next.replace('_', ' ')}`)
      refresh(true)
    } else toast.error(res.message)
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
      key: 'customer',
      label: 'Customer',
      render: (o) => (
        <div>
          <div className="text-sm text-gray-800">{o.customerId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{o.customerId?.email}</div>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (o) => (
        <div className="text-sm text-gray-600">
          {(o.items || []).map((it, i) => (
            <div key={i} className="truncate max-w-[220px]">
              {it.productName || it.productId?.name || 'Product'} × {it.quantity}
            </div>
          ))}
        </div>
      ),
    },
    {
      key: 'totalAmount',
      label: 'Total',
      render: (o) => <span className="font-medium">{fmtMoney(o.totalAmount)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (o) => (
        <div className="flex flex-col items-start gap-1.5">
          <StatusBadge status={o.status} />
          {TRANSITIONS[o.status]?.length > 0 && (
            <div className="flex gap-1.5">
              {TRANSITIONS[o.status].map((next) => (
                <button
                  key={next}
                  onClick={() => advance(o, next)}
                  className={`text-xs px-2 py-0.5 rounded-md border transition-colors ${
                    next === 'cancelled'
                      ? 'border-red-200 text-red-600 hover:bg-red-50'
                      : 'border-primary-200 text-primary-700 hover:bg-primary-50'
                  }`}
                >
                  {NEXT_LABELS[next]}
                </button>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'deadline',
      label: 'Deadline',
      render: (o) => <span className="text-sm text-gray-600">{fmtDate(o.deadline)}</span>,
    },
  ]

  const toolbar = (
    <div className="flex items-center gap-3">
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="input w-44"
      >
        <option value="">All statuses</option>
        {['pending', 'approved', 'production', 'quality_check', 'ready', 'dispatched', 'delivered', 'cancelled'].map((s) => (
          <option key={s} value={s}>{s.replace('_', ' ')}</option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="page-enter">
      <PageHeader
        title="Orders"
        subtitle="Track and manage customer orders"
        action={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
              </span>
            )}
            <button onClick={() => setShowModal(true)} className="btn-primary inline-flex items-center gap-2">
              <Plus size={16} /> New Order
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-primary-100 text-primary-700 flex items-center justify-center">
            <ShoppingCart size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={stats.total} />
            </div>
            <div className="text-xs text-gray-500">Total Orders</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
            <Factory size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={stats.inProduction} />
            </div>
            <div className="text-xs text-gray-500">In Production</div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
            <IndianRupee size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              <AnimatedNumber value={stats.revenue} prefix="₹" />
            </div>
            <div className="text-xs text-gray-500">Order Value (excl. cancelled)</div>
          </div>
        </div>
      </div>

      {error && (
        <div className="card p-4 mb-4 text-sm text-red-600 flex items-center gap-2">
          <RefreshCw size={15} /> {error}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={list}
        loading={loading}
        emptyText="No orders yet"
        toolbar={toolbar}
        searchable={false}
      />

      {showModal && (
        <NewOrderModal
          knownCustomers={knownCustomers}
          loading={creating}
          onClose={() => setShowModal(false)}
          onSubmit={async (body) => {
            const res = await createOrder('/orders', body)
            if (res.success) {
              toast.success('Order created')
              setShowModal(false)
              refresh(true)
            } else toast.error(res.message)
          }}
        />
      )}
    </div>
  )
}

function NewOrderModal({ knownCustomers, loading, onClose, onSubmit }) {
  const { data: productData } = useApi('/products', {})
  const prodList = productData || []
  const custList = knownCustomers

  const [customerId, setCustomerId] = useState(custList[0]?.id || '')
  const [customCustomer, setCustomCustomer] = useState('')
  const [items, setItems] = useState([emptyItem()])
  const [deadline, setDeadline] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')

  const resolvedCustomerId = customerId === '__custom' || !custList.length
    ? customCustomer.trim()
    : customerId

  const setItem = (i, patch) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))

  const onProductPick = (i, productId) => {
    const p = prodList.find((x) => x._id === productId)
    setItem(i, { productId, unitPrice: p ? p.unitPrice : '' })
  }

  const total = items.reduce((s, it) => {
    const q = Number(it.quantity) || 0
    const u = Number(it.unitPrice) || 0
    return s + q * u
  }, 0)

  const valid =
    resolvedCustomerId &&
    items.length > 0 &&
    items.every((it) => it.productId && Number(it.quantity) >= 1 && Number(it.unitPrice) >= 0)

  function submit() {
    const clusterId = prodList.find((p) => p._id === items[0]?.productId)?.clusterId
    onSubmit({
      customerId: resolvedCustomerId,
      clusterId,
      items: items.map((it) => ({
        productId: it.productId,
        quantity: Number(it.quantity),
        unitPrice: Number(it.unitPrice),
      })),
      deadline: deadline || undefined,
      deliveryAddress: deliveryAddress || undefined,
      notes: notes || undefined,
    })
  }

  return (
    <Modal title="New Order" onClose={onClose} size="lg">
      <div className="space-y-5">
        <div>
          <label className="label">Customer</label>
          {custList.length > 0 ? (
            <>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="input"
              >
                {custList.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
                <option value="__custom">Other - enter Customer ID</option>
              </select>
              {customerId === '__custom' && (
                <input
                  value={customCustomer}
                  onChange={(e) => setCustomCustomer(e.target.value)}
                  placeholder="Customer user ID (e.g. 665f...)"
                  className="input mt-2 font-mono text-xs"
                />
              )}
            </>
          ) : (
            <input
              value={customCustomer}
              onChange={(e) => setCustomCustomer(e.target.value)}
              placeholder="Customer user ID (from Users page or a previous order)"
              className="input font-mono text-xs"
            />
          )}
          <p className="text-xs text-gray-400 mt-1">
            Customers who placed orders appear here automatically. For a brand-new customer, paste their user ID.
          </p>
        </div>

        <div>
          <label className="label">Items</label>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={it.productId}
                  onChange={(e) => onProductPick(i, e.target.value)}
                  className="input flex-1"
                >
                  <option value="">Select product</option>
                  {prodList.map((p) => (
                    <option key={p._id} value={p._id}>{p.name} - {fmtMoney(p.unitPrice)}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={it.quantity}
                  onChange={(e) => setItem(i, { quantity: e.target.value })}
                  placeholder="Qty"
                  className="input w-full sm:w-24"
                />
                <input
                  type="number"
                  min="0"
                  value={it.unitPrice}
                  onChange={(e) => setItem(i, { unitPrice: e.target.value })}
                  placeholder="Unit price"
                  className="input w-full sm:w-32"
                />
                <button
                  onClick={() => setItems((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev))}
                  disabled={items.length <= 1}
                  className="btn-secondary p-2 self-start disabled:opacity-40"
                  title="Remove item"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => setItems((prev) => [...prev, emptyItem()])}
            className="mt-2 text-sm text-primary-700 hover:underline inline-flex items-center gap-1"
          >
            <Plus size={14} /> Add item
          </button>
          <div className="text-right text-sm font-medium text-gray-700 mt-2">
            Total: {fmtMoney(total)}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Deadline</label>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Delivery Address</label>
            <input
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Address"
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="input"
            placeholder="Optional notes"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={!valid || loading} className="btn-primary disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Order'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
