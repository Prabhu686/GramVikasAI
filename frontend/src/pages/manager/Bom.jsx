import { useEffect, useRef, useState } from 'react'
import { Leaf, Clock, Boxes, AlertTriangle, CheckCircle2, Calculator, Package, FlaskConical, IndianRupee } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtMoney } from '../../hooks/useApi.js'
import PageHeader from '../../components/PageHeader.jsx'

function RequirementRow({ r }) {
  return (
    <tr className="border-t border-gray-50 hover:bg-primary-50/30 transition-colors">
      <td className="table-cell">
        <div className="font-medium text-gray-900">{r.material?.name || 'Material'}</div>
        <div className="text-xs text-gray-400">{r.material?.unit || ''}</div>
      </td>
      <td className="table-cell">{r.quantityPerUnit} /unit + {r.wastagePercent}% wastage</td>
      <td className="table-cell font-semibold text-gray-900">{r.required}</td>
      <td className="table-cell">{r.available}</td>
      <td className={`table-cell font-medium ${r.shortage > 0 ? 'text-red-600' : 'text-green-600'}`}>
        {r.shortage > 0 ? r.shortage : '—'}
      </td>
      <td className="table-cell text-gray-700">{fmtMoney(r.estimatedCost)}</td>
      <td className="table-cell">
        {r.sufficient ? (
          <span className="inline-flex items-center gap-1 text-xs text-green-600 font-medium"><CheckCircle2 size={14} /> Sufficient</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-red-600 font-medium"><AlertTriangle size={14} /> Short by {r.shortage}</span>
        )}
      </td>
    </tr>
  )
}

