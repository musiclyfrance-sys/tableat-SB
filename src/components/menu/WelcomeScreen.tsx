'use client'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'

type Social = { instagram?: string; facebook?: string; linkedin?: string }
type BgConfig = { type: 'color' | 'image'; value: string }

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

const LANGS: { id: Lang; label: string }[] = [
  { id: 'fr', label: 'FR' },
  { id: 'ar', label: 'ع' },
  { id: 'en', label: 'EN' },
]

export default function WelcomeScreen({
  restaurantName, restaurantLogo, background, social,
  hasUnpaidSession, lang,
  onLangChange, onStartOrder, onGoToPay,
}: {
  restaurantName: string
  restaurantLogo?: string | null
  background?: BgConfig | null
  social?: Social
  hasUnpaidSession: boolean
  lang: Lang
  onLangChange: (l: Lang) => void
  onStartOrder: () => void
  onGoToPay: () => void
}) {
  const hasSocial = !!(social?.instagram || social?.facebook || social?.linkedin)

  // Style du fond
  const isImage = background?.type === 'image' && background.value
  const bgStyle: React.CSSProperties = isImage
    ? { backgroundImage: `url(${background!.value})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { backgroundColor: background?.value ?? '#111828' }

  return (
    <div
      className="min-h-[100dvh] flex flex-col relative overflow-hidden"
      style={bgStyle}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Overlay sombre si image de fond */}
      {isImage && <div className="absolute inset-0 bg-black/50" />}

      <div className="relative z-10 flex flex-col flex-1 px-5" style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}>

        {/* ── Topbar : logo + sélecteur de langue ── */}
        <div className={cn('flex items-center justify-between mb-10', lang === 'ar' && 'flex-row-reverse')}>
          {/* Logo + nom restaurant */}
          <div className={cn('flex items-center gap-3', lang === 'ar' && 'flex-row-reverse')}>
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#C84B31] flex items-center justify-center flex-shrink-0">
              {restaurantLogo
                ? <img src={restaurantLogo} alt={restaurantName} className="w-full h-full object-cover" />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src="/logo-white.svg" alt="Tableat" className="h-5 w-auto" />
              }
            </div>
            <span className="text-white font-bold text-sm leading-tight max-w-[160px] line-clamp-1">{restaurantName}</span>
          </div>

          {/* Pills langue */}
          <div className="flex items-center gap-0.5 bg-white/10 backdrop-blur-md rounded-full p-1">
            {LANGS.map((l) => (
              <button
                key={l.id}
                onClick={() => onLangChange(l.id)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-bold transition-all duration-150',
                  lang === l.id ? 'bg-white text-[#111828] shadow-sm' : 'text-white/60 hover:text-white'
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Cards centrales ── */}
        <div className="flex-1 flex flex-col justify-center gap-3">

          {/* Menu & Commander */}
          <button
            onClick={onStartOrder}
            className="w-full bg-white/95 backdrop-blur-sm rounded-2xl p-5 flex items-center gap-4 text-left shadow-2xl active:scale-[0.98] transition-all duration-150"
          >
            <div className="w-14 h-14 bg-amber-400 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md shadow-amber-400/30">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 11h16M4 16h10" />
              </svg>
            </div>
            <div className={cn('flex-1 min-w-0', lang === 'ar' && 'text-right')}>
              <p className="text-[#111828] font-bold text-[15px]">
                {lang === 'ar' ? 'القائمة والطلب' : lang === 'en' ? 'Menu & Order' : 'Menu & Commander'}
              </p>
              <p className="text-[#99A1AF] text-sm mt-0.5 leading-snug">
                {lang === 'ar' ? 'اكتشف أطباقنا وضع طلبك'
                  : lang === 'en' ? 'Discover our dishes and place your order'
                  : 'Découvrez nos plats et passez votre commande'}
              </p>
            </div>
            <svg className={cn('w-5 h-5 text-[#99A1AF] flex-shrink-0', lang === 'ar' && 'rotate-180')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Payer l'addition */}
          <button
            onClick={hasUnpaidSession ? onGoToPay : undefined}
            className={cn(
              'w-full bg-white/95 backdrop-blur-sm rounded-2xl p-5 flex items-center gap-4 text-left shadow-2xl transition-all duration-150',
              hasUnpaidSession ? 'active:scale-[0.98]' : 'opacity-50 cursor-not-allowed'
            )}
          >
            <div className={cn(
              'w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0',
              hasUnpaidSession ? 'bg-amber-400 shadow-md shadow-amber-400/30' : 'bg-[#F7F8FA]'
            )}>
              <svg
                className={cn('w-7 h-7', hasUnpaidSession ? 'text-white' : 'text-[#99A1AF]/50')}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <div className={cn('flex-1 min-w-0', lang === 'ar' && 'text-right')}>
              <p className="text-[#111828] font-bold text-[15px]">
                {lang === 'ar' ? 'الدفع' : lang === 'en' ? "Pay the bill" : "Payer l'addition"}
              </p>
              <p className="text-[#99A1AF] text-sm mt-0.5 leading-snug">
                {hasUnpaidSession
                  ? (lang === 'ar' ? 'لديك طلب مفتوح — سددوا فاتورتكم بأمان'
                    : lang === 'en' ? 'You have an open order — pay securely'
                    : 'Vous avez une commande en cours — réglez en toute sécurité')
                  : (lang === 'ar' ? 'سددوا فاتورتكم بأمان'
                    : lang === 'en' ? 'Pay your bill securely'
                    : 'Réglez votre commande en toute sécurité')
                }
              </p>
            </div>
            {hasUnpaidSession && (
              <svg className={cn('w-5 h-5 text-[#99A1AF] flex-shrink-0', lang === 'ar' && 'rotate-180')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </button>
        </div>

        {/* ── Réseaux sociaux ── */}
        {hasSocial && (
          <div className="mt-8 mb-4 text-center">
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest mb-4">
              {lang === 'ar' ? 'تابعونا' : lang === 'en' ? 'Follow us' : 'Suivez-nous'}
            </p>
            <div className="flex items-center justify-center gap-3">
              {social?.instagram && (
                <a
                  href={social.instagram} target="_blank" rel="noopener noreferrer"
                  className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors active:scale-90"
                >
                  <InstagramIcon />
                </a>
              )}
              {social?.facebook && (
                <a
                  href={social.facebook} target="_blank" rel="noopener noreferrer"
                  className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors active:scale-90"
                >
                  <FacebookIcon />
                </a>
              )}
              {social?.linkedin && (
                <a
                  href={social.linkedin} target="_blank" rel="noopener noreferrer"
                  className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-white/20 transition-colors active:scale-90"
                >
                  <LinkedInIcon />
                </a>
              )}
            </div>
          </div>
        )}

        <p className="text-white/20 text-[10px] text-center pb-6 mt-auto">Powered by Tableat</p>
      </div>
    </div>
  )
}
