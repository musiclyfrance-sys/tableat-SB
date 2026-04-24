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
import OrderDishTracker from './OrderDishTracker'

// Couleur du bloc "Bon appétit" une fois tous les plats livrés.
const DELIVERED_INFO = {
  emoji: '🎉',
  fr: 'Bon appétit !',
  ar: 'بالهنا والشفا !',
  en: 'Enjoy your meal!',
  color: 'bg-green-500/10 border-green-400/30 text-green-700',
}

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

        {/* ── Suivi par plat (détail par item) ── */}
        {!allDelivered && (
          <div className="mb-6 text-left">
            <OrderDishTracker orders={orders} lang={lang} mode="expanded" />
            <p className="text-xs text-[#99A1AF] mt-3 text-center" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
              {lang === 'fr' ? 'Restez à table, on vous apporte ça !'
                : lang === 'ar' ? 'ابقَ في مكانك، سنحضره إليك!'
                : 'Stay at your table, we\'ll bring it over!'}
            </p>
          </div>
        )}

        {/* ── Livraison terminée ── */}
        {allDelivered && (
          <>
            <div className={cn(
              'w-full px-4 py-3 rounded-2xl border flex items-center gap-3 mb-6',
              DELIVERED_INFO.color
            )}>
              <span className="text-xl flex-shrink-0">{DELIVERED_INFO.emoji}</span>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-bold">
                  {lang === 'fr' ? DELIVERED_INFO.fr : lang === 'ar' ? DELIVERED_INFO.ar : DELIVERED_INFO.en}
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
