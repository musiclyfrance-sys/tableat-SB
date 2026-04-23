'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Drawer manager pour gérer les groupes de choix d'un plat (migration 011).
 *
 * Flux :
 * 1. À l'ouverture → getDishModifiersAction(dishId) pour charger l'existant.
 * 2. Le manager ajoute/modifie/supprime groupes et options en local.
 * 3. Clic sur "Enregistrer" → pour chaque groupe modifié, appel
 *    upsertModifierGroupAction. Pour chaque groupe supprimé,
 *    deleteModifierGroupAction.
 *
 * Drag & drop : les groupes peuvent être réordonnés via @dnd-kit.
 *   - Réorganisation optimiste en local → appel reorderModifierGroupsAction.
 *   - En cas d'erreur, on recharge depuis le serveur.
 *
 * Collapse/expand : chaque carte de groupe peut être repliée pour faciliter
 * le drag quand il y a beaucoup d'options. État par défaut : tous dépliés.
 *
 * Exemples typiques (retour terrain) :
 *   - Entrecôte → Groupe "Cuisson" (single, requis) : Saignant, À point, Bien cuit
 *   - Burger    → Groupe "Accompagnement" (single, requis) : Frites (0), Patate douce (+10 MAD)
 *   - Pizza     → Groupe "Extras" (multi, max 3) : Champignons +5, Olives +5, Fromage +10
 */
import { useState, useEffect, useCallback } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import {
  getDishModifiersAction,
  upsertModifierGroupAction,
  deleteModifierGroupAction,
  reorderModifierGroupsAction,
  type ManagerModifierGroup,
} from './actions'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// Version UI : chaque groupe/option a un "clientId" stable pour React,
// distinct de l'id DB qui peut être absent (groupe/option pas encore sauvé).
type UiOption = {
  clientId: string
  id?: string          // id DB, absent = nouveau
  name: string
  priceDelta: number
  isAvailable: boolean
}

type UiGroup = {
  clientId: string
  id?: string          // id DB, absent = nouveau
  name: string
  subtitle: string
  selectionMode: 'single' | 'multi'
  isRequired: boolean
  minSelect: number
  maxSelect: number | null
  displayOrder: number
  options: UiOption[]
  dirty: boolean       // true si modifié depuis le chargement
  collapsed: boolean   // UI only, jamais persisté
}

function newClientId() {
  return 'tmp-' + Math.random().toString(36).slice(2, 10)
}

function emptyGroup(order: number): UiGroup {
  return {
    clientId: newClientId(),
    name: '',
    subtitle: '',
    selectionMode: 'single',
    isRequired: true,
    minSelect: 1,
    maxSelect: 1,
    displayOrder: order,
    options: [emptyOption()],
    dirty: true,
    collapsed: false,
  }
}

function emptyOption(): UiOption {
  return {
    clientId: newClientId(),
    name: '',
    priceDelta: 0,
    isAvailable: true,
  }
}

