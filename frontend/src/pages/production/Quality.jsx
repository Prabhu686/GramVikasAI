import { useMemo, useState } from 'react'
import { ClipboardCheck, CheckCircle2, XCircle, Percent, Scissors, Ruler, Palette, Layers, Zap, ShieldAlert, Plus, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi.js'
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

const DEFECT_ICONS = [Scissors, Ruler, Palette, Layers, Zap, ShieldAlert]

const iconFor = (category) => {
  const h = (category || '').split('').reduce((s, c) => s + c.charCodeAt(0), 0)
  return DEFECT_ICONS[h % DEFECT_ICONS.length]
}

const passRateColor = (rate) =>
  rate >= 90 ? 'text-green-700' : rate >= 70 ? 'text-amber-600' : 'text-red-600'

const passRateBadge = (rate) =>
  rate >= 90 ? 'bg-green-100 text-green-800' : rate >= 70 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'

function NewInspectionModal({ tasks, onClose, onCreated }) {
  const { mutate, loading } = useMutation('post')
  const [taskId, setTaskId] = useState('')
  const [form, setForm] = useState({
    inspectedQuantity: '',
    approvedQuantity: '',
    rejectedQuantity: '',
    reworkQuantity: '',
    status: 'pending',
    notes: '',
  })
  const [defects, setDefects] = useState([{ category: '', count: '', description: '' }])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setDefect = (i, k) => (e) =>
    setDefects((ds) => ds.map((d, j) => (j === i ? { ...d, [k]: e.target.value } : d)))

  const task = tasks.find((t) => t._id === taskId)

  const submit = async (e) => {
    e.preventDefault()
    if (!taskId) return toast.error('Select a production task')
    const inspected = Number(form.inspectedQuantity)
    const approved = Number(form.approvedQuantity) || 0
    const rejected = Number(form.rejectedQuantity) || 0
    if (!inspected || inspected < 1) return toast.error('Inspected quantity is required')
    if (approved + rejected > inspected) return toast.error('Approved + rejected exceeds inspected quantity')
    const res = await mutate('/quality', {
      taskId,
      planId: task?.planId?._id || task?.planId,
      artisanId: task?.artisanId?._id || task?.artisanId,
      productId: task?.productId?._id || task?.productId,
      inspectedQuantity: inspected,
      approvedQuantity: approved,
      rejectedQuantity: rejected,
      reworkQuantity: Number(form.reworkQuantity) || 0,
      defects: defects
        .filter((d) => d.category && Number(d.count) > 0)
        .map((d) => ({ category: d.category, count: Number(d.count), description: d.description || undefined })),
      status: form.status,
      notes: form.notes || undefined,
    })
    if (res.success) {
      toast.success('Inspection recorded')
      onCreated()
    } else {
      toast.error(res.message || 'Failed to record inspection')
    }
  }

  return (
    <Modal title="New Quality Inspection" onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label">Production Task</label>
          <select className="input" value={taskId} onChange={(e) => setTaskId(e.target.value)} required>
            <option value="">Select a task</option>
            {tasks.map((t) => (
              <option key={t._id} value={t._id}>
                {t.artisanId?.name || 'Artisan'} — {t.productId?.name || 'Product'} ({t.completedQuantity}/{t.assignedQuantity} done)
              </option>
            ))}
          </select>
          {task && (
            <p className="text-xs text-gray-500 mt-1.5">
              Plan {task.planId?.planNumber || '—'} · completed {task.completedQuantity} of {task.assignedQuantity} units
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <label className="label">Inspected</label>
            <input type="number" min="1" className="input" value={form.inspectedQuantity} onChange={set('inspectedQuantity')} required />
          </div>
          <div>
            <label className="label">Approved</label>
            <input type="number" min="0" className="input" value={form.approvedQuantity} onChange={set('approvedQuantity')} />
          </div>
          <div>
            <label className="label">Rejected</label>
            <input type="number" min="0" className="input" value={form.rejectedQuantity} onChange={set('rejectedQuantity')} />
          </div>
          <div>
            <label className="label">Rework</label>
            <input type="number" min="0" className="input" value={form.reworkQuantity} onChange={set('reworkQuantity')} />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label !mb-0">Defects</label>
            <button
              type="button"
              className="btn-secondary !py-1 !px-2.5 text-xs inline-flex items-center gap-1"
              onClick={() => setDefects((ds) => [...ds, { category: '', count: '', description: '' }])}
            >
              <Plus size={13} /> Add Defect
            </button>
          </div>
          <div className="space-y-2">
            {defects.map((d, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input className="input flex-1" placeholder="Category (e.g. loose weave)" value={d.category} onChange={setDefect(i, 'category')} />
                <input type="number" min="0" className="input !w-20" placeholder="Count" value={d.count} onChange={setDefect(i, 'count')} />
                <input className="input flex-1" placeholder="Description" value={d.description} onChange={setDefect(i, 'description')} />
                {defects.length > 1 && (
                  <button type="button" onClick={() => setDefects((ds) => ds.filter((_, j) => j !== i))} className="text-gray-400 hover:text-red-500 p-1">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Inspection Status</label>
            <select className="input" value={form.status} onChange={set('status')}>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="rework">Rework</option>
            </select>
          </div>
          <div>
            <label className="label">Notes</label>
            <input className="input" value={form.notes} onChange={set('notes')} placeholder="Optional" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Record Inspection'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Quality() {
  const inspectionsApi = useApi('/quality', { pollInterval: 15000 })
  const tasksApi = useApi('/production/tasks', { pollInterval: 15000 })
  const [showNew, setShowNew] = useState(false)

  const inspections = inspectionsApi.data || []
  const tasks = tasksApi.data || []

  const stats = useMemo(() => {
    const inspected = inspections.reduce((s, i) => s + (i.inspectedQuantity || 0), 0)
    const approved = inspections.reduce((s, i) => s + (i.approvedQuantity || 0), 0)
    const rejected = inspections.reduce((s, i) => s + (i.rejectedQuantity || 0), 0)
    const rate = inspected ? (approved / inspected) * 100 : 0
    return { total: inspections.length, inspected, approved, rejected, rate }
  }, [inspections])

  const defectSummary = useMemo(() => {
    const byCat = {}
    inspections.forEach((i) => {
      ;(i.defects || []).forEach((d) => {
        const key = d.category || 'other'
        byCat[key] = (byCat[key] || 0) + (d.count || 0)
      })
    })
    return Object.entries(byCat).sort((a, b) => b[1] - a[1])
  }, [inspections])

  const columns = [
    { key: 'date', label: 'Date', render: (i) => <span className="text-gray-600">{fmtDate(i.createdAt)}</span> },
    {
      key: 'artisan',
      label: 'Artisan',
      render: (i) => (
        <div>
          <div className="font-medium text-gray-900">{i.artisanId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{i.artisanId?.artisanCode || ''}</div>
        </div>
      ),
    },
    { key: 'product', label: 'Product', render: (i) => i.productId?.name || '—' },
    {
      key: 'quantities',
      label: 'Inspected / Approved / Rejected',
      render: (i) => (
        <span className="text-sm text-gray-700">
          <span className="font-medium">{i.inspectedQuantity}</span>
          <span className="text-gray-300 mx-1">/</span>
          <span className="text-green-700 font-medium">{i.approvedQuantity}</span>
          <span className="text-gray-300 mx-1">/</span>
          <span className="text-red-600 font-medium">{i.rejectedQuantity}</span>
        </span>
      ),
    },
    {
      key: 'passRate',
      label: 'Pass Rate',
      render: (i) => {
        const rate = i.inspectedQuantity ? (i.approvedQuantity / i.inspectedQuantity) * 100 : 0
        return (
          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${passRateBadge(rate)}`}>
            <Percent size={11} />{rate.toFixed(0)}%
          </span>
        )
      },
    },
    { key: 'status', label: 'Status', render: (i) => <StatusBadge status={i.status} /> },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Quality Inspection"
        subtitle="Inspect completed production output and track defects"
        action={
          <div className="flex items-center gap-3">
            {LIVE_PILL}
            <button className="btn-primary text-sm inline-flex items-center gap-1.5" onClick={() => setShowNew(true)}>
              <Plus size={15} /> New Inspection
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
            <ClipboardCheck size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.total} /></div>
          <div className="text-xs text-gray-500">Inspections</div>
        </div>
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
            <CheckCircle2 size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.approved} /></div>
          <div className="text-xs text-gray-500">Units Approved</div>
        </div>
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
            <XCircle size={18} />
          </div>
          <div className="mt-3 text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.rejected} /></div>
          <div className="text-xs text-gray-500">Units Rejected</div>
        </div>
        <div className="card card-hover stat-card">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
            <Percent size={18} />
          </div>
          <div className={`mt-3 text-2xl font-bold ${passRateColor(stats.rate)}`}>
            {stats.rate.toFixed(1)}%
          </div>
          <div className="text-xs text-gray-500">Overall Pass Rate</div>
        </div>
      </div>

      {defectSummary.length > 0 && (
        <div className="card p-5 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Defect Summary</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {defectSummary.map(([cat, count]) => {
              const Icon = iconFor(cat)
              return (
                <div key={cat} className="flex items-center gap-3 rounded-lg border border-gray-100 p-3 bg-gray-50/50">
                  <div className="w-9 h-9 rounded-lg bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-bold text-gray-900 leading-none"><AnimatedNumber value={count} /></div>
                    <div className="text-xs text-gray-500 truncate mt-1 capitalize">{cat.replace(/_/g, ' ')}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        rows={inspections}
        loading={inspectionsApi.loading}
        emptyText="No inspections recorded yet"
        searchable={false}
        toolbar={<span className="text-xs text-gray-400">{inspections.length} record(s)</span>}
      />
      {inspectionsApi.error && <div className="text-sm text-red-500 mt-2">{inspectionsApi.error}</div>}

      {showNew && (
        <NewInspectionModal
          tasks={tasks.filter((t) => (t.completedQuantity || 0) > 0)}
          onClose={() => setShowNew(false)}
          onCreated={() => { setShowNew(false); inspectionsApi.refresh() }}
        />
      )}
    </div>
  )
}
