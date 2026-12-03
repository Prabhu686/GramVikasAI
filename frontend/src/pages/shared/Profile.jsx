import { useEffect, useState } from 'react'
import { User as UserIcon, Mail, Phone, Globe, Lock, Save, MapPin, ShieldCheck } from 'lucide-react'
import { useApi, useMutation, fmtDate } from '../../hooks/useApi'
import PageHeader from '../../components/PageHeader'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-hot-toast'

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  cluster_manager: 'Cluster Manager',
  supervisor: 'Supervisor',
  artisan: 'Artisan',
  customer: 'Customer',
}

export default function Profile() {
  const { user, updateUser } = useAuth()
  const { data: me, loading, refresh } = useApi('/auth/me', {})
  const { mutate: saveProfile, loading: savingProfile } = useMutation('put')
  const { mutate: savePassword, loading: savingPassword } = useMutation('put')

  const [profile, setProfile] = useState({ name: '', phone: '', language: 'en' })
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' })

  const profileUser = me || user || {}
  const clusterName = profileUser.clusterId?.name
  const clusterId = profileUser.clusterId?._id || profileUser.clusterId

  useEffect(() => {
    if (me) setProfile({ name: me.name || '', phone: me.phone || '', language: me.language || 'en' })
  }, [me])

  async function submitProfile(e) {
    e.preventDefault()
    const res = await saveProfile('/auth/profile', {
      name: profile.name,
      phone: profile.phone,
      language: profile.language,
    })
    if (res.success) {
      toast.success('Profile updated')
      updateUser(res.data?.data || { name: profile.name, phone: profile.phone, language: profile.language })
      refresh(true)
    } else toast.error(res.message)
  }

  async function submitPassword(e) {
    e.preventDefault()
    if (pwd.newPassword !== pwd.confirm) return toast.error('New passwords do not match')
    if (pwd.newPassword.length < 6) return toast.error('New password must be at least 6 characters')
    const res = await savePassword('/auth/change-password', {
      currentPassword: pwd.currentPassword,
      newPassword: pwd.newPassword,
    })
    if (res.success) {
      toast.success('Password updated')
      setPwd({ currentPassword: '', newPassword: '', confirm: '' })
    } else toast.error(res.message)
  }

  const initial = (profileUser.name || '?').charAt(0).toUpperCase()

  return (
    <div className="page-enter">
      <PageHeader title="Profile" subtitle="Manage your account details and password" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info card */}
        <div className="card p-6 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-primary-600 text-white text-3xl font-bold flex items-center justify-center">
            {initial}
          </div>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">{profileUser.name || '—'}</h2>
          <p className="text-sm text-gray-500">{profileUser.email}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
            <ShieldCheck size={13} /> {ROLE_LABELS[profileUser.role] || profileUser.role}
          </span>
          <div className="mt-6 w-full space-y-3 text-sm text-left">
            <div className="flex items-center gap-3 text-gray-600">
              <Mail size={15} className="text-gray-400" />
              <span className="truncate">{profileUser.email || '—'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Phone size={15} className="text-gray-400" />
              <span>{profileUser.phone || '—'}</span>
            </div>
            <div className="flex items-center gap-3 text-gray-600">
              <Globe size={15} className="text-gray-400" />
              <span>{profileUser.language === 'ta' ? 'Tamil' : 'English'}</span>
            </div>
            {clusterName || clusterId ? (
              <div className="flex items-center gap-3 text-gray-600">
                <MapPin size={15} className="text-gray-400" />
                <span>{clusterName || `Cluster ${String(clusterId).slice(-6)}`}</span>
              </div>
            ) : null}
            <div className="flex items-center gap-3 text-gray-500 text-xs">
              <UserIcon size={15} className="text-gray-400" />
              <span>Member since {fmtDate(profileUser.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Profile form */}
          <form onSubmit={submitProfile} className="card p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Personal Information</h3>
            {loading && !me ? (
              <div className="space-y-3">
                <div className="h-10 skeleton rounded-lg" />
                <div className="h-10 skeleton rounded-lg" />
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Phone</label>
                    <input
                      value={profile.phone}
                      onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                      className="input"
                      placeholder="10-digit mobile number"
                    />
                  </div>
                  <div>
                    <label className="label">Preferred Language</label>
                    <select
                      value={profile.language}
                      onChange={(e) => setProfile((p) => ({ ...p, language: e.target.value }))}
                      className="input"
                    >
                      <option value="en">English</option>
                      <option value="ta">Tamil</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={savingProfile} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
                    <Save size={15} /> {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}
          </form>

          {/* Password form */}
          <form onSubmit={submitPassword} className="card p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Change Password</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Current Password</label>
                <input
                  type="password"
                  value={pwd.currentPassword}
                  onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))}
                  className="input"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">New Password</label>
                  <input
                    type="password"
                    value={pwd.newPassword}
                    onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))}
                    className="input"
                    minLength={6}
                    required
                  />
                </div>
                <div>
                  <label className="label">Confirm New Password</label>
                  <input
                    type="password"
                    value={pwd.confirm}
                    onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
                    className="input"
                    minLength={6}
                    required
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-400 inline-flex items-center gap-1.5">
                  <Lock size={13} /> Use at least 6 characters
                </p>
                <button type="submit" disabled={savingPassword} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
                  <Lock size={15} /> {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
