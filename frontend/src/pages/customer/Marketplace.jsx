import { useMemo, useState } from 'react'
import { Package, Search, Clock3, Minus, Plus, ShoppingCart, Tag } from 'lucide-react'
import { useApi, useMutation, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import { toast } from 'react-hot-toast'

const GRADIENTS = [
  'from-primary-400 to-primary-600',
  'from-amber-400 to-amber-600',
  'from-teal-400 to-teal-600',
  'from-indigo-400 to-indigo-600',
  'from-rose-400 to-rose-600',
  'from-earth-300 to-earth-500',
]

export default function Marketplace() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [selected, setSelected] = useState(null)
  const { data: products, loading, error, lastUpdated } = useApi('/products', { pollInterval: 15000 })

  const all = products || []
  const categories = useMemo(() => [...new Set(all.map((p) => p.category).filter(Boolean))], [all])

  const filtered = all.filter((p) => {
    if (category && p.category !== category) return false
    if (search) {
      const q = search.toLowerCase()
      const inName = (p.name || '').toLowerCase().includes(q)
      const inTags = (p.tags || []).some((t) => t.toLowerCase().includes(q))
      const inDesc = (p.description || '').toLowerCase().includes(q)
      if (!inName && !inTags && !inDesc) return false
    }
    return true
  })

  return (
    <div className="page-enter">
      <PageHeader
        title="Marketplace"
        subtitle="Handcrafted products from your cluster"
        action={
          lastUpdated && (
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
          )
        }
      />

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input pl-9"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input sm:w-52">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card overflow-hidden">
              <div className="h-40 skeleton" />
              <div className="p-4 space-y-2">
                <div className="h-4 skeleton rounded w-3/4" />
                <div className="h-3 skeleton rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p, i) => (
            <ProductCard key={p._id} product={p} gradient={GRADIENTS[i % GRADIENTS.length]} onOrder={() => setSelected(p)} />
          ))}
        </div>
      ) : (
        <div className="card p-12 text-center text-sm text-gray-400">
          No products match your search
        </div>
      )}

      {selected && (
        <OrderModal
          product={selected}
          onClose={() => setSelected(null)}
          onDone={() => setSelected(null)}
        />
      )}
    </div>
  )
}

function ProductCard({ product, gradient, onOrder }) {
  return (
    <div className="card card-hover overflow-hidden animate-fade-in flex flex-col group">
      <div className={`h-40 bg-gradient-to-br ${gradient} flex items-center justify-center relative`}>
        <Package size={44} className="text-white/85" />
        {product.category && (
          <span className="absolute top-3 left-3 bg-white/25 backdrop-blur text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
            <Tag size={11} /> {product.category}
          </span>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-medium text-gray-900 truncate">{product.name}</h3>
        <p className="text-xs text-gray-400 mt-0.5">{product.code || ''}</p>
        {product.description && (
          <p className="text-sm text-gray-500 mt-2 line-clamp-2">{product.description}</p>
        )}
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
          <Clock3 size={13} /> Lead time: {product.leadTimeDays ?? 7} days
          {product.minOrderQty > 1 && <span className="text-gray-400">| Min qty: {product.minOrderQty}</span>}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="text-lg font-bold text-primary-700">{fmtMoney(product.unitPrice)}</div>
            <div className="text-xs text-gray-400">per {product.unit || 'piece'}</div>
          </div>
          <button onClick={onOrder} className="btn-primary inline-flex items-center gap-1.5 text-sm">
            <ShoppingCart size={15} /> Order
          </button>
        </div>
      </div>
    </div>
  )
}

function OrderModal({ product, onClose, onDone }) {
  const { mutate, loading } = useMutation('post')
  const minQty = Math.max(1, product.minOrderQty || 1)
  const [quantity, setQuantity] = useState(minQty)
  const [deadline, setDeadline] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [notes, setNotes] = useState('')

  const qty = Number(quantity) || 0
  const total = qty * product.unitPrice

  const setQty = (v) => setQuantity(Math.max(minQty, Math.min(9999, Number(v) || minQty)))

  async function submit() {
    const res = await mutate('/orders', {
      clusterId: product.clusterId?._id || product.clusterId,
      items: [{ productId: product._id, quantity: qty, unitPrice: product.unitPrice }],
      deadline: deadline || undefined,
      deliveryAddress: deliveryAddress || undefined,
      notes: notes || undefined,
    })
    if (res.success) {
      toast.success('Order placed successfully')
      onDone()
    } else toast.error(res.message)
  }

  return (
    <Modal title={`Order ${product.name}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-center justify-between bg-primary-50/60 rounded-lg p-3">
          <div>
            <div className="text-sm font-medium text-gray-900">{product.name}</div>
            <div className="text-xs text-gray-500">{fmtMoney(product.unitPrice)} per {product.unit || 'piece'}</div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-400">Estimated total</div>
            <div className="text-lg font-bold text-primary-700">{fmtMoney(total)}</div>
          </div>
        </div>

        <div>
          <label className="label">Quantity (minimum {minQty})</label>
          <div className="flex items-center gap-2">
            <button onClick={() => setQty(qty - 1)} disabled={qty <= minQty} className="btn-secondary p-2 disabled:opacity-40">
              <Minus size={15} />
            </button>
            <input
              type="number"
              min={minQty}
              value={quantity}
              onChange={(e) => setQty(e.target.value)}
              className="input w-24 text-center"
            />
            <button onClick={() => setQty(qty + 1)} className="btn-secondary p-2">
              <Plus size={15} />
            </button>
            <span className="text-sm text-gray-500">{product.unit || 'pieces'}</span>
          </div>
          {qty < minQty && <p className="text-xs text-red-500 mt-1">Minimum order quantity is {minQty}</p>}
        </div>

        <div>
          <label className="label">Deadline (optional)</label>
          <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="input" />
          <p className="text-xs text-gray-400 mt-1">Typical lead time is {product.leadTimeDays ?? 7} days.</p>
        </div>

        <div>
          <label className="label">Delivery Address</label>
          <textarea
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            rows={2}
            className="input"
            placeholder="Where should the order be delivered?"
          />
        </div>

        <div>
          <label className="label">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="input"
            placeholder="Special instructions"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={submit} disabled={qty < minQty || loading} className="btn-primary disabled:opacity-50">
            {loading ? 'Placing...' : `Place Order - ${fmtMoney(total)}`}
          </button>
        </div>
      </div>
    </Modal>
  )
}
