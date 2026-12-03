import { useMemo, useState } from 'react'
import { PackagePlus, Package, Tag, IndianRupee } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import AnimatedNumber from '../../components/AnimatedNumber'

const EMPTY = {
  name: '', category: '', description: '', unitPrice: '',
  unit: 'piece', minOrderQty: 1, leadTimeDays: 7, tags: '',
}

function ProductModal({ product, onClose, onSaved }) {
  const { mutate, loading } = useMutation(product ? 'put' : 'post')
  const [form, setForm] = useState(product ? {
    name: product.name, category: product.category,
    description: product.description || '', unitPrice: product.unitPrice,
    unit: product.unit || 'piece', minOrderQty: product.minOrderQty || 1,
    leadTimeDays: product.leadTimeDays || 7,
    tags: (product.tags || []).join(', '),
  } : { ...EMPTY })

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    if (!form.name.trim() || !form.category.trim()) return toast.error('Name and category are required')
    if (!form.unitPrice || Number(form.unitPrice) <= 0) return toast.error('Enter a valid price')
    const payload = {
      ...form, unitPrice: Number(form.unitPrice),
      minOrderQty: Number(form.minOrderQty) || 1,
      leadTimeDays: Number(form.leadTimeDays) || 7,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
    }
    const url = product ? `/products/${product._id}` : '/products'
    const res = await mutate(url, payload)
    if (res.success) { toast.success(product ? 'Product updated' : 'Product created'); onSaved() }
    else toast.error(res.message || 'Save failed')
  }

  return (
    <Modal title={product ? 'Edit Product' : 'Add Product'} onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Product Name</label>
            <input className="input" value={form.name} onChange={set('name')} required />
          </div>
          <div>
            <label className="label">Category</label>
            <input className="input" value={form.category} onChange={set('category')} placeholder="e.g. Handloom & Textiles, Pottery & Clay, Bamboo & Cane" required />
          </div>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea className="input" rows={2} value={form.description} onChange={set('description')} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Unit Price (Rs)</label>
            <input type="number" min="0" step="0.01" className="input" value={form.unitPrice} onChange={set('unitPrice')} required />
          </div>
          <div>
            <label className="label">Unit</label>
            <input className="input" value={form.unit} onChange={set('unit')} placeholder="piece / kg / metre" />
          </div>
          <div>
            <label className="label">Min Order Qty</label>
            <input type="number" min="1" className="input" value={form.minOrderQty} onChange={set('minOrderQty')} />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Lead Time (days)</label>
            <input type="number" min="1" className="input" value={form.leadTimeDays} onChange={set('leadTimeDays')} />
          </div>
          <div>
            <label className="label">Tags (comma separated)</label>
            <input className="input" value={form.tags} onChange={set('tags')} placeholder="e.g. handmade, eco-friendly, cotton, terracotta" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Saving...' : product ? 'Save Changes' : 'Add Product'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Products() {
  const { data: products, loading, error, refresh } = useApi('/products', { pollInterval: 30000 })
  const { mutate: deactivate } = useMutation('put')
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // null=closed, false=new, object=edit

  const rows = useMemo(() => {
    const list = (products || []).filter(p => p.isActive !== false)
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(p =>
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      (p.tags || []).some(t => t.toLowerCase().includes(q))
    )
  }, [products, search])

  const stats = useMemo(() => {
    const list = products || []
    const cats = [...new Set(list.map(p => p.category))].length
    const avgPrice = list.length ? Math.round(list.reduce((s, p) => s + (p.unitPrice || 0), 0) / list.length) : 0
    return { total: list.length, cats, avgPrice }
  }, [products])

  const handleDeactivate = async p => {
    if (!confirm(`Deactivate "${p.name}"? It will no longer appear in orders.`)) return
    const res = await deactivate(`/products/${p._id}`, { isActive: false })
    if (res.success) { toast.success('Product deactivated'); refresh(true) }
    else toast.error(res.message || 'Failed')
  }

  const columns = [
    { key: 'code', label: 'Code', render: p => <span className="text-xs font-mono text-gray-400">{p.code || '—'}</span> },
    {
      key: 'name', label: 'Product',
      render: p => (
        <div>
          <div className="font-medium text-gray-900">{p.name}</div>
          <div className="text-xs text-gray-400 mt-0.5">{p.description?.slice(0, 60) || '—'}</div>
        </div>
      ),
    },
    { key: 'category', label: 'Category', render: p => <StatusBadge status="in_progress" label={p.category} /> },
    { key: 'unitPrice', label: 'Price', render: p => <span className="font-medium">{fmtMoney(p.unitPrice)}/{p.unit}</span> },
    { key: 'minOrderQty', label: 'Min Qty', render: p => p.minOrderQty || 1 },
    { key: 'leadTimeDays', label: 'Lead Time', render: p => `${p.leadTimeDays || 7}d` },
    {
      key: 'actions', label: '', className: 'text-right',
      render: p => (
        <div className="flex items-center justify-end gap-2">
          <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={() => setEditing(p)}>Edit</button>
          <button className="btn-danger !px-3 !py-1.5 text-xs" onClick={() => handleDeactivate(p)}>Deactivate</button>
        </div>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Products"
        subtitle="Manage the manufactured product catalog"
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot" />Live
            </span>
            <button className="btn-primary flex items-center gap-2" onClick={() => setEditing(false)}>
              <PackagePlus size={16} /> Add Product
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Products', value: stats.total, icon: Package, cls: 'bg-primary-100 text-primary-700' },
          { label: 'Categories', value: stats.cats, icon: Tag, cls: 'bg-earth-100 text-earth-500' },
          { label: 'Avg Price', value: stats.avgPrice, icon: IndianRupee, cls: 'bg-gold-400/20 text-gold-500', prefix: 'Rs ', format: v => v.toLocaleString('en-IN') },
        ].map(s => (
          <div key={s.label} className="card card-hover stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  <AnimatedNumber value={s.value} prefix={s.prefix || ''} format={s.format} />
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.cls}`}>
                <s.icon size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <DataTable
        columns={columns} rows={rows}
        loading={loading && !products} emptyText="No products found"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search name, category, tag..." />}
      />

      {editing !== null && (
        <ProductModal
          product={editing || null}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(true) }}
        />
      )}
    </div>
  )
}
