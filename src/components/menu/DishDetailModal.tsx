'use client'
import { useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'
import type {
  MenuDish,
  ModifierGroup,
  SelectedModifier,
} from './MenuView'

// ── Dish Detail Modal ──────────────────────────────────────────────────────
// Modal unique pour TOUS les plats :
//  - Grande photo en haut (aspect 4:3)
//  - Nom du plat + description + prix
//  - Groupes de modifiers (si présents)
//  - CTA "Ajouter ce plat · {total} MAD" qui se met à jour en temps réel
//
// Remplace DescriptionModal + ModifierPickerSheet (qui étaient séparés) par une
// seule expérience cohérente, plus premium/restaurant que e-commerce.

const GRADIENTS = [
  'from-amber-800 to-orange-600',
  'from-red-900 to-red-700',
  'from-emerald-800 to-green-600',
  'from-stone-700 to-amber-700',
  'from-orange-800 to-amber-600',
  'from-teal-800 to-emerald-600',
]

function dishEmoji(dish: MenuDish) {
  const n = dish.name.toLowerCase()
  if (dish.tags.includes('vege')) return '🥗'
  if (n.includes('couscous')) return '🥘'
  if (n.includes('tajine')) return '🫕'
  if (n.includes('pastilla') || n.includes('briou')) return '🥐'
  if (n.includes('thé') || n.includes('tea')) return '🫖'
  if (n.includes('jus') || n.includes('juice') || n.includes('orange')) return '🥤'
  if (n.includes('eau') || n.includes('water')) return '💧'
  if (n.includes('harira') || n.includes('chorba')) return '🍲'
  if (n.includes('dessert') || n.includes('corne') || n.includes('cheb')) return '🍬'
  return '🍽️'
}

export default function DishDetailModal({
  dish,
  lang,
  onClose,
  onAdd,
}: {
  dish: MenuDish
  lang: Lang
  onClose: () => void
  onAdd: (selected: SelectedModifier[], note: string) => void
}) {
  const groups = dish.modifierGroups ?? []
  const hasGroups = groups.length > 0

  // État sélection : Map<groupId, Set<optionId>>
  const [selected, setSelected] = useState<Record<string, Set<string>>>(() => {
    const init: Record<string, Set<string>> = {}
    for (const g of groups) init[g.id] = new Set<string>()
    return init
  })

  const toggleOption = (group: ModifierGroup, optionId: string) => {
    setSelected((prev) => {
      const next = { ...prev }
      const cur = new Set(next[group.id] ?? [])
      if (group.selectionMode === 'single') {
        cur.clear()
        cur.add(optionId)
      } else {
        if (cur.has(optionId)) cur.delete(optionId)
        else {
          if (group.maxSelect != null && cur.size >= group.maxSelect) {
            return prev
          }
          cur.add(optionId)
        }
      }
      next[group.id] = cur
      return next
    })
  }

  // Valide : tous les groupes requis respectent min_select (ou pas de groupes)
  const isValid = groups.every((g) => {
    const count = selected[g.id]?.size ?? 0
    const min = g.isRequired ? Math.max(1, g.minSelect) : g.minSelect
    return count >= min
  })

  // Total = prix de base + suppléments sélectionnés
  const extras = groups
    .flatMap((g) =>
      g.options
        .filter((o) => selected[g.id]?.has(o.id))
        .map((o) => o.priceDelta)
    )
    .reduce((s, d) => s + d, 0)
  const totalUnit = dish.price + extras

  const handleAdd = () => {
    if (!isValid) return
    const chosen: SelectedModifier[] = []
    for (const g of groups) {
      const set = selected[g.id]
      if (!set) continue
      for (const o of g.options) {
        if (set.has(o.id)) {
          chosen.push({
            groupId: g.id,
            optionId: o.id,
            groupName: g.name,
            optionName: o.name,
            priceDelta: o.priceDelta,
          })
        }
      }
    }
    onAdd(chosen, '')
  }

  const gradientIdx = dish.name.charCodeAt(0) % GRADIENTS.length

  // Libellé CTA adapté à la validité
  const ctaLabel = !isValid
    ? lang === 'fr'
      ? 'Choisissez vos options'
      : lang === 'ar'
      ? 'اختر خياراتك'
      : 'Choose your options'
    : lang === 'fr'
    ? `Ajouter ce plat · ${formatPrice(totalUnit)}`
    : lang === 'ar'
    ? `إضافة هذا الطبق · ${formatPrice(totalUnit).replace('MAD', 'درهم')}`
    : `Add this dish · ${formatPrice(totalUnit)}`

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/55"
      onClick={onClose}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      <div
        className="relative bg-white w-full max-w-md mx-auto h-full flex flex-col overflow-hidden"
        style={{
          // Plein écran (feedback Yassir) — les coins arrondis en haut étaient moches.
          // `env(safe-area-inset-top)` dans le scroll pour garder le contenu lisible
          // sous la barre URL / l'encoche.
          animation: 'slideUp 0.25s cubic-bezier(0.32,0.72,0,1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Scrollable content */}
        <div
          className="flex-1 overflow-y-auto"
          style={{ overscrollBehavior: 'contain', paddingTop: 'env(safe-area-inset-top)' }}
        >
          {/* Photo — plus de bouton croix (feedback Yassir) ; on revient
              via la flèche carrée à côté du CTA en bas, ou le tap sur le
              voile noir. */}
          <div className="relative w-full aspect-[4/3] bg-[#F7F8FA]">
            {dish.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dish.photoUrl}
                alt={dish.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div
                className={cn(
                  'w-full h-full flex items-center justify-center bg-gradient-to-br',
                  GRADIENTS[gradientIdx]
                )}
              >
                <span className="text-7xl opacity-80">{dishEmoji(dish)}</span>
              </div>
            )}
          </div>

          {/* Infos plat */}
          <div className="px-5 pt-5 pb-2">
            {/* Tags */}
            <div className={cn('flex gap-1.5 flex-wrap mb-3', lang === 'ar' && 'flex-row-reverse')}>
              {dish.isNew && (
                <span className="text-[10px] font-bold bg-[#C84B31] text-white px-2 py-0.5 rounded-full">
                  {lang === 'fr' ? 'Nouveau' : lang === 'ar' ? 'جديد' : 'New'}
                </span>
              )}
              {dish.tags.includes('vege') && (
                <span className="text-[10px] font-semibold bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                  🌿 {lang === 'fr' ? 'Végétarien' : lang === 'ar' ? 'نباتي' : 'Vegetarian'}
                </span>
              )}
              {dish.tags.includes('spicy') && (
                <span className="text-[10px] font-semibold bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-200">
                  🔥 {lang === 'fr' ? 'Épicé' : lang === 'ar' ? 'حار' : 'Spicy'}
                </span>
              )}
            </div>

            <h2
              className={cn(
                'text-2xl font-black text-[#111828] leading-tight',
                lang === 'ar' && 'text-right'
              )}
            >
              {dish.name}
            </h2>

            {dish.description && (
              <p
                className={cn(
                  'text-sm text-[#4B5563] leading-relaxed mt-2',
                  lang === 'ar' && 'text-right'
                )}
              >
                {dish.description}
              </p>
            )}

            <p
              className={cn(
                'text-xl font-black text-[#C84B31] mt-3',
                lang === 'ar' && 'text-right'
              )}
            >
              {formatPrice(dish.price)}
            </p>
          </div>

          {/* Groupes de choix — OBLIGATOIRE devant le nom + séparateurs (feedback Yassir) */}
          {hasGroups && (
            <div className="px-5 pt-4 pb-2">
              {groups.map((g, idx) => (
                <div
                  key={g.id}
                  className={cn(
                    'pb-5 last:pb-2',
                    idx > 0 && 'border-t border-[#F0F1F3] pt-5'
                  )}
                >
                  <div className={cn('flex items-center gap-2 mb-1 flex-wrap', lang === 'ar' && 'flex-row-reverse')}>
                    {g.isRequired && (
                      <span className="text-[10px] font-bold uppercase tracking-wide bg-[#C84B31]/10 text-[#C84B31] px-1.5 py-0.5 rounded flex-shrink-0">
                        {lang === 'fr' ? 'Obligatoire' : lang === 'ar' ? 'إلزامي' : 'Required'}
                      </span>
                    )}
                    <p className={cn('text-sm font-bold text-[#111828]', lang === 'ar' && 'text-right')}>
                      {g.name}
                    </p>
                  </div>
                  {g.subtitle && (
                    <p
                      className={cn(
                        'text-xs text-[#99A1AF] mb-2',
                        lang === 'ar' && 'text-right'
                      )}
                    >
                      {g.subtitle}
                    </p>
                  )}
                  {g.selectionMode === 'multi' &&
                    (g.minSelect > 0 || g.maxSelect != null) && (
                      <p
                        className={cn(
                          'text-[11px] text-[#99A1AF] mb-2',
                          lang === 'ar' && 'text-right'
                        )}
                      >
                        {g.maxSelect != null
                          ? lang === 'fr'
                            ? `Max ${g.maxSelect} option${g.maxSelect > 1 ? 's' : ''}`
                            : lang === 'ar'
                            ? `الحد الأقصى ${g.maxSelect}`
                            : `Max ${g.maxSelect}`
                          : ''}
                      </p>
                    )}
                  <div className="flex flex-col gap-1.5">
                    {g.options.map((o) => {
                      const isChecked = selected[g.id]?.has(o.id) ?? false
                      const disabled = !o.isAvailable
                      return (
                        <button
                          key={o.id}
                          onClick={() => !disabled && toggleOption(g, o.id)}
                          disabled={disabled}
                          className={cn(
                            'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border-2 transition-colors text-left',
                            isChecked
                              ? 'border-[#C84B31] bg-[#C84B31]/5'
                              : 'border-[#F0F1F3] bg-white hover:bg-[#F7F8FA]',
                            disabled && 'opacity-40 cursor-not-allowed',
                            lang === 'ar' && 'flex-row-reverse text-right'
                          )}
                        >
                          <div className={cn('flex items-center gap-2.5 min-w-0 flex-1', lang === 'ar' && 'flex-row-reverse')}>
                            <span
                              className={cn(
                                'w-5 h-5 flex items-center justify-center flex-shrink-0',
                                g.selectionMode === 'single'
                                  ? 'rounded-full'
                                  : 'rounded-md',
                                'border-2',
                                isChecked
                                  ? 'border-[#C84B31] bg-[#C84B31]'
                                  : 'border-[#E5E7EB]'
                              )}
                            >
                              {isChecked && g.selectionMode === 'single' && (
                                <span className="w-2 h-2 rounded-full bg-white" />
                              )}
                              {isChecked && g.selectionMode === 'multi' && (
                                <svg
                                  className="w-3 h-3 text-white"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </span>
                            <span className={cn('text-sm text-[#111828] font-medium truncate', lang === 'ar' && 'text-right flex-1')}>
                              {o.name}
                            </span>
                          </div>
                          {o.priceDelta !== 0 && (
                            <span
                              className={cn(
                                'text-xs font-bold flex-shrink-0',
                                o.priceDelta > 0
                                  ? 'text-[#C84B31]'
                                  : 'text-green-600'
                              )}
                            >
                              {o.priceDelta > 0 ? '+' : ''}
                              {formatPrice(o.priceDelta)}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Spacer bas pour que le dernier contenu ne soit pas collé au CTA */}
          <div className="h-4" />
        </div>

        {/* CTA sticky en bas : bouton retour carré (à gauche) + CTA principal (feedback Yassir) */}
        <div
          className="px-5 pt-3 border-t border-[#F7F8FA] flex-shrink-0 bg-white"
          style={{ paddingBottom: 'max(1.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className={cn('flex gap-2', lang === 'ar' && 'flex-row-reverse')}>
            <button
              onClick={onClose}
              aria-label={lang === 'fr' ? 'Retour' : lang === 'ar' ? 'رجوع' : 'Back'}
              className="w-14 flex-shrink-0 rounded-2xl bg-[#F7F8FA] text-[#111828] flex items-center justify-center active:scale-95 transition-all"
            >
              <svg
                className={cn('w-5 h-5', lang === 'ar' && 'rotate-180')}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={handleAdd}
              disabled={!isValid}
              className={cn(
                'flex-1 py-4 rounded-2xl font-bold text-sm flex items-center justify-center transition-all',
                isValid
                  ? 'bg-[#C84B31] text-white shadow-xl shadow-[#C84B31]/25 active:scale-[0.98]'
                  : 'bg-[#F7F8FA] text-[#99A1AF] cursor-not-allowed'
              )}
            >
              <span>{ctaLabel}</span>
            </button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes slideUp {
          from {
            transform: translateY(100%);
          }
          to {
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
