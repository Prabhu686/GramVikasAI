import { useMemo, useState } from 'react'
import {
  CalendarDays, Save, Users, CalendarCheck, CalendarX, CalendarOff,
  CheckCircle2, ClipboardList, Percent,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi.js'
import { useAuth } from '../../context/AuthContext.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import DataTable, { ClientSearchInput } from '../../components/DataTable.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import AnimatedNumber from '../../components/AnimatedNumber.jsx'

const MARK_ROLES = ['super_admin', 'cluster_manager', 'supervisor']
const ATT_STATUS = ['present', 'absent', 'half_day', 'leave']

const toISODate = (d) => new Date(d).toISOString().slice(0, 10)

const statusIcon = (s) => ({
  present: <CheckCircle2 size={13} />, absent: <CalendarX size={13} />,
  half_day: <ClipboardList size={13} />, leave: <CalendarOff size={13} />,
}[s])

/** Marking view: pick a date, set status per artisan, save via bulk endpoint. */
function MarkingView({ date, artisans }) {
  const { mutate, loading } = useMutation('post')
  const { data: dayRecords, refresh } = useApi('/attendance', {
    pollInterval: 30000,
    params: { date },
    skip: !date,
  })
  const [marks, setMarks] = useState({})
  const [saving, setSaving] = useState(false)

  const existing = useMemo(() => {
    const m = {}
    ;(dayRecords || []).forEach((r) => { m[r.artisanId?._id || r.artisanId] = r.status })
    return m
  }, [dayRecords])

  const valueFor = (id) => marks[id] ?? existing[id] ?? 'present'
  const markedCount = (artisans || []).filter((a) => marks[a._id] || existing[a._id]).length

  const setMark = (id, status) => setMarks((m) => ({ ...m, [id]: status }))

  const save = async () => {
    if (!date) return toast.error('Pick a date first')
    if (!artisans?.length) return toast.error('No artisans to mark')
    const records = (artisans || [])
      .map((a) => ({ artisanId: a._id, status: valueFor(a._id) }))
    if (!records.length) return
    setSaving(true)
    const res = await mutate('/attendance/bulk', { date, records })
    setSaving(false)
    if (res.success) {
      toast.success(`Attendance saved for ${records.length} artisans`)
      setMarks({})
      refresh(true)
    } else {
      toast.error(res.message || 'Failed to save attendance')
    }
  }

  const busy = loading || saving

  return (
    <div className="card p-0 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between p-4 border-b border-gray-100">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <CalendarCheck size={16} className="text-primary-700" />
          Marking for <span className="font-medium">{fmtDate(date)}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">{markedCount}/{artisans?.length || 0} marked</span>
          <button className="btn-primary flex items-center gap-2" onClick={save} disabled={busy}>
            <Save size={15} /> {busy ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>
      <div className="divide-y divide-gray-50 max-h-[560px] overflow-y-auto">
        {(artisans || []).map((a) => {
          const v = valueFor(a._id)
          const isMarked = !!existing[a._id]
          return (
            <div key={a._id} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 py-3 hover:bg-primary-50/40 transition-colors">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-gray-900">{a.name}</div>
                <div className="text-xs text-gray-400">{a.artisanCode} · {(a.skills || []).slice(0, 2).map((s) => s.replace(/_/g, ' ')).join(', ')}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ATT_STATUS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setMark(a._id, s)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                      v === s
                        ? s === 'present' ? 'bg-green-100 text-green-700 border-green-200'
                          : s === 'absent' ? 'bg-red-100 text-red-700 border-red-200'
                          : s === 'half_day' ? 'bg-amber-100 text-amber-700 border-amber-200'
                          : 'bg-gray-200 text-gray-700 border-gray-300'
                        : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {statusIcon(s)}
                    {s === 'half_day' ? 'Half Day' : s.replace(/\b\w/g, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
              {isMarked && !marks[a._id] && <StatusBadge status={existing[a._id]} />}
            </div>
          )
        })}
        {!artisans?.length && (
          <div className="py-12 text-center text-sm text-gray-400">No active artisans in this cluster</div>
        )}
      </div>
    </div>
  )
}

function SelfAttendanceView({ artisanId, artisanName }) {
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year, setYear] = useState(new Date().getFullYear())

  const { data: records, loading, error } = useApi('/attendance', {
    pollInterval: 30000,
    params: artisanId ? { month, year, artisanId } : { month, year },
  })

  // If the user object carries no artisanId, fall back to matching by name
  const mine = useMemo(() => {
    const list = records || []
    if (artisanId) return list
    if (!artisanName) return []
    return list.filter((r) => r.artisanId?.name === artisanName)
  }, [records, artisanId, artisanName])

  const summary = useMemo(() => {
    const list = mine
    const count = (s) => list.filter((r) => r.status === s).length
    const present = count('present'), half = count('half_day'), absent = count('absent'), leave = count('leave')
    const effectiveDays = present + half * 0.5
    const workingDays = present + half + absent
    const pct = workingDays > 0 ? Math.round((effectiveDays / workingDays) * 100) : 0
    return { present, half, absent, leave, total: list.length, pct }
  }, [mine])

  const monthName = new Date(year, month - 1, 1).toLocaleString('en-IN', { month: 'long' })

  const rows = mine || []

  const columns = [
    { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'checkIn',
      label: 'Check In',
      render: (r) => (r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'),
    },
    {
      key: 'checkOut',
      label: 'Check Out',
      render: (r) => (r.checkOut ? new Date(r.checkOut).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'),
    },
    { key: 'notes', label: 'Notes', render: (r) => r.notes || '—' },
  ]

  const stats = [
    { label: 'Present Days', value: summary.present, icon: <CheckCircle2 size={20} />, iconCls: 'bg-green-100 text-green-700' },
    { label: 'Half Days', value: summary.half, icon: <ClipboardList size={20} />, iconCls: 'bg-amber-100 text-amber-700' },
    { label: 'Absent Days', value: summary.absent, icon: <CalendarX size={20} />, iconCls: 'bg-red-100 text-red-700' },
    { label: 'Attendance %', value: summary.pct, icon: <Percent size={20} />, iconCls: 'bg-primary-100 text-primary-700', suffix: '%' },
  ]

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-2">
          <select className="input !w-auto" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {new Date(year, m - 1, 1).toLocaleString('en-IN', { month: 'long' })}
              </option>
            ))}
          </select>
          <select className="input !w-auto" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[year, year - 1, year - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <p className="text-sm text-gray-500">{monthName} {year}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="card card-hover stat-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500">{s.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  <AnimatedNumber value={s.value} suffix={s.suffix || ''} />
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.iconCls}`}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="card p-4 mb-4 text-sm text-red-600">{error}</div>}

      <DataTable columns={columns} rows={rows} loading={loading && !records} emptyText="No attendance records this month" searchable={false} />
    </div>
  )
}

/** Recent cluster attendance (used by marking roles below the marking panel). */
function RecentAttendance() {
  const [search, setSearch] = useState('')
  const { data: records, loading } = useApi('/attendance', { pollInterval: 30000 })

  const rows = useMemo(() => {
    const list = records || []
    const q = search.trim().toLowerCase()
    if (!q) return list
    return list.filter((r) => r.artisanId?.name?.toLowerCase().includes(q) || r.status?.includes(q))
  }, [records, search])

  const columns = [
    { key: 'date', label: 'Date', render: (r) => fmtDate(r.date) },
    { key: 'artisan', label: 'Artisan', render: (r) => r.artisanId?.name || '—' },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'checkIn',
      label: 'Check In',
      render: (r) => (r.checkIn ? new Date(r.checkIn).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'),
    },
    { key: 'notes', label: 'Notes', render: (r) => r.notes || '—' },
  ]

  return (
    <DataTable
      columns={columns}
      rows={rows}
      loading={loading && !records}
      emptyText="No attendance records yet"
      searchable={false}
      toolbar={<ClientSearchInput value={search} onChange={setSearch} placeholder="Search artisan..." />}
    />
  )
}

export default function Attendance() {
  const { user } = useAuth()
  const canMark = user && MARK_ROLES.includes(user.role)
  const isArtisan = user?.role === 'artisan'
  const [date, setDate] = useState(toISODate(new Date()))

  const { data: artisans } = useApi('/artisans', { skip: !canMark })

  return (
    <div className="page-enter">
      <PageHeader
        title="Attendance"
        subtitle={canMark ? 'Mark and review attendance for your cluster' : 'Your attendance record'}
        action={
          canMark ? (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
              </span>
              <div className="flex items-center gap-2">
                <CalendarDays size={15} className="text-gray-400" />
                <input
                  type="date"
                  className="input !w-auto"
                  value={date}
                  max={toISODate(new Date())}
                  onChange={(e) => e.target.value && setDate(e.target.value)}
                />
              </div>
            </div>
          ) : undefined
        }
      />

      {isArtisan ? (
        <SelfAttendanceView artisanId={user.artisanId} artisanName={user.name} />
      ) : (
        <div className="space-y-6">
          {canMark && <MarkingView date={date} artisans={artisans} />}
          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <Users size={15} className="text-primary-700" /> Recent Records
            </h2>
            <RecentAttendance />
          </div>
        </div>
      )}
    </div>
  )
}
