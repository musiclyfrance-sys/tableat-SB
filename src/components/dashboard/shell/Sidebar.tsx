'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useRestaurant } from '@/hooks/useRestaurant'

type Role = 'manager' | 'serveur' | 'cuisine'

// Items visibles pour tous les rôles manager (non gated)
const mainNav = [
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
    href: '/manager/analytics',
    label: 'Analytics',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    href: '/manager/comptabilite',
    label: 'Comptabilité',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 7h6m-6 4h6m-6 4h4m-9 4h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    ),
  },
]

const roles: { id: Role; label: string; emoji: string; href: string }[] = [
  { id: 'manager', label: 'Manager', emoji: '👔', href: '/manager' },
  { id: 'serveur', label: 'Serveur', emoji: '🛎️', href: '/serveur' },
  { id: 'cuisine', label: 'Cuisine', emoji: '👨‍🍳', href: '/cuisine' },
]

export default function Sidebar({
  activeRole,
  onRoleChange,
  onClose,
  isMobileOpen,
}: {
  activeRole: Role
  onRoleChange: (r: Role) => void
  onClose?: () => void
  isMobileOpen?: boolean
}) {
  const pathname = usePathname()
  const router   = useRouter()

  // Nom vrai depuis Supabase (priorité absolue)
  const { restaurant } = useRestaurant()

  // Logo personnalisé depuis localStorage (optionnel — défini dans Paramètres)
  const [profileLogo, setProfileLogo] = useState<string | null>(null)
  // Nom local — override immédiat après sauvegarde avant que useRestaurant() se rafraîchisse
  const [localName, setLocalName] = useState<string | null>(null)

  useEffect(() => {
    const load = () => {
      setProfileLogo(localStorage.getItem('tableat_restaurant_logo') || null)
      const savedName = localStorage.getItem('tableat_restaurant_name')
      if (savedName) setLocalName(savedName)
    }
    load()
    window.addEventListener('tableat:profile-update', load)
    return () => window.removeEventListener('tableat:profile-update', load)
  }, [])

  // Nom affiché = override local (après sauvegarde immédiate) OU nom DB
  const profileName = localName || restaurant?.name || 'Mon Restaurant'

  const initials = profileName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

  const handleLogout = () => {
    // Nettoie le cache local pour ne pas afficher les données d'un autre compte
    localStorage.removeItem('tableat_restaurant_name')
    localStorage.removeItem('tableat_restaurant_logo')
    router.push('/login')
  }

  return (
    <aside className="w-60 flex-shrink-0 bg-[#111828] flex flex-col h-[100dvh] overflow-hidden">

      {/* Logo + Bouton fermer (mobile) */}
      <div className="px-5 py-4 border-b border-white/8 flex items-center justify-between">
        {/* Vrai logo SVG blanc */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-white.svg" alt="Tableat" className="h-6 w-auto" />

        {/* X visible seulement quand sidebar ouverte sur mobile */}
        {isMobileOpen && (
          <button
            onClick={onClose}
            className="lg:hidden w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Vue active — Manager / Serveur / Cuisine */}
      <div className="px-4 py-4 border-b border-white/8">
        <p className="text-[#99A1AF] text-[10px] font-semibold uppercase tracking-widest mb-2.5 px-1">Vue active</p>
        <div className="flex flex-col gap-1">
          {roles.map((r) => {
            // Highlight uniquement si on est exactement sur la page du rôle (pas sur settings/menu/etc.)
            const isRoleActive = activeRole === r.id && !pathname.startsWith('/manager/settings') && !pathname.startsWith('/manager/tables')
            return (
              <button
                key={r.id}
                onClick={() => {
                  onRoleChange(r.id)
                  router.push(r.href)
                  onClose?.()
                }}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer w-full text-left',
                  isRoleActive
                    ? 'bg-[#C84B31] text-white shadow-lg shadow-[#C84B31]/20'
                    : 'text-[#99A1AF] hover:bg-white/5 hover:text-white'
                )}
              >
                <span className="text-base">{r.emoji}</span>
                {r.label}
                {isRoleActive && (
                  <span className="ml-auto w-1.5 h-1.5 bg-white rounded-full" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Navigation — Commandes, Menu, Analytics (toujours visibles) */}
      <nav className="flex-1 px-4 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {mainNav.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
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

      {/* Vue client + Mon Restaurant + Déconnexion */}
      <div className="px-4 py-4 border-t border-white/8 flex flex-col gap-1">

        {/* Vue client */}
        <a
          href={restaurant ? `https://${restaurant.slug}.tableat.ma` : '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onClose}
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#C84B31] bg-[#C84B31]/10 hover:bg-[#C84B31]/20 transition-all duration-150 w-full border border-[#C84B31]/20 mb-2"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          <span className="flex-1">Vue client</span>
          <svg className="w-3 h-3 opacity-60 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>

        {/* Mon Restaurant → Paramètres */}
        <Link
          href="/manager/settings"
          onClick={onClose}
          className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group w-full"
        >
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden bg-[#C84B31]">
            {profileLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profileLogo} alt={profileName} className="w-full h-full object-cover" />
            ) : (
              <span className="text-white text-xs font-bold">{initials || 'MR'}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-xs font-semibold truncate">{profileName}</p>
            <p className="text-[#99A1AF] text-[10px]">Paramètres du compte</p>
          </div>
          <svg className="w-3.5 h-3.5 text-[#99A1AF] group-hover:text-white transition-colors flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </Link>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[#99A1AF] hover:text-red-400 hover:bg-red-500/8 transition-all w-full text-left text-xs font-medium"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Déconnexion
        </button>
      </div>
    </aside>
  )
}
