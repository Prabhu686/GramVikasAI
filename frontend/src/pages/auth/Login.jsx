import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Leaf, Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { roleHome } from '../../utils/roles'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.name}!`)
      navigate(roleHome(user.role), { replace: true })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const demoCredentials = [
    { role: 'Super Admin', email: 'admin@gramvikas.ai', password: 'Admin@123' },
    { role: 'Manager - Bamboo', email: 'manager@gramvikas.ai', password: 'Manager@123' },
    { role: 'Manager - Handloom', email: 'manager2@gramvikas.ai', password: 'Manager@123' },
    { role: 'Manager - Pottery', email: 'manager3@gramvikas.ai', password: 'Manager@123' },
    { role: 'Supervisor', email: 'supervisor@gramvikas.ai', password: 'Super@123' },
    { role: 'Artisan', email: 'artisan@gramvikas.ai', password: 'Artisan@123' },
    { role: 'Customer', email: 'customer@gramvikas.ai', password: 'Customer@123' },
  ]

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary-900 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-40 bamboo-weave" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-gold-400 rounded-xl flex items-center justify-center">
            <Leaf size={20} className="text-primary-900" />
          </div>
          <div>
            <p className="text-white font-bold text-lg">GramVikas AI</p>
            <p className="text-primary-300 text-xs">Rural Manufacturing ERP</p>
          </div>
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white leading-tight mb-4">
            Empowering Rural<br />Artisan Communities
          </h1>
          <p className="text-primary-300 text-base leading-relaxed">
            AI-powered platform connecting artisan clusters, streamlining production,
            and bringing rural craftsmanship to global markets.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            {[
              { label: 'Artisan Clusters', value: '3+' },
              { label: 'Active Artisans', value: '20+' },
              { label: 'Products', value: '10+' },
              { label: 'Orders Managed', value: '15+' },
            ].map(({ label, value }) => (
              <div key={label} className="bg-primary-800/80 backdrop-blur-sm rounded-xl p-4">
                <p className="text-2xl font-bold text-gold-400">{value}</p>
                <p className="text-primary-300 text-sm">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-primary-400 text-xs">ISAI Innovex 2026 · CS-05 · Kottravai</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center">
              <Leaf size={16} className="text-white" />
            </div>
            <p className="font-bold text-primary-900">GramVikas AI</p>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-1">Sign in</h2>
          <p className="text-gray-500 text-sm mb-8">Enter your credentials to access the platform</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-4">
            New customer?{' '}
            <Link to="/register" className="text-primary-700 font-medium hover:underline">
              Create account
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-8 p-4 bg-earth-100 rounded-xl border border-earth-200">
            <p className="text-xs font-semibold text-gray-600 mb-3">Login Accounts</p>
            <div className="space-y-1.5">
              {demoCredentials.map(({ role, email, password }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setForm({ email, password })}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-earth-200 transition-colors"
                >
                  <span className="text-xs font-medium text-primary-700">{role}</span>
                  <span className="text-xs text-gray-500 ml-2">{email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
