'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

type Role = 'manager' | 'serveur' | 'cuisine'

const managerNav = [
  {
    href: '/manager',
    label: 'Plan de salle',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
      </svg>
    ),
  },
  {
    href: '/manager/commandes',
    label: 'Commandes',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  {
    href: '/manager/menu',
    label: 'Menu',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    href: '/manager/tables',
    label: 'Tables & QR',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
      </svg>
    ),
  },
  {
    href: '/manager/analytics',
    label: 'Analytics',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
]

const roles: { id: Role; label: string; emoji: string }[] = [
  { id: 'manager', label: 'Manager', emoji: '👔' },
  { id: 'serveur', label: 'Serveur', emoji: '🛎️' },
  { id: 'cuisine', label: 'Cuisine', emoji: '👨‍🍳' },
]

export default function Sidebar({ activeRole, onRoleChange }: { activeRole: Role; onRoleChange: (r: Role) => void }) {
  const pathname = usePathname()

  return (
    <aside className="w-60 flex-shrink-0 bg-[#111828] flex flex-col h-screen sticky top-0 overflow-hidden">

      {/* Logo */}
      <div className="px-6 py-5 border-b border-white/8">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-[#C84B31] rounded-lg flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
          </div>
          <span className="text-white font-bold text-base tracking-tight">Tableat</span>
        </div>
      </div>

      {/* Role switcher */}
      <div className="px-4 py-4 border-b border-white/8">
        <p className="text-[#99A1AF] text-[10px] font-semibold uppercase tracking-widest mb-2.5 px-1">Vue active</p>
        <div className="flex flex-col gap-1">
          {roles.map((r) => (
            <button
              key={r.id}
              onClick={() => onRoleChange(r.id)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer w-full text-left',
                activeRole === r.id
                  ? 'bg-[#C84B31] text-white shadow-lg shadow-[#C84B31]/20'
                  : 'text-[#99A1AF] hover:bg-white/5 hover:text-white'
              )}
            >
              <span className="text-base">{r.emoji}</span>
              {r.label}
              {activeRole === r.id && (
                <span className="ml-auto w-1.5 h-1.5 bg-white rounded-full" />
              )}
            </button>
          ))}
        </div>

        {/* Vue client — raccourci */}
        <div className="mt-3 pt-3 border-t border-white/8">
          <a
            href="/menu/table-1"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#C84B31] bg-[#C84B31]/10 hover:bg-[#C84B31]/20 transition-all duration-150 w-full border border-[#C84B31]/20"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <span className="flex-1">Vue client</span>
            <svg className="w-3 h-3 opacity-60 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>

      {/* Navigation — Manager uniquement */}
      {activeRole === 'manager' && (
        <nav className="flex-1 px-4 py-4 flex flex-col gap-0.5">
          {managerNav.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-[#99A1AF] hover:bg-white/5 hover:text-white'
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            )
          })}
        </nav>
      )}

      {/* Accès rapide Serveur / Cuisine */}
      {activeRole !== 'manager' && (
        <div className="flex-1 px-4 py-4">
          <p className="text-[#99A1AF] text-xs px-3">
            {activeRole === 'serveur'
              ? 'Vue optimisée mobile — alerte et confirmations cash'
              : 'Tickets de commande en temps réel'}
          </p>
        </div>
      )}

      {/* Restaurant info */}
      <div className="px-4 py-4 border-t border-white/8">
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 bg-[#C84B31]/20 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-[#C84B31] text-xs font-bold">R</span>
          </div>
          <div className="min-w-0">
            <p className="text-white text-xs font-semibold truncate">Mon Restaurant</p>
            <p className="text-[#99A1AF] text-[10px]">app.tableat.ma</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
