import { useMemo, useState } from 'react'
import { Plus, RefreshCw, ShoppingCart, Clock, IndianRupee, CheckCircle2, PackageCheck, Trash2 } from 'lucide-react'
import { useApi, useMutation, fmtDate, fmtMoney } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import DataTable, { ClientSearchInput } from '../../components/DataTable'
import StatusBadge from '../../components/StatusBadge'
import AnimatedNumber from '../../components/AnimatedNumber'
import { toast } from 'react-hot-toast'

const emptyItem = () => ({ materialId: '', quantity: 1, unitPrice: '' })
const EMPTY_FORM = { supplierId: '', items: [emptyItem()], expectedDelivery: '', notes: '' }

export default function Procurement() {
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [confirm, setConfirm] = useState(null) // { po, action }
  const [receiveItems, setReceiveItems] = useState(null) // { po, qtys: {materialId: qty} }
  const [search, setSearch] = useState('')

  const { data, loading, error, refresh, lastUpdated } = useApi('/procurement', { pollInterval: 15000 })
  const { data: suppliersData } = useApi('/suppliers')
  const { data: materialsData } = useApi('/materials')
  const { mutate: createPO, loading: creating } = useMutation('post')
  const { mutate: patchPO, loading: patching } = useMutation('patch')

  const pos = data || []
  const suppliers = suppliersData || []
  const materials = materialsData || []

  const filtered = useMemo(() => {
    if (!search) return pos
    const q = search.toLowerCase()
    return pos.filter((p) =>
      [p.poNumber, p.supplierId?.name, p.notes, ...((p.items || []).map((i) => i.materialName))]
        .some((v) => String(v || '').toLowerCase().includes(q))
    )
  }, [pos, search])

  const stats = useMemo(() => {
    const open = pos.filter((p) => ['pending', 'approved', 'ordered'].includes(p.status))
    const pendingApproval = pos.filter((p) => p.status === 'pending')
    const activeValue = pos.filter((p) => p.status !== 'cancelled')
      .reduce((s, p) => s + (p.totalAmount || 0), 0)
    return { total: pos.length, pendingApproval: pendingApproval.length, open: open.length, value: activeValue }
  }, [pos])

  function set(k, v) { setForm((f) => ({ ...f, [k]: v })) }

  function setItem(idx, k, v) {
    setForm((f) => {
      const items = [...f.items]
      items[idx] = { ...items[idx], [k]: v }
      if (k === 'materialId') {
        const mat = materials.find((m) => m._id === v)
        if (mat) items[idx].unitPrice = mat.unitPrice
      }
      return { ...f, items }
    })
  }

  const formTotal = form.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0)

  async function submitPO(e) {
    e.preventDefault()
    const body = {
      supplierId: form.supplierId,
      status: 'pending',
      items: form.items
        .filter((it) => it.materialId && Number(it.quantity) > 0)
        .map((it) => ({
          materialId: it.materialId,
          materialName: materials.find((m) => m._id === it.materialId)?.name,
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice) || 0,
        })),
      expectedDelivery: form.expectedDelivery || undefined,
      notes: form.notes || undefined,
    }
    if (!body.items.length) return toast.error('Add at least one item')
    const res = await createPO('/procurement', body)
    if (res.success) {
      toast.success(`Purchase order ${res.data?.data?.poNumber || ''} created`)
      setShowCreate(false)
      setForm(EMPTY_FORM)
      refresh(true)
    } else toast.error(res.message)
  }

  function startConfirm(po, action) {
    if (action === 'receive') {
      const qtys = {}
      ;(po.items || []).forEach((it) => {
        qtys[it.materialId] = Math.max(0, it.quantity - (it.receivedQty || 0))
      })
      setReceiveItems({ po, qtys })
    } else {
      setConfirm({ po, action })
    }
  }

  async function doApprove() {
    const { po } = confirm
    setConfirm(null)
    const res = await patchPO(`/procurement/${po._id}/approve`)
    if (res.success) { toast.success(`PO ${po.poNumber} approved`); refresh(true) }
    else toast.error(res.message)
  }

  async function doReceive() {
    const { po, qtys } = receiveItems
    const receivedItems = Object.entries(qtys)
      .map(([materialId, quantity]) => ({ materialId, quantity: Number(quantity) }))
      .filter((i) => i.quantity > 0)
    if (!receivedItems.length) { toast.error('Enter at least one received quantity'); return }
    setReceiveItems(null)
    const res = await patchPO(`/procurement/${po._id}/receive`, { receivedItems })
    if (res.success) { toast.success(`Goods received for ${po.poNumber}`); refresh(true) }
    else toast.error(res.message)
  }

  const columns = [
    {
      key: 'poNumber',
      label: 'PO',
      render: (p) => (
        <div>
          <div className="font-medium text-gray-900">{p.poNumber || '—'}</div>
          <div className="text-xs text-gray-400">{fmtDate(p.createdAt)}</div>
        </div>
      ),
    },
    {
      key: 'supplierId',
      label: 'Supplier',
      render: (p) => (
        <div>
          <div className="text-sm text-gray-800">{p.supplierId?.name || '—'}</div>
          <div className="text-xs text-gray-400">{p.supplierId?.code}</div>
        </div>
      ),
    },
    {
      key: 'items',
      label: 'Items',
      render: (p) => (
        <div className="text-sm text-gray-600">
          {(p.items || []).slice(0, 3).map((it, i) => (
            <div key={i} className="truncate max-w-[200px]">
              {it.materialName || 'Material'} × {it.quantity}
              {(it.receivedQty || 0) > 0 && (
                <span className="text-green-600 text-xs"> ({it.receivedQty} rcvd)</span>
              )}
            </div>
          ))}
          {(p.items || []).length > 3 && <div className="text-xs text-gray-400">+{p.items.length - 3} more</div>}
        </div>
      ),
    },
    { key: 'totalAmount', label: 'Total', render: (p) => <span className="font-medium">{fmtMoney(p.totalAmount)}</span> },
    { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'expectedDelivery', label: 'Expected', render: (p) => <span className="text-xs text-gray-500">{fmtDate(p.expectedDelivery)}</span> },
    {
      key: 'actions',
      label: 'Actions',
      render: (p) => (
        <div className="flex gap-1.5">
          {['pending', 'draft'].includes(p.status) && (
            <button className="btn-secondary !px-2 !py-1 text-xs" onClick={() => startConfirm(p, 'approve')} title="Approve">
              <CheckCircle2 size={14} className="inline" /> Approve
            </button>
          )}
          {['approved', 'ordered', 'partial'].includes(p.status) && (
            <button className="btn-secondary !px-2 !py-1 text-xs" onClick={() => startConfirm(p, 'receive')} title="Receive goods">
              <PackageCheck size={14} className="inline" /> Receive
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Procurement"
        subtitle={`${stats.open} open purchase orders${lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString('en-IN')}` : ''}`}
        action={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button onClick={() => refresh(true)} className="btn-secondary p-2" title="Refresh">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
            <button className="btn-primary" onClick={() => setShowCreate(true)}>
              <Plus size={16} className="inline mr-1" /> New Purchase Order
            </button>
          </div>
        }
      />

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total POs</p>
              <p className="text-2xl font-bold text-gray-900"><AnimatedNumber value={stats.total} /></p>
            </div>
            <div className="p-3 rounded-xl bg-primary-50 text-primary-600"><ShoppingCart size={20} /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Pending Approval</p>
              <p className={`text-2xl font-bold ${stats.pendingApproval > 0 ? 'text-amber-600' : 'text-gray-900'}`}>
                <AnimatedNumber value={stats.pendingApproval} />
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600"><Clock size={20} /></div>
          </div>
        </div>
        <div className="card card-hover stat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Value</p>
              <p className="text-2xl font-bold text-gray-900">
                <AnimatedNumber value={stats.value} format={(n) => `₹${n.toLocaleString('en-IN')}`} />
              </p>
            </div>
            <div className="p-3 rounded-xl bg-teal-50 text-teal-600"><IndianRupee size={20} /></div>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        emptyText="No purchase orders yet"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search POs..." />}
      />

      {/* New Purchase Order */}
      {showCreate && (
        <Modal title="New Purchase Order" onClose={() => setShowCreate(false)} size="xl">
          <form onSubmit={submitPO} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Supplier *</label>
                <select className="input" required value={form.supplierId} onChange={(e) => set('supplierId', e.target.value)}>
                  <option value="">— Select supplier —</option>
                  {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Expected Delivery</label>
                <input type="date" className="input" value={form.expectedDelivery} onChange={(e) => set('expectedDelivery', e.target.value)} />
              </div>
            </div>

            <div>
              <label className="label">Items *</label>
              <div className="space-y-2">
                {form.items.map((it, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-2 items-stretch">
                    <select className="input flex-1" value={it.materialId} onChange={(e) => setItem(idx, 'materialId', e.target.value)}>
                      <option value="">— Select material —</option>
                      {materials.map((m) => <option key={m._id} value={m._id}>{m.name} ({m.unit})</option>)}
                    </select>
                    <input type="number" min="0.01" step="0.01" placeholder="Qty" className="input sm:w-24"
                      value={it.quantity} onChange={(e) => setItem(idx, 'quantity', e.target.value)} />
                    <input type="number" min="0" step="0.01" placeholder="₹ / unit" className="input sm:w-28"
                      value={it.unitPrice} onChange={(e) => setItem(idx, 'unitPrice', e.target.value)} />
                    <div className="sm:w-24 flex items-center justify-between sm:justify-end gap-2">
                      <span className="text-sm text-gray-500 whitespace-nowrap">
                        {fmtMoney((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0))}
                      </span>
                      <button type="button" className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                        disabled={form.items.length === 1}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button type="button" className="btn-secondary mt-2 text-sm" onClick={() => setForm((f) => ({ ...f, items: [...f.items, emptyItem()] }))}>
                <Plus size={14} className="inline mr-1" /> Add Item
              </button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-primary-50">
              <span className="text-sm font-medium text-primary-700">Estimated Total</span>
              <span className="text-lg font-bold text-primary-700">{fmtMoney(formTotal)}</span>
            </div>

            <div>
              <label className="label">Notes</label>
              <textarea className="input" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={creating}>
                {creating ? 'Creating...' : 'Create PO'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Approve confirmation */}
      {confirm && (
        <Modal title="Approve Purchase Order" onClose={() => setConfirm(null)} size="sm">
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Approve PO <span className="font-medium text-gray-900">{confirm.po.poNumber}</span> from{' '}
              <span className="font-medium text-gray-900">{confirm.po.supplierId?.name}</span> for{' '}
              <span className="font-medium text-gray-900">{fmtMoney(confirm.po.totalAmount)}</span>?
            </p>
            <div className="flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setConfirm(null)}>Cancel</button>
              <button className="btn-primary" onClick={doApprove} disabled={patching}>
                {patching ? 'Approving...' : 'Approve'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Receive goods */}
      {receiveItems && (
        <Modal title={`Receive Goods · ${receiveItems.po.poNumber}`} onClose={() => setReceiveItems(null)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Enter received quantities. Stock will be updated per material.</p>
            <div className="space-y-2">
              {(receiveItems.po.items || []).map((it) => (
                <div key={it.materialId} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">{it.materialName}</div>
                    <div className="text-xs text-gray-400">
                      Ordered {it.quantity} · Received {it.receivedQty || 0}
                    </div>
                  </div>
                  <input type="number" min="0" max={it.quantity} className="input w-24"
                    value={receiveItems.qtys[it.materialId] ?? 0}
                    onChange={(e) => setReceiveItems((r) => ({ ...r, qtys: { ...r.qtys, [it.materialId]: e.target.value } }))} />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button className="btn-secondary" onClick={() => setReceiveItems(null)}>Cancel</button>
              <button className="btn-primary" onClick={doReceive} disabled={patching}>
                {patching ? 'Receiving...' : 'Confirm Receipt'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
