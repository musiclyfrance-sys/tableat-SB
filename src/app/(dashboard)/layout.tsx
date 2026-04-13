'use client'
import { useState, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Toaster } from 'sonner'
import { cn } from '@/lib/utils'
import Sidebar from '@/components/dashboard/shell/Sidebar'

type Role = 'manager' | 'serveur' | 'cuisine'

function getInitialRole(pathname: string): Role {
  if (pathname.startsWith('/cuisine')) return 'cuisine'
  if (pathname.startsWith('/serveur')) return 'serveur'
  return 'manager'
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [activeRole, setActiveRole] = useState<Role>(getInitialRole(pathname))
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Ferme le sidebar sur changement de route
  useEffect(() => { setSidebarOpen(false) }, [pathname])

  function handleRoleChange(role: Role) {
    setActiveRole(role)
    router.push(`/${role}`)
  }

  return (
    <div className="flex h-[100dvh] bg-[#F7F8FA] overflow-hidden">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: '#111828', color: 'white', border: '1px solid rgba(255,255,255,0.1)' },
        }}
      />

      {/* Backdrop mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — fixe en mobile, statique en desktop */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-50 lg:relative lg:z-auto lg:flex-shrink-0 transition-transform duration-300 ease-in-out',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        <Sidebar
          activeRole={activeRole}
          onRoleChange={handleRoleChange}
          onClose={() => setSidebarOpen(false)}
          isMobileOpen={sidebarOpen}
        />
      </div>

      {/* Top bar mobile uniquement */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 h-14 bg-[#111828] flex items-center justify-between px-4 shadow-lg flex-shrink-0">
        {/* Burger */}
        <button
          onClick={() => setSidebarOpen(true)}
          className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/10 rounded-lg transition-colors active:scale-90"
          aria-label="Menu"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Logo centré */}
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-[#C84B31] rounded-md flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" className="w-3.5 h-3.5 text-white" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <span className="text-white font-bold text-sm">Tableat</span>
        </div>

        {/* Notifications */}
        <button className="w-9 h-9 flex items-center justify-center text-white hover:bg-white/10 rounded-lg transition-colors relative">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#C84B31] rounded-full animate-pulse" />
        </button>
      </div>

      {/* Contenu principal */}
      <main className="flex-1 overflow-y-auto pt-14 lg:pt-0 min-w-0">
        {children}
      </main>
    </div>
  )
}
