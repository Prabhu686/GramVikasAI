import { useMemo, useState } from 'react'
import { Wallet, CheckCircle2, Clock3, TrendingDown, Receipt, CalendarRange } from 'lucide-react'
import { useApi, fmtDate, fmtMoney } from '../../hooks/useApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import AnimatedNumber from '../../components/AnimatedNumber.jsx'
import { ClientSearchInput } from '../../components/DataTable.jsx'

const monthLabel = (m, y) =>
  new Date(y, (m || 1) - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })

const methodLabel = (m) => ({ cash: 'Cash', bank_transfer: 'Bank Transfer', upi: 'UPI' }[m] || m || '—')

function BreakdownModal({ payment, onClose }) {
  const rows = payment.taskBreakdown || []
  return (
    <Modal title={`Breakdown · ${monthLabel(payment.period?.month, payment.period?.year)}`} onClose={onClose} size="lg">
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Total Earned</p>
            <p className="font-semibold text-gray-900">{fmtMoney(payment.totalEarned)}</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Advances</p>
            <p className="font-semibold text-gray-900">{fmtMoney(payment.advances)}</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Deductions</p>
            <p className="font-semibold text-gray-900">{fmtMoney(payment.deductions)}</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Net Payable</p>
            <p className="font-semibold text-gray-900">{fmtMoney(payment.netPayable)}</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Paid</p>
            <p className="font-semibold text-green-700">{fmtMoney(payment.paidAmount)}</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Pending Balance</p>
            <p className="font-semibold text-amber-700">{fmtMoney(payment.pendingBalance)}</p>
          </div>
        </div>

        {payment.notes && (
          <div className="rounded-lg bg-earth-100 p-3 text-sm text-earth-500">{payment.notes}</div>
        )}

        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
            <Receipt size={14} className="text-primary-700" /> Task Breakdown
          </h4>
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[400px]">
                <thead>
                  <tr className="bg-gray-50/70">
                    <th className="table-header">Task</th>
                    <th className="table-header">Quantity</th>
                    <th className="table-header">Rate</th>
                    <th className="table-header">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b, i) => (
                    <tr key={b.taskId || i} className="border-t border-gray-50">
                      <td className="table-cell font-mono text-xs">{String(b.taskId || '').slice(-8) || '—'}</td>
                      <td className="table-cell">{b.quantity ?? '—'}</td>
                      <td className="table-cell">{fmtMoney(b.rate)}</td>
                      <td className="table-cell font-medium">{fmtMoney(b.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400 py-4 text-center">No task breakdown recorded for this period</p>
          )}
        </div>

        <div className="flex justify-end">
          <button className="btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </Modal>
  )
}

export default function Earnings() {
  const { user } = useAuth()
  const { data: payments, loading, error } = useApi('/payments', {
    pollInterval: 15000,
    params: user?.artisanId ? { artisanId: user.artisanId } : {},
  })

  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)

  // GET /payments is not artisan-scoped server-side; filter client-side
  // (by artisanId populate match when we could not query, or by name fallback).
  const mine = useMemo(() => {
    const list = payments || []
    if (user?.artisanId) return list.filter((p) => {
      const id = p.artisanId?._id || p.artisanId
      return String(id) === String(user.artisanId)
    })
    if (!user?.name) return []
    return list.filter((p) => p.artisanId?.name === user.name)
  }, [payments, user])

  const now = new Date()
  const thisMonth = now.getMonth() + 1
  const thisYear = now.getFullYear()

  const stats = useMemo(() => {
    const monthPayments = mine.filter(
      (p) => p.period?.month === thisMonth && p.period?.year === thisYear
    )
    const monthEarned = monthPayments.reduce((s, p) => s + (p.netPayable || 0), 0)
    const totalPaid = mine.filter((p) => p.status === 'paid').reduce((s, p) => s + (p.paidAmount || 0), 0)
    const pending = mine.filter((p) => p.status !== 'paid').reduce(
      (s, p) => s + ((p.pendingBalance != null ? p.pendingBalance : (p.netPayable || 0) - (p.paidAmount || 0))),
      0
    )
    const lifetime = mine.reduce((s, p) => s + (p.totalEarned || 0), 0)
    return { monthEarned, totalPaid, pending, lifetime }
  }, [mine, thisMonth, thisYear])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return mine
    return mine.filter(
      (p) =>
        String(p.period?.month || '').includes(q) ||
        p.status?.includes(q) ||
        methodLabel(p.paymentMethod).toLowerCase().includes(q)
    )
  }, [mine, search])

  const statCards = [
    {
      label: 'This Month (Net)',
      value: stats.monthEarned,
      icon: <Wallet size={20} />,
      iconCls: 'bg-primary-100 text-primary-700',
      format: (v) => `₹${v.toLocaleString('en-IN')}`,
    },
    {
      label: 'Total Paid Out',
      value: stats.totalPaid,
      icon: <CheckCircle2 size={20} />,
      iconCls: 'bg-green-100 text-green-700',
      format: (v) => `₹${v.toLocaleString('en-IN')}`,
    },
    {
      label: 'Pending Balance',
      value: stats.pending,
      icon: <Clock3 size={20} />,
      iconCls: 'bg-amber-100 text-amber-700',
      format: (v) => `₹${v.toLocaleString('en-IN')}`,
    },
    {
      label: 'Lifetime Earnings',
      value: stats.lifetime,
      icon: <TrendingDown size={20} />,
      iconCls: 'bg-earth-100 text-earth-500',
      format: (v) => `₹${v.toLocaleString('en-IN')}`,
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Earnings"
        subtitle="Your wage payments and history"
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <ClientSearchInput value={search} onChange={setSearch} placeholder="Search month, status..." />
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((s) => (
          <div key={s.label} className="card card-hover stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  <AnimatedNumber value={s.value} format={s.format} />
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.iconCls}`}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <div className="card p-0 animate-fade-in">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <CalendarRange size={15} className="text-primary-700" /> Payment History
          </h2>
          <span className="text-xs text-gray-400">{mine.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="bg-gray-50/70">
                <th className="table-header">Period</th>
                <th className="table-header">Net Payable</th>
                <th className="table-header">Paid</th>
                <th className="table-header">Pending</th>
                <th className="table-header">Method</th>
                <th className="table-header">Payment Date</th>
                <th className="table-header">Status</th>
                <th className="table-header text-right">Details</th>
              </tr>
            </thead>
            <tbody className={loading && !payments ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
              {loading && !payments ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(8)].map((_, j) => (
                      <td key={j} className="table-cell"><div className="h-4 skeleton rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : rows.length ? (
                rows.map((p, i) => (
                  <tr
                    key={p._id}
                    className="border-t border-gray-50 hover:bg-primary-50/40 transition-colors table-row-enter"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <td className="table-cell font-medium text-gray-900">{monthLabel(p.period?.month, p.period?.year)}</td>
                    <td className="table-cell">{fmtMoney(p.netPayable)}</td>
                    <td className="table-cell text-green-700">{fmtMoney(p.paidAmount)}</td>
                    <td className="table-cell text-amber-700">
                      {fmtMoney(p.pendingBalance != null ? p.pendingBalance : (p.netPayable || 0) - (p.paidAmount || 0))}
                    </td>
                    <td className="table-cell">{methodLabel(p.paymentMethod)}</td>
                    <td className="table-cell">{fmtDate(p.paymentDate)}</td>
                    <td className="table-cell"><StatusBadge status={p.status} /></td>
                    <td className="table-cell text-right">
                      <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setSelected(p)}>
                        View Breakdown
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-gray-400">No payment records yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <BreakdownModal payment={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
