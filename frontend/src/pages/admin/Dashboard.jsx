import { useAuth } from '../../context/AuthContext'
import { useApi, fmtMoney } from '../../hooks/useApi'
import { ROLE_LABELS } from '../../utils/roles'
import {
  Users, Building2, ShoppingCart, Package, Factory,
  TrendingUp, AlertTriangle, CheckCircle, Clock, CreditCard, Bell,
} from 'lucide-react'
import AnimatedNumber from '../../components/AnimatedNumber'
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from 'recharts'

function StatCard({ icon: Icon, label, value, sub, color = 'primary', money, suffix }) {
  const colors = {
    primary: 'bg-primary-100 text-primary-700',
    blue: 'bg-blue-50 text-blue-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    green: 'bg-green-50 text-green-700',
    gold: 'bg-gold-400/20 text-gold-500',
  }
  return (
    <div className="card card-hover stat-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">
            <AnimatedNumber
              value={value}
              prefix={money ? '₹' : ''}
              suffix={suffix || ''}
              format={money ? (v) => v.toLocaleString('en-IN') : undefined}
            />
          </p>
          {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colors[color]}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const role = user?.role

  const { data: stats, loading, lastUpdated } = useApi('/analytics/dashboard', { pollInterval: 20000 })
  const { data: myOrderList } = useApi('/orders', { pollInterval: 30000, skip: role !== 'customer' })

  const customerOrders = role === 'customer' ? (myOrderList || []) : []
  const totalSpend = customerOrders.reduce((s, o) => s + (o.status !== 'cancelled' ? o.totalAmount || 0 : 0), 0)
  const recentOrders = [...customerOrders]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5)

  const cards = {
    super_admin: [
      { icon: Building2, label: 'Total Clusters', value: stats?.clusters, color: 'primary' },
      { icon: Users, label: 'Total Artisans', value: stats?.artisans, color: 'blue' },
      { icon: ShoppingCart, label: 'Total Orders', value: stats?.orders, color: 'amber' },
      { icon: TrendingUp, label: 'Revenue', value: stats?.revenue, color: 'green', money: true },
    ],
    cluster_manager: [
      { icon: Users, label: 'Artisans', value: stats?.artisans, color: 'primary' },
      { icon: ShoppingCart, label: 'Active Orders', value: stats?.activeOrders, color: 'amber' },
      { icon: Factory, label: 'In Production', value: stats?.inProduction, color: 'blue' },
      { icon: CreditCard, label: 'Pending Payments', value: stats?.pendingPayments, color: 'red', money: true },
    ],
    supervisor: [
      { icon: Factory, label: 'Assigned Tasks', value: stats?.assignedTasks, color: 'primary' },
      { icon: CheckCircle, label: 'Completed Today', value: stats?.completedToday, color: 'green' },
      { icon: Clock, label: 'Delayed Tasks', value: stats?.delayedTasks, color: 'red' },
      { icon: AlertTriangle, label: 'Pending QC', value: stats?.pendingQC, color: 'amber' },
    ],
    artisan: [
      { icon: Factory, label: 'My Tasks', value: stats?.myTasks, color: 'primary' },
      { icon: CheckCircle, label: 'Completed', value: stats?.completed, color: 'green' },
      { icon: CreditCard, label: 'This Month', value: stats?.monthEarnings, color: 'gold', money: true },
      { icon: Users, label: 'Attendance %', value: stats?.attendancePct, color: 'blue', suffix: '%' },
    ],
    customer: [
      { icon: ShoppingCart, label: 'My Orders', value: stats?.myOrders, color: 'primary' },
      { icon: Clock, label: 'In Progress', value: stats?.inProgress, color: 'amber' },
      { icon: CheckCircle, label: 'Delivered', value: stats?.delivered, color: 'green' },
      { icon: TrendingUp, label: 'Total Spend', value: totalSpend, color: 'gold', money: true },
    ],
  }

  if (loading && !stats) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-primary-700 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  const myCards = cards[role] || []

  return (
    <div className="page-enter space-y-6">
      {/* Hero banner */}
      <div className="relative rounded-2xl overflow-hidden bg-primary-900 h-32 flex items-end px-8 pb-6">
        <div className="absolute inset-0 opacity-40 bamboo-weave" />
        <div className="relative z-10">
          <h1 className="text-xl font-bold text-white leading-tight">
            Welcome back, {user?.name}
          </h1>
          <p className="text-primary-300 text-sm mt-0.5">
            {ROLE_LABELS[role]}
          </p>
        </div>
        {lastUpdated && (
          <span className="relative z-10 ml-auto inline-flex items-center gap-1.5 text-xs text-primary-200">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 live-dot" />
            Live · {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {myCards.map((c) => (
          <StatCard key={c.label} {...c} />
        ))}
      </div>

      {/* Charts */}
      {stats?.orderTrend?.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card animate-fade-in" style={{ animationDelay: '150ms' }}>
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Order Trend (Last 6 Months)</h3>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={stats.orderTrend}>
                <defs>
                  <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2d6a4f" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#2d6a4f" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v, k) => [k === 'revenue' ? fmtMoney(v) : v, k === 'revenue' ? 'Revenue' : 'Orders']}
                />
                <Area type="monotone" dataKey="orders" stroke="#2d6a4f" fill="url(#colorOrders)" strokeWidth={2} animationDuration={900} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {stats?.productionData?.length > 0 && (
            <div className="card animate-fade-in" style={{ animationDelay: '250ms' }}>
              <h3 className="text-sm font-semibold text-gray-700 mb-4">Production by Product</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stats.productionData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="product" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="quantity" radius={[4, 4, 0, 0]} animationDuration={900}>
                    {stats.productionData.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? '#2d6a4f' : '#d4a843'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Customer-specific: recent orders + delivery status */}
      {role === 'customer' && recentOrders.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card animate-fade-in">
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <ShoppingCart size={15} className="text-primary-700" /> Recent Orders
            </h3>
            <div className="space-y-3">
              {recentOrders.map((o) => {
                const statusColors = {
                  pending:'bg-amber-100 text-amber-700', approved:'bg-blue-100 text-blue-700',
                  production:'bg-indigo-100 text-indigo-700', quality_check:'bg-purple-100 text-purple-700',
                  ready:'bg-teal-100 text-teal-700', dispatched:'bg-cyan-100 text-cyan-700',
                  delivered:'bg-green-100 text-green-700', cancelled:'bg-red-100 text-red-700',
                }
                const badge = statusColors[o.status] || 'bg-gray-100 text-gray-600'
                const items = (o.items||[]).map(i => i.productName||'Product').join(', ')
                const dl = o.deadline ? new Date(o.deadline) : null
                const days = dl ? Math.ceil((dl - new Date()) / 86400000) : null
                return (
                  <div key={o._id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 hover:bg-primary-50/40 transition-colors">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{items}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {o.orderNumber}
                        {days !== null && <span className={`ml-2 ${days < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                          · {days >= 0 ? `${days}d left` : `${Math.abs(days)}d overdue`}
                        </span>}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-gray-800">₹{(o.totalAmount||0).toLocaleString('en-IN')}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${badge}`}>
                        {o.status.replace(/_/g,' ')}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card animate-fade-in" style={{ animationDelay:'100ms' }}>
            <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Package size={15} className="text-primary-700" /> Order Status Overview
            </h3>
            {(() => {
              const pipeline = [
                {key:'pending',label:'Pending'},{key:'approved',label:'Approved'},
                {key:'production',label:'Production'},{key:'quality_check',label:'QC'},
                {key:'ready',label:'Ready'},{key:'dispatched',label:'Dispatched'},
                {key:'delivered',label:'Delivered'},
              ]
              const counts = customerOrders.reduce((m,o) => { m[o.status]=(m[o.status]||0)+1; return m }, {})
              const total = customerOrders.length || 1
              return (
                <div className="space-y-3">
                  {pipeline.map(({key,label}) => {
                    const n = counts[key]||0
                    const pct = Math.round((n/total)*100)
                    return (
                      <div key={key} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-20 shrink-0">{label}</span>
                        <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-2 rounded-full bg-primary-600 transition-all duration-700" style={{width:`${pct}%`}} />
                        </div>
                        <span className="text-xs font-medium text-gray-700 w-6 text-right">{n}</span>
                      </div>
                    )
                  })}
                  <div className="mt-4 pt-3 border-t border-gray-100 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Total orders</span>
                      <span className="text-sm font-bold text-primary-700">{customerOrders.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-gray-500">Total value</span>
                      <span className="text-sm font-bold text-gray-900">₹{totalSpend.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
