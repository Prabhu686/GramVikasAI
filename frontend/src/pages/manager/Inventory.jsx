import { useMemo, useState } from 'react'
import { RefreshCw, ArrowDownCircle, ArrowUpCircle, SlidersHorizontal, IndianRupee, Package, AlertTriangle } from 'lucide-react'
import { useApi, useMutation, fmtDate, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import AnimatedNumber from '../../components/AnimatedNumber'
import { toast } from 'react-hot-toast'

const MODES = {
  stock_in: { label: 'Stock In', endpoint: '/inventory/stock-in', icon: ArrowDownCircle, cls: 'text-green-600' },
  stock_out: { label: 'Stock Out', endpoint: '/inventory/stock-out', icon: ArrowUpCircle, cls: 'text-red-600' },
  adjustment: { label: 'Adjust', endpoint: '/inventory/adjust', icon: SlidersHorizontal, cls: 'text-amber-600' },
}

const EMPTY_FORM = { mode: 'stock_in', materialId: '', quantity: '', unitPrice: '', newQuantity: '', reference: '', notes: '' }

const TXN_META = {
  stock_in: { icon: ArrowDownCircle, cls: 'text-green-600', bg: 'bg-green-50', label: 'IN' },
  stock_out: { icon: ArrowUpCircle, cls: 'text-red-600', bg: 'bg-red-50', label: 'OUT' },
  adjustment: { icon: SlidersHorizontal, cls: 'text-amber-600', bg: 'bg-amber-50', label: 'ADJ' },
  consumption: { icon: ArrowUpCircle, cls: 'text-red-600', bg: 'bg-red-50', label: 'CONS' },
  return: { icon: ArrowDownCircle, cls: 'text-green-600', bg: 'bg-green-50', label: 'RET' },
}

export default function Inventory() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')

  const { data: txnsData, loading, error, refresh, lastUpdated } = useApi('/inventory', {
    pollInterval: 15000,
    params: typeFilter ? { type: typeFilter } : undefined,
  })
  const { data: materialsData } = useApi('/materials')
  const { mutate: adjustStock, loading: saving } = useMutation('post')

  const txns = txnsData || []
  const materials = materialsData || []

  const filteredTxns = useMemo(() => {
    if (!search) return txns
    const q = search.toLowerCase()
    return txns.filter((t) =>
      [t.materialId?.name, t.reference, t.notes].some((v) => String(v || '').toLowerCase().includes(q))
    )
  }, [txns, search])

  const stats = useMemo(() => {
    const value = materials.reduce((s, m) => s + (m.unitPrice || 0) * (m.currentStock || 0), 0)
    const low = materials.filter((m) => (m.currentStock || 0) <= (m.minimumStock || 0)).length
    const today = new Date().toDateString()
    const todayCount = txns.filter((t) => new Date(t.createdAt).toDateString() === today).length
    return { value, low, todayCount, materialsCount: materials.length }
  }, [materials, txns])

  const selectedMaterial = materials.find((m) => m._id === form.materialId)

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    const mode = MODES[form.mode]
    let body
    if (form.mode === 'adjustment') {
      body = { materialId: form.materialId, newQuantity: Number(form.newQuantity), notes: form.notes }
    } else {
      body = {
        materialId: form.materialId,
        quantity: Number(form.quantity),
        reference: form.reference || undefined,
        notes: form.notes || undefined,
      }
      if (form.mode === 'stock_in' && form.unitPrice) body.unitPrice = Number(form.unitPrice)
    }
    const res = await adjustStock(mode.endpoint, body)
    if (res.success) {
      toast.success(`${mode.label} recorded`)
      setShowModal(false)
      setForm(EMPTY_FORM)
      refresh(true)
    } else toast.error(res.message)
  }

  const columns = [
    {
      key: 'type',
      label: 'Type',
      render: (t) => {
        const meta = TXN_META[t.type] || TXN_META.adjustment
        const Icon = meta.icon
        return (
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${meta.bg} ${meta.cls}`}>
            <Icon size={13} /> {meta.label}
          </span>
        )
      },
    },
    {
      key: 'materialId',
      label: 'Material',
      render: (t) => (
        <div>
          <div className="font-medium text-gray-900 text-sm">{t.materialId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{t.materialId?.code}</div>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Quantity',
      render: (t) => (
        <span className={`font-medium text-sm ${t.quantity < 0 ? 'text-red-600' : 'text-green-600'}`}>
          {t.quantity > 0 ? '+' : ''}{t.quantity} {t.materialId?.unit}
        </span>
      ),
    },
    {
      key: 'balanceAfter',
      label: 'Balance',
      render: (t) => <span className="text-sm text-gray-700">{t.balanceAfter} {t.materialId?.unit}</span>,
    },
    { key: 'reference', label: 'Reference', render: (t) => <span className="text-xs text-gray-500">{t.reference || '—'}</span> },
    {
      key: 'totalValue',
      label: 'Value',
      render: (t) => <span className="text-sm font-medium">{t.totalValue != null ? fmtMoney(t.totalValue) : '—'}</span>,
    },
    { key: 'createdAt', label: 'Date', render: (t) => <span className="text-xs text-gray-500">{fmtDate(t.createdAt)}</span> },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Inventory"
        subtitle={`${stats.todayCount} transactions today${lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}`}
        action={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button onClick={() => refresh(true)} className="btn-secondary p-2" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              <SlidersHorizontal size={16} className="inline mr-1" /> Adjust Stock
            </button>
          </div>
        }
      />

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Inventory Value</p>
              <p className="text-2xl font-bold text-gray-900">
                <AnimatedNumber value={stats.value} format={(n) => `₹${n.toLocaleString('en-IN')}`} />
              </p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50 text-primary-600"><IndianRupee size={20} /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Materials Tracked</p>
              <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.materialsCount} /></p>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600"><Package size={20} /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Low Stock Items</p>
              <p className={`text-2xl font-bold ${stats.low > 0 ? 'text-red-600' : 'text-gray-900'}`}><AnimatedNumber value={stats.low} /></p>
            </div>
            <div className="p-3 rounded-xl bg-red-50 text-red-600"><AlertTriangle size={20} /></div>
          </div>
        </div>
      </div>

      {materials.length > 0 && (
        <div className="card p-4 mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Stock Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {materials.map((m) => {
              const low = (m.currentStock || 0) <= (m.minimumStock || 0)
              const pct = Math.min(100, ((m.currentStock || 0) / Math.max(m.minimumStock * 2 || 10, 1)) * 100)
              return (
                <div key={m._id} className="flex items-center gap-3 p-2.5 rounded-lg border border-gray-100 bg-gray-50/50">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-gray-800 truncate">{m.name}</span>
                      {low && <AlertTriangle size={13} className="text-red-500 shrink-0" />}
                    </div>
                    <div className="h-1.5 w-full bg-gray-200 rounded-full mt-1.5 overflow-hidden">
                      <div className={`h-full rounded-full ${low ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-semibold text-gray-900">{m.currentStock} <span className="text-xs font-normal text-gray-400">{m.unit}</span></div>
                    <div className="text-xs text-gray-400">{fmtMoney((m.unitPrice || 0) * (m.currentStock || 0))}</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {['', 'stock_in', 'stock_out', 'adjustment'].map((t) => (
          <button
            key={t || 'all'}
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${typeFilter === t ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {t ? (TXN_META[t]?.label || t) : 'All Types'}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={filteredTxns}
        loading={loading}
        emptyText="No inventory transactions yet"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search transactions..." />}
      />

      {showModal && (
        <Modal title="Adjust Stock" onClose={() => setShowModal(false)}>
          <form onSubmit={submit} className="space-y-4">
            <div className="flex gap-2">
              {Object.entries(MODES).map(([key, m]) => {
                const Icon = m.icon
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => set('mode', key)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      form.mode === key ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon size={15} /> {m.label}
                  </button>
                )
              })}
            </div>
            <div>
              <label className="label">Material *</label>
              <select className="input" required value={form.materialId} onChange={(e) => set('materialId', e.target.value)}>
                <option value="">— Select material —</option>
                {materials.map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.currentStock} {m.unit})</option>
                ))}
              </select>
            </div>
            {form.mode === 'adjustment' ? (
              <div>
                <label className="label">New Quantity *</label>
                <input type="number" min="0" className="input" required value={form.newQuantity}
                  onChange={(e) => set('newQuantity', e.target.value)}
                  placeholder={selectedMaterial ? `Current: ${selectedMaterial.currentStock} ${selectedMaterial.unit}` : ''} />
              </div>
            ) : (
              <>
                <div>
                  <label className="label">Quantity *</label>
                  <input type="number" min="0.01" step="0.01" className="input" required value={form.quantity} onChange={(e) => set('quantity', e.target.value)} />
                </div>
                {form.mode === 'stock_in' && (
                  <div>
                    <label className="label">Unit Price (₹)</label>
                    <input type="number" min="0" step="0.01" className="input" value={form.unitPrice}
                      onChange={(e) => set('unitPrice', e.target.value)}
                      placeholder={selectedMaterial ? `Default: ${selectedMaterial.unitPrice}` : ''} />
                  </div>
                )}
                <div>
                  <label className="label">Reference</label>
                  <input className="input" value={form.reference} onChange={(e) => set('reference', e.target.value)} placeholder="PO number, batch, etc." />
                </div>
              </>
            )}
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving || !form.materialId}>
                {saving ? 'Saving...' : 'Save Transaction'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
