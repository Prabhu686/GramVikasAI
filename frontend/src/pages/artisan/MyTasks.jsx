import { useMemo, useState } from 'react'
import { ListChecks, Clock, IndianRupee, AlertTriangle, PlayCircle, Package, CalendarClock } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi.js'
import PageHeader from '../../components/PageHeader.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import AnimatedNumber from '../../components/AnimatedNumber.jsx'
import { ClientSearchInput } from '../../components/DataTable.jsx'

const daysLeft = (d) => {
  if (!d) return null
  const diff = Math.ceil((new Date(d) - new Date()) / 86400000)
  return diff
}

function ProgressBar({ completed, assigned, pulse }) {
  const pct = assigned > 0 ? Math.min(100, Math.round((completed / assigned) * 100)) : 0
  return (
    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
      <div
        className={`h-2 rounded-full bg-primary-600 transition-all duration-700 ${pulse ? 'animate-pulse' : ''}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

function ProgressModal({ task, onClose, onSaved }) {
  const { mutate, loading } = useMutation('patch')
  const [completed, setCompleted] = useState(task.completedQuantity || 0)
  const [rejected, setRejected] = useState(task.rejectedQuantity || 0)

  const submit = async (e) => {
    e.preventDefault()
    const completedQty = Number(completed)
    const rejectedQty = Number(rejected)
    if (Number.isNaN(completedQty) || completedQty < 0) return toast.error('Completed quantity must be 0 or more')
    if (Number.isNaN(rejectedQty) || rejectedQty < 0) return toast.error('Rejected quantity must be 0 or more')
    const body = { completedQuantity: completedQty, rejectedQuantity: rejectedQty }
    if (completedQty >= (task.assignedQuantity || 0)) body.status = 'completed'
    else if (completedQty > 0) body.status = 'in_progress'

    const res = await mutate(`/production/tasks/${task._id}/progress`, body)
    if (res.success) {
      toast.success('Progress updated')
      onSaved()
    } else {
      toast.error(res.message || 'Failed to update progress')
    }
  }

  const remaining = Math.max(0, (task.assignedQuantity || 0) - Number(completed) - Number(rejected))
  const rate = task.wageRate || 0

  return (
    <Modal title="Update Progress" onClose={onClose}>
      <div className="space-y-4">
        <div className="rounded-lg bg-earth-100 p-3">
          <p className="text-sm font-medium text-gray-900">{task.productId?.name || 'Production task'}</p>
          <p className="text-xs text-earth-500 mt-0.5">
            Assigned {task.assignedQuantity} units · Plan {task.planId?.planNumber || '—'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Completed Quantity</label>
            <input
              type="number"
              min="0"
              max={task.assignedQuantity}
              className="input"
              value={completed}
              onChange={(e) => setCompleted(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Rejected Quantity</label>
            <input
              type="number"
              min="0"
              className="input"
              value={rejected}
              onChange={(e) => setRejected(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Remaining</p>
            <p className="font-semibold text-gray-900">{remaining} units</p>
          </div>
          <div className="card !p-3">
            <p className="text-xs text-gray-500">Wage Rate</p>
            <p className="font-semibold text-gray-900">₹{rate} / unit</p>
          </div>
        </div>

        <div className="rounded-lg bg-primary-50 p-3 text-sm text-primary-700">
          <IndianRupee size={13} className="inline -mt-0.5 mr-1" />
          Estimated earning so far: <strong>₹{Number(completed) * rate}</strong>
        </div>

        <div className="flex justify-end gap-3 pt-1">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={loading}>
            {loading ? 'Saving...' : 'Save Progress'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default function MyTasks() {
  const { data: tasks, loading, error, refresh } = useApi('/production/tasks', { pollInterval: 15000 })
  const [search, setSearch] = useState('')
  const [activeTask, setActiveTask] = useState(null)

  const rows = useMemo(() => {
    const list = tasks || []
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (t) =>
        t.productId?.name?.toLowerCase().includes(q) ||
        t.status?.toLowerCase().includes(q) ||
        t.planId?.planNumber?.toLowerCase().includes(q)
    )
  }, [tasks, search])

  const stats = useMemo(() => {
    const list = tasks || []
    const open = list.filter((t) => ['assigned', 'in_progress'].includes(t.status)).length
    const completed = list.filter((t) => ['completed', 'approved'].includes(t.status)).length
    const overdue = list.filter(
      (t) => t.deadline && new Date(t.deadline) < new Date() && !['completed', 'approved'].includes(t.status)
    ).length
    const totalUnits = list.reduce((s, t) => s + (t.assignedQuantity || 0), 0)
    const doneUnits = list.reduce((s, t) => s + (t.completedQuantity || 0), 0)
    const rate = list.length ? Math.round((doneUnits / totalUnits) * 100) : 0
    return { open, completed, overdue, rate }
  }, [tasks])

  const statCards = [
    { label: 'Open Tasks', value: stats.open, icon: <ListChecks size={20} />, iconCls: 'bg-primary-100 text-primary-700' },
    { label: 'Completed', value: stats.completed, icon: <PlayCircle size={20} />, iconCls: 'bg-green-100 text-green-700' },
    { label: 'Overdue', value: stats.overdue, icon: <AlertTriangle size={20} />, iconCls: 'bg-red-100 text-red-700' },
    { label: 'Overall Progress', value: stats.rate, icon: <Package size={20} />, iconCls: 'bg-earth-100 text-earth-500', suffix: '%' },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="My Tasks"
        subtitle="Production tasks assigned to you"
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <ClientSearchInput value={search} onChange={setSearch} placeholder="Search product..." />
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
                  <AnimatedNumber value={s.value} suffix={s.suffix || ''} />
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.iconCls}`}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      {loading && !tasks ? (
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5"><div className="h-24 skeleton rounded" /></div>
          ))}
        </div>
      ) : rows.length ? (
        <div className="grid gap-4">
          {rows.map((t, i) => {
            const pct = t.assignedQuantity > 0 ? Math.min(100, Math.round(((t.completedQuantity || 0) / t.assignedQuantity) * 100)) : 0
            const dl = daysLeft(t.deadline)
            const isOverdue = dl !== null && dl < 0 && !['completed', 'approved'].includes(t.status)
            const estEarning = (t.completedQuantity || 0) * (t.wageRate || 0)
            return (
              <div
                key={t._id}
                className="card card-hover p-5 table-row-enter"
                style={{ animationDelay: `${i * 50}ms` }}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-semibold text-gray-900">{t.productId?.name || 'Production task'}</h3>
                      <StatusBadge status={t.status} />
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          <AlertTriangle size={11} /> Overdue
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500">
                      <span>Plan: {t.planId?.planNumber || '—'}</span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock size={12} />
                        Deadline: {fmtDate(t.deadline)}
                        {dl !== null && (
                          <span className={isOverdue ? 'text-red-600' : 'text-gray-400'}>
                            ({isOverdue ? `${Math.abs(dl)}d late` : dl === 0 ? 'today' : `${dl}d left`})
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> Started: {fmtDate(t.startDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <IndianRupee size={12} /> ₹{t.wageRate || 0} / unit
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-gray-500">
                          Progress: <strong className="text-gray-900">{t.completedQuantity || 0}</strong> / {t.assignedQuantity} units
                          {t.rejectedQuantity > 0 && <span className="text-red-500 ml-1.5">({t.rejectedQuantity} rejected)</span>}
                        </span>
                        <span className="font-medium text-primary-700">{pct}%</span>
                      </div>
                      <ProgressBar completed={t.completedQuantity || 0} assigned={t.assignedQuantity} />
                    </div>
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end gap-3 lg:w-44 shrink-0">
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Est. earning</p>
                      <p className="text-lg font-bold text-gray-900">
                        <AnimatedNumber value={estEarning} format={(v) => `₹${v.toLocaleString('en-IN')}`} />
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {t.assignedQuantity > 0 ? `up to ₹${(t.assignedQuantity * (t.wageRate || 0)).toLocaleString('en-IN')} if all done` : ''}
                      </p>
                    </div>
                    <button
                      className="btn-primary text-sm"
                      onClick={() => setActiveTask(t)}
                      disabled={['completed', 'approved'].includes(t.status)}
                    >
                      Update Progress
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card py-16 text-center text-sm text-gray-400">No tasks assigned yet</div>
      )}

      {activeTask && (
        <ProgressModal
          task={activeTask}
          onClose={() => setActiveTask(null)}
          onSaved={() => {
            setActiveTask(null)
            refresh(true)
          }}
        />
      )}
    </div>
  )
}
