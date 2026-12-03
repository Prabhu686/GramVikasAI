import { useState } from 'react'
import toast from 'react-hot-toast'
import { Building2, Plus, MapPin, Phone, Mail, User, BadgeCheck, Pencil } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Modal from '../../components/Modal'
import StatusBadge from '../../components/StatusBadge'
import { useApi, useMutation } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'

const EMPTY_FORM = {
  name: '', code: '',
  village: '', district: '', state: '', pincode: '',
  specialization: '', contactPhone: '', contactEmail: '', description: '',
}

export default function Clusters() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'super_admin'
  const { data: clusters, loading, refresh } = useApi('/clusters', { pollInterval: 60000 })
  const { mutate, loading: saving } = useMutation('post')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null) // cluster being edited
  const [form, setForm] = useState(EMPTY_FORM)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const openAdd = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setModalOpen(true)
  }

  const openEdit = (c) => {
    setEditing(c)
    setForm({
      name: c.name || '', code: c.code || '',
      village: c.location?.village || '', district: c.location?.district || '',
      state: c.location?.state || '', pincode: c.location?.pincode || '',
      specialization: (c.specialization || []).join(', '),
      contactPhone: c.contactPhone || '', contactEmail: c.contactEmail || '',
      description: c.description || '',
    })
    setModalOpen(true)
  }

  const buildBody = () => ({
    name: form.name.trim(),
    code: form.code.trim().toUpperCase(),
    location: {
      village: form.village.trim(),
      district: form.district.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    },
    specialization: form.specialization.split(',').map((s) => s.trim()).filter(Boolean),
    contactPhone: form.contactPhone.trim() || undefined,
    contactEmail: form.contactEmail.trim() || undefined,
    description: form.description.trim() || undefined,
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Name and code are required')
      return
    }
    const res = editing
      ? await mutate(`/clusters/${editing._id}`, buildBody(), { method: 'put' })
      : await mutate('/clusters', buildBody())
    if (res.success) {
      toast.success(editing ? 'Cluster updated' : 'Cluster created')
      setModalOpen(false)
      refresh()
    } else {
      toast.error(res.message || 'Something went wrong')
    }
  }

  const handleDeactivate = async (c) => {
    if (!window.confirm(`Deactivate cluster "${c.name}"?`)) return
    const res = await mutate(`/clusters/${c._id}`, null, { method: 'delete' })
    if (res.success) { toast.success('Cluster deactivated'); refresh() }
    else toast.error(res.message || 'Failed to deactivate')
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Clusters"
        subtitle="Production clusters and artisan groups across villages"
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            {isSuperAdmin && (
              <button className="btn-primary" onClick={openAdd}>
                <Plus size={16} className="mr-1" /> Add Cluster
              </button>
            )}
          </div>
        }
      />

      {loading && !clusters ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-5"><div className="h-24 skeleton rounded" /></div>
          ))}
        </div>
      ) : !clusters?.length ? (
        <div className="card p-12 text-center text-sm text-gray-400">No clusters found</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {clusters.map((c) => (
            <div key={c._id} className="card card-hover stat-card">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-primary-50 text-primary-700">
                    <Building2 size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{c.name}</h3>
                    <p className="text-xs font-mono text-gray-400">{c.code}</p>
                  </div>
                </div>
                <StatusBadge status={c.isActive ? 'approved' : 'on_hold'} label={c.isActive ? 'Active' : 'Inactive'} />
              </div>

              {c.description && (
                <p className="text-sm text-gray-500 mb-3 line-clamp-2">{c.description}</p>
              )}

              <div className="space-y-2 text-sm text-gray-600">
                {(c.location?.village || c.location?.district || c.location?.state) && (
                  <div className="flex items-start gap-2">
                    <MapPin size={15} className="text-gray-400 mt-0.5 shrink-0" />
                    <span>
                      {[c.location?.village, c.location?.district, c.location?.state].filter(Boolean).join(', ')}
                      {c.location?.pincode ? ` — ${c.location.pincode}` : ''}
                    </span>
                  </div>
                )}
                {c.contactPhone && (
                  <div className="flex items-center gap-2">
                    <Phone size={15} className="text-gray-400 shrink-0" />
                    <span>{c.contactPhone}</span>
                  </div>
                )}
                {c.contactEmail && (
                  <div className="flex items-center gap-2">
                    <Mail size={15} className="text-gray-400 shrink-0" />
                    <span className="truncate">{c.contactEmail}</span>
                  </div>
                )}
                {c.managerId && (
                  <div className="flex items-center gap-2">
                    <User size={15} className="text-gray-400 shrink-0" />
                    <span>{c.managerId.name}</span>
                  </div>
                )}
              </div>

              {c.specialization?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {c.specialization.map((s) => (
                    <span key={s} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                      <BadgeCheck size={12} /> {s}
                    </span>
                  ))}
                </div>
              )}

              {isSuperAdmin && (
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button className="btn-secondary !py-1.5 !px-3 text-xs" onClick={() => openEdit(c)}>
                    <Pencil size={13} className="mr-1" /> Edit
                  </button>
                  {c.isActive && (
                    <button
                      className="!py-1.5 !px-3 text-xs rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors font-medium"
                      onClick={() => handleDeactivate(c)}
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <Modal title={editing ? 'Edit Cluster' : 'Add Cluster'} onClose={() => setModalOpen(false)} size="lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Cluster Name</label>
                <input className="input" value={form.name} onChange={set('name')} placeholder="e.g. Bhadohi Weaving Cluster" required />
              </div>
              <div>
                <label className="label">Code</label>
                <input className="input uppercase" value={form.code} onChange={set('code')} placeholder="e.g. BHC-01" required disabled={!!editing} />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="label">Village</label>
                <input className="input" value={form.village} onChange={set('village')} />
              </div>
              <div>
                <label className="label">District</label>
                <input className="input" value={form.district} onChange={set('district')} />
              </div>
              <div>
                <label className="label">State</label>
                <input className="input" value={form.state} onChange={set('state')} />
              </div>
              <div>
                <label className="label">Pincode</label>
                <input className="input" value={form.pincode} onChange={set('pincode')} />
              </div>
            </div>
            <div>
              <label className="label">Specializations (comma separated)</label>
              <input className="input" value={form.specialization} onChange={set('specialization')} placeholder="Handloom, Pottery, Bamboo Craft" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Contact Phone</label>
                <input className="input" value={form.contactPhone} onChange={set('contactPhone')} placeholder="+91..." />
              </div>
              <div>
                <label className="label">Contact Email</label>
                <input type="email" className="input" value={form.contactEmail} onChange={set('contactEmail')} placeholder="cluster@gramvikas.in" />
              </div>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input min-h-[80px]" value={form.description} onChange={set('description')} rows={3} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Cluster'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
