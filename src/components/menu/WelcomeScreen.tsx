'use client'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'

type Social = { instagram?: string; facebook?: string; linkedin?: string }
type BgConfig = { type: 'color' | 'image'; value: string }

// ── Icônes SVG brand-accurate ────────────────────────────────────────────────
function FacebookSVG() {
  return (
    <svg viewBox="0 0 1500 1500" fill="white" className="w-6 h-6">
      <path d="M1500.164 750.203C1500.164 335.848 1164.363 0 750.133 0 335.906 0 .039 335.848.039 750.203c0 351.805 242.152 647.051 568.867 728.117V979.465H414.199V750.203h154.707V651.43C568.906 396.109 684.43 277.742 935.066 277.742c47.531 0 129.527 9.289 163.055 18.648V504.176c-17.707-1.887-48.473-2.829-86.645-2.829-123 0-170.523 46.594-170.523 167.723v80.938h244.98l-42.074 229.262H840.953v515.418C1212.363 1449.977 1500.164 1133.652 1500.164 750.137z" />
    </svg>
  )
}

function InstagramSVG() {
  return (
    <svg viewBox="0 0 1500 1500" fill="white" className="w-6 h-6">
      <path d="M447.95 5.156C368.18 8.902 313.703 21.691 266.082 40.344 216.766 59.563 175.008 85.281 133.465 127.039 91.848 168.793 66.27 210.621 47.266 260.008 28.824 307.773 16.316 362.246 12.785 442.086c-3.531 79.91-4.32 105.418-3.968 309.043.354 203.559 1.273 229.133 5.086 309.117 3.816 79.77 16.535 134.172 35.188 181.863 19.219 49.317 44.937 91.005 86.695 132.622 41.754 41.613 83.582 67.12 132.969 86.199 47.695 18.437 102.238 31.015 182.008 34.476 79.98 3.535 105.488 4.313 309.043 3.887 203.629-.352 229.133-1.27 309.117-5.086 79.77-3.817 134.172-16.606 181.863-35.188 49.317-19.29 91.075-44.938 132.621-86.691 41.543-41.758 67.121-83.586 86.196-132.973 18.44-47.691 31.019-102.238 34.48-181.938 3.465-79.98 4.313-105.558 3.957-309.113-.351-203.558-1.343-229.063-5.086-309.043-3.816-79.84-16.535-134.246-35.187-181.938-19.29-49.317-44.938-91.004-86.692-132.617C1339.418 83.16 1297.59 57.512 1248.203 38.508 1200.512 20.066 1145.965 7.488 1066.195 4.027 986.215.496 960.637-.281 757.082.07 553.523.426 528.02 1.344 447.95 5.156zm8.758 1355.23c-73.055-3.179-112.762-15.332-139.258-25.508-35.047-13.566-59.988-29.816-86.34-55.886-26.285-26.215-42.535-51.157-56.242-86.059-10.246-26.426-22.609-66.063-26.07-139.117-3.746-78.993-4.594-102.735-4.945-302.899-.355-200.094.352-223.836 3.813-302.898 3.109-73.055 15.332-112.762 25.508-139.188 13.566-45.047 29.746-69.988 55.887-96.34 26.215-26.285 51.156-42.535 86.129-56.242 26.426-10.316 66.063-22.61 139.117-26.07 79.066-3.746 102.734-4.524 302.898-4.946 200.164-.425 223.906.282 302.969 3.813 73.054 3.18 112.765 15.262 139.187 25.508 35.047 13.566 60.059 29.676 86.34 55.887 26.285 26.214 42.605 51.086 56.242 86.129 10.317 26.355 22.61 65.996 26.07 139.047 3.747 79.066 4.595 102.805 4.95 302.969.352 200.164-.355 223.906-3.816 302.898-3.18 73.055-15.332 112.836-25.508 139.258-13.567 34.977-29.746 60.059-55.957 86.34-26.215 26.215-51.082 42.535-86.129 56.172-26.356 10.317-66.063 22.61-139.047 26.07-79.063 3.747-102.735 4.595-302.969 4.95-200.094.352-223.836-.355-302.899-3.816M1059.113 348.965c.07 49.668 40.484 89.871 90.086 89.73 49.672-.07 89.871-40.414 89.801-90.086-.07-49.668-40.484-89.871-90.152-89.801-49.672.07-89.875 40.484-89.805 90.086M364.719 750.422c.426 212.602 173.105 384.574 385.632 384.152 212.602-.426 384.645-173.035 384.223-385.633-.426-212.531-173.106-384.574-385.703-384.223-212.531.426-384.574 173.106-384.152 385.704m135.023-.282c-.215-137.988 111.422-250.117 249.41-250.328 137.988-.285 250.117 111.352 250.398 249.41.285 137.988-111.422 250.117-249.41 250.328-137.988.285-250.117-111.707-250.398-249.41" />
    </svg>
  )
}

