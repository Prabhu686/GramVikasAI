const STATUS_MAP = {
  // orders
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  approved: { label: 'Approved', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  production: { label: 'In Production', cls: 'bg-indigo-100 text-indigo-800', dot: 'bg-indigo-500 animate-pulse' },
  quality_check: { label: 'Quality Check', cls: 'bg-purple-100 text-purple-800', dot: 'bg-purple-500' },
  ready: { label: 'Ready', cls: 'bg-teal-100 text-teal-800', dot: 'bg-teal-500' },
  dispatched: { label: 'Dispatched', cls: 'bg-cyan-100 text-cyan-800', dot: 'bg-cyan-500' },
  delivered: { label: 'Delivered', cls: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-800', dot: 'bg-red-500' },
  // production
  assigned: { label: 'Assigned', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  planned: { label: 'Planned', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  in_progress: { label: 'In Progress', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500 animate-pulse' },
  completed: { label: 'Completed', cls: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-800', dot: 'bg-red-500' },
  rework: { label: 'Rework', cls: 'bg-orange-100 text-orange-800', dot: 'bg-orange-500' },
  on_hold: { label: 'On Hold', cls: 'bg-gray-200 text-gray-700', dot: 'bg-gray-500' },
  // procurement
  draft: { label: 'Draft', cls: 'bg-gray-200 text-gray-700', dot: 'bg-gray-400' },
  ordered: { label: 'Ordered', cls: 'bg-indigo-100 text-indigo-800', dot: 'bg-indigo-500' },
  // payments
  paid: { label: 'Paid', cls: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  partial: { label: 'Partial', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  // procurement
  requested: { label: 'Requested', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  received: { label: 'Received', cls: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  // attendance
  present: { label: 'Present', cls: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  absent: { label: 'Absent', cls: 'bg-red-100 text-red-800', dot: 'bg-red-500' },
  half_day: { label: 'Half Day', cls: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  leave: { label: 'Leave', cls: 'bg-gray-200 text-gray-700', dot: 'bg-gray-500' },
}

export default function StatusBadge({ status, label }) {
  const cfg = STATUS_MAP[status] || { label: status || '—', cls: 'bg-gray-100 text-gray-700', dot: 'bg-gray-400' }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {label || cfg.label}
    </span>
  )
}
