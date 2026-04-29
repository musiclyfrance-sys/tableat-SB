'use client'
/**
 * Affiché après confirmation du paiement cash quand la cuisine prépare encore.
 * Design identique à la bannière de suivi dans MenuView.
 * Se met à jour en temps réel via les orders passées en prop.
 * Quand tous les plats sont livrés → appelle onDone (→ ConfirmationView).
 */
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import type { OrderWithItems } from '@/lib/supabase/queries'

// Même config que dans MenuView
const STATUS_INFO: Record<string, {
  emoji: string; fr: string; ar: string; en: string; color: string
}> = {
  pending:   { emoji: '✅', fr: 'Commande reçue !',   ar: 'تم استلام الطلب !', en: 'Order received!',  color: 'bg-blue-500/10 border-blue-400/30 text-blue-700' },
  confirmed: { emoji: '✅', fr: 'Commande confirmée', ar: 'تم تأكيد الطلب',   en: 'Order confirmed',  color: 'bg-blue-500/10 border-blue-400/30 text-blue-700' },
  preparing: { emoji: '👨‍🍳', fr: 'En préparation…',  ar: 'جاري التحضير…',   en: 'Preparing…',       color: 'bg-amber-500/10 border-amber-400/30 text-amber-700' },
  ready:     { emoji: '🍽️', fr: 'Prêt à servir !',   ar: 'جاهز للتقديم !',  en: 'Ready to serve!',  color: 'bg-green-500/10 border-green-400/30 text-green-700' },
  delivered: { emoji: '🎉', fr: 'Bon appétit !',      ar: 'بالهنا والشفا !', en: 'Enjoy your meal!', color: 'bg-green-500/10 border-green-400/30 text-green-700' },
}

const STATUS_PRIORITY = ['pending', 'confirmed', 'preparing', 'ready', 'delivered']

export default function TrackingView({
  lang,
  customerName,
  orders,
  onDone,
}: {
  lang:         Lang
  customerName: string
  orders:       OrderWithItems[]
  onDone:       () => void
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60)
    return () => clearTimeout(t)
  }, [])

  // Statut le plus avancé parmi toutes les commandes
  const activeStatuses = orders.map((o: any) => o.status ?? o.order_status)
  const latestStatus   = STATUS_PRIORITY.slice().reverse().find((s) => activeStatuses.includes(s)) ?? 'pending'
  const bannerInfo     = STATUS_INFO[latestStatus] ?? STATUS_INFO.pending

  const allDelivered = orders.length > 0 && orders.every((o: any) => o.status === 'delivered')

  return (
    <div
      className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center px-6 text-center"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* ✅ Paiement confirmé */}
      <div className={cn(
        'transition-all duration-700 ease-out',
        visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
      )}>
        <div className="w-20 h-20 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-green-500/30">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      </div>

      <div className={cn(
        'w-full max-w-sm transition-all duration-700 delay-200 ease-out',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      )}>
        <h1 className="text-[#111828] text-2xl font-bold mb-1">
          {lang === 'fr' ? 'Paiement confirmé !' : lang === 'ar' ? 'تم الدفع!' : 'Payment confirmed!'}
        </h1>
        <p className="text-[#99A1AF] text-sm mb-6">
          {lang === 'fr' ? `Merci ${customerName} !` : lang === 'ar' ? `شكراً ${customerName}!` : `Thank you ${customerName}!`}
        </p>

        {/* ── Bannière suivi — même design que MenuView ── */}
        {!allDelivered && (
          <div className={cn(
            'w-full px-4 py-3 rounded-2xl border flex items-center gap-3 mb-6',
            bannerInfo.color
          )}>
            <span className="text-xl flex-shrink-0">{bannerInfo.emoji}</span>
            <div className="flex-1 min-w-0 text-left" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              <p className="text-sm font-bold">
                {lang === 'fr' ? bannerInfo.fr : lang === 'ar' ? bannerInfo.ar : bannerInfo.en}
              </p>
              <p className="text-xs opacity-70 mt-0.5">
                {lang === 'fr' ? 'Restez à table, on vous apporte ça !'
                  : lang === 'ar' ? 'ابقَ في مكانك، سنحضره إليك!'
                  : 'Stay at your table, we\'ll bring it over!'}
              </p>
            </div>
            {/* Points animés — mêmes que MenuView */}
            <div className="flex gap-1 flex-shrink-0">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce"
                  style={{ animationDelay: `${i * 150}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ── Livraison terminée ── */}
        {allDelivered && (
          <>
            <div className={cn(
              'w-full px-4 py-3 rounded-2xl border flex items-center gap-3 mb-6',
              STATUS_INFO.delivered.color
            )}>
              <span className="text-xl flex-shrink-0">{STATUS_INFO.delivered.emoji}</span>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-bold">
                  {lang === 'fr' ? STATUS_INFO.delivered.fr : lang === 'ar' ? STATUS_INFO.delivered.ar : STATUS_INFO.delivered.en}
                </p>
              </div>
            </div>

            <button
              onClick={onDone}
              className="w-full py-4 rounded-2xl font-bold text-sm text-[#111828] bg-white border border-[#99A1AF]/20 shadow-sm active:scale-[0.98] transition-transform"
            >
              {lang === 'fr' ? 'Fermer' : lang === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </>
        )}

        <p className="text-[#99A1AF]/40 text-xs mt-8">Powered by Tableat</p>
      </div>
    </div>
  )
}
