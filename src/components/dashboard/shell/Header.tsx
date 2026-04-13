'use client'

export default function Header({ title, subtitle, pendingAlerts = 0 }: {
  title: string
  subtitle?: string
  pendingAlerts?: number
}) {
  const now = new Date()
  const dateStr = now.toLocaleDateString('fr-MA', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <header className="flex items-center justify-between px-8 py-5 border-b border-[#F7F8FA] bg-white sticky top-0 z-10">
      <div>
        <h1 className="text-lg font-bold text-[#111828]">{title}</h1>
        {subtitle && <p className="text-sm text-[#99A1AF] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Date */}
        <span className="text-sm text-[#99A1AF] capitalize hidden md:block">{dateStr}</span>

        {/* Notifications */}
        <button className="relative w-9 h-9 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 transition-colors">
          <svg className="w-4.5 h-4.5 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {pendingAlerts > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C84B31] rounded-full text-[9px] text-white font-bold flex items-center justify-center animate-pulse">
              {pendingAlerts}
            </span>
          )}
        </button>

        {/* Avatar */}
        <div className="w-9 h-9 rounded-xl bg-[#111828] flex items-center justify-center text-white text-sm font-bold cursor-pointer">
          Y
        </div>
      </div>
    </header>
  )
}
