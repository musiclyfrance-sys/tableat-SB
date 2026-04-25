'use client'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import { translations } from '@/lib/menuTranslations'
import { updateSessionEmailAction } from '@/app/(dashboard)/order-actions'
import type { OrderWithItems } from '@/lib/supabase/queries'
import OrderDishTracker from './OrderDishTracker'

function StarReview({ gmbUrl, lang }: { gmbUrl: string; lang: Lang }) {
  const [hovered, setHovered] = useState(0)
  const [clicked, setClicked] = useState(false)

  const handleStar = (n: number) => {
    setClicked(true)
    setHovered(n)
    setTimeout(() => window.open(gmbUrl, '_blank', 'noopener'), 180)
  }

  const label =
    lang === 'ar' ? 'أعطنا رأيك ⭐' : lang === 'en' ? 'Leave us a review ⭐' : 'Donnez-nous un avis ⭐'
  const sub =
    lang === 'ar' ? 'تجربتك تهمنا — اضغط على نجمة للتقييم على Google'
    : lang === 'en' ? 'Your experience matters — tap a star to review on Google'
    : 'Votre avis compte — cliquez sur une étoile pour noter sur Google'

  return (
    <div className={cn(
      'mt-6 w-full rounded-2xl bg-gradient-to-br from-[#C84B31] to-[#e05c3f] p-5 text-center shadow-xl shadow-[#C84B31]/25',
      'transition-all duration-300',
      clicked && 'scale-[0.98] opacity-80'
    )}>
      <p className="text-white font-bold text-base mb-1">{label}</p>
      <p className="text-white/70 text-xs mb-4">{sub}</p>

      {/* Étoiles interactives */}
      <div className="flex items-center justify-center gap-2 mb-4">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onMouseEnter={() => setHovered(n)}
            onMouseLeave={() => !clicked && setHovered(0)}
            onClick={() => handleStar(n)}
            className="transition-all duration-150 active:scale-110"
            aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          >
            <svg
              viewBox="0 0 24 24"
              className={cn(
                'w-10 h-10 transition-all duration-150 drop-shadow-md',
                n <= hovered ? 'fill-yellow-300 scale-110' : 'fill-white/30'
              )}
            >
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </button>
        ))}
      </div>

      <button
        onClick={() => window.open(gmbUrl, '_blank', 'noopener')}
        className="w-full py-3 rounded-xl bg-white/15 border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition-colors active:scale-[0.98]"
      >
        {lang === 'ar' ? 'فتح Google My Business' : lang === 'en' ? 'Open Google My Business' : 'Ouvrir Google My Business'}
      </button>
    </div>
  )
}

// ── Bloc d'envoi facture par email (affiché si aucun email connu) ───────────
// Flow : bouton primaire → input email → envoi → confirmation verte "Facture envoyée"
function EmailReceiptBlock({
  lang,
  sessionId,
  initialEmail,
  onSaved,
}: {
  lang: Lang
  sessionId: string
  initialEmail?: string | null
  onSaved?: (email: string) => void
}) {
  const tr = translations[lang]
  type Phase = 'idle' | 'form' | 'sending' | 'sent' | 'error'
  const [phase, setPhase] = useState<Phase>('idle')
  const [email, setEmail] = useState(initialEmail ?? '')
  const [finalEmail, setFinalEmail] = useState<string | null>(null)
  const [error, setError] = useState('')

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const isValid = emailRegex.test(email.trim())

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault()
    if (!isValid || phase === 'sending') return
    setError('')
    setPhase('sending')
    const clean = email.trim().toLowerCase()
    try {
      const res = await updateSessionEmailAction(sessionId, clean)
      if (res?.error) {
        setError(tr.invalidEmail)
        setPhase('form')
        return
      }
      setFinalEmail(clean)
      setPhase('sent')
      onSaved?.(clean)
    } catch {
      setError(tr.invalidEmail)
      setPhase('form')
    }
  }

  // ── Confirmation verte "Facture envoyée" ──
  if (phase === 'sent' && finalEmail) {
    return (
      <div
        className="mt-6 w-full rounded-2xl bg-green-50 border-2 border-green-500/30 px-5 py-4 flex items-center gap-3"
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
      >
        <div className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0 shadow-sm">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div className={cn('flex-1 min-w-0', lang === 'ar' && 'text-right')}>
          <p className="text-sm font-bold text-green-700">{tr.billSent}</p>
          <p className="text-xs text-green-700/70 truncate">{finalEmail}</p>
        </div>
      </div>
    )
  }

  // ── Bouton primaire : invite à déclencher le form ──
  if (phase === 'idle') {
    return (
      <button
        onClick={() => setPhase('form')}
        className={cn(
          'mt-6 w-full rounded-2xl bg-white border-2 border-[#111828]/10 px-5 py-4',
          'flex items-center justify-center gap-3 text-sm font-semibold text-[#111828]',
          'active:scale-[0.98] transition-all shadow-sm hover:border-[#111828]/20'
        )}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
        {tr.receiveBillEmail}
      </button>
    )
  }

  // ── Formulaire email ──
  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 w-full rounded-2xl bg-white border-2 border-[#C84B31]/25 p-4"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <p className={cn(
        'text-xs font-semibold text-[#111828] mb-2',
        lang === 'ar' && 'text-right'
      )}>
        {tr.billEmailPrompt}
      </p>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          autoFocus
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={tr.emailPlaceholder}
          className={cn(
            // text-base (16px) obligatoire : iOS Safari zoome automatiquement sur tout input < 16px
            'flex-1 px-4 py-3 rounded-xl text-base text-[#111828] placeholder-[#99A1AF]/60',
            'border border-[#99A1AF]/25 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40',
            'bg-white transition-all duration-200'
          )}
          dir="ltr"
        />
        <button
          type="submit"
          disabled={!isValid || phase === 'sending'}
          className={cn(
            'px-5 py-3 rounded-xl text-sm font-bold text-white',
            'bg-[#C84B31] hover:bg-[#C84B31]/90 active:scale-[0.98]',
            'transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed',
            'flex items-center justify-center gap-2 min-w-[110px]'
          )}
        >
          {phase === 'sending' ? (
            <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            tr.sendBillEmail
          )}
        </button>
      </div>
      {error && (
        <p className={cn('text-[#C84B31] text-xs mt-2', lang === 'ar' && 'text-right')}>{error}</p>
      )}
    </form>
  )
}

