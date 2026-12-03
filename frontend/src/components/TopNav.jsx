import { Menu, Bell, Search, CheckCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useState, useEffect, useRef } from 'react'
import api from '../services/api'

function NotificationDropdown({ onClose }) {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const ref = useRef()

  useEffect(() => {
    api.get('/notifications').then(r => { setNotes(r.data?.data || []); setLoading(false) }).catch(() => setLoading(false))
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) onClose() }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  const markAll = async () => {
    await api.patch('/notifications/read-all')
    setNotes(notes.map(n => ({ ...n, isRead: true })))
  }

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 animate-scale-in origin-top-right">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
        <button onClick={markAll} className="text-xs text-primary-600 hover:underline flex items-center gap-1">
          <CheckCheck size={13} /> Mark all read
        </button>
      </div>
      <div className="max-h-72 overflow-y-auto">
        {loading && <p className="p-4 text-sm text-gray-400 text-center">Loading...</p>}
        {!loading && notes.length === 0 && <p className="p-4 text-sm text-gray-400 text-center">No notifications</p>}
        {notes.map(n => (
          <div key={n._id} className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.isRead ? 'bg-primary-50/40' : ''}`}>
            <div className="flex items-start gap-2">
              {!n.isRead && <span className="w-1.5 h-1.5 mt-1.5 rounded-full bg-primary-600 flex-shrink-0" />}
              <div>
                <p className="text-sm font-medium text-gray-900">{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function TopNav({ onToggleSidebar }) {
  const { user } = useAuth()
  const [showNotes, setShowNotes] = useState(false)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    const load = () => api.get('/notifications').then(r => setUnread(r.data?.unread || 0)).catch(() => {})
    load()
    const id = setInterval(load, 30000)
    return () => clearInterval(id)
  }, [])

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-4 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
          <Menu size={20} className="text-gray-600" />
        </button>
        <div className="hidden sm:flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 w-64">
          <Search size={15} className="text-gray-400" />
          <input type="text" placeholder="Search..." className="bg-transparent text-sm outline-none text-gray-600 placeholder-gray-400 w-full" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative">
          <button onClick={() => setShowNotes(v => !v)} className="relative p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <Bell size={20} className="text-gray-600" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          {showNotes && <NotificationDropdown onClose={() => setShowNotes(false)} />}
        </div>
        <div className="flex items-center gap-2 pl-2 border-l border-gray-200">
          <div className="w-8 h-8 bg-primary-700 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-semibold">{user?.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-gray-700 leading-tight">{user?.name}</p>
          </div>
        </div>
      </div>
    </header>
  )
}
