import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import TopNav from '../components/TopNav'
import AssistantWidget from '../components/AssistantWidget'

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-cream">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className={`transition-all duration-200 ${collapsed ? 'ml-16' : 'ml-60'}`}>
        <TopNav onToggleSidebar={() => setCollapsed(!collapsed)} sidebarCollapsed={collapsed} />
        <main className="p-6">
          <Outlet />
        </main>
        <AssistantWidget />
      </div>
    </div>
  )
}