export default function DishModifiersDrawer({
  dishId, dishName, onClose,
}: {
  dishId: string
  dishName: string
  onClose: () => void
}) {
  const [loading, setLoading]           = useState(true)
  const [saving, setSaving]             = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const [groups, setGroups]             = useState<UiGroup[]>([])
  // Ids de groupes DB à supprimer lors de l'enregistrement
  const [deletedGroupIds, setDeletedGroupIds] = useState<string[]>([])

  // ── Capteurs dnd-kit ─────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, {
      // Petit délai d'activation pour éviter les drags accidentels quand on
      // tape dans un input sur la carte.
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  // ── Chargement initial ───────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await getDishModifiersAction(dishId)
    setLoading(false)
    if ('error' in res) {
      setError(res.error)
      return
    }
    const ui: UiGroup[] = res.groups.map((g, i) => ({
      clientId: newClientId(),
      id: g.id,
      name: g.name,
      subtitle: g.subtitle ?? '',
      selectionMode: g.selectionMode,
      isRequired: g.isRequired,
      minSelect: g.minSelect ?? 0,
      maxSelect: g.maxSelect ?? null,
      displayOrder: g.displayOrder ?? i,
      options: g.options.map((o) => ({
        clientId: newClientId(),
        id: o.id,
        name: o.name,
        priceDelta: o.priceDelta,
        isAvailable: o.isAvailable ?? true,
      })),
      dirty: false,
      collapsed: false,
    }))
    setGroups(ui)
  }, [dishId])

  useEffect(() => { load() }, [load])

  // ── Mutations locales ────────────────────────────────────────────────────
  const updateGroup = (clientId: string, patch: Partial<UiGroup>) =>
    setGroups((prev) => prev.map((g) =>
      g.clientId === clientId ? { ...g, ...patch, dirty: true } : g
    ))

  const toggleCollapse = (clientId: string) =>
    setGroups((prev) => prev.map((g) =>
      // Collapse/expand ne modifie PAS le flag dirty (UI only)
      g.clientId === clientId ? { ...g, collapsed: !g.collapsed } : g
    ))

  const updateOption = (groupClientId: string, optClientId: string, patch: Partial<UiOption>) =>
    setGroups((prev) => prev.map((g) => {
      if (g.clientId !== groupClientId) return g
      return {
        ...g,
        dirty: true,
        options: g.options.map((o) => o.clientId === optClientId ? { ...o, ...patch } : o),
      }
    }))

  const addGroup = () =>
    setGroups((prev) => [...prev, emptyGroup(prev.length)])

  const removeGroup = (clientId: string) =>
    setGroups((prev) => {
      const target = prev.find((g) => g.clientId === clientId)
      if (target?.id) setDeletedGroupIds((d) => [...d, target.id as string])
      return prev.filter((g) => g.clientId !== clientId)
    })

  const addOption = (groupClientId: string) =>
    setGroups((prev) => prev.map((g) => {
      if (g.clientId !== groupClientId) return g
      return { ...g, dirty: true, options: [...g.options, emptyOption()] }
    }))

  const removeOption = (groupClientId: string, optClientId: string) =>
    setGroups((prev) => prev.map((g) => {
      if (g.clientId !== groupClientId) return g
      return { ...g, dirty: true, options: g.options.filter((o) => o.clientId !== optClientId) }
    }))

  // ── Drag & drop reorder ──────────────────────────────────────────────────
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = groups.findIndex((g) => g.clientId === active.id)
    const newIndex = groups.findIndex((g) => g.clientId === over.id)
    if (oldIndex < 0 || newIndex < 0) return

    // Optimistic UI : on réordonne immédiatement
    const reordered = arrayMove(groups, oldIndex, newIndex)
    setGroups(reordered)

    // On persiste uniquement les ids DB existants. Les nouveaux groupes
    // (sans id) seront correctement ordonnés lors du prochain Save.
    const orderedIds = reordered.map((g) => g.id).filter((id): id is string => !!id)
    if (orderedIds.length === 0) return

    const res = await reorderModifierGroupsAction(dishId, orderedIds)
    if ('error' in res) {
      setError(res.error)
      await load() // rollback depuis DB
    }
  }

  // ── Validation ───────────────────────────────────────────────────────────
  const validationError = (() => {
    for (const g of groups) {
      if (!g.name.trim()) return `Un groupe n'a pas de nom.`
      if (g.options.length === 0) return `Le groupe "${g.name || '(sans nom)'}" doit avoir au moins 1 option.`
      for (const o of g.options) {
        if (!o.name.trim()) return `Une option du groupe "${g.name}" n'a pas de nom.`
      }
      if (g.selectionMode === 'multi' && g.maxSelect != null && g.maxSelect < Math.max(1, g.minSelect)) {
        return `Dans "${g.name}", le maximum doit être ≥ au minimum.`
      }
    }
    return null
  })()

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (validationError) { setError(validationError); return }
    setSaving(true)
    setError(null)

    try {
      // 1. Suppressions
      for (const id of deletedGroupIds) {
        const res = await deleteModifierGroupAction(id)
        if (res.error) throw new Error(res.error)
      }

      // 2. Upserts (on envoie tous les groupes, même non-dirty, pour éviter
      //    tout mismatch d'ordre)
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i]
        const payload: ManagerModifierGroup = {
          id: g.id,
          name: g.name.trim(),
          subtitle: g.subtitle.trim() || null,
          selectionMode: g.selectionMode,
          isRequired: g.isRequired,
          minSelect: g.minSelect,
          maxSelect: g.selectionMode === 'single' ? 1 : g.maxSelect,
          displayOrder: i,
          options: g.options.map((o, oi) => ({
            id: o.id,
            name: o.name.trim(),
            priceDelta: o.priceDelta,
            displayOrder: oi,
            isAvailable: o.isAvailable,
          })),
        }
        const res = await upsertModifierGroupAction(dishId, payload)
        if (res.error) throw new Error(res.error)
      }

      setDeletedGroupIds([])
      await load() // refresh depuis DB
      onClose()
    } catch (e: any) {
      console.error('DishModifiersDrawer save error:', e)
      setError(e?.message ?? 'Erreur inconnue lors de l\'enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop (au-dessus du DishDrawer parent) */}
      <div className="fixed inset-0 bg-[#111828]/50 backdrop-blur-sm z-[60]" onClick={() => !saving && onClose()} />

      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white z-[70] flex flex-col shadow-2xl shadow-[#111828]/30">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F7F8FA]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#111828] truncate">Personnalisation</h2>
            <p className="text-xs text-[#99A1AF] truncate">{dishName}</p>
          </div>
          <button onClick={onClose} disabled={saving}
            className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 flex-shrink-0 disabled:opacity-40">
            <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scroll area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 bg-[#FAFBFC]">
          {/* Loading */}
          {loading && (
            <div className="py-12 flex justify-center">
              <svg className="animate-spin w-6 h-6 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            </div>
          )}

          {/* Empty state */}
          {!loading && groups.length === 0 && (
            <div className="py-10 text-center">
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-[#C84B31]/10 flex items-center justify-center">
                <svg className="w-6 h-6 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-[#111828]">Aucun groupe de choix</p>
              <p className="text-xs text-[#99A1AF] mt-1 max-w-xs mx-auto">
                Ajoute un groupe pour proposer des options au client :
                cuisson, accompagnement, suppléments…
              </p>
            </div>
          )}

          {/* Groupes (drag & drop) */}
          {!loading && groups.length > 0 && (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={groups.map((g) => g.clientId)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flex flex-col gap-5">
                  {groups.map((g, gi) => (
                    <SortableGroupCard
                      key={g.clientId}
                      group={g}
                      index={gi}
                      onToggleCollapse={() => toggleCollapse(g.clientId)}
                      onRemove={() => removeGroup(g.clientId)}
                      onUpdateGroup={(patch) => updateGroup(g.clientId, patch)}
                      onUpdateOption={(optClientId, patch) => updateOption(g.clientId, optClientId, patch)}
                      onAddOption={() => addOption(g.clientId)}
                      onRemoveOption={(optClientId) => removeOption(g.clientId, optClientId)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}

          {/* Bouton ajouter un groupe */}
          {!loading && (
            <button
              onClick={addGroup}
              className="mt-5 w-full py-3.5 rounded-2xl border-2 border-dashed border-[#C84B31]/30 text-[#C84B31] text-sm font-bold hover:bg-[#C84B31]/5 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Ajouter un groupe de choix
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="px-6 pb-2">
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <p className="text-xs text-red-600 font-medium">❌ {error}</p>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-5 border-t border-[#F7F8FA] flex gap-3 bg-white">
          <button onClick={onClose} disabled={saving}
            className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA] disabled:opacity-40">
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={loading || saving || !!validationError}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            title={validationError ?? undefined}
          >
            {saving && (
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
            )}
            {saving ? 'Enregistrement…' : `Enregistrer (${formatCount(groups.length)})`}
          </button>
        </div>
      </div>
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Carte groupe — sortable (drag & drop)
// ─────────────────────────────────────────────────────────────────────────────
function SortableGroupCard({
  group: g,
  index: gi,
  onToggleCollapse,
  onRemove,
  onUpdateGroup,
  onUpdateOption,
  onAddOption,
  onRemoveOption,
}: {
  group: UiGroup
  index: number
  onToggleCollapse: () => void
  onRemove: () => void
  onUpdateGroup: (patch: Partial<UiGroup>) => void
  onUpdateOption: (optClientId: string, patch: Partial<UiOption>) => void
  onAddOption: () => void
  onRemoveOption: (optClientId: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: g.clientId })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  // Résumé compact pour l'état replié : "3 options · obligatoire"
  const summaryBits: string[] = []
  summaryBits.push(`${g.options.length} option${g.options.length > 1 ? 's' : ''}`)
  summaryBits.push(g.selectionMode === 'single' ? 'un seul choix' : 'plusieurs choix')
  if (g.isRequired) summaryBits.push('obligatoire')
  const summary = summaryBits.join(' · ')

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'bg-white rounded-2xl border border-[#E5E7EB] shadow-sm overflow-hidden group',
        isDragging && 'ring-2 ring-[#C84B31]/40 shadow-lg'
      )}
    >
      {/* Header groupe — toggle collapse au clic */}
      <div
        className={cn(
          'px-4 py-3 flex items-center gap-2 cursor-pointer select-none',
          !g.collapsed && 'border-b border-[#F7F8FA]'
        )}
        onClick={onToggleCollapse}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onToggleCollapse()
          }
        }}
      >
        {/* Drag handle (6 dots) — visible au hover desktop, toujours visible mobile */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#99A1AF] hover:bg-[#F7F8FA] hover:text-[#111828] cursor-grab active:cursor-grabbing touch-none md:opacity-0 md:group-hover:opacity-100 transition-opacity flex-shrink-0"
          title="Glisser pour réordonner"
          aria-label="Glisser pour réordonner"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <circle cx="9" cy="6" r="1.5" />
            <circle cx="15" cy="6" r="1.5" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <circle cx="9" cy="18" r="1.5" />
            <circle cx="15" cy="18" r="1.5" />
          </svg>
        </button>

        <span className="text-[10px] font-bold uppercase tracking-wide bg-[#F7F8FA] text-[#99A1AF] px-1.5 py-0.5 rounded flex-shrink-0">
          Groupe {gi + 1}
        </span>

        {/* Résumé quand replié */}
        {g.collapsed && (
          <div className="min-w-0 flex-1 flex items-center gap-2 overflow-hidden">
            <span className="text-sm font-semibold text-[#111828] truncate">
              {g.name.trim() || <span className="italic text-[#99A1AF]">(sans nom)</span>}
            </span>
            <span className="text-xs text-[#99A1AF] truncate">· {summary}</span>
          </div>
        )}
        {!g.collapsed && <div className="flex-1" />}

        {/* Supprimer */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (window.confirm(`Supprimer le groupe "${g.name || '(sans nom)'}" et toutes ses options ?`)) {
              onRemove()
            }
          }}
          className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center text-[#99A1AF] hover:text-red-500 flex-shrink-0"
          title="Supprimer le groupe"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>

        {/* Chevron collapse/expand */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleCollapse()
          }}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[#99A1AF] hover:bg-[#F7F8FA] hover:text-[#111828] flex-shrink-0"
          title={g.collapsed ? 'Déplier' : 'Replier'}
          aria-expanded={!g.collapsed}
        >
          <svg
            className={cn('w-4 h-4 transition-transform duration-200', g.collapsed ? '' : 'rotate-180')}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Contenu du groupe — caché quand replié */}
      {!g.collapsed && (
        <div className="p-4 flex flex-col gap-3">
          {/* Nom du groupe */}
          <div>
            <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1">
              Nom du groupe *
            </label>
            <input
              value={g.name}
              onChange={(e) => onUpdateGroup({ name: e.target.value })}
              placeholder="Ex : Cuisson, Accompagnement, Extras"
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
            />
          </div>

          {/* Sous-titre (optionnel) */}
          <div>
            <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1">
              Description courte (optionnel)
            </label>
            <input
              value={g.subtitle}
              onChange={(e) => onUpdateGroup({ subtitle: e.target.value })}
              placeholder="Ex : Choisissez votre cuisson"
              className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
            />
          </div>

          {/* Mode de sélection */}
          <div>
            <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1.5">
              Type de choix
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateGroup({
                  selectionMode: 'single',
                  maxSelect: 1,
                  minSelect: g.isRequired ? 1 : 0,
                })}
                className={cn(
                  'px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all text-left',
                  g.selectionMode === 'single'
                    ? 'border-[#C84B31] bg-[#C84B31]/5 text-[#111828]'
                    : 'border-[#E5E7EB] bg-white text-[#99A1AF] hover:bg-[#F7F8FA]'
                )}
              >
                <span className="block text-xs">🔘 Un seul choix</span>
                <span className="block text-[10px] font-normal mt-0.5 text-[#99A1AF]">
                  Ex : cuisson (saignant OU à point)
                </span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateGroup({
                  selectionMode: 'multi',
                  minSelect: g.isRequired ? Math.max(1, g.minSelect) : 0,
                  maxSelect: g.maxSelect ?? null,
                })}
                className={cn(
                  'px-3 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all text-left',
                  g.selectionMode === 'multi'
                    ? 'border-[#C84B31] bg-[#C84B31]/5 text-[#111828]'
                    : 'border-[#E5E7EB] bg-white text-[#99A1AF] hover:bg-[#F7F8FA]'
                )}
              >
                <span className="block text-xs">☑️ Plusieurs choix</span>
                <span className="block text-[10px] font-normal mt-0.5 text-[#99A1AF]">
                  Ex : extras (champignons ET olives)
                </span>
              </button>
            </div>
          </div>

          {/* Required toggle */}
          <div className="flex items-center justify-between bg-[#F7F8FA] rounded-xl px-3 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#111828]">Choix obligatoire</p>
              <p className="text-xs text-[#99A1AF]">Le client doit choisir avant de commander</p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newReq = !g.isRequired
                onUpdateGroup({
                  isRequired: newReq,
                  minSelect: g.selectionMode === 'single'
                    ? (newReq ? 1 : 0)
                    : (newReq ? Math.max(1, g.minSelect) : 0),
                })
              }}
              className={cn(
                'relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0',
                g.isRequired ? 'bg-[#C84B31]' : 'bg-[#99A1AF]/30'
              )}
            >
              <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200',
                g.isRequired ? 'left-5' : 'left-1')} />
            </button>
          </div>

          {/* Min/Max (multi uniquement) */}
          {g.selectionMode === 'multi' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1">
                  Minimum
                </label>
                <input
                  type="number"
                  min={0}
                  value={g.minSelect}
                  onChange={(e) => onUpdateGroup({ minSelect: Math.max(0, parseInt(e.target.value) || 0) })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1">
                  Maximum
                </label>
                <input
                  type="number"
                  min={1}
                  placeholder="∞"
                  value={g.maxSelect ?? ''}
                  onChange={(e) => {
                    const v = e.target.value.trim()
                    onUpdateGroup({ maxSelect: v ? Math.max(1, parseInt(v) || 1) : null })
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
                />
              </div>
            </div>
          )}

          {/* Options */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide">
                Options
              </label>
              <button
                onClick={onAddOption}
                className="text-xs text-[#C84B31] font-bold hover:underline flex items-center gap-1"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                </svg>
                Ajouter
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {g.options.map((o) => (
                <div key={o.clientId} className="flex items-center gap-2 bg-[#F7F8FA] rounded-xl p-2">
                  {/* Nom option */}
                  <input
                    value={o.name}
                    onChange={(e) => onUpdateOption(o.clientId, { name: e.target.value })}
                    placeholder="Ex : Saignant"
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-white border border-[#E5E7EB] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
                  />
                  {/* Price delta */}
                  <div className="relative w-24 flex-shrink-0">
                    <input
                      type="number"
                      step={0.5}
                      value={o.priceDelta}
                      onChange={(e) => onUpdateOption(o.clientId, { priceDelta: parseFloat(e.target.value) || 0 })}
                      className={cn(
                        'w-full px-2 py-2 pr-10 rounded-lg bg-white border border-[#E5E7EB] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30',
                        o.priceDelta > 0 ? 'text-[#C84B31]' : o.priceDelta < 0 ? 'text-green-600' : 'text-[#111828]'
                      )}
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#99A1AF]">
                      MAD
                    </span>
                  </div>
                  {/* Toggle dispo */}
                  <button
                    type="button"
                    onClick={() => onUpdateOption(o.clientId, { isAvailable: !o.isAvailable })}
                    className={cn(
                      'relative w-9 h-5 rounded-full transition-all duration-200 flex-shrink-0',
                      o.isAvailable ? 'bg-green-400' : 'bg-[#99A1AF]/30'
                    )}
                    title={o.isAvailable ? 'Disponible — cliquer pour désactiver' : 'Indisponible'}
                  >
                    <span className={cn('absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200',
                      o.isAvailable ? 'left-4' : 'left-0.5')} />
                  </button>
                  {/* Supprimer option */}
                  <button
                    onClick={() => onRemoveOption(o.clientId)}
                    className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center text-[#99A1AF] hover:text-red-500 flex-shrink-0"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
            {/* Aperçu prix par option (discret) */}
            {g.options.some((o) => o.priceDelta !== 0) && (
              <p className="text-[10px] text-[#99A1AF] mt-1.5 leading-snug">
                💡 Un supplément positif sera ajouté au prix de base du plat.
                Négatif = remise (ex : &minus;5 MAD si le client choisit une salade à la place des frites).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function formatCount(n: number) {
  return n === 0 ? 'aucun groupe' : `${n} groupe${n > 1 ? 's' : ''}`
}

// Évite un warning inutilisé sur formatPrice — on le garde pour usage futur
// (prévu : aperçu live "prix final avec extras" côté UI manager).
export const __unused = formatPrice