export default function ConfirmationView({
  lang, customerName, customerEmail, sessionId, gmbUrl,
  pendingOrders = [],
  onDone, onEmailSaved,
}: {
  lang: Lang
  customerName: string
  customerEmail: string
  sessionId: string | null
  gmbUrl?: string | null
  /**
   * Commandes de la table encore en cours (plats non livrés). Utilisé pour
   * afficher le tracker par plat en haut de la page quand le client vient
   * de payer en cash anticipé et que la cuisine prépare encore. Vide = tous
   * les plats déjà livrés → page de confirmation classique.
   */
  pendingOrders?: OrderWithItems[]
  onDone: () => void
  onEmailSaved?: (email: string) => void
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60)
    return () => clearTimeout(t)
  }, [])

  // Multi-session : ne garder que les commandes de la session courante —
  // sinon le client qui vient de payer voit les plats de son voisin encore
  // en prépa dans son tracker post-paiement (feedback 24 avril 2026).
  const mySessionPendingOrders = (pendingOrders ?? []).filter(
    (o: any) => !sessionId || !o.session_id || o.session_id === sessionId
  )

  // Y a-t-il au moins un plat pas encore livré ? Si oui on affiche le suivi
  // par plat en tête de page (fusion avec l'ancienne TrackingView).
  const hasDishesInProgress = mySessionPendingOrders.some((o: any) =>
    (o.order_items ?? []).some((i: any) =>
      ['pending', 'confirmed', 'preparing', 'ready'].includes(i.status ?? '')
    )
  )

  return (
    <div
      className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-start px-6 py-10 text-center"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Checkmark animé */}
      <div
        className={cn(
          'transition-all duration-700 ease-out mt-6',
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        )}
      >
        <div className="w-24 h-24 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-500/30">
          <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>

      <div
        className={cn(
          'w-full max-w-md transition-all duration-700 delay-200 ease-out',
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        )}
      >
        <h1 className="text-[#111828] text-2xl font-bold mb-2">
          {lang === 'fr' ? 'Paiement confirmé !' : lang === 'ar' ? 'تم الدفع!' : 'Payment confirmed!'}
        </h1>
        <p className="text-[#99A1AF] text-sm leading-relaxed">
          {lang === 'fr' ? `Merci ${customerName}, à très bientôt !` : lang === 'ar' ? `شكراً ${customerName}، إلى اللقاء!` : `Thank you ${customerName}, see you soon!`}
        </p>

        {/* ── Suivi par plat (si cuisine encore en cours après paiement cash) ── */}
        {hasDishesInProgress && (
          <div className="mt-6 text-left">
            <OrderDishTracker
              orders={pendingOrders}
              lang={lang}
              mode="expanded"
              sessionId={sessionId ?? undefined}
            />
            <p className="text-xs text-[#99A1AF] mt-3 text-center" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              {lang === 'fr' ? 'Restez à table, on vous apporte ça !'
                : lang === 'ar' ? 'ابقَ في مكانك، سنحضره إليك!'
                : "Stay at your table, we'll bring it over!"}
            </p>
          </div>
        )}

        {/* Email : 3 cas
            1. customerEmail déjà renseigné (legacy) → afficher "Reçu envoyé à XXX"
            2. Pas d'email ET on a un sessionId → bouton "Recevoir la facture par mail"
            3. Pas d'email ET pas de sessionId → rien (cas edge : session déjà clear)
        */}
        {customerEmail ? (
          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#99A1AF]">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <span>
              {lang === 'fr' ? 'Reçu envoyé à' : lang === 'ar' ? 'أُرسل الإيصال إلى' : 'Receipt sent to'}{' '}
              <strong className="text-[#111828]">{customerEmail}</strong>
            </span>
          </div>
        ) : sessionId ? (
          <EmailReceiptBlock
            lang={lang}
            sessionId={sessionId}
            onSaved={onEmailSaved}
          />
        ) : null}

        {/* CTA Google My Business */}
        {gmbUrl && <StarReview gmbUrl={gmbUrl} lang={lang} />}

        {/* Retour accueil */}
        <button
          onClick={onDone}
          className="mt-4 w-full py-4 rounded-2xl font-bold text-sm text-[#111828] bg-white border border-[#99A1AF]/20 shadow-sm active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
        >
          {lang === 'fr' ? 'Retour à l\'accueil' : lang === 'ar' ? 'العودة للبداية' : 'Back to home'}
        </button>

        {/* Powered by */}
        <p className="text-[#99A1AF]/40 text-xs mt-8">Powered by Tableat</p>
      </div>
    </div>
  )
}
