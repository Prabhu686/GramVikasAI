import { useMemo, useState } from 'react'
import { UserPlus, Users, Wallet, Clock, CheckCircle2, Phone, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable, { ClientSearchInput } from '../../components/DataTable.jsx'
import Modal from '../../components/Modal.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import AnimatedNumber from '../../components/AnimatedNumber.jsx'

const SKILL_OPTIONS = [
  // Bamboo & Cane
  'basket_weaving', 'bamboo_splitting', 'frame_making', 'cane_weaving', 'product_assembly',
  // Handloom & Textiles
  'loom_weaving', 'warp_setting', 'pattern_design', 'silk_weaving', 'cotton_spinning',
  // Pottery & Clay
  'wheel_throwing', 'hand_building', 'clay_preparation', 'kiln_firing', 'glazing',
  // Cross-industry
  'natural_dyeing', 'surface_finishing', 'finishing', 'quality_inspection',
  // Jute & Coir
  'jute_weaving', 'coir_spinning', 'rope_making', 'mat_weaving',
  // Wooden Handicrafts
  'wood_carving', 'lathe_work', 'wood_polishing', 'joinery',
  // General
  'packaging', 'product_assembly',
]

const EMPTY_FORM = {
  name: '', phone: '', email: '', password: '',
  skills: [], wageType: 'daily', dailyWage: '', experienceYears: '',
}

const EmptyForm = () => ({ ...EMPTY_FORM, skills: [] })

function AddArtisanModal({ onClose, onCreated }) {
  const { mutate, loading } = useMutation('post')
  const [form, setForm] = useState(EmptyForm)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const toggleSkill = (s) =>
    setForm((f) => ({
      ...f,
      skills: f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s],
    }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error('Name is required')
    if (form.email && !form.password) return toast.error('Password is required when creating a login account')
    setSubmitting(true)
    const payload = {
      name: form.name.trim(),
      phone: form.phone,
      email: form.email || undefined,
      password: form.password || undefined,
      skills: form.skills,
      wageType: form.wageType,
      dailyWage: Number(form.dailyWage) || 0,
      experienceYears: Number(form.experienceYears) || 0,
    }
    const res = await mutate('/artisans', payload)
    setSubmitting(false)
    if (res.success) {
      toast.success('Artisan added')
      onCreated()
    } else {
      toast.error(res.message || 'Failed to add artisan')
    }
  }

  const busy = loading || submitting

  return (
    <Modal title="Add Artisan" onClose={onClose} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Full Name</label>
            <input className="input" value={form.name} onChange={set('name')} placeholder="e.g. Lakshmi Devi" required />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={set('phone')} placeholder="10-digit mobile" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Email (login account)</label>
            <input type="email" className="input" value={form.email} onChange={set('email')} placeholder="optional" />
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input pr-9"
                value={form.password}
                onChange={set('password')}
                placeholder="required with email"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        <div>
          <label className="label">Skills</label>
          <div className="flex flex-wrap gap-2">
            {SKILL_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggleSkill(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  form.skills.includes(s)
                    ? 'bg-primary-700 text-white border-primary-700'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-primary-400'
                }`}
              >
                {s.replace(/_/g, ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Wage Type</label>
            <select className="input" value={form.wageType} onChange={set('wageType')}>
              <option value="daily">Daily</option>
              <option value="piece_rate">Piece Rate</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label className="label">Wage Rate (₹)</label>
            <input type="number" min="0" className="input" value={form.dailyWage} onChange={set('dailyWage')} placeholder="0" />
          </div>
          <div>
            <label className="label">Experience (years)</label>
            <input type="number" min="0" className="input" value={form.experienceYears} onChange={set('experienceYears')} placeholder="0" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Add Artisan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default function Artisans() {
  const { user } = useAuth()
  const { data: artisans, loading, error, refresh } = useApi('/artisans', { pollInterval: 15000 })
  const { mutate: deactivateMutate, loading: deactivating } = useMutation('delete')
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [busyId, setBusyId] = useState(null)

  const rows = useMemo(() => {
    const list = artisans || []
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (a) =>
        a.name?.toLowerCase().includes(q) ||
        a.artisanCode?.toLowerCase().includes(q) ||
        a.phone?.includes(q) ||
        (a.skills || []).some((s) => s.toLowerCase().includes(q))
    )
  }, [artisans, search])

  const stats = useMemo(() => {
    const list = artisans || []
    const active = list.filter((a) => a.isActive !== false).length
    const pieceRate = list.filter((a) => a.wageType === 'piece_rate').length
    const avgExp = list.length ? list.reduce((s, a) => s + (a.experienceYears || 0), 0) / list.length : 0
    const avgWage = list.length ? list.reduce((s, a) => s + (a.dailyWage || 0), 0) / list.length : 0
    return { total: list.length, active, pieceRate, avgExp, avgWage }
  }, [artisans])

  const handleDeactivate = async (a) => {
    if (!window.confirm(`Deactivate ${a.name}? They will no longer appear in listings.`)) return
    setBusyId(a._id)
    const res = await deactivateMutate(`/artisans/${a._id}`)
    setBusyId(null)
    if (res.success) {
      toast.success('Artisan deactivated')
      refresh(true)
    } else {
      toast.error(res.message || 'Failed to deactivate')
    }
  }

  const columns = [
    {
      key: 'name',
      label: 'Artisan',
      render: (a) => (
        <div>
          <div className="font-medium text-gray-900">{a.name}</div>
          <div className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <Phone size={11} /> {a.phone || '—'}
          </div>
        </div>
      ),
    },
    {
      key: 'artisanCode',
      label: 'Code',
      render: (a) => <span className="text-xs font-mono text-gray-500">{a.artisanCode || '—'}</span>,
    },
    {
      key: 'skills',
      label: 'Skills',
      render: (a) => (
        <div className="flex flex-wrap gap-1">
          {(a.skills || []).length ? (
            a.skills.map((s) => (
              <span key={s} className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-earth-100 text-earth-500">
                {s.replace(/_/g, ' ')}
              </span>
            ))
          ) : (
            <span className="text-xs text-gray-400">—</span>
          )}
        </div>
      ),
    },
    {
      key: 'wageType',
      label: 'Wage',
      render: (a) => (
        <div>
          <div className="text-sm text-gray-700 capitalize">{(a.wageType || 'daily').replace(/_/g, ' ')}</div>
          <div className="text-xs text-gray-400">₹{a.dailyWage ?? 0}{a.wageType === 'piece_rate' ? ' / unit' : ' / day'}</div>
        </div>
      ),
    },
    {
      key: 'experienceYears',
      label: 'Experience',
      render: (a) => (
        <div>
          <div className="text-sm text-gray-700">{a.experienceYears ?? 0} yrs</div>
          <div className="text-xs text-gray-400">Joined {fmtDate(a.joinedDate)}</div>
        </div>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (a) => <StatusBadge status={a.isActive !== false ? 'delivered' : 'on_hold'} label={a.isActive !== false ? 'Active' : 'Inactive'} />,
    },
    {
      key: 'actions',
      label: '',
      className: 'text-right',
      render: (a) => (
        <button
          className="btn-danger !px-3 !py-1.5 text-xs"
          disabled={busyId === a._id || deactivating}
          onClick={() => handleDeactivate(a)}
        >
          {busyId === a._id ? '...' : 'Deactivate'}
        </button>
      ),
    },
  ]

  const statCards = [
    { label: 'Total Artisans', value: stats.total, icon: <Users size={20} />, iconCls: 'bg-primary-100 text-primary-700' },
    { label: 'Active', value: stats.active, icon: <CheckCircle2 size={20} />, iconCls: 'bg-green-100 text-green-700' },
    { label: 'Avg Experience (yrs)', value: Math.round(stats.avgExp * 10) / 10, icon: <Clock size={20} />, iconCls: 'bg-earth-100 text-earth-500' },
    { label: 'Avg Wage (₹)', value: Math.round(stats.avgWage), icon: <Wallet size={20} />, iconCls: 'bg-gold-400/20 text-gold-500', format: (v) => v.toLocaleString('en-IN') },
  ]

  return (
    <div className="page-enter">
      <PageHeader
        title="Artisans"
        subtitle={user?.role === 'super_admin' ? 'All clusters' : 'Your cluster workforce'}
        action={
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
            <button className="btn-primary flex items-center gap-2" onClick={() => setShowAdd(true)}>
              <UserPlus size={16} /> Add Artisan
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((s) => (
          <div key={s.label} className="card card-hover stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  <AnimatedNumber value={s.value} format={s.format} />
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.iconCls}`}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading && !artisans}
        emptyText="No artisans found"
        searchable={false}
        toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search name, code, skill..." />}
      />

      {showAdd && (
        <AddArtisanModal
          onClose={() => setShowAdd(false)}
          onCreated={() => {
            setShowAdd(false)
            refresh(true)
          }}
        />
      )}
    </div>
  )
}
