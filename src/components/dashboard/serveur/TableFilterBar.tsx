'use client'
/**
 * TableFilterBar — Filtre multi-tables pour la Vue Serveur.
 *
 * UX pensée pour un serveur sur téléphone, en plein service :
 *   - Bouton compact "Toutes les tables" OU "3 tables sélectionnées" + icône filtre.
 *   - Au tap → bottom-sheet plein écran sur mobile, dialog centré sur desktop.
 *   - Dans la sheet :
 *     • Bouton "Toutes" / "Aucune" en haut
 *     • Grille de chips (nom interne de la table) à toucher pour cocher
 *     • Bouton "Voir les alertes" gros et accessible au pouce
 *   - Persistance : localStorage (un serveur = un téléphone = un filtre).
 *   - Aucun rafraîchissement réseau, tout est local (ultra fluide).
 *
 * État "Toutes" = aucune table explicitement sélectionnée = on affiche tout.
 * Dès qu'on coche 1 table → le filtre s'active.
 *
 * Implémentation : mobile et desktop rendent des blocs SÉPARÉS (avec `md:hidden`
 * / `hidden md:flex`) pour éviter le conflit entre classes Tailwind de centrage
 * et keyframes CSS (qui causait un flicker au montage sur desktop).
 */
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

type Table = { id: string; name: string }

