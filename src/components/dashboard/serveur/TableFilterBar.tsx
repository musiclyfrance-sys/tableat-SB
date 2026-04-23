'use client'
/**
 * TableFilterBar — Filtre multi-tables pour la Vue Serveur.
 *
 * UX pensée pour un serveur sur téléphone, en plein service :
 *   - Bouton compact "Toutes les tables" OU "3 tables sélectionnées" + icône filtre.
 *   - Au tap → bottom-sheet plein écran sur mobile, centré sur desktop.
 *   - Dans la sheet :
 *     • Bouton "Toutes" / "Aucune" en haut
 *     • Grille de chips (nom interne de la table) à toucher pour cocher
 *     • Bouton "Voir les alertes" gros et accessible au pouce
 *   - Persistance : localStorage (un serveur = un téléphone = un filtre).
 *   - Aucun rafraîchissement réseau, tout est local (ultra fluide).
 *
 * État "Toutes" = aucune table explicitement sélectionnée = on affiche tout.
 * Dès qu'on coche 1 table → le filtre s'active.
 */
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

type Table = { id: string; name: string }

type Props = {
  tables: Table[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

export default function TableFilterBar({ tables, selectedIds, onChange }: Props) {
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
          activeCount > 0
            ? 'bg-[#111828] text-white border-[#111828] shadow-sm shadow-[#111828]/10'
            : 'bg-white border-[#F0F1F3] text-[#111828] hover:border-[#99A1AF]/30',
        )}
        aria-label="Ouvrir le filtre par table"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className={cn(
            'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
            activeCount > 0 ? 'bg-white/10' : 'bg-[#F7F8FA]',
          )}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0 text-left">
            <p className={cn(
              'text-xs font-semibold uppercase tracking-wide',
              activeCount > 0 ? 'text-white/60' : 'text-[#99A1AF]',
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
            activeCount > 0 ? 'text-white/80' : 'text-[#99A1AF]',
          )} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {/* Bottom-sheet — plein écran sur mobile, dialog centré desktop */}
      {open && (
        <>
          {/* Backdrop */}
          <div
            onClick={cancel}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm"
            style={{ animation: 'fadeIn 160ms ease-out' }}
          />
          {/* Sheet */}
          <div
            role="dialog"
            aria-label="Sélection des tables à afficher"
            className={cn(
              'fixed z-[61] bg-white flex flex-col',
              // mobile : bottom sheet plein écran bas
              'inset-x-0 bottom-0 rounded-t-3xl max-h-[85dvh]',
              // desktop : dialog centré
              'md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2',
              'md:rounded-3xl md:w-[440px] md:max-h-[80vh]',
              'shadow-2xl',
            )}
            style={{ animation: 'sheetRise 240ms ease-out' }}
          >
            {/* Handle mobile */}
            <div className="md:hidden pt-2 pb-1 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-[#E5E7EB]" />
            </div>

            {/* Header */}
            <div className="px-6 pt-4 pb-3 flex items-start justify-between border-b border-[#F7F8FA]">
              <div>
                <h3 className="text-base font-bold text-[#111828]">Filtrer par table</h3>
                <p className="text-xs text-[#99A1AF] mt-0.5">
                  Cochez les tables à surveiller. Tout décocher = voir toutes les tables.
                </p>
              </div>
              <button
                onClick={cancel}
                className="w-8 h-8 rounded-lg bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 flex-shrink-0 ml-3"
                aria-label="Fermer"
              >
                <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Actions rapides */}
            <div className="px-6 pt-3 pb-2 flex items-center gap-2">
              <button
                onClick={selectAll}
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
                onClick={invertNone}
                disabled={tables.length === 0}
                className="flex-1 py-2 rounded-xl text-xs font-semibold bg-[#F7F8FA] text-[#99A1AF] hover:text-[#111828] transition-colors disabled:opacity-50"
              >
                Tout cocher
              </button>
            </div>

            {/* Liste des tables — grille 2/3 colonnes */}
            <div className="flex-1 overflow-y-auto px-6 py-3">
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
                        onClick={() => toggleOne(t.id)}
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
            <div className="px-6 py-4 border-t border-[#F7F8FA] bg-white">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs text-[#99A1AF]">
                  {isAllMode
                    ? 'Toutes les tables seront affichées'
                    : `${draft.length} table${draft.length > 1 ? 's' : ''} sélectionnée${draft.length > 1 ? 's' : ''}`}
                </p>
              </div>
              <button
                onClick={apply}
                className="w-full py-3.5 rounded-2xl bg-[#111828] text-white text-sm font-bold hover:bg-[#1a2436] active:scale-[0.98] transition-all"
              >
                {isAllMode ? 'Voir toutes les alertes' : 'Appliquer le filtre'}
              </button>
            </div>

            <style jsx>{`
              @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
              @keyframes sheetRise {
                from { opacity: 0; transform: translateY(20px); }
                to   { opacity: 1; transform: translateY(0); }
              }
              @media (min-width: 768px) {
                @keyframes sheetRise {
                  from { opacity: 0; transform: translate(-50%, -46%) scale(0.96); }
                  to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                }
              }
            `}</style>
          </div>
        </>
      )}
    </>
  )
}
