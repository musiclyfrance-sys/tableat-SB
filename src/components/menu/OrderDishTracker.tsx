'use client'
/**
 * Suivi par plat — remplace la bannière unique (ancienne UX).
 *
 * Agrège tous les items de toutes les commandes actives de la table, les filtre
 * pour ne garder que ceux en cours (pending → ready), et les affiche groupés
 * par statut avec un compteur. Un item livré+payé disparaît (plus d'intérêt
 * pour le client à ce stade : soit il est à table, soit l'addition va tomber).
 *
 * Utilisé dans :
 *   - MenuView (mode compact collapsible, en tête de page, avant paiement)
 *   - ConfirmationView (mode étendu, en tête de la page post-paiement cash
 *     anticipé — fusion avec l'ancienne TrackingView, supprimée en avril 2026)
 *
 * Remplace la bannière "statut le plus avancé" qui masquait le détail :
 * "Prêt à servir" affiché même si 2 plats sur 3 étaient encore en prépa.
 */
import { useState } from 'react'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import type { OrderWithItems } from '@/lib/supabase/queries'

type DishStatus = 'pending' | 'confirmed' | 'preparing' | 'ready'

type StatusMeta = {
  emoji: string
  fr: string
  ar: string
  en: string
  bg: string
  text: string
  border: string
  rank: number  // tri visuel : ready > preparing > confirmed > pending
}

const STATUS_META: Record<DishStatus, StatusMeta> = {
  pending: {
    emoji: '⏳',
    fr: 'En attente de validation',
    ar: 'بانتظار التأكيد',
    en: 'Awaiting confirmation',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
    rank: 0,
  },
  confirmed: {
    emoji: '✅',
    fr: 'Confirmé',
    ar: 'مؤكد',
    en: 'Confirmed',
    bg: 'bg-blue-50',
    text: 'text-blue-800',
    border: 'border-blue-200',
    rank: 1,
  },
  preparing: {
    emoji: '👨‍🍳',
    fr: 'En préparation',
    ar: 'قيد التحضير',
    en: 'Being prepared',
    bg: 'bg-amber-50',
    text: 'text-amber-900',
    border: 'border-amber-300',
    rank: 2,
  },
  ready: {
    emoji: '🍽️',
    fr: 'Prêt · arrive !',
    ar: 'جاهز · قادم !',
    en: 'Ready · on the way!',
    bg: 'bg-green-50',
    text: 'text-green-800',
    border: 'border-green-300',
    rank: 3,
  },
}

type TrackerItem = {
  itemId: string
  dishName: string
  quantity: number
  status: DishStatus
}

function collectItems(orders: OrderWithItems[], sessionId?: string): TrackerItem[] {
  const out: TrackerItem[] = []
  for (const o of orders) {
    // Filtre par session : si un sessionId est passé (scénario multi-clients
    // à la même table), on n'affiche QUE les plats de la session courante.
    // Sans ce filtre, Yassir voit "l'entrée de son pote passe en préparation"
    // alors qu'il n'a pas commandé d'entrée (feedback 24 avril 2026).
    if (sessionId && (o as any).session_id && (o as any).session_id !== sessionId) continue
    for (const i of (o.order_items ?? []) as any[]) {
      const s = (i.status ?? 'confirmed') as string
      if (s === 'delivered') continue  // livré = plus intéressant pour le client
      if (!['pending', 'confirmed', 'preparing', 'ready'].includes(s)) continue
      out.push({
        itemId:   i.id,
        dishName: i.dish_name ?? '—',
        quantity: i.quantity ?? 1,
        status:   s as DishStatus,
      })
    }
  }
  return out
}

function buildLabel(s: DishStatus, lang: Lang): string {
  const meta = STATUS_META[s]
  return lang === 'fr' ? meta.fr : lang === 'ar' ? meta.ar : meta.en
}

