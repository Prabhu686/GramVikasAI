import { useMemo, useState } from 'react'
import { Plus, RefreshCw, Truck, Star, Tag, MapPin } from 'lucide-react'
import { useApi, useMutation } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import AnimatedNumber from '../../components/AnimatedNumber'
import { toast } from 'react-hot-toast'

const EMPTY_FORM = {
  name: '', contactPerson: '', phone: '', email: '', address: '',
  materialCategories: '', rating: 3, gstNumber: '', notes: '',
}

export default function Suppliers() {
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [search, setSearch] = useState('')

  const { data, loading, error, refresh, lastUpdated } = useApi('/suppliers', { pollInterval: 15000 })
  const { mutate: createSupplier, loading: creating } = useMutation('post')

  const suppliers = data || []

  const filtered = useMemo(() => {
    if (!search) return suppliers
    const q = search.toLowerCase()
    return suppliers.filter((s) =>
      [s.name, s.contactPerson, s.phone, s.email, ...(s.materialCategories || [])]
        .some((v) => String(v || '').toLowerCase().includes(q))
    )
  }, [suppliers, search])

  const stats = useMemo(() => {
    const total = suppliers.length
    const avg = total ? suppliers.reduce((s, x) => s + (x.rating || 0), 0) / total : 0
    const cats = new Set()
    suppliers.forEach((s) => (s.materialCategories || []).forEach((c) => cats.add(c)))
    return { total, avg, categories: cats.size }
  }, [suppliers])

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })) }

  async function submit(e) {
    e.preventDefault()
    const body = {
      name: form.name,
      contactPerson: form.contactPerson || undefined,
      phone: form.phone || undefined,
      email: form.email || undefined,
      address: form.address || undefined,
      rating: Number(form.rating) || 3,
      gstNumber: form.gstNumber || undefined,
      notes: form.notes || undefined,
      materialCategories: form.materialCategories
        ? form.materialCategories.split(',').map((c) => c.trim()).filter(Boolean)
        : [],
    }
    const res = await createSupplier('/suppliers', body)
    if (res.success) {
      toast.success('Supplier added')
      setShowModal(false)
      setForm(EMPTY_FORM)
      refresh(true)
    } else toast.error(res.message)
  }

  const columns = [
    {
      key: 'name',
      label: 'Supplier',
      render: (s) => (
        <div>
          <div className="font-medium text-gray-900">{s.name}</div>
          <div className="text-xs text-gray-400">{s.code || '—'}</div>
        </div>
      ),
    },
    {
      key: 'contactPerson',
      label: 'Contact',
      render: (s) => (
        <div>
          <div className="text-sm text-gray-800">{s.contactPerson || '—'}</div>
          <div className="text-xs text-gray-400">{s.phone}</div>
        </div>
      ),
    },
    { key: 'email', label: 'Email', render: (s) => <span className="text-sm text-gray-600">{s.email || '—'}</span> },
    {
      key: 'materialCategories',
      label: 'Categories',
      render: (s) => (
        <div className="flex flex-wrap gap-1 max-w-[220px]">
          {(s.materialCategories || []).length
            ? s.materialCategories.map((c) => (
                <span key={c} className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-700">
                  {c}
                </span>
              ))
            : <span className="text-xs text-gray-400">—</span>}
        </div>
      ),
    },
    {
      key: 'rating',
      label: 'Rating',
      render: (s) => (
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              size={14}
              className={i <= Math.round(s.rating || 0) ? 'text-amber-400 fill-amber-400' : 'text-gray-300'}
            />
          ))}
          <span className="ml-1.5 text-xs text-gray-500">{(s.rating || 0).toFixed(1)}</span>
        </div>
      ),
    },
    {
      key: 'address',
      label: 'Address',
      render: (s) => (
        <span className="text-xs text-gray-500 flex items-start gap-1 max-w-[200px]">
          <MapPin size={13} className="shrink-0 mt-0.5 text-gray-400" />
          {s.address || '—'}
        </span>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Suppliers"
        subtitle={`${stats.total} active suppliers${lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}`}
        action={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button onClick={() => refresh(true)} className="btn-secondary p-2" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button className="btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} className="inline mr-1" /> Add Supplier
            </button>
          </div>
        }
      />

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Suppliers</p>
              <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.total} /></p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50 text-primary-600"><Truck size={20} /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Avg Rating</p>
              <p className="text-2xl font-bold text-gray-900">
                <AnimatedNumber value={stats.avg} format={(n) => n.toFixed(1)} />
                <span className="text-sm text-gray-400 font-normal"> / 5</span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600"><Star size={20} className="fill-amber-400 text-amber-400" /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Categories</p>
              <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.categories} /></p>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 text-teal-600"><Tag size={20} /></div>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        emptyText="No suppliers found"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search suppliers..." />}
      />

      {showModal && (
        <Modal title="Add Supplier" onClose={() => setShowModal(false)} size="lg">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Name *</label>
              <input className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Supplier name" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Contact Person</label>
                <input className="input" value={form.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} />
              </div>
              <div>
                <label className="label">Phone</label>
                <input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </div>
            <div>
              <label className="label">Address</label>
              <textarea className="input" rows={2} value={form.address} onChange={(e) => set('address', e.target.value)} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Material Categories (comma separated)</label>
                <input className="input" value={form.materialCategories} onChange={(e) => set('materialCategories', e.target.value)} placeholder="Yarn, Dye, Wood" />
              </div>
              <div>
                <label className="label">Rating (1–5)</label>
                <select className="input" value={form.rating} onChange={(e) => set('rating', e.target.value)}>
                  {[1, 2, 3, 4, 5].map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">GST Number</label>
              <input className="input" value={form.gstNumber} onChange={(e) => set('gstNumber', e.target.value)} />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? 'Saving...' : 'Add Supplier'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
