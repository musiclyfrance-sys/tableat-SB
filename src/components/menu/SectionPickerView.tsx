'use client'
import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/menuTranslations'

// ── Section picker ─────────────────────────────────────────────────────────
// Écran plein-écran affiché juste après la saisie du prénom, pour les NOUVELLES
// sessions uniquement. Les clients avec session existante (retour au menu après
// paiement, ou rechargement) vont directement sur MenuView.
//
// Tuiles verticales (une par catégorie) :
//  - Photo depuis categories.image_url (migration 013)
//  - Overlay sombre pour lisibilité (gradient bottom → transparent top)
//  - Fallback : gradient chaud terracotta si pas d'image
//  - Tap → passe à l'étape 'menu' avec la catégorie sélectionnée

export type SectionPickerCategory = {
  id: string
  name: string
  name_ar?: string | null
  name_en?: string | null
  imageUrl: string | null
}

export default function SectionPickerView({
  categories,
  customerName,
  restaurantName,
  lang,
  onSelect,
}: {
  categories: SectionPickerCategory[]
  customerName: string
  restaurantName: string
  lang: Lang
  onSelect: (categoryId: string) => void
}) {
  const title =
    lang === 'fr'
      ? `Que voulez-vous manger, ${customerName} ?`
      : lang === 'ar'
      ? `ماذا تريد أن تأكل، ${customerName}؟`
      : `What would you like to eat, ${customerName}?`

  const subtitle =
    lang === 'fr'
      ? 'Choisissez une section pour commencer'
      : lang === 'ar'
      ? 'اختر قسماً للبدء'
      : 'Choose a section to get started'

  const getLocalizedName = (cat: SectionPickerCategory) => {
    if (lang === 'ar' && cat.name_ar) return cat.name_ar
    if (lang === 'en' && cat.name_en) return cat.name_en
    return cat.name
  }

  return (
    <div
      className="min-h-[100dvh] flex flex-col bg-[#F7F8FA]"
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div
        className="bg-[#111828] px-6 pb-8"
        style={{ paddingTop: 'max(3rem, env(safe-area-inset-top))' }}
      >
        <p className="text-[#C84B31] text-xs font-semibold mb-2 truncate">
          {restaurantName}
        </p>
        <h1
          className={cn(
            'text-white text-2xl font-bold leading-tight',
            lang === 'ar' && 'text-right'
          )}
        >
          {title}
        </h1>
        <p
          className={cn(
            'text-[#99A1AF] text-sm mt-2',
            lang === 'ar' && 'text-right'
          )}
        >
          {subtitle}
        </p>
      </div>

      {/* Tuiles */}
      <div className="flex-1 px-4 py-5 flex flex-col gap-3 pb-10">
        {categories.map((cat) => {
          const name = getLocalizedName(cat)
          return (
            <button
              key={cat.id}
              onClick={() => onSelect(cat.id)}
              className={cn(
                'relative w-full h-40 rounded-2xl overflow-hidden',
                'shadow-[0_4px_20px_rgba(17,24,40,0.08)]',
                'active:scale-[0.98] transition-transform duration-150',
                'focus:outline-none focus:ring-4 focus:ring-[#C84B31]/25'
              )}
            >
              {cat.imageUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cat.imageUrl}
                    alt={name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  {/* Overlay dégradé — noir bas → transparent haut, pour lisibilité */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/30 to-black/15" />
                </>
              ) : (
                // Fallback : gradient terracotta chaud (marque Tableat)
                <div className="absolute inset-0 bg-gradient-to-br from-[#C84B31] to-[#8A2D17]" />
              )}

              {/* Nom centré */}
              <div className="relative z-10 h-full flex items-center justify-center px-4">
                <h2 className="text-white text-3xl font-bold tracking-tight text-center drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)]">
                  {name}
                </h2>
              </div>
            </button>
          )
        })}

        {categories.length === 0 && (
          <div className="mt-10 text-center px-6">
            <p className="text-[#99A1AF] text-sm">
              {lang === 'fr'
                ? 'Aucune section disponible pour le moment.'
                : lang === 'ar'
                ? 'لا توجد أقسام متاحة حالياً.'
                : 'No sections available right now.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