export default function OrderDishTracker({
  orders,
  lang,
  mode = 'expanded',
  className,
  sessionId,
}: {
  orders:    OrderWithItems[]
  lang:      Lang
  /**
   * 'compact'  = MenuView avant paiement (collapsible, client peut replier)
   * 'expanded' = ConfirmationView après paiement cash anticipé (liste toujours
   *              visible, header non cliquable)
   */
  mode?:     'compact' | 'expanded'
  className?: string
  /**
   * Si fourni, filtre les plats pour n'afficher que ceux de la session
   * courante. Sans ce filtre, 2 clients à la même table voient les plats
   * l'un de l'autre dans leur tracker (feedback Yassir 24 avril 2026).
   */
  sessionId?: string
}) {
  const items = collectItems(orders, sessionId)

  // Avril 2026 — le tracker démarre TOUJOURS ouvert. C'est la fonctionnalité
  // premium (Pack 2+), aucune raison de la cacher. Le client peut replier s'il
  // trouve ça envahissant — en mode 'expanded' (page confirmation), il reste
  // toujours déplié et le toggle est désactivé via `cursor-default`.
  const [open, setOpen] = useState(true)

  if (items.length === 0) return null

  // Tri d'affichage : ready d'abord (bonne nouvelle), puis preparing, confirmed, pending
  const sorted = items.slice().sort((a, b) => STATUS_META[b.status].rank - STATUS_META[a.status].rank)

  // Groupes pour le résumé compact
  const countsByStatus: Record<DishStatus, number> = {
    pending: 0, confirmed: 0, preparing: 0, ready: 0,
  }
  for (const it of items) countsByStatus[it.status] += it.quantity

  // Statut "dominant" pour la couleur du header compact
  const dominant: DishStatus =
    countsByStatus.ready > 0 ? 'ready'
    : countsByStatus.preparing > 0 ? 'preparing'
    : countsByStatus.confirmed > 0 ? 'confirmed'
    : 'pending'
  const dominantMeta = STATUS_META[dominant]

  const totalCount = items.reduce((s, i) => s + i.quantity, 0)

  // Sous-titre granulaire : "2 prêts · 1 en prépa" plutôt que "3 plats en cours".
  // Si une seule catégorie de statut est présente, on reste sur le format simple.
  const buildShortLabel = (s: DishStatus): string => {
    if (lang === 'fr') {
      return s === 'ready'     ? 'prêt'
           : s === 'preparing' ? 'en prépa'
           : s === 'confirmed' ? 'confirmé'
           :                     'en attente'
    }
    if (lang === 'ar') {
      return s === 'ready'     ? 'جاهز'
           : s === 'preparing' ? 'قيد التحضير'
           : s === 'confirmed' ? 'مؤكد'
           :                     'بانتظار'
    }
    return s === 'ready'     ? 'ready'
         : s === 'preparing' ? 'being prepared'
         : s === 'confirmed' ? 'confirmed'
         :                     'waiting'
  }
  const orderedStatuses: DishStatus[] = ['ready', 'preparing', 'confirmed', 'pending']
  const breakdownParts = orderedStatuses
    .filter((s) => countsByStatus[s] > 0)
    .map((s) => {
      const n = countsByStatus[s]
      const label = buildShortLabel(s)
      // FR : pluriel en ajoutant 's' (sauf 'en prépa' qui est invariable)
      const isFr = lang === 'fr'
      const plural = isFr && n > 1 && s !== 'preparing' ? 's' : ''
      return `${n} ${label}${plural}`
    })
  const headerText = breakdownParts.length > 1
    ? breakdownParts.join(' · ')
    : (lang === 'fr'
        ? (totalCount > 1 ? `${totalCount} plats en cours` : '1 plat en cours')
        : lang === 'ar'
        ? (totalCount > 1 ? `${totalCount} أطباق قيد التحضير` : 'طبق واحد قيد التحضير')
        : (totalCount > 1 ? `${totalCount} dishes in progress` : '1 dish in progress'))

  const toggleLabel = open
    ? (lang === 'fr' ? 'Masquer' : lang === 'ar' ? 'إخفاء' : 'Hide')
    : (lang === 'fr' ? 'Voir détails' : lang === 'ar' ? 'عرض التفاصيل' : 'See details')

  return (
    <div
      className={cn(
        'rounded-2xl border overflow-hidden transition-colors',
        dominantMeta.bg,
        dominantMeta.border,
        className,
      )}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Header — cliquable en mode compact */}
      <button
        type="button"
        onClick={() => mode === 'compact' && setOpen((v) => !v)}
        className={cn(
          'w-full flex items-center gap-3 px-4 py-3 text-left',
          mode === 'compact' ? 'cursor-pointer active:bg-black/[0.02]' : 'cursor-default',
        )}
      >
        <span className="text-xl flex-shrink-0">{dominantMeta.emoji}</span>
        <div className="flex-1 min-w-0">
          <p className={cn('text-sm font-bold', dominantMeta.text)}>
            {buildLabel(dominant, lang)}
          </p>
          <p className={cn('text-xs opacity-75 mt-0.5', dominantMeta.text)}>
            {headerText}
          </p>
        </div>
        {/* Indicateur animé — seulement si prépa en cours */}
        {(countsByStatus.preparing > 0 || countsByStatus.pending > 0) && (
          <div className="flex gap-1 flex-shrink-0">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn('w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce', dominantMeta.text)}
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        )}
        {mode === 'compact' && (
          <span className={cn('text-[11px] font-semibold underline-offset-2 hover:underline', dominantMeta.text)}>
            {toggleLabel}
          </span>
        )}
      </button>

      {/* Liste détaillée des plats — visible selon mode/open */}
      {open && (
        <ul className="flex flex-col gap-1 px-3 pb-3">
          {sorted.map((it) => {
            const meta = STATUS_META[it.status]
            return (
              <li
                key={it.itemId}
                className="flex items-center justify-between gap-3 bg-white/70 rounded-xl px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-base flex-shrink-0">{meta.emoji}</span>
                  <span className="text-sm font-medium text-[#111828] truncate">
                    {it.quantity > 1 && (
                      <span className="text-[#C84B31] font-bold mr-1">×{it.quantity}</span>
                    )}
                    {it.dishName}
                  </span>
                </div>
                <span
                  className={cn(
                    'text-[11px] font-bold px-2 py-0.5 rounded-full border shrink-0 whitespace-nowrap',
                    meta.bg,
                    meta.text,
                    meta.border,
                  )}
                >
                  {buildLabel(it.status, lang)}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