type Props = {
  tables: Table[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
  /**
   * 'dark' = la barre compacte s'affiche sur fond sombre (vue Cuisine).
   * Le modal reste TOUJOURS en thème clair (pour rester lisible). Avant,
   * la vue Cuisine enveloppait la barre dans un wrapper `[&_button]:text-white`
   * qui faisait aussi blanchir les chips DU MODAL → invisibles sur fond blanc.
   */
  theme?: 'light' | 'dark'
}

export default function TableFilterBar({ tables, selectedIds, onChange, theme = 'light' }: Props) {
  const [open, setOpen] = useState(false)
  // État local pour éviter de re-render le parent à chaque tap
  const [draft, setDraft] = useState<string[]>(selectedIds)

  // Synchronise l'état local si le parent change (ex. depuis localStorage)
  useEffect(() => { setDraft(selectedIds) }, [selectedIds])

  const isAllMode = draft.length === 0
  const activeCount = selectedIds.length

  // Haptique discret au toggle (Android)
  const buzz = (ms = 10) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try { navigator.vibrate?.(ms) } catch {}
    }
  }

  const toggleOne = (id: string) => {
    buzz(8)
    setDraft((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])
  }

  const selectAll = () => { buzz(12); setDraft([]) } // vide = "toutes"
  const invertNone = () => { buzz(12); setDraft(tables.map((t) => t.id)) }

  const apply = () => {
    buzz(20)
    onChange(draft)
    setOpen(false)
  }

  const cancel = () => {
    setDraft(selectedIds) // reset au dernier appliqué
    setOpen(false)
  }

  // Label compact affiché sur la barre
  const label = activeCount === 0
    ? 'Toutes les tables'
    : activeCount === 1
      ? (tables.find((t) => t.id === selectedIds[0])?.name ?? '1 table')
      : `${activeCount} tables sélectionnées`

  return (
    <>
      {/* Barre compacte (visible en permanence au-dessus de la liste d'alertes) */}
      <button
        type="button"
        onClick={() => { buzz(8); setOpen(true) }}
        className={cn(
          'w-full flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-all',
          'active:scale-[0.99]',
          theme === 'dark'
            ? (activeCount > 0
                ? 'bg-[#C84B31] text-white border-[#C84B31] shadow-sm'
                : 'bg-white/5 text-white border-white/10 hover:bg-white/10')
            : (activeCount > 0
                ? 'bg-[#111828] text-white border-[#111828] shadow-sm shadow-[#111828]/10'
                : 'bg-white border-[#F0F1F3] text-[#111828] hover:border-[#99A1AF]/30'),
        )}
        aria-label="Ouvrir le filtre par table"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={cn(
            'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
            theme === 'dark'
              ? (activeCount > 0 ? 'bg-white/15' : 'bg-white/5')
              : (activeCount > 0 ? 'bg-white/10' : 'bg-[#F7F8FA]'),
          )}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className={cn(
              'text-xs font-semibold uppercase tracking-wide',
              theme === 'dark'
                ? (activeCount > 0 ? 'text-white/80' : 'text-white/50')
                : (activeCount > 0 ? 'text-white/60' : 'text-[#99A1AF]'),
            )}>Filtrer par table</p>
            <p className="text-sm font-bold truncate">{label}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {activeCount > 0 && (
            <span
              role="button"
              aria-label="Effacer le filtre"
              onClick={(e) => { e.stopPropagation(); buzz(12); onChange([]) }}
              className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </span>
          )}
          <svg className={cn(
            'w-4 h-4 transition-transform',
            theme === 'dark'
              ? (activeCount > 0 ? 'text-white/90' : 'text-white/50')
              : (activeCount > 0 ? 'text-white/80' : 'text-[#99A1AF]'),
          )} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Modal — deux versions distinctes, mobile ET desktop, pour éviter le
          flicker qu'on avait quand on mélangeait classes Tailwind de
          centrage avec des keyframes qui écrasaient le transform. */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            onClick={cancel}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm filter-backdrop"
          />

          {/* ─── MOBILE : bottom sheet ────────────────────────────────────── */}
          <div
            role="dialog"
            aria-label="Sélection des tables à afficher"
            className="md:hidden fixed z-[61] bg-white flex flex-col inset-x-0 bottom-0 rounded-t-3xl max-h-[85dvh] shadow-2xl filter-sheet-mobile"
          >
            <FilterSheetInner
              tables={tables}
              draft={draft}
              isAllMode={isAllMode}
              onToggleOne={toggleOne}
              onSelectAll={selectAll}
              onInvertNone={invertNone}
              onCancel={cancel}
              onApply={apply}
              showHandle={true}
            />
          </div>

          {/* ─── DESKTOP : dialog centré via flex sur un wrapper full-screen ── */}
          <div
            onClick={cancel}
            className="hidden md:flex fixed inset-0 z-[61] items-center justify-center p-6 pointer-events-none"
          >
            <div
              role="dialog"
              aria-label="Sélection des tables à afficher"
              onClick={(e) => e.stopPropagation()}
              className="pointer-events-auto bg-white flex flex-col w-[440px] max-h-[80vh] rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden filter-sheet-desktop"
            >
              <FilterSheetInner
                tables={tables}
                draft={draft}
                isAllMode={isAllMode}
                onToggleOne={toggleOne}
                onSelectAll={selectAll}
                onInvertNone={invertNone}
                onCancel={cancel}
                onApply={apply}
                showHandle={false}
              />
            </div>
          </div>

          {/* Animations — opacity/scale/translate uniquement, pas de conflit
              avec le centrage (qui est géré par flex sur le wrapper desktop). */}
          <style jsx>{`
            @keyframes filterFadeIn { from { opacity: 0 } to { opacity: 1 } }
            @keyframes filterSlideUp {
              from { opacity: 0; transform: translateY(24px); }
              to   { opacity: 1; transform: translateY(0); }
            }
            @keyframes filterZoomIn {
              from { opacity: 0; transform: scale(0.96); }
              to   { opacity: 1; transform: scale(1); }
            }
            .filter-backdrop      { animation: filterFadeIn 160ms ease-out; }
            .filter-sheet-mobile  { animation: filterSlideUp 220ms ease-out; }
            .filter-sheet-desktop { animation: filterZoomIn 180ms ease-out; transform-origin: center; }
          `}</style>
        </>
      )}
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// FilterSheetInner — contenu partagé entre la version mobile et desktop
// (header, actions rapides, grille des tables, footer avec CTA Appliquer).
// ─────────────────────────────────────────────────────────────────────────────
function FilterSheetInner({
  tables,
  draft,
  isAllMode,
  onToggleOne,
  onSelectAll,
  onInvertNone,
  onCancel,
  onApply,
  showHandle,
}: {
  tables: Table[]
  draft: string[]
  isAllMode: boolean
  onToggleOne: (id: string) => void
  onSelectAll: () => void
  onInvertNone: () => void
  onCancel: () => void
  onApply: () => void
  showHandle: boolean
}) {
  return (
    <>
      {showHandle && (
        <div className="pt-2 pb-1 flex justify-center flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#E5E7EB]" />
        </div>
      )}

      {/* Header */}
      <div className="px-6 pt-4 pb-3 flex items-start justify-between border-b border-[#F0F1F3] flex-shrink-0">
        <div>
          <h3 className="text-base font-bold text-[#111828]">Filtrer par table</h3>
          <p className="text-xs text-[#99A1AF] mt-0.5">
            Cochez les tables à surveiller. Tout décocher = voir toutes les tables.
          </p>
        </div>
        <button
          onClick={onCancel}
          className="w-8 h-8 rounded-lg bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 flex-shrink-0 ml-3"
          aria-label="Fermer"
        >
          <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Actions rapides */}
      <div className="px-6 pt-3 pb-2 flex items-center gap-2 flex-shrink-0">
        <button
          onClick={onSelectAll}
          className={cn(
            'flex-1 py-2 rounded-xl text-xs font-semibold transition-colors',
            isAllMode
              ? 'bg-[#111828] text-white'
              : 'bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828]',
          )}
        >
          Toutes les tables
        </button>
        <button
          onClick={onInvertNone}
          disabled={tables.length === 0}
          className="flex-1 py-2 rounded-xl text-xs font-semibold bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] transition-colors disabled:opacity-50"
        >
          Tout cocher
        </button>
      </div>

      {/* Liste des tables — grille 2/3 colonnes */}
      <div className="flex-1 overflow-y-auto px-6 py-3 min-h-0">
        {tables.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-[#99A1AF]">Aucune table configurée.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {tables.map((t) => {
              const checked = draft.includes(t.id)
              return (
                <button
                  key={t.id}
                  onClick={() => onToggleOne(t.id)}
                  aria-pressed={checked}
                  className={cn(
                    'relative py-3.5 px-3 rounded-2xl border-2 text-sm font-bold transition-all',
                    'active:scale-[0.97]',
                    checked
                      ? 'bg-[#C84B31] text-white border-[#C84B31] shadow-md shadow-[#C84B31]/20'
                      : 'bg-white text-[#111828] border-[#F0F1F3] hover:border-[#99A1AF]/40',
                  )}
                >
                  {checked && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-white rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                  <span className="block truncate">{t.name}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Footer — CTA Appliquer */}
      <div className="px-6 py-4 border-t border-[#F0F1F3] bg-white flex-shrink-0">
        <div className="flex items-center justify-between mb-2.5">
          <p className="text-xs text-[#99A1AF]">
            {isAllMode
              ? 'Toutes les tables seront affichées'
              : `${draft.length} table${draft.length > 1 ? 's' : ''} sélectionnée${draft.length > 1 ? 's' : ''}`}
          </p>
        </div>
        <button
          onClick={onApply}
          className="w-full py-3.5 rounded-2xl bg-[#111828] text-white text-sm font-bold hover:bg-[#1a2436] active:scale-[0.98] transition-all"
        >
          {isAllMode ? 'Voir toutes les alertes' : 'Appliquer le filtre'}
        </button>
      </div>
    </>
  )
}
