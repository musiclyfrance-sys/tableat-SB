'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Header({ title, subtitle, pendingAlerts = 0 }: {
  title: string
  subtitle?: string
  pendingAlerts?: number
}) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long' })
  const router = useRouter()
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifsOpen, setNotifsOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)
  const notifsRef = useRef<HTMLDivElement>(null)

  // Ferme les dropdowns en cliquant ailleurs
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
      if (notifsRef.current && !notifsRef.current.contains(e.target as Node)) setNotifsOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-4 md:py-5 border-b border-[#F7F8FA] bg-white sticky top-0 z-10 gap-4">
      <div className="min-w-0">
        <h1 className="text-base md:text-lg font-bold text-[#111828] truncate">{title}</h1>
        {subtitle && <p className="text-xs md:text-sm text-[#99A1AF] mt-0.5 truncate hidden sm:block">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
        {/* Date — desktop only */}
        <span className="text-sm text-[#99A1AF] capitalize hidden lg:block">{dateStr}</span>

        {/* Facturation / CMI */}
        <button
          onClick={() => router.push('/manager/settings?tab=billing')}
          className="relative w-9 h-9 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 transition-colors"
          title="Facturation & CMI"
        >
          <svg className="w-4 h-4 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifsRef}>
          <button
            onClick={() => setNotifsOpen(!notifsOpen)}
            className="relative w-9 h-9 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 transition-colors"
          >
            <svg className="w-4 h-4 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {pendingAlerts > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C84B31] rounded-full text-[9px] text-white font-bold flex items-center justify-center animate-pulse">
                {pendingAlerts}
              </span>
            )}
          </button>

          {notifsOpen && (
            <div className="absolute right-0 top-11 w-72 bg-white rounded-2xl shadow-2xl border border-[#F0F1F3] z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#F7F8FA]">
                <p className="text-sm font-bold text-[#111828]">Notifications</p>
              </div>
              <div className="divide-y divide-[#F7F8FA]">
                {pendingAlerts > 0 ? (
                  <div className="px-4 py-3 flex items-start gap-3">
                    <span className="w-2 h-2 bg-[#C84B31] rounded-full mt-1.5 flex-shrink-0 animate-pulse" />
                    <div>
                      <p className="text-sm font-semibold text-[#111828]">Nouvelle commande</p>
                      <p className="text-xs text-[#99A1AF] mt-0.5">Table T5 — 4 plats · 210 MAD</p>
                    </div>
                  </div>
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-sm text-[#99A1AF]">Aucune notification</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profil / Avatar */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-9 h-9 rounded-xl bg-[#111828] flex items-center justify-center text-white text-sm font-bold cursor-pointer hover:bg-[#1a2436] transition-colors"
          >
            Y
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl shadow-2xl border border-[#F0F1F3] py-1.5 z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#F7F8FA] mb-1">
                <p className="text-xs font-bold text-[#111828]">Mon Restaurant</p>
                <p className="text-[10px] text-[#99A1AF]">test@test.com</p>
              </div>
              <button
                onClick={() => { setProfileOpen(false); router.push('/manager/settings') }}
                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-[#111828] hover:bg-[#F7F8FA] transition-colors"
              >
                <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Mon profil
              </button>
              <button
                onClick={() => { setProfileOpen(false); router.push('/manager/settings?tab=billing') }}
                className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-[#111828] hover:bg-[#F7F8FA] transition-colors"
              >
                <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
                Facturation & CMI
              </button>
              <div className="border-t border-[#F7F8FA] mt-1 pt-1">
                <button
                  onClick={() => { setProfileOpen(false); router.push('/login') }}
                  className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Déconnexion
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
