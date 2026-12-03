import { useMemo, useState } from 'react'
import { IndianRupee, Hourglass, Users, Calculator, CheckCircle2, ChevronRight, Wallet, CalendarDays, ListChecks } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate, fmtMoney } from '../../hooks/useApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable from '../../components/DataTable.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import AnimatedNumber from '../../components/AnimatedNumber.jsx'

const LIVE_PILL = (
  <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
    <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
  </span>
)

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const now = new Date()

function MarkPaidModal({ payment, onClose, onDone }) {
  const { mutate, loading } = useMutation('put')
  const pending = payment.pendingBalance || 0
  const [form, setForm] = useState({
    amount: pending > 0 ? pending : '',
    paymentMethod: payment.paymentMethod || 'cash',
    transactionRef: '',
  })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!amount || amount <= 0) return toast.error('Enter a payment amount')
    if (amount > pending) return toast.error(`Amount exceeds pending balance of ${fmtMoney(pending)}`)
    const newPaid = (payment.paidAmount || 0) + amount
    const newPending = Math.max(0, pending - amount)
    const res = await mutate(`/payments/${payment._id}`, {
      paidAmount: newPaid,
      pendingBalance: newPending,
      status: newPending === 0 ? 'paid' : 'partial',
      paymentDate: new Date().toISOString(),
      paymentMethod: form.paymentMethod,
      transactionRef: form.transactionRef || undefined,
    })
    if (res.success) {
      toast.success('Payment recorded')
      onDone()
    } else {
      toast.error(res.message || 'Failed to record payment')
    }
  }

  return (
    <Modal title="Mark Paid" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-primary-50 p-3 text-sm text-primary-800">
          <div className="font-medium">{payment.artisanId?.name || 'Artisan'}</div>
          <div className="mt-0.5">
            Period: {payment.period?.month ? MONTHS[payment.period.month - 1] : '—'} {payment.period?.year || ''}
            {' · '}Net payable {fmtMoney(payment.netPayable)}
          </div>
          <div className="mt-0.5">Pending balance: {fmtMoney(pending)}</div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Amount (₹)</label>
            <input type="number" min="1" max={pending} className="input" value={form.amount} onChange={set('amount')} required />
          </div>
          <div>
            <label className="label">Payment Method</label>
            <select className="input" value={form.paymentMethod} onChange={set('paymentMethod')}>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label">Transaction Reference</label>
          <input className="input" value={form.transactionRef} onChange={set('transactionRef')} placeholder="Optional (UPI ref, cheque no.)" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Recording...' : 'Record Payment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function CalculateWagesModal({ artisans, onClose, onCreated }) {
  const calcMut = useMutation('post')
  const recordMut = useMutation('post')
  const [form, setForm] = useState({
    artisanId: '',
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  })
  const [result, setResult] = useState(null)
  const [advances, setAdvances] = useState('0')
  const [deductions, setDeductions] = useState('0')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const runCalculation = async (e) => {
    e?.preventDefault?.()
    if (!form.artisanId) return toast.error('Select an artisan')
    setResult(null)
    const res = await calcMut.mutate('/payments/calculate', {
      artisanId: form.artisanId,
      month: Number(form.month),
      year: Number(form.year),
    })
    if (res.success) {
      setResult(res.data?.data)
    } else {
      toast.error(res.message || 'Wage calculation failed')
    }
  }

  const recordPayment = async () => {
    if (!result) return
    const adv = Number(advances) || 0
    const ded = Number(deductions) || 0
    const netPayable = Math.max(0, (result.netPayable || 0) - adv - ded)
    const res = await recordMut.mutate('/payments', {
      artisanId: form.artisanId,
      period: { month: Number(form.month), year: Number(form.year) },
      totalEarned: result.totalEarned || 0,
      advances: adv,
      deductions: ded,
      netPayable,
      paidAmount: 0,
      pendingBalance: netPayable,
      status: 'pending',
      paymentMethod: 'cash',
      notes: `Calculated from ${result.taskBreakdown?.length || 0} task(s), ${result.attendanceDays ?? 0} attendance day(s)`,
    })
    if (res.success) {
      toast.success('Payment record created')
      onCreated()
    } else {
      toast.error(res.message || 'Failed to create payment record')
    }
  }

  const busy = calcMut.loading || recordMut.loading

  return (
    <Modal title="Calculate Wages" onClose={onClose} size="lg">
      <form onSubmit={runCalculation} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="label">Artisan</label>
            <select className="input" value={form.artisanId} onChange={set('artisanId')} required>
              <option value="">Select artisan</option>
              {artisans.map((a) => (
                <option key={a._id} value={a._id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Month</label>
            <select className="input" value={form.month} onChange={set('month')}>
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Year</label>
            <input type="number" min="2020" max={now.getFullYear() + 1} className="input" value={form.year} onChange={set('year')} />
          </div>
        </div>
        <button type="submit" className="btn-secondary text-sm inline-flex items-center gap-1.5" disabled={calcMut.loading}>
          <Calculator size={15} /> {calcMut.loading ? 'Calculating...' : 'Calculate'}
        </button>
      </form>

      {result && (
        <div className="mt-5 pt-4 border-t border-gray-100 space-y-4">
          <div className="rounded-lg bg-primary-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-primary-900">{result.artisan?.name || 'Artisan'}</div>
                <div className="text-xs text-primary-700 mt-0.5">
                  {result.artisan?.wageType?.replace('_', ' ') || 'wage'} · {MONTHS[form.month - 1]} {form.year}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary-900">
                  <AnimatedNumber value={result.netPayable || 0} prefix="₹" />
                </div>
                <div className="text-xs text-primary-600">Net payable</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-3">
              <div className="rounded-lg bg-white/60 p-2.5 text-center">
                <div className="text-sm font-semibold text-gray-900">{fmtMoney(result.totalEarned)}</div>
                <div className="text-xs text-gray-500">Total earned</div>
              </div>
              <div className="rounded-lg bg-white/60 p-2.5 text-center">
                <div className="text-sm font-semibold text-gray-900">{result.taskBreakdown?.length || 0}</div>
                <div className="text-xs text-gray-500">Tasks included</div>
              </div>
              <div className="rounded-lg bg-white/60 p-2.5 text-center">
                <div className="text-sm font-semibold text-gray-900">{result.attendanceDays ?? 0}</div>
                <div className="text-xs text-gray-500">Attendance days</div>
              </div>
            </div>
          </div>

          {result.taskBreakdown?.length > 0 && (
            <div className="rounded-lg border border-gray-100 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
                    <th className="px-3 py-2">Task</th>
                    <th className="px-3 py-2">Quantity</th>
                    <th className="px-3 py-2">Rate</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {result.taskBreakdown.map((t, i) => (
                    <tr key={t.taskId || i} className="border-t border-gray-50">
                      <td className="px-3 py-2 text-gray-600">#{i + 1}</td>
                      <td className="px-3 py-2 text-gray-600">{t.quantity}</td>
                      <td className="px-3 py-2 text-gray-600">{fmtMoney(t.rate)}</td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900">{fmtMoney(t.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Advances (₹)</label>
              <input type="number" min="0" className="input" value={advances} onChange={(e) => setAdvances(e.target.value)} />
            </div>
            <div>
              <label className="label">Deductions (₹)</label>
              <input type="number" min="0" className="input" value={deductions} onChange={(e) => setDeductions(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="btn-primary inline-flex items-center gap-1.5"
              onClick={recordPayment}
              disabled={busy}
            >
              <Wallet size={15} /> {recordMut.loading ? 'Creating...' : 'Create Payment Record'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function Payments() {
  const paymentsApi = useApi('/payments', { pollInterval: 30000 })
  const artisansApi = useApi('/artisans', {})
  const [markPaid, setMarkPaid] = useState(null)
  const [showCalc, setShowCalc] = useState(false)

  const payments = paymentsApi.data || []
  const artisans = artisansApi.data || []

  const stats = useMemo(() => {
    const m = now.getMonth()
    const y = now.getFullYear()
    const paidThisMonth = payments
      .filter((p) => {
        const d = new Date(p.paymentDate)
        return p.paymentDate && d.getMonth() === m && d.getFullYear() === y
      })
      .reduce((s, p) => s + (p.paidAmount || 0), 0)
    const pending = payments
      .filter((p) => p.status !== 'paid')
      .reduce((s, p) => s + (p.pendingBalance || p.netPayable || 0), 0)
    const covered = new Set(payments.map((p) => p.artisanId?._id || p.artisanId)).size
    return { paidThisMonth, pending, covered }
  }, [payments])

  const columns = [
    {
      key: 'artisan',
      label: 'Artisan',
      render: (p) => (
        <div>
          <div className="font-medium text-gray-900">{p.artisanId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{p.artisanId?.artisanCode || ''}</div>
        </div>
      ),
    },
    {
      key: 'period',
      label: 'Period',
      render: (p) =>
        p.period?.month
          ? <span className="inline-flex items-center gap-1 text-sm text-gray-600"><CalendarDays size={13} className="text-gray-400" />{MONTHS[p.period.month - 1]?.slice(0, 3)} {p.period.year}</span>
          : '—',
    },
    { key: 'totalEarned', label: 'Total Earned', render: (p) => <span className="text-sm text-gray-600">{fmtMoney(p.totalEarned)}</span> },
    { key: 'netPayable', label: 'Net Payable', render: (p) => <span className="text-sm font-semibold text-gray-900">{fmtMoney(p.netPayable)}</span> },
    { key: 'paidAmount', label: 'Paid', render: (p) => <span className="text-sm text-green-700 font-medium">{fmtMoney(p.paidAmount)}</span> },
    {
      key: 'pendingBalance',
      label: 'Pending',
      render: (p) => (
        <span className={`text-sm font-medium ${p.pendingBalance > 0 ? 'text-red-600' : 'text-gray-400'}`}>
          {fmtMoney(p.pendingBalance)}
        </span>
      ),
    },
    { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'paymentMethod', label: 'Method', render: (p) => <span className="text-xs text-gray-500 capitalize">{(p.paymentMethod || '—').replace('_', ' ')}</span> },
    { key: 'paymentDate', label: 'Paid On', render: (p) => <span className="text-xs text-gray-500">{p.paymentDate ? fmtDate(p.paymentDate) : '—'}</span> },
    {
      key: 'actions',
      label: '',
      render: (p) =>
        p.status !== 'paid' ? (
          <button
            className="btn-primary !py-1 !px-2.5 text-xs inline-flex items-center gap-1"
            onClick={() => setMarkPaid(p)}
          >
            Mark Paid <ChevronRight size={13} />
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-green-600"><CheckCircle2 size={13} /> Settled</span>
        ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Payments & Wages"
        subtitle="Artisan wage payouts, pending balances and wage calculation"
        action={
          <div className="flex items-center gap-3">
            {LIVE_PILL}
            <button
              className="btn-primary text-sm inline-flex items-center gap-1.5"
              onClick={() => { setShowCalc(true); artisansApi.refresh() }}
            >
              <Calculator size={15} /> Calculate Wages
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
            <IndianRupee size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900">
            <AnimatedNumber value={stats.paidThisMonth} prefix="₹" />
          </div>
          <div className="text-xs text-gray-500">Paid this month</div>
        </div>
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-red-50 text-red-500 flex items-center justify-center">
            <Hourglass size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900">
            <AnimatedNumber value={stats.pending} prefix="₹" />
          </div>
          <div className="text-xs text-gray-500">Pending payouts</div>
        </div>
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
            <Users size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900">
            <AnimatedNumber value={stats.covered} />
          </div>
          <div className="text-xs text-gray-500">Artisans covered</div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5">
          <ListChecks size={15} className="text-gray-400" /> Payment Records
        </h2>
        <span className="text-xs text-gray-400">{payments.length} record(s)</span>
      </div>
      <DataTable
        columns={columns}
        rows={payments}
        loading={paymentsApi.loading}
        emptyText="No payment records yet — use Calculate Wages to create one"
        searchable={false}
      />
      {paymentsApi.error && <div className="text-sm text-red-500 mt-2">{paymentsApi.error}</div>}

      {markPaid && (
        <MarkPaidModal
          payment={markPaid}
          onClose={() => setMarkPaid(null)}
          onDone={() => { setMarkPaid(null); paymentsApi.refresh() }}
        />
      )}
      {showCalc && (
        <CalculateWagesModal
          artisans={artisans}
          onClose={() => setShowCalc(false)}
          onCreated={() => { setShowCalc(false); paymentsApi.refresh() }}
        />
      )}
    </div>
  )
}
