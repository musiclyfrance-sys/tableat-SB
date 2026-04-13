'use client'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'

const LANGUAGES: { id: Lang; label: string; native: string; flag: string }[] = [
  { id: 'fr', label: 'Français', native: 'Français', flag: '🇫🇷' },
  { id: 'ar', label: 'Arabic', native: 'العربية', flag: '🇲🇦' },
  { id: 'en', label: 'English', native: 'English', flag: '🇬🇧' },
]

export default function LanguagePicker({
  restaurantName,
  restaurantLogo,
  onSelect,
}: {
  restaurantName: string
  restaurantLogo?: string | null
  onSelect: (lang: Lang) => void
}) {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#111828]">
      {/* Top decoration */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8">
        {/* Logo / Restaurant */}
        <div className="mb-12 text-center">
          <div className="w-20 h-20 bg-[#C84B31] rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-[#C84B31]/30 overflow-hidden">
            {restaurantLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={restaurantLogo} alt={restaurantName} className="w-full h-full object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/logo-white.svg" alt="Tableat" className="h-8 w-auto" />
            )}
          </div>
          <h1 className="text-white text-2xl font-bold">{restaurantName}</h1>
          <p className="text-[#99A1AF] text-sm mt-1">Bienvenue · مرحباً · Welcome</p>
        </div>

        {/* Language buttons */}
        <div className="w-full flex flex-col gap-3">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.id}
              onClick={() => onSelect(lang.id)}
              className={cn(
                'w-full flex items-center gap-4 px-6 py-5 rounded-2xl',
                'bg-white/8 border border-white/10 hover:bg-white/15 hover:border-white/20',
                'transition-all duration-150 active:scale-[0.98] cursor-pointer text-left',
                lang.id === 'ar' && 'flex-row-reverse'
              )}
            >
              <span className="text-3xl flex-shrink-0">{lang.flag}</span>
              <div className={cn('flex-1', lang.id === 'ar' && 'text-right')}>
                <p className="text-white font-bold text-lg">{lang.native}</p>
              </div>
              <svg className={cn('w-5 h-5 text-[#99A1AF] flex-shrink-0', lang.id === 'ar' && 'rotate-180')}
                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="pb-8 text-center">
        <p className="text-[#99A1AF]/50 text-xs">Powered by Tableat</p>
      </div>
    </div>
  )
}