export default function Bom() {
  const productsApi = useApi('/products', {})
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState(500)
  const [results, setResults] = useState(null)

  const bomApi = useApi(productId ? `/bom/${productId}` : '/bom/none', { skip: !productId })
  const { mutate: calcMutate, loading: calcLoading } = useMutation('post')

  const products = productsApi.data || []
  const bom = bomApi.data

  // Default-select the first product once loaded
  useEffect(() => {
    if (!productId && products.length) setProductId(products[0]._id)
  }, [products, productId])

  const calculate = async (qty = quantity) => {
    if (!productId) return
    const res = await calcMutate('/bom/calculate', { productId, quantity: Number(qty) || 0 })
    if (res.success) {
      setResults(res.data?.data)
    } else {
      toast.error(res.message || 'Requirement calculation failed')
    }
  }

  // Recalculate automatically when the product changes
  const autoRef = useRef(productId)
  useEffect(() => {
    if (autoRef.current !== productId) {
      autoRef.current = productId
      setResults(null)
      if (productId) calculate(quantity)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId])

  const totalLaborHours = bom && productId ? (bom.laborHoursPerUnit || 0) * (Number(quantity) || 0) : 0

  return (
    <div className="page-enter">
      <PageHeader
        title="Bill of Materials"
        subtitle="Product recipes and raw material requirement planning"
        action={
          <div className="inline-flex items-center gap-2 text-xs text-gray-400">
            <Leaf size={14} className="text-primary-600" /> BOM Engine
          </div>
        }
      />

      <div className="card p-5 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="label">Product</label>
            <select className="input" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="" disabled={products.length > 0}>Select a product</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>{p.name} {p.code ? `(${p.code})` : ''}</option>
              ))}
            </select>
            {productsApi.loading && <p className="text-xs text-gray-400 mt-1.5">Loading products...</p>}
          </div>
          <div>
            <label className="label">Batch Quantity</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
              <button
                className="btn-primary text-sm inline-flex items-center gap-1.5 shrink-0"
                onClick={() => calculate()}
                disabled={!productId || calcLoading}
              >
                <Calculator size={15} /> {calcLoading ? '...' : 'Calculate'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {productId && bomApi.loading && (
        <div className="card p-8"><div className="h-32 skeleton rounded-lg" /></div>
      )}

      {productId && !bomApi.loading && bomApi.error && (
        <div className="card p-8 text-center text-sm text-gray-400">
          No BOM defined for this product yet. Ask a cluster manager to create one.
        </div>
      )}

      {bom && (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          {/* BOM definition */}
          <div className="xl:col-span-2 space-y-4">
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5">
                  <Package size={15} className="text-primary-600" /> Recipe
                </h3>
                <span className="text-xs text-gray-400">v{bom.version || 1}</span>
              </div>
              <div className="rounded-lg bg-primary-50 p-3 flex items-center gap-3 mb-4">
                <Clock size={18} className="text-primary-600" />
                <div>
                  <div className="text-sm font-semibold text-primary-900">{bom.laborHoursPerUnit || 0} hrs / unit</div>
                  <div className="text-xs text-primary-600">{totalLaborHours.toFixed(1)} labor hours for {quantity} units</div>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500 uppercase">
                    <th className="py-2">Material</th>
                    <th className="py-2">Qty / Unit</th>
                    <th className="py-2">Wastage</th>
                    <th className="py-2">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {(bom.materials || []).map((m, i) => (
                    <tr key={m.materialId?._id || i} className="border-t border-gray-50">
                      <td className="py-2.5 font-medium text-gray-800">{m.materialId?.name || m.materialName || '—'}</td>
                      <td className="py-2.5 text-gray-600">{m.quantityPerUnit}</td>
                      <td className="py-2.5 text-gray-600">{m.wastagePercent || 0}%</td>
                      <td className="py-2.5 text-gray-400">{m.unit || m.materialId?.unit || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {bom.notes && <p className="text-xs text-gray-400 mt-3">{bom.notes}</p>}
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2 mb-3">
                <FlaskConical size={15} className="text-gray-400" />
                <h3 className="text-sm font-semibold text-gray-700">Quick quantities</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {[100, 250, 500, 1000, 2500].map((q) => (
                  <button
                    key={q}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      Number(quantity) === q
                        ? 'bg-primary-700 text-white border-primary-700'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
                    }`}
                    onClick={() => { setQuantity(q); calculate(q) }}
                  >
                    {q} units
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Requirement calculator results */}
          <div className="xl:col-span-3">
            <div className="card p-0">
              <div className="flex items-center justify-between p-4 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5">
                  <Boxes size={15} className="text-primary-600" /> Requirement for {quantity} units
                </h3>
                {results && (
                  <span className="text-xs text-gray-400">
                    Est. cost <span className="font-semibold text-gray-700">{fmtMoney(results.totalCost)}</span>
                  </span>
                )}
              </div>

              {calcLoading && !results && (
                <div className="p-5 space-y-2">
                  {[...Array(3)].map((_, i) => <div key={i} className="h-8 skeleton rounded" />)}
                </div>
              )}

              {!calcLoading && !results && (
                <div className="p-10 text-center text-sm text-gray-400">
                  Run a calculation to see material requirements, shortages and cost
                </div>
              )}

              {results && (
                <>
                  {results.hasShortage ? (
                    <div className="m-4 rounded-lg bg-red-50 border border-red-200 p-3.5 flex items-start gap-3">
                      <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-semibold text-red-800">Material shortage detected</div>
                        <div className="text-xs text-red-600 mt-0.5">
                          {results.requirements.filter((r) => !r.sufficient).length} material(s) are insufficient for a batch of {results.quantity} units. Raise a purchase order or adjust the batch size.
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="m-4 rounded-lg bg-green-50 border border-green-200 p-3.5 flex items-start gap-3">
                      <CheckCircle2 size={18} className="text-green-500 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-semibold text-green-800">All materials sufficient</div>
                        <div className="text-xs text-green-600 mt-0.5">
                          Current stock covers the full requirement for {results.quantity} units.
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px]">
                      <thead>
                        <tr className="bg-gray-50/70">
                          <th className="table-header">Material</th>
                          <th className="table-header">Per Unit</th>
                          <th className="table-header">Required</th>
                          <th className="table-header">Available</th>
                          <th className="table-header">Shortage</th>
                          <th className="table-header">Est. Cost</th>
                          <th className="table-header">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.requirements.map((r, i) => (
                          <RequirementRow key={r.material?._id || i} r={r} />
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-gray-100 bg-gray-50/50">
                          <td colSpan="5" className="table-cell text-right font-semibold text-gray-700">
                            <span className="inline-flex items-center gap-1">
                              <IndianRupee size={13} /> Total estimated cost
                            </span>
                          </td>
                          <td className="table-cell text-base font-bold text-gray-900" colSpan="2">
                            {fmtMoney(results.totalCost)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