function LinkedInSVG() {
  return (
    <svg viewBox="0 0 1500 1500" fill="white" className="w-6 h-6">
      <path d="M1275.512 1277.047H1053.672V929.68c0-82.836-1.48-189.453-115.367-189.453-115.883 0-133.582 90.246-133.582 183.457v353.363H583.25V562.699h212.95v97.652h2.96c43.395-74.226 124.188-118.609 210.13-115.363C1234.094 544.988 1275.582 692.883 1275.582 885.227v391.82zM333.043 465.043c-71.125 0-128.703-57.578-128.773-128.699-.07-71.125 57.578-128.703 128.703-128.773 71.125 0 128.699 57.578 128.773 128.699.07 71.125-57.578 128.703-128.703 128.773M443.965 1277.047H221.91V562.699h222.055v714.348zM1386.078 1.605H110.496C50.168.969.707 49.234 0 109.563v1280.945c.707 60.328 50.168 108.66 110.496 108.027h1275.652c60.473.774 110.074-47.562 110.922-108.027V109.422c-.918-60.399-50.52-108.665-111.063-107.887" />
    </svg>
  )
}

const LANGS: { id: Lang; label: string }[] = [
  { id: 'fr', label: 'Français' },
  { id: 'ar', label: 'العربية' },
  { id: 'en', label: 'English' },
]

export default function WelcomeScreen({
  restaurantName, restaurantLogo, restaurantDescription, background, social,
  hasUnpaidSession, lang,
  onLangChange, onStartOrder, onGoToPay,
}: {
  restaurantName: string
  restaurantLogo?: string | null
  restaurantDescription?: string
  background?: BgConfig | null
  social?: Social
  hasUnpaidSession: boolean
  lang: Lang
  onLangChange: (l: Lang) => void
  onStartOrder: () => void
  onGoToPay: () => void
}) {
  const hasSocial = !!(social?.instagram || social?.facebook || social?.linkedin)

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
      {/* Overlay sombre si photo */}
      {isImage && <div className="absolute inset-0 bg-black/55" />}

      <div
        className="relative z-10 flex flex-col flex-1 px-5"
        style={{ paddingTop: 'max(2.5rem, env(safe-area-inset-top))' }}
      >

        {/* ── Sélecteur de langue — centré tout en haut ── */}
        <div className="flex justify-center mb-10">
          <div className="flex items-center gap-1 bg-white/10 backdrop-blur-md rounded-full p-1">
            {LANGS.map((l) => (
              <button
                key={l.id}
                onClick={() => onLangChange(l.id)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-150',
                  lang === l.id ? 'bg-white text-[#111828] shadow-sm' : 'text-white/60 hover:text-white'
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Logo + Nom + Description ── */}
        <div className="flex flex-col items-center text-center mb-8 gap-3">
          <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#C84B31] flex items-center justify-center shadow-2xl shadow-black/30 flex-shrink-0">
            {restaurantLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={restaurantLogo} alt={restaurantName} className="w-full h-full object-cover" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/logo-white.svg" alt="Tableat" className="h-10 w-auto" />
            )}
          </div>
          <h1 className="text-white text-2xl font-bold leading-tight">{restaurantName}</h1>
          {restaurantDescription && (
            <p className="text-white/60 text-sm leading-relaxed max-w-xs">{restaurantDescription}</p>
          )}
        </div>

        {/* ── Cards ── */}
        <div className="flex flex-col gap-3">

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
              hasUnpaidSession ? 'bg-amber-400 shadow-md shadow-amber-400/30' : 'bg-[#F0F1F3]'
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
                {lang === 'ar' ? 'الدفع' : lang === 'en' ? 'Pay the bill' : "Payer l'addition"}
              </p>
              <p className="text-[#99A1AF] text-sm mt-0.5 leading-snug">
                {hasUnpaidSession
                  ? (lang === 'ar' ? 'لديك طلب مفتوح — سددوا فاتورتكم بأمان'
                    : lang === 'en' ? 'You have an open order — pay securely'
                    : 'Vous avez une commande en cours — réglez en sécurité')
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

        {/* ── Réseaux sociaux — tout en bas ── */}
        <div className="mt-auto pt-8 pb-6">
          {hasSocial && (
            <div className="flex items-center justify-center gap-4">
              {social?.facebook && (
                <a
                  href={social.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
                >
                  <span className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(24,119,242,0.8)]"
                    style={{ filter: 'none' }}>
                    {/* Cercle de couleur au hover */}
                    <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#1877F2]/40" />
                    <FacebookSVG />
                  </span>
                </a>
              )}
              {social?.instagram && (
                <a
                  href={social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
                >
                  <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: 'linear-gradient(45deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)' }} />
                  <span className="relative z-10"><InstagramSVG /></span>
                </a>
              )}
              {social?.linkedin && (
                <a
                  href={social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
                  style={{ background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}
                >
                  <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[#0A66C2]/60" />
                  <span className="relative z-10"><LinkedInSVG /></span>
                </a>
              )}
            </div>
          )}
          <p className="text-white/20 text-[10px] text-center mt-5">Powered by Tableat</p>
        </div>

      </div>
    </div>
  )
}
