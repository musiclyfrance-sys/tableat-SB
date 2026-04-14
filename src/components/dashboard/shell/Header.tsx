'use client'
import { useState, useRef, useEffect } from 'react'

export type NotifItem = {
  id:       string
  emoji:    string
  title:    string
  subtitle: string
}

export default function Header({
  title,
  subtitle,
  pendingAlerts = 0,
  notifications = [],
}: {
  title:          string
  subtitle?:      string
  pendingAlerts?: number
  notifications?: NotifItem[]
}) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('fr-MA', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  })
  const [notifsOpen, setNotifsOpen] = useState(false)
  const notifsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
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

        {/* Notifications */}
        <div className="relative hidden lg:block" ref={notifsRef}>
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
            <div className="absolute right-0 top-11 w-80 bg-white rounded-2xl shadow-2xl border border-[#F0F1F3] z-50 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#F7F8FA]">
                <p className="text-sm font-bold text-[#111828]">Notifications</p>
              </div>
              <div className="divide-y divide-[#F7F8FA] max-h-72 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div key={n.id} className="px-4 py-3 flex items-start gap-3">
                      <span className="text-base flex-shrink-0 mt-0.5">{n.emoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111828] truncate">{n.title}</p>
                        <p className="text-xs text-[#99A1AF] mt-0.5 truncate">{n.subtitle}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-sm text-[#99A1AF]">Aucune notification</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
