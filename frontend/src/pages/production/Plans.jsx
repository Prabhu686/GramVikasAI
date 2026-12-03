import { useMemo, useState } from 'react'
import { Factory, CalendarClock, Plus, ClipboardList, PackageCheck, PackageX, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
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

const canManageRoles = ['super_admin', 'cluster_manager', 'supervisor']

const daysLeft = (d) => {
  if (!d) return null
  const diff = new Date(d).getTime() - Date.now()
  return Math.ceil(diff / 86400000)
}

const DEADLINE_LABEL = {
  planned: 'Planned',
  in_progress: 'In Progress',
  completed: 'Completed',
  on_hold: 'On Hold',
  cancelled: 'Cancelled',
}

function ProgressBar({ completed, rejected, planned }) {
  const done = Math.min(100, planned ? (completed / planned) * 100 : 0)
  const rej = Math.min(100 - done, planned ? (rejected / planned) * 100 : 0)
  return (
    <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden flex">
      <div
        className="h-full bg-primary-600 transition-all duration-700 ease-out"
        style={{ width: `${done}%` }}
      />
      <div
        className="h-full bg-red-400 transition-all duration-700 ease-out"
        style={{ width: `${rej}%` }}
      />
    </div>
  )
}

function AssignTaskModal({ plan, artisans, onClose, onCreated }) {
  const { mutate, loading } = useMutation('post')
  const [form, setForm] = useState({
    artisanId: '',
    assignedQuantity: '',
    wageRate: '',
    wageType: 'piece_rate',
    startDate: plan?.startDate ? plan.startDate.slice(0, 10) : '',
    deadline: plan?.deadline ? plan.deadline.slice(0, 10) : '',
    notes: '',
  })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.artisanId) return toast.error('Select an artisan')
    const qty = Number(form.assignedQuantity)
    if (!qty || qty < 1) return toast.error('Assigned quantity must be at least 1')
    const res = await mutate('/production/tasks', {
      planId: plan._id,
      artisanId: form.artisanId,
      productId: plan.productId?._id || plan.productId,
      assignedQuantity: qty,
      wageRate: Number(form.wageRate) || 0,
      wageType: form.wageType,
      startDate: form.startDate || undefined,
      deadline: form.deadline || undefined,
      notes: form.notes || undefined,
    })
    if (res.success) {
      toast.success('Task assigned')
      onCreated()
    } else {
      toast.error(res.message || 'Failed to assign task')
    }
  }

  return (
    <Modal title={`Assign Task — ${plan.planNumber || 'Plan'}`} onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-lg bg-primary-50 p-3 text-sm text-primary-800">
          <span className="font-medium">{plan.productId?.name || 'Product'}</span>
          <span className="mx-1.5 text-primary-400">·</span>
          <span>Order {plan.orderId?.orderNumber || '—'}</span>
          <span className="mx-1.5 text-primary-400">·</span>
          <span>{plan.plannedQuantity} units planned</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Artisan</label>
            <select className="input" value={form.artisanId} onChange={set('artisanId')} required>
              <option value="">Select artisan</option>
              {(artisans || []).map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name} {a.artisanCode ? `(${a.artisanCode})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Assigned Quantity</label>
            <input type="number" min="1" className="input" value={form.assignedQuantity} onChange={set('assignedQuantity')} placeholder="e.g. 50" required />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Wage Type</label>
            <select className="input" value={form.wageType} onChange={set('wageType')}>
              <option value="piece_rate">Piece Rate</option>
              <option value="daily">Daily</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label className="label">Wage Rate (₹ per unit / day)</label>
            <input type="number" min="0" step="0.01" className="input" value={form.wageRate} onChange={set('wageRate')} placeholder="0" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Start Date</label>
            <input type="date" className="input" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label className="label">Deadline</label>
            <input type="date" className="input" value={form.deadline} onChange={set('deadline')} />
          </div>
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea className="input" rows="2" value={form.notes} onChange={set('notes')} placeholder="Optional instructions" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Assigning...' : 'Assign Task'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function UpdateProgressModal({ task, onClose, onUpdated }) {
  const { mutate, loading } = useMutation('patch')
  const [form, setForm] = useState({
    completedQuantity: task.completedQuantity ?? 0,
    rejectedQuantity: task.rejectedQuantity ?? 0,
    status: task.status || 'assigned',
  })
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const completed = Number(form.completedQuantity) || 0
    const rejected = Number(form.rejectedQuantity) || 0
    if (completed + rejected > task.assignedQuantity)
      return toast.error('Completed + rejected cannot exceed assigned quantity')
    const res = await mutate(`/production/tasks/${task._id}/progress`, {
      completedQuantity: completed,
      rejectedQuantity: rejected,
      status: form.status,
    })
    if (res.success) {
      toast.success('Progress updated')
      onUpdated()
    } else {
      toast.error(res.message || 'Failed to update progress')
    }
  }

  return (
    <Modal title="Update Progress" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="text-sm text-gray-600">
          <span className="font-medium text-gray-900">{task.artisanId?.name || 'Artisan'}</span>
          <span className="mx-1.5">·</span>
          <span>{task.productId?.name || 'Product'}</span>
          <span className="mx-1.5">·</span>
          <span>Assigned: {task.assignedQuantity}</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Completed Quantity</label>
            <input type="number" min="0" max={task.assignedQuantity} className="input" value={form.completedQuantity} onChange={set('completedQuantity')} />
          </div>
          <div>
            <label className="label">Rejected Quantity</label>
            <input type="number" min="0" max={task.assignedQuantity} className="input" value={form.rejectedQuantity} onChange={set('rejectedQuantity')} />
          </div>
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={form.status} onChange={set('status')}>
            {['assigned', 'in_progress', 'completed', 'quality_check', 'approved', 'rejected'].map((s) => (
              <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Save Progress'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Plans() {
  const { user } = useAuth()
  const canManage = canManageRoles.includes(user?.role)
  const [showAssign, setShowAssign] = useState(null)
  const [activeTask, setActiveTask] = useState(null)

  const plansApi = useApi('/production/plans', { pollInterval: 15000 })
  const tasksApi = useApi('/production/tasks', { pollInterval: 15000 })
  const artisansApi = useApi('/artisans', {})

  const plans = plansApi.data || []
  const tasks = tasksApi.data || []
  const artisans = artisansApi.data || []

  const stats = useMemo(() => {
    const active = plans.filter((p) => ['planned', 'in_progress'].includes(p.status))
    const plannedUnits = plans.reduce((s, p) => s + (p.plannedQuantity || 0), 0)
    const completedUnits = plans.reduce((s, p) => s + (p.completedQuantity || 0), 0)
    const openTasks = tasks.filter((t) => !['completed', 'approved'].includes(t.status))
    return { active: active.length, plannedUnits, completedUnits, openTasks: openTasks.length }
  }, [plans, tasks])

  const taskColumns = [
    {
      key: 'artisan',
      label: 'Artisan',
      render: (t) => (
        <div>
          <div className="font-medium text-gray-900">{t.artisanId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{t.artisanId?.artisanCode || ''}</div>
        </div>
      ),
    },
    { key: 'product', label: 'Product', render: (t) => t.productId?.name || '—' },
    { key: 'plan', label: 'Plan', render: (t) => t.planId?.planNumber || '—' },
    {
      key: 'progress',
      label: 'Progress',
      render: (t) => {
        const pct = t.assignedQuantity ? Math.min(100, (t.completedQuantity / t.assignedQuantity) * 100) : 0
        return (
          <div className="w-36">
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full bg-primary-600 transition-all duration-700" style={{ width: `${pct}%` }} />
            </div>
            <div className="text-xs text-gray-500 mt-1">{t.completedQuantity}/{t.assignedQuantity} units</div>
          </div>
        )
      },
    },
    {
      key: 'deadline',
      label: 'Deadline',
      render: (t) => {
        const d = daysLeft(t.deadline)
        const overdue = d != null && d < 0 && !['completed', 'approved'].includes(t.status)
        return (
          <span className={`text-sm ${overdue ? 'text-red-600 font-medium' : 'text-gray-600'}`}>
            {t.deadline ? fmtDate(t.deadline) : '—'}
            {d != null && !['completed', 'approved'].includes(t.status) && (
              <span className={`block text-xs ${d < 0 ? 'text-red-500' : d <= 2 ? 'text-amber-600' : 'text-gray-400'}`}>
                {d < 0 ? `${Math.abs(d)}d overdue` : `${d}d left`}
              </span>
            )}
          </span>
        )
      },
    },
    { key: 'status', label: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    ...(canManage
      ? [
          {
            key: 'actions',
            label: '',
            render: (t) => (
              <button
                className="btn-secondary !py-1 !px-2.5 text-xs inline-flex items-center gap-1"
                onClick={() => setActiveTask(t)}
              >
                Update <ChevronRight size={13} />
              </button>
            ),
          },
        ]
      : []),
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Production Management"
        subtitle="Plans, task assignments and live progress across the cluster"
        action={
          <div className="flex items-center gap-3">
            {LIVE_PILL}
            <button
              className="btn-secondary text-xs inline-flex items-center gap-1.5"
              onClick={() => { plansApi.refresh(); tasksApi.refresh() }}
            >
              <CalendarClock size={14} /> Refresh
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: Factory, label: 'Active Plans', value: stats.active, color: 'text-primary-600 bg-primary-50' },
          { icon: ClipboardList, label: 'Open Tasks', value: stats.openTasks, color: 'text-blue-600 bg-blue-50' },
          { icon: PackageCheck, label: 'Units Completed', value: stats.completedUnits, color: 'text-green-600 bg-green-50' },
          { icon: PackageX, label: 'Units Planned', value: stats.plannedUnits, color: 'text-amber-600 bg-amber-50' },
        ].map((s) => (
          <div key={s.label} className="card card-hover stat-card">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${s.color}`}>
              <s.icon size={18} />
            </div>
            <div className="mt-3 text-2xl font-bold text-gray-900">
              <AnimatedNumber value={s.value} />
            </div>
            <div className="text-xs text-gray-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="space-y-4 mb-8">
        <h2 className="text-sm font-semibold text-gray-700">Production Plans</h2>
        {plansApi.loading && !plans.length ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="card p-5"><div className="h-24 skeleton rounded-lg" /></div>
            ))}
          </div>
        ) : plans.length ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {plans.map((p) => {
              const pct = p.plannedQuantity ? Math.min(100, (p.completedQuantity / p.plannedQuantity) * 100) : 0
              const dl = daysLeft(p.deadline)
              const overdue = dl != null && dl < 0 && p.status !== 'completed'
              return (
                <div key={p._id} className="card card-hover p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900 truncate">{p.productId?.name || 'Product'}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {p.planNumber || '—'} · Order {p.orderId?.orderNumber || '—'}
                      </div>
                    </div>
                    <StatusBadge status={p.status} label={DEADLINE_LABEL[p.status] || p.status} />
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                      <span>Progress</span>
                      <span className="font-medium text-gray-700">
                        {p.completedQuantity}/{p.plannedQuantity} completed
                        {p.rejectedQuantity > 0 && <span className="text-red-500"> · {p.rejectedQuantity} rejected</span>}
                      </span>
                    </div>
                    <ProgressBar completed={p.completedQuantity} rejected={p.rejectedQuantity} planned={p.plannedQuantity} />
                    <div className="text-right text-xs text-primary-700 font-medium mt-1">{Math.round(pct)}%</div>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                    <div className="text-xs text-gray-500">
                      <CalendarClock size={13} className="inline mr-1 -mt-0.5" />
                      {p.deadline ? fmtDate(p.deadline) : '—'}
                      {dl != null && p.status !== 'completed' && (
                        <span className={`ml-1.5 font-medium ${overdue ? 'text-red-600' : dl <= 3 ? 'text-amber-600' : 'text-gray-400'}`}>
                          {overdue ? `${Math.abs(dl)}d overdue` : `${dl}d left`}
                        </span>
                      )}
                    </div>
                    {canManage && (
                      <button
                        className="btn-primary !py-1.5 !px-3 text-xs inline-flex items-center gap-1"
                        onClick={() => setShowAssign(p)}
                      >
                        <Plus size={13} /> Assign Task
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="card p-10 text-center text-sm text-gray-400">No production plans yet</div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-700">Task Assignments</h2>
          {LIVE_PILL}
        </div>
        <DataTable
          columns={taskColumns}
          rows={tasks}
          loading={tasksApi.loading}
          emptyText="No tasks assigned yet"
          searchable={false}
        />
        {tasksApi.error && <div className="text-sm text-red-500 mt-2">{tasksApi.error}</div>}
      </div>

      {showAssign && (
        <AssignTaskModal
          plan={showAssign}
          artisans={artisans}
          onClose={() => setShowAssign(null)}
          onCreated={() => { setShowAssign(null); tasksApi.refresh(); plansApi.refresh() }}
        />
      )}
      {activeTask && (
        <UpdateProgressModal
          task={activeTask}
          onClose={() => setActiveTask(null)}
          onUpdated={() => { setActiveTask(null); tasksApi.refresh(); plansApi.refresh() }}
        />
      )}
    </div>
  )
}
