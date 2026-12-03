import { useMemo, useState } from 'react'
import { Plus, RefreshCw, AlertTriangle } from 'lucide-react'
import { useApi, useMutation, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import AnimatedNumber from '../../components/AnimatedNumber'
import { toast } from 'react-hot-toast'

const EMPTY_FORM = {
  name: '', category: '', unit: 'kg', unitPrice: '',
  currentStock: 0, minimumStock: 10, supplierId: '', description: '',
}

function StockBar({ material }) {
  const cur = Number(material.currentStock) || 0
  const min = Number(material.minimumStock) || 0
  const max = Math.max(cur, min * 2, 1)
  const pct = Math.min(100, (cur / max) * 100)
  const below = cur <= min
  const near = !below && cur <= min * 1.25
  const bar = below ? 'bg-red-500' : near ? 'bg-amber-500' : 'bg-green-500'
  return (
    <div className="min-w-[120px]">
      <div className="flex items-center gap-1.5 text-sm">
        {below && <AlertTriangle size={14} className="text-red-500 shrink-0" />}
        <span className={`font-medium ${below ? 'text-red-600' : 'text-gray-800'}`}>{cur}</span>
        <span className="text-xs text-gray-400">{material.unit}</span>
      </div>
      <div className="h-1.5 w-full bg-gray-100 rounded-full mt-1 overflow-hidden">
        <div className={`h-full rounded-full ${bar} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="text-xs text-gray-400 mt-0.5">min {min} {material.unit}</div>
    </div>
  )
}

export default function Materials() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [search, setSearch] = useState('')

  const { data, loading, error, refresh, lastUpdated } = useApi('/materials', { pollInterval: 15000 })
  const { data: suppliersData } = useApi('/suppliers')
  const { mutate: createMaterial, loading: creating } = useMutation('post')

  const materials = data || []
  const suppliers = suppliersData || []

  const filtered = useMemo(() => {
    if (!search) return materials
    const q = search.toLowerCase()
    return materials.filter((m) =>
      [m.name, m.code, m.category, m.supplierId?.name]
        .some((v) => String(v || '').toLowerCase().includes(q))
    )
  }, [materials, search])

  const stats = useMemo(() => {
    const low = materials.filter((m) => (m.currentStock || 0) <= (m.minimumStock || 0)).length
    const value = materials.reduce((s, m) => s + (m.unitPrice || 0) * (m.currentStock || 0), 0)
    const cats = new Set(materials.map((m) => m.category).filter(Boolean))
    return { total: materials.length, low, value, categories: cats.size }
  }, [materials])

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    const body = {
      name: form.name,
      category: form.category,
      unit: form.unit,
      unitPrice: Number(form.unitPrice),
      currentStock: Number(form.currentStock) || 0,
      minimumStock: Number(form.minimumStock) || 0,
      description: form.description || undefined,
      supplierId: form.supplierId || undefined,
    }
    const res = await createMaterial('/materials', body)
    if (res.success) {
      toast.success('Material added')
      setShowModal(false)
      setForm(EMPTY_FORM)
      refresh(true)
    } else toast.error(res.message)
  }

  const columns = [
    {
      key: 'name',
      label: 'Material',
      render: (m) => (
        <div>
          <div className="font-medium text-gray-900">{m.name}</div>
          <div className="text-xs text-gray-400">{m.code || '—'}</div>
        </div>
      ),
    },
    { key: 'category', label: 'Category', render: (m) => <span className="text-sm text-gray-600">{m.category || '—'}</span> },
    { key: 'unit', label: 'Unit', render: (m) => <span className="text-sm text-gray-500">{m.unit}</span> },
    { key: 'unitPrice', label: 'Unit Price', render: (m) => <span className="font-medium text-sm">{fmtMoney(m.unitPrice)}</span> },
    { key: 'currentStock', label: 'Stock', render: (m) => <StockBar material={m} /> },
    {
      key: 'supplierId',
      label: 'Supplier',
      render: (m) => <span className="text-sm text-gray-600">{m.supplierId?.name || '—'}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (m) => (m.currentStock || 0) <= (m.minimumStock || 0) ? (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle size={12} /> Low Stock
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" /> In Stock
        </span>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Materials"
        subtitle={`${stats.total} materials · ${stats.low} low on stock${lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}`}
        action={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button onClick={() => refresh(true)} className="btn-secondary p-2" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} className="inline mr-1" /> Add Material
            </button>
          </div>
        }
      />

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="card card-hover stat-card p-4">
          <p className="text-xs text-gray-500">Total Materials</p>
          <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.total} /></p>
        </div>
        <div className="card card-hover stat-card p-4">
          <p className="text-xs text-gray-500">Categories</p>
          <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.categories} /></p>
        </div>
        <div className="card card-hover stat-card p-4">
          <p className="text-xs text-gray-500">Stock Value</p>
          <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.value} format={(n) => `₹${n.toLocaleString('en-IN')}`} /></p>
        </div>
        <div className="card card-hover stat-card p-4">
          <p className="text-xs text-gray-500">Low Stock</p>
          <p className={`text-2xl font-bold ${stats.low > 0 ? 'text-red-600' : 'text-gray-900'}`}><AnimatedNumber value={stats.low} /></p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        emptyText="No materials found"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search materials..." />}
        rowClassName={(m) => (m.currentStock || 0) <= (m.minimumStock || 0) ? 'border-l-4 border-l-red-500 bg-red-50/30' : ''}
      />

      {showModal && (
        <Modal title="Add Material" onClose={() => setShowModal(false)} size="lg">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Name *</label>
                <input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} />
              </div>
              <div>
                <label className="label">Category *</label>
                <input className="input" required value={form.category} onChange={(e) => set('category', e.target.value)} placeholder="Yarn, Dye, Wood..." />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Unit *</label>
                <input className="input" required value={form.unit} onChange={(e) => set('unit', e.target.value)} placeholder="kg, litre, unit" />
              </div>
              <div>
                <label className="label">Unit Price (₹) *</label>
                <input type="number" min="0" step="0.01" className="input" required value={form.unitPrice} onChange={(e) => set('unitPrice', e.target.value)} />
              </div>
              <div>
                <label className="label">Current Stock</label>
                <input type="number" min="0" className="input" value={form.currentStock} onChange={(e) => set('currentStock', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Minimum Stock</label>
                <input type="number" min="0" className="input" value={form.minimumStock} onChange={(e) => set('minimumStock', e.target.value)} />
              </div>
              <div>
                <label className="label">Supplier</label>
                <select className="input" value={form.supplierId} onChange={(e) => set('supplierId', e.target.value)}>
                  <option value="">— None —</option>
                  {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? 'Saving...' : 'Add Material'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
