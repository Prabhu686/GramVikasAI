import { useMemo } from 'react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { TrendingUp, PieChart as PieIcon, BarChart3, Award } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../context/AuthContext'

const PRIMARY = '#2d6a4f'
const GOLD = '#d4a843'

const STATUS_COLORS = {
  pending: '#f59e0b', approved: '#3b82f6', production: '#6366f1',
  quality_check: '#a855f7', ready: '#14b8a6', dispatched: '#06b6d4',
  delivered: '#22c55e', cancelled: '#ef4444',
  // production plan statuses
  in_progress: '#f59e0b', completed: '#22c55e', on_hold: '#9ca3af', rejected: '#ef4444',
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`

function ChartCard({ title, icon: Icon, children, sub }) {
  return (
    <div className="card">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            {Icon && <Icon size={15} className="text-primary-700" />} {title}
          </h3>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
      </div>
      {children}
    </div>
  )
}

export default function Analytics() {
  const { user } = useAuth()
  const scope = user?.role === 'super_admin' ? 'All clusters' : 'My cluster'
  const { data: ordersData, loading: loadingOrders, lastUpdated } = useApi('/analytics/orders', { pollInterval: 60000 })
  const { data: prodData, loading: loadingProd } = useApi('/analytics/production', { pollInterval: 60000 })

  const orders = ordersData || {}
  const prod = prodData || {}

  const revenueData = useMemo(
    () =>
      (orders.monthlyRevenue || []).map((r) => ({
        month: `${MONTHS[(r._id?.month || 1) - 1]} ${String(r._id?.year || '').slice(2)}`,
        revenue: r.revenue || 0,
        count: r.count || 0,
      })),
    [ordersData]
  )

  const statusData = useMemo(
    () =>
      (orders.statusBreakdown || []).map((s) => ({
        name: (s._id || 'unknown').replace(/_/g, ' '),
        key: s._id || 'unknown',
        value: s.count || 0,
      })),
    [ordersData]
  )

  const totalOrders = statusData.reduce((a, s) => a + s.value, 0)
  const totalRevenue = revenueData.reduce((a, m) => a + m.revenue, 0)

  const planData = useMemo(
    () =>
      (prod.planStatus || []).map((p) => ({
        status: (p._id || 'unknown').replace(/_/g, ' '),
        count: p.count || 0,
      })),
    [prodData]
  )

  const artisanData = useMemo(
    () =>
      (prod.artisanPerformance || []).map((a) => ({
        name: a.name || 'Unknown',
        completed: a.completed || 0,
      })),
    [prodData]
  )

  const loading = (loadingOrders || loadingProd) && !ordersData && !prodData

  return (
    <div className="page-enter">
      <PageHeader
        title="Analytics"
        subtitle={`Order and production insights — ${scope}`}
        action={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-gray-400">
                Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-primary-700">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 live-dot"></span>Live
            </span>
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-5"><div className="h-56 skeleton rounded" /></div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-gray-400">Period: last 12 months of orders · all production plans</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="Revenue Trend" icon={TrendingUp} sub={`Total: ${money(totalRevenue)} (${totalOrders} orders)`}>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={PRIMARY} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={PRIMARY} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={(v) => v >= 100000 ? `${(v / 100000).toFixed(0)}L` : v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
                  <Tooltip formatter={(v) => [money(v), 'Revenue']} labelStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="revenue" stroke={PRIMARY} strokeWidth={2} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Order Status Breakdown" icon={PieIcon} sub={`${totalOrders} orders total`}>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={85}
                    paddingAngle={2}
                  >
                    {statusData.map((s) => (
                      <Cell key={s.key} fill={STATUS_COLORS[s.key] || '#9ca3af'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [`${v} orders`, n]} />
                  <Legend
                    formatter={(value, entry) => (
                      <span style={{ color: entry.color, fontSize: 12, textTransform: 'capitalize' }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Production Plans by Status" icon={BarChart3} sub={`${planData.reduce((a, p) => a + p.count, 0)} plans total`}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={planData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Plans" radius={[6, 6, 0, 0]}>
                    {planData.map((p) => (
                      <Cell key={p.status} fill={STATUS_COLORS[p.status.replace(/ /g, '_')] || PRIMARY} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Top Artisan Performance" icon={Award} sub="Completed units (completed + approved tasks)">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={artisanData} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                  <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#6b7280' }} />
                  <Tooltip formatter={(v) => [v, 'Units completed']} />
                  <Bar dataKey="completed" name="Completed Units" radius={[0, 6, 6, 0]}>
                    {artisanData.map((a, i) => (
                      <Cell key={a.name} fill={i === 0 ? GOLD : PRIMARY} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      )}
    </div>
  )
}
