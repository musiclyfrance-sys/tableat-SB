'use client'
import { useState, useRef, useCallback, useEffect } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'
import { useRestaurant } from '@/hooks/useRestaurant'
import {
  getMenuDataAction,
  toggleDishAvailabilityAction,
  createCategoryAction,
  createDishAction,
  updateDishAction,
  deleteDishAction,
  deleteCategoryAction,
  updateCategoryAction,
  reorderCategoriesAction,
  reorderDishesAction,
} from './actions'
import { uploadDishPhotoAction, uploadCategoryPhotoAction } from './storage-actions'
import DishModifiersDrawer from './DishModifiersDrawer'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type Tag = 'vege' | 'spicy'

type Dish = {
  id: string
  name: string
  description: string
  price: number
  available: boolean
  isNew: boolean
  tags: Tag[]
  photoUrl: string | null
}

type Category = {
  id: string
  name: string
  imageUrl: string | null
  emoji: string | null // conservé pour rétro-compat DB — plus affiché nulle part
  isActive: boolean
  dishes: Dish[]
}

const MAX_MB = 5
const MAX_BYTES = MAX_MB * 1024 * 1024

// ── Gradient fallback pour une section sans photo ────────────────────────────
// Utilise un hash stable sur l'id pour que la couleur ne change pas entre
// chaque render — évite le flash de recoloration au reload.
function fallbackGradient(id: string) {
  const palette = [
    'from-[#C84B31] to-[#8A2D17]',      // terracotta Tableat
    'from-[#1F7A5A] to-[#114734]',      // vert cèdre
    'from-[#B27B2E] to-[#6E4A15]',      // ocre safran
    'from-[#2F4858] to-[#1A2A33]',      // bleu minuit
    'from-[#8E3B46] to-[#55212A]',      // bordeaux
    'from-[#6B3E9A] to-[#3F2462]',      // aubergine
  ]
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return palette[h % palette.length]
}

// ── Modal Ajouter une section ───────────────────────────────────────────────
function AddSectionModal({ onAdd, onClose }: {
  onAdd: (name: string, photoFile: File | null) => Promise<{ success?: boolean; error?: string }>
  onClose: () => void
}) {
  const [name, setName]           = useState('')
  const [photoUrl, setPhotoUrl]   = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const fileRef                   = useRef<HTMLInputElement>(null)

  const handleFile = (file: File) => {
    setPhotoError(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setPhotoError('Format non supporté. JPG, PNG ou WEBP.'); return }
    if (file.size > MAX_BYTES) { setPhotoError(`Trop lourd (max ${MAX_MB} Mo).`); return }
    setPhotoFile(file)
    setPhotoUrl(URL.createObjectURL(file))
  }

  const handleCreate = async () => {
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    const result = await onAdd(name.trim(), photoFile)
    setLoading(false)
    if (result.success) {
      onClose()
    } else {
      setError(result.error ?? 'Erreur inconnue. Réessaie.')
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40" onClick={() => !loading && onClose()} />
      <div className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-white rounded-2xl z-50 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-base font-bold text-[#111828] mb-4">Nouvelle section</h2>
        <div className="flex flex-col gap-5">
          {/* Nom */}
          <div>
            <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1.5">Nom de la section *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              placeholder="Ex : Plats principaux"
              className="w-full px-4 py-3 rounded-xl border border-[#F0F1F3] text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
            />
          </div>

          {/* Photo */}
          <div>
            <label className="block text-xs font-semibold text-[#99A1AF] uppercase tracking-wide mb-1.5">Photo de la section</label>
            <div
              onClick={() => fileRef.current?.click()}
              className={cn(
                'relative w-full aspect-[16/9] rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden flex items-center justify-center transition-all',
                photoUrl ? 'border-transparent' : 'border-[#99A1AF]/30 bg-[#F7F8FA] hover:border-[#C84B31]/50'
              )}
            >
              {photoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl} alt="Aperçu" className="w-full h-full object-cover" />
                  <button onClick={(e) => { e.stopPropagation(); setPhotoFile(null); setPhotoUrl(null) }}
                    className="absolute top-3 right-3 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow">
                    <svg className="w-3.5 h-3.5 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </>
              ) : (
                <div className="text-center p-4">
                  <svg className="w-8 h-8 text-[#99A1AF] mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-xs font-semibold text-[#111828]">Cliquez pour ajouter une photo</p>
                  <p className="text-[10px] text-[#99A1AF] mt-0.5">Format paysage recommandé · 1600×900 px · JPG/PNG · max {MAX_MB} Mo</p>
                </div>
              )}
            </div>
            {photoError && <p className="text-xs text-[#C84B31] mt-1.5">{photoError}</p>}
            <p className="text-[11px] text-[#99A1AF] mt-1.5 leading-relaxed">
              Conseil : privilégie une photo lumineuse et gourmande — elle sera affichée en grand sur l'écran client juste après l'accueil.
            </p>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <p className="text-xs text-red-600 font-medium">❌ {error}</p>
            </div>
          )}
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} disabled={loading} className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA] disabled:opacity-40">
            Annuler
          </button>
          <button
            disabled={!name.trim() || loading}
            onClick={handleCreate}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {loading && <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            {loading ? 'Création…' : 'Créer'}
          </button>
        </div>
      </div>
    </>
  )
}

// ── Modal Modifier la photo d'une section ───────────────────────────────────
function EditSectionPhotoModal({ category, onSave, onClose }: {
  category: Category
  onSave: (catId: string, photoFile: File | null, removed: boolean) => Promise<void>
  onClose: () => void
}) {
  const [photoUrl, setPhotoUrl]     = useState<string | null>(category.imageUrl)
  const [photoFile, setPhotoFile]   = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [loading, setLoading]       = useState(false)
  const [removed, setRemoved]       = useState(false)
  const fileRef                     = useRef<HTMLInputElement>(null)

  const handleFile = (file: File) => {
    setPhotoError(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setPhotoError('Format non supporté. JPG, PNG ou WEBP.'); return }
    if (file.size > MAX_BYTES) { setPhotoError(`Trop lourd (max ${MAX_MB} Mo).`); return }
    setPhotoFile(file)
    setPhotoUrl(URL.createObjectURL(file))
    setRemoved(false)
  }

  const handleRemove = () => {
    setPhotoFile(null)
    setPhotoUrl(null)
    setRemoved(true)
  }

  const handleSave = async () => {
    setLoading(true)
    await onSave(category.id, photoFile, removed)
    setLoading(false)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40" onClick={() => !loading && onClose()} />
      <div className="fixed inset-x-4 top-1/2 -translate-y-1/2 md:inset-x-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:w-full md:max-w-md bg-white rounded-2xl z-50 shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-base font-bold text-[#111828] mb-1">Photo de la section</h2>
        <p className="text-xs text-[#99A1AF] mb-5">{category.name}</p>
        <div className="flex flex-col gap-4">
          <div
            onClick={() => fileRef.current?.click()}
            className={cn(
              'relative w-full aspect-[16/9] rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden flex items-center justify-center transition-all',
              photoUrl ? 'border-transparent' : 'border-[#99A1AF]/30 bg-[#F7F8FA] hover:border-[#C84B31]/50'
            )}
          >
            {photoUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl} alt={category.name} className="w-full h-full object-cover" />
                <button onClick={(e) => { e.stopPropagation(); handleRemove() }}
                  className="absolute top-3 right-3 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow">
                  <svg className="w-3.5 h-3.5 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </>
            ) : (
              <div className="text-center p-4">
                <svg className="w-8 h-8 text-[#99A1AF] mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-xs font-semibold text-[#111828]">Cliquez pour ajouter une photo</p>
                <p className="text-[10px] text-[#99A1AF] mt-0.5">1600×900 px · JPG/PNG · max {MAX_MB} Mo</p>
              </div>
            )}
          </div>
          {photoError && <p className="text-xs text-[#C84B31]">{photoError}</p>}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} disabled={loading} className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA] disabled:opacity-40">
            Annuler
          </button>
          <button onClick={handleSave} disabled={loading}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-40 flex items-center justify-center gap-2">
            {loading && <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            {loading ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </>
  )
}

// ── Modal Ajouter un plat ───────────────────────────────────────────────────
function AddDishModal({ categories, onAdd, onClose }: {
  categories: Category[]
  onAdd: (catId: string, dish: Dish, photoFile: File | null) => Promise<{ success?: boolean; error?: string }>
  onClose: () => void
}) {
  const [catId, setCatId]     = useState(categories[0]?.id ?? '')
  const [name, setName]       = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice]     = useState('')
  const [tags, setTags]       = useState<Tag[]>([])
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File) => {
    setPhotoError(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setPhotoError('Format non supporté. JPG ou PNG.'); return }
    if (file.size > MAX_BYTES) { setPhotoError(`Trop lourd (max ${MAX_MB} Mo).`); return }
    setPhotoFile(file)
    setPhotoUrl(URL.createObjectURL(file))
  }

  const toggleTag = (tag: Tag) =>
    setTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag])

  const handleSubmit = async () => {
    if (!name.trim() || !price || parseFloat(price) <= 0) return
    if (!catId) { setError('Crée d\'abord une section avant d\'ajouter un plat.'); return }
    setLoading(true)
    setError(null)
    const newDish: Dish = {
      id: 'd' + Math.random().toString(36).substring(2, 9),
      name: name.trim(),
      description: description.trim(),
      price: parseFloat(price),
      available: true,
      isNew: true,
      tags,
      photoUrl,
    }
    const result = await onAdd(catId, newDish, photoFile)
    setLoading(false)
    if (result.success) {
      onClose()
    } else {
      setError(result.error ?? 'Erreur inconnue. Réessaie.')
    }
  }

  return (
    <>
      <div className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F7F8FA]">
          <h2 className="text-base font-bold text-[#111828]">Ajouter un plat</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center">
            <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-5">
          {/* Choix de la section */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Section *</label>
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Photo */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Photo du plat</label>
            <div
              onClick={() => fileRef.current?.click()}
              className={cn(
                'w-full aspect-square rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden flex items-center justify-center transition-all',
                photoUrl ? 'border-transparent' : 'border-[#99A1AF]/30 bg-[#F7F8FA] hover:border-[#C84B31]/50'
              )}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="Aperçu" className="w-full h-full object-cover" />
              ) : (
                <div className="text-center p-4">
                  <svg className="w-8 h-8 text-[#99A1AF] mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="text-xs font-semibold text-[#111828]">Cliquez pour ajouter une photo</p>
                  <p className="text-[10px] text-[#99A1AF] mt-0.5">2000×2000 px recommandé · max 5 Mo</p>
                </div>
              )}
            </div>
            {photoError && <p className="text-xs text-[#C84B31] mt-1">{photoError}</p>}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          </div>

          {/* Nom */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Nom du plat *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex : Tajine agneau pruneaux"
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={160}
              placeholder="Ingrédients, mode de cuisson…"
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 resize-none"
            />
            <p className="text-xs text-[#99A1AF] mt-1 text-right">{description.length}/160</p>
          </div>

          {/* Prix */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Prix (MAD) *</label>
            <div className="relative">
              <input
                type="number"
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-3 pr-16 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#99A1AF]">MAD</span>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-3">Icônes</label>
            <div className="flex gap-3">
              {([
                { id: 'vege' as Tag, emoji: '🌿', label: 'Végétarien' },
                { id: 'spicy' as Tag, emoji: '🔥', label: 'Épicé' },
              ]).map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all',
                    tags.includes(tag.id)
                      ? 'border-[#C84B31] bg-[#C84B31]/5 text-[#111828]'
                      : 'border-[#F7F8FA] bg-[#F7F8FA] text-[#99A1AF]'
                  )}
                >
                  <span>{tag.emoji}</span>
                  {tag.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="px-6 pb-2">
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <p className="text-xs text-red-600 font-medium">❌ {error}</p>
            </div>
          </div>
        )}

        <div className="px-6 py-5 border-t border-[#F7F8FA] flex gap-3 bg-white">
          <button onClick={onClose} disabled={loading} className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA] disabled:opacity-40">
            Annuler
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || !price || parseFloat(price) <= 0 || loading}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading && <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            {loading ? 'Ajout…' : 'Ajouter'}
          </button>
        </div>
      </div>
    </>
  )
}

// ── Drawer modification plat ────────────────────────────────────────────────
function DishDrawer({ dish, catId, onSave, onClose }: {
  dish: Dish; catId: string; onSave: (catId: string, updated: Dish, photoFile: File | null) => void; onClose: () => void
}) {
  const [form, setForm] = useState<Dish>({ ...dish })
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [modifiersOpen, setModifiersOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((file: File) => {
    setPhotoError(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setPhotoError('Format non supporté. Utilisez JPG ou PNG.'); return }
    if (file.size > MAX_BYTES) { setPhotoError(`Fichier trop lourd. Maximum ${MAX_MB} Mo.`); return }
    setPhotoFile(file)
    setForm((f) => ({ ...f, photoUrl: URL.createObjectURL(file) }))
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const file = e.dataTransfer.files[0]; if (file) handleFile(file)
  }, [handleFile])

  const toggleTag = (tag: Tag) =>
    setForm((f) => ({ ...f, tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag] }))

  return (
    <>
      <div className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 flex flex-col shadow-2xl shadow-[#111828]/20">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F7F8FA]">
          <h2 className="text-base font-bold text-[#111828]">Modifier le plat</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10">
            <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">
          {/* Photo */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Photo du plat</label>
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              className={cn(
                'relative w-full aspect-square rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden transition-all duration-200',
                isDragging ? 'border-[#C84B31] bg-[#C84B31]/5 scale-[1.01]'
                  : form.photoUrl ? 'border-transparent'
                  : 'border-[#99A1AF]/30 bg-[#F7F8FA] hover:border-[#C84B31]/50'
              )}
            >
              {form.photoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.photoUrl} alt={form.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-[#111828]/0 hover:bg-[#111828]/40 transition-all flex items-center justify-center group">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-[#111828] text-xs font-semibold px-3 py-2 rounded-xl">Changer la photo</span>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); setForm((f) => ({ ...f, photoUrl: null })) }}
                    className="absolute top-3 right-3 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow">
                    <svg className="w-3.5 h-3.5 text-[#111828]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <div className="w-12 h-12 bg-[#99A1AF]/10 rounded-2xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111828]">Cliquez ou glissez une photo</p>
                    <p className="text-xs text-[#99A1AF] mt-1">2000×2000 px recommandé · JPG ou PNG · max {MAX_MB} Mo</p>
                  </div>
                </div>
              )}
            </div>
            {photoError && <p className="mt-2 text-xs text-[#C84B31]">{photoError}</p>}
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
          </div>

          {/* Nom */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Nom du plat *</label>
            <input type="text" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30" />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Description</label>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3} maxLength={160}
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 resize-none" />
            <p className="text-xs text-[#99A1AF] mt-1 text-right">{form.description.length} / 160</p>
          </div>

          {/* Prix */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Prix (MAD) *</label>
            <div className="relative">
              <input type="number" min={1} value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
                className="w-full px-4 py-3 pr-16 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30" />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#99A1AF]">MAD</span>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-3">Icônes</label>
            <div className="flex gap-3">
              {([
                { id: 'vege' as Tag, emoji: '🌿', label: 'Végétarien' },
                { id: 'spicy' as Tag, emoji: '🔥', label: 'Épicé' },
              ]).map((tag) => (
                <button key={tag.id} type="button" onClick={() => toggleTag(tag.id)}
                  className={cn('flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all',
                    form.tags.includes(tag.id) ? 'border-[#C84B31] bg-[#C84B31]/5 text-[#111828]' : 'border-[#F7F8FA] bg-[#F7F8FA] text-[#99A1AF]')}>
                  <span>{tag.emoji}</span>{tag.label}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-3">
            {[
              { key: 'available', label: 'Plat disponible', sub: 'Désactivez si le plat est en rupture', color: 'bg-green-400' },
              { key: 'isNew', label: 'Badge "Nouveau"', sub: 'Affiche un badge rouge sur la carte client', color: 'bg-[#C84B31]' },
            ].map((opt) => (
              <div key={opt.key} className="flex items-center justify-between bg-[#F7F8FA] rounded-xl px-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#111828]">{opt.label}</p>
                  <p className="text-xs text-[#99A1AF] mt-0.5">{opt.sub}</p>
                </div>
                <button type="button" onClick={() => setForm((f) => ({ ...f, [opt.key]: !f[opt.key as keyof Dish] }))}
                  className={cn('relative w-11 h-6 rounded-full transition-all duration-200 flex-shrink-0', form[opt.key as keyof Dish] ? opt.color : 'bg-[#99A1AF]/30')}>
                  <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200', form[opt.key as keyof Dish] ? 'left-6' : 'left-1')} />
                </button>
              </div>
            ))}
          </div>

          {/* Personnalisation du plat — ouvre le drawer modifiers */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Personnalisation du plat</label>
            <button
              type="button"
              onClick={() => setModifiersOpen(true)}
              disabled={!dish.id}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 border-dashed border-[#99A1AF]/30 hover:border-[#C84B31]/50 hover:bg-[#C84B31]/[0.02] transition-all text-left disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <div className="w-9 h-9 rounded-xl bg-[#C84B31]/10 flex items-center justify-center flex-shrink-0">
                <svg className="w-4 h-4 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#111828]">Groupes de choix</p>
                <p className="text-xs text-[#99A1AF] mt-0.5">Cuisson, accompagnement, extras avec supplément…</p>
              </div>
              <svg className="w-4 h-4 text-[#99A1AF] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            {!dish.id && (
              <p className="text-[10px] text-[#99A1AF] mt-1.5">Enregistrez d'abord le plat pour pouvoir ajouter des options.</p>
            )}
          </div>
        </div>

        <div className="px-6 py-5 border-t border-[#F7F8FA] flex gap-3 bg-white">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA]">
            Annuler
          </button>
          <button onClick={() => { onSave(catId, form, photoFile); onClose() }}
            disabled={!form.name.trim() || form.price <= 0}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 disabled:opacity-40 disabled:cursor-not-allowed">
            Enregistrer
          </button>
        </div>
      </div>

      {/* Drawer modifiers — overlay au-dessus du DishDrawer (z-[60]/z-[70]) */}
      {modifiersOpen && dish.id && (
        <DishModifiersDrawer
          dishId={dish.id}
          dishName={form.name || dish.name}
          onClose={() => setModifiersOpen(false)}
        />
      )}
    </>
  )
}

// ── Handle drag-and-drop ───────────────────────────────────────────────────
// Icône 6 points standard visible sur le côté de l'en-tête. Sur desktop, apparaît
// au hover ; sur mobile (tablette tactile manager), toujours visible.
function DragHandle({ listeners, attributes, className }: {
  listeners: any
  attributes: any
  className?: string
}) {
  return (
    <button
      {...attributes}
      {...listeners}
      type="button"
      aria-label="Glisser pour réorganiser"
      className={cn(
        'touch-none cursor-grab active:cursor-grabbing flex-shrink-0 w-7 h-7 rounded-lg text-[#99A1AF] hover:text-[#111828] hover:bg-[#F7F8FA] flex items-center justify-center transition-colors md:opacity-0 md:group-hover:opacity-100 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30',
        className
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <circle cx="6" cy="5" r="1.5" />
        <circle cx="6" cy="10" r="1.5" />
        <circle cx="6" cy="15" r="1.5" />
        <circle cx="14" cy="5" r="1.5" />
        <circle cx="14" cy="10" r="1.5" />
        <circle cx="14" cy="15" r="1.5" />
      </svg>
    </button>
  )
}

// ── Dish draggable ─────────────────────────────────────────────────────────
function SortableDish({
  dish, catId, catIsActive,
  onToggleAvailable, onEdit, onDelete,
}: {
  dish: Dish
  catId: string
  catIsActive: boolean
  onToggleAvailable: (catId: string, dishId: string) => void
  onEdit: (catId: string, dish: Dish) => void
  onDelete: (catId: string, dishId: string, name: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: dish.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex items-center gap-2 md:gap-3 px-4 md:px-6 py-4 transition-colors bg-white',
        (!dish.available || !catIsActive) && 'opacity-50',
        isDragging && 'shadow-lg rounded-xl'
      )}
    >
      {/* Drag handle */}
      <DragHandle listeners={listeners} attributes={attributes} />

      {/* Toggle disponibilité */}
      <button
        onClick={() => onToggleAvailable(catId, dish.id)}
        className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0',
          dish.available ? 'bg-green-400' : 'bg-[#99A1AF]/30')}
        type="button"
      >
        <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200',
          dish.available ? 'left-5' : 'left-1')} />
      </button>

      {/* Miniature */}
      <div className="w-10 h-10 rounded-xl bg-[#F7F8FA] flex-shrink-0 overflow-hidden border border-[#99A1AF]/10">
        {dish.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dish.photoUrl} alt={dish.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-4 h-4 text-[#99A1AF]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
      </div>

      {/* Infos */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-[#111828]">{dish.name}</p>
          {dish.isNew && <span className="text-[10px] font-bold bg-[#C84B31] text-white px-1.5 py-0.5 rounded-full">NOUVEAU</span>}
          {dish.tags.includes('vege') && <span title="Végétarien" className="text-sm">🌿</span>}
          {dish.tags.includes('spicy') && <span title="Épicé" className="text-sm">🔥</span>}
        </div>
        <p className="text-xs text-[#99A1AF] mt-0.5 truncate">{dish.description}</p>
      </div>

      {/* Prix */}
      <span className="text-sm font-bold text-[#111828] flex-shrink-0">{formatPrice(dish.price)}</span>

      {/* Bouton modifier — toujours visible */}
      <button
        onClick={() => onEdit(catId, dish)}
        className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#F7F8FA] hover:bg-[#C84B31]/10 flex items-center justify-center transition-colors"
        title="Modifier le plat"
      >
        <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      </button>

      {/* Bouton supprimer */}
      <button
        onClick={() => onDelete(catId, dish.id, dish.name)}
        className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#F7F8FA] hover:bg-red-50 flex items-center justify-center transition-colors"
        title="Supprimer le plat"
      >
        <svg className="w-3.5 h-3.5 text-[#99A1AF] hover:text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  )
}

// ── Category draggable ────────────────────────────────────────────────────
function SortableCategory({
  cat, isOpen, renamingCatId, renameValue,
  onToggleOpen, onStartRename, onRenameChange, onRenameCommit, onRenameCancel,
  onToggleActive, onDelete, onEditPhoto, onAddDishInEmpty,
  onDishDragEnd,
  children,
}: {
  cat: Category
  isOpen: boolean
  renamingCatId: string | null
  renameValue: string
  onToggleOpen: () => void
  onStartRename: () => void
  onRenameChange: (v: string) => void
  onRenameCommit: () => void
  onRenameCancel: () => void
  onToggleActive: () => void
  onDelete: () => void
  onEditPhoto: () => void
  onAddDishInEmpty: () => void
  onDishDragEnd: (event: DragEndEvent) => void
  children: React.ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cat.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    zIndex: isDragging ? 20 : undefined,
  }

  const hasImage = Boolean(cat.imageUrl)

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group bg-white rounded-2xl border-2 overflow-hidden transition-all shadow-sm',
        !cat.isActive && 'opacity-60',
        cat.isActive ? 'border-[#111828]/10' : 'border-[#99A1AF]/20',
        isDragging && 'shadow-2xl ring-2 ring-[#C84B31]/40'
      )}
    >
      <div className={cn('flex items-center gap-2 px-3 md:px-6 py-4 transition-colors', cat.isActive ? 'bg-[#111828]/3 hover:bg-[#111828]/5' : 'bg-[#F7F8FA]/60')}>
        {/* Drag handle */}
        <DragHandle listeners={listeners} attributes={attributes} />

        {/* Main clickable zone (toggle expand) */}
        <button
          onClick={onToggleOpen}
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
        >
          {/* Photo de la section (ou fallback gradient) */}
          <div
            onClick={(e) => { e.stopPropagation(); onEditPhoto() }}
            className={cn(
              'w-14 h-10 md:w-16 md:h-12 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer relative group/photo',
              !hasImage && `bg-gradient-to-br ${fallbackGradient(cat.id)}`
            )}
            title="Cliquez pour changer la photo"
            role="button"
          >
            {hasImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cat.imageUrl!} alt={cat.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-white/80 text-sm font-bold uppercase">
                  {cat.name.slice(0, 2)}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-[#111828]/0 group-hover/photo:bg-[#111828]/45 flex items-center justify-center transition-colors">
              <svg className="w-4 h-4 text-white opacity-0 group-hover/photo:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </div>
          </div>

          <div className="min-w-0">
            {renamingCatId === cat.id ? (
              <input
                autoFocus
                value={renameValue}
                onChange={(e) => onRenameChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onRenameCommit()
                  if (e.key === 'Escape') onRenameCancel()
                }}
                onBlur={onRenameCommit}
                className="text-sm font-bold text-[#111828] border-b-2 border-[#C84B31] outline-none bg-transparent w-full"
              />
            ) : (
              <p className="text-base font-bold text-[#111828] truncate">{cat.name}</p>
            )}
            <p className="text-xs text-[#99A1AF]">{cat.dishes.filter((d) => d.available).length} / {cat.dishes.length} plats actifs</p>
          </div>
        </button>

        {/* Category actions */}
        <div className="flex items-center gap-1 ml-1 flex-shrink-0">
          {/* Rename */}
          <button
            onClick={onStartRename}
            className="w-7 h-7 rounded-lg hover:bg-[#F7F8FA] flex items-center justify-center text-[#99A1AF] hover:text-[#111828] transition-colors"
            title="Renommer la section"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          {/* Toggle actif/inactif */}
          <button
            type="button"
            onClick={onToggleActive}
            className={cn('relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0', cat.isActive ? 'bg-green-400' : 'bg-[#99A1AF]/30')}
            title={cat.isActive ? 'Section visible (cliquer pour masquer)' : 'Section masquée (cliquer pour activer)'}
          >
            <span className={cn('absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200', cat.isActive ? 'left-5' : 'left-1')} />
          </button>
          {/* Delete */}
          <button
            onClick={onDelete}
            className="w-7 h-7 rounded-lg hover:bg-red-50 flex items-center justify-center text-[#99A1AF] hover:text-red-500 transition-colors"
            title="Supprimer la section"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
          {/* Expand/collapse chevron */}
          <button onClick={onToggleOpen} className="w-7 h-7 flex items-center justify-center">
            <svg className={cn('w-4 h-4 text-[#99A1AF] transition-transform duration-200', isOpen ? 'rotate-180' : '')}
              fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-[#F7F8FA]">
          {cat.dishes.length === 0 ? (
            <div className="px-6 py-6 text-center">
              <p className="text-sm text-[#99A1AF]">Aucun plat dans cette section.</p>
              <button onClick={onAddDishInEmpty} className="text-sm text-[#C84B31] font-semibold mt-1 hover:underline">
                Ajouter un plat →
              </button>
            </div>
          ) : (
            <DndContext
              collisionDetection={closestCenter}
              onDragEnd={onDishDragEnd}
            >
              <SortableContext items={cat.dishes.map((d) => d.id)} strategy={verticalListSortingStrategy}>
                <div className="divide-y divide-[#F7F8FA]">
                  {children}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      )}
    </div>
  )
}

// ── Page principale ────────────────────────────────────────────────────────
export default function MenuPage() {
  const { restaurant, loading: loadingRest } = useRestaurant()
  const restaurantId = restaurant?.id ?? ''

  const [categories, setCategories] = useState<Category[]>([])
  const [loadingMenu, setLoadingMenu] = useState(true)
  const [openCats, setOpenCats] = useState<string[]>([])
  const [editing, setEditing] = useState<{ catId: string; dish: Dish } | null>(null)
  const [showAddDish, setShowAddDish] = useState(false)
  const [showAddSection, setShowAddSection] = useState(false)
  const [editingPhotoCat, setEditingPhotoCat] = useState<Category | null>(null)
  const [renamingCatId, setRenamingCatId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')

  // Sensors dnd-kit : activation sur petit mouvement pour ne pas bloquer les clics.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
  )

  const loadMenu = useCallback(async () => {
    if (!restaurantId) { setLoadingMenu(false); return }
    setLoadingMenu(true)
    const data = await getMenuDataAction(restaurantId)
    setCategories(data as Category[])
    setOpenCats((data as Category[]).map((c) => c.id))
    setLoadingMenu(false)
  }, [restaurantId])

  useEffect(() => {
    if (restaurantId) loadMenu()
    else if (!loadingRest) setLoadingMenu(false)
  }, [restaurantId, loadingRest, loadMenu])

  const toggleCategory = (id: string) =>
    setOpenCats((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id])

  const toggleAvailable = async (catId: string, dishId: string) => {
    const cat = categories.find(c => c.id === catId)
    const dish = cat?.dishes.find(d => d.id === dishId)
    if (!dish) return
    const newAvail = !dish.available
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : { ...c, dishes: c.dishes.map((d) => d.id === dishId ? { ...d, available: newAvail } : d) }
    ))
    await toggleDishAvailabilityAction(dishId, newAvail)
  }

  const saveDish = async (catId: string, updated: Dish, photoFile: File | null) => {
    // Upload photo if a new file was selected
    let finalPhotoUrl = updated.photoUrl
    if (photoFile) {
      const fd = new FormData()
      fd.append('file', photoFile)
      const uploaded = await uploadDishPhotoAction(fd)
      if (uploaded) finalPhotoUrl = uploaded
    }
    const dishWithPhoto = { ...updated, photoUrl: finalPhotoUrl }
    // Mise à jour optimiste de l'UI
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : { ...c, dishes: c.dishes.map((d) => d.id === updated.id ? dishWithPhoto : d) }
    ))
    // Persistance en base
    await updateDishAction(updated.id, {
      name: updated.name,
      description: updated.description,
      price: updated.price,
      tags: updated.tags,
      isNew: updated.isNew,
      photo_url: finalPhotoUrl,
    })
  }

  const handleAddDish = async (catId: string, dish: Dish, photoFile: File | null): Promise<{ success?: boolean; error?: string }> => {
    // Upload photo first if provided
    let photoUrl: string | undefined
    if (photoFile) {
      const fd = new FormData()
      fd.append('file', photoFile)
      const uploaded = await uploadDishPhotoAction(fd)
      if (uploaded) photoUrl = uploaded
    }
    const result = await createDishAction(catId, {
      name: dish.name,
      description: dish.description,
      price: dish.price,
      tags: dish.tags,
      isNew: true,
      photo_url: photoUrl,
    })
    if (result.success) await loadMenu()
    return result
  }

  const handleUpdateCategory = async (catId: string, updates: { name?: string; isActive?: boolean; imageUrl?: string | null }) => {
    setCategories((prev) => prev.map((c) => {
      if (c.id !== catId) return c
      return {
        ...c,
        ...(updates.name     !== undefined ? { name: updates.name } : {}),
        ...(updates.isActive !== undefined ? { isActive: updates.isActive } : {}),
        ...('imageUrl' in updates ? { imageUrl: updates.imageUrl ?? null } : {}),
      }
    }))
    await updateCategoryAction(catId, updates)
  }

  const handleSectionPhotoSave = async (catId: string, photoFile: File | null, removed: boolean) => {
    let newUrl: string | null | undefined = undefined
    if (removed) newUrl = null
    else if (photoFile) {
      const fd = new FormData()
      fd.append('file', photoFile)
      const uploaded = await uploadCategoryPhotoAction(fd)
      if (uploaded) newUrl = uploaded
    }
    if (newUrl !== undefined) {
      await handleUpdateCategory(catId, { imageUrl: newUrl })
    }
  }

  const handleAddSection = async (name: string, photoFile: File | null): Promise<{ success?: boolean; error?: string }> => {
    // Upload photo first (optional)
    let imageUrl: string | null = null
    if (photoFile) {
      const fd = new FormData()
      fd.append('file', photoFile)
      const uploaded = await uploadCategoryPhotoAction(fd)
      if (uploaded) imageUrl = uploaded
    }
    const result = await createCategoryAction(name, { imageUrl })
    if (result.success) await loadMenu()
    return result
  }

  const handleDeleteDish = async (catId: string, dishId: string) => {
    setCategories((prev) => prev.map((c) => c.id !== catId ? c : {
      ...c, dishes: c.dishes.filter(d => d.id !== dishId)
    }))
    await deleteDishAction(dishId)
  }

  const handleDeleteCategory = async (catId: string) => {
    setCategories((prev) => prev.filter(c => c.id !== catId))
    await deleteCategoryAction(catId)
  }

  // ── Drag handlers ──────────────────────────────────────────────────────
  const handleCategoryDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = categories.findIndex((c) => c.id === active.id)
    const newIdx = categories.findIndex((c) => c.id === over.id)
    if (oldIdx < 0 || newIdx < 0) return
    const reordered = arrayMove(categories, oldIdx, newIdx)
    setCategories(reordered) // optimistic
    const result = await reorderCategoriesAction(reordered.map((c) => c.id))
    if (result.error) {
      console.error('Reorder categories failed:', result.error)
      // Rollback en rechargeant depuis la base
      await loadMenu()
    }
  }

  const handleDishDragEnd = (catId: string) => async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const cat = categories.find((c) => c.id === catId)
    if (!cat) return
    const oldIdx = cat.dishes.findIndex((d) => d.id === active.id)
    const newIdx = cat.dishes.findIndex((d) => d.id === over.id)
    if (oldIdx < 0 || newIdx < 0) return
    const reorderedDishes = arrayMove(cat.dishes, oldIdx, newIdx)
    // Optimistic
    setCategories((prev) => prev.map((c) => c.id === catId ? { ...c, dishes: reorderedDishes } : c))
    const result = await reorderDishesAction(catId, reorderedDishes.map((d) => d.id))
    if (result.error) {
      console.error('Reorder dishes failed:', result.error)
      await loadMenu()
    }
  }

  const totalDishes = categories.reduce((s, c) => s + c.dishes.length, 0)
  const activeDishes = categories.reduce((s, c) => s + c.dishes.filter((d) => d.available).length, 0)

  const isLoading = loadingRest || loadingMenu

  if (isLoading) {
    return (
      <div className="flex flex-col min-h-full">
        <Header
          title="Gestion du menu"
          subtitle="Chargement…"
        />
        <div className="flex items-center justify-center flex-1 py-32">
          <svg className="animate-spin w-6 h-6 text-[#C84B31]" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col min-h-full">
        <Header
          title="Gestion du menu"
          subtitle={`${activeDishes} plats actifs · ${totalDishes - activeDishes} désactivés`}
        />

        <div className="p-4 md:p-8">
          {/* Barre d'actions */}
          <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-green-50 border border-green-200 px-3 py-1.5 rounded-lg">
                <span className="w-2 h-2 bg-green-400 rounded-full" />
                <span className="text-xs font-semibold text-green-700">{activeDishes} actifs</span>
              </div>
              <div className="flex items-center gap-1.5 bg-[#F7F8FA] border border-[#99A1AF]/20 px-3 py-1.5 rounded-lg">
                <span className="w-2 h-2 bg-[#99A1AF]/40 rounded-full" />
                <span className="text-xs font-semibold text-[#99A1AF]">{totalDishes - activeDishes} désactivés</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAddSection(true)}
                className="flex items-center gap-2 bg-white border border-[#99A1AF]/20 text-[#111828] px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#F7F8FA] transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span className="hidden sm:inline">Nouvelle section</span>
                <span className="sm:hidden">Section</span>
              </button>
              <div className="relative group">
                <button
                  onClick={() => categories.length > 0 && setShowAddDish(true)}
                  disabled={categories.length === 0}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                    categories.length > 0
                      ? 'bg-[#C84B31] text-white hover:bg-[#C84B31]/90'
                      : 'bg-[#99A1AF]/20 text-[#99A1AF] cursor-not-allowed'
                  )}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="hidden sm:inline">Ajouter un plat</span>
                  <span className="sm:hidden">Plat</span>
                </button>
                {categories.length === 0 && (
                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10">
                    <div className="bg-[#111828] text-white text-xs font-medium px-3 py-2 rounded-xl whitespace-nowrap shadow-lg">
                      Créez d'abord une section
                      <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#111828]" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Hint drag-and-drop (une seule fois, discret) */}
          {categories.length > 1 && (
            <div className="mb-4 flex items-center gap-2 text-xs text-[#99A1AF]">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                <circle cx="6" cy="5" r="1.5" />
                <circle cx="6" cy="10" r="1.5" />
                <circle cx="6" cy="15" r="1.5" />
                <circle cx="14" cy="5" r="1.5" />
                <circle cx="14" cy="10" r="1.5" />
                <circle cx="14" cy="15" r="1.5" />
              </svg>
              <span>Glissez les poignées pour réorganiser sections et plats — l'ordre sera celui vu par les clients.</span>
            </div>
          )}

          {/* Catégories (drag-and-drop) */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleCategoryDragEnd}
          >
            <SortableContext items={categories.map((c) => c.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-4">
                {categories.map((cat) => {
                  const isOpen = openCats.includes(cat.id)
                  return (
                    <SortableCategory
                      key={cat.id}
                      cat={cat}
                      isOpen={isOpen}
                      renamingCatId={renamingCatId}
                      renameValue={renameValue}
                      onToggleOpen={() => toggleCategory(cat.id)}
                      onStartRename={() => { setRenamingCatId(cat.id); setRenameValue(cat.name) }}
                      onRenameChange={setRenameValue}
                      onRenameCommit={() => {
                        if (renameValue.trim() && renameValue.trim() !== cat.name) {
                          handleUpdateCategory(cat.id, { name: renameValue.trim() })
                        }
                        setRenamingCatId(null)
                      }}
                      onRenameCancel={() => setRenamingCatId(null)}
                      onToggleActive={() => handleUpdateCategory(cat.id, { isActive: !cat.isActive })}
                      onDelete={() => {
                        if (window.confirm(`Supprimer la section "${cat.name}" et tous ses plats ? Cette action est irréversible.`)) {
                          handleDeleteCategory(cat.id)
                        }
                      }}
                      onEditPhoto={() => setEditingPhotoCat(cat)}
                      onAddDishInEmpty={() => setShowAddDish(true)}
                      onDishDragEnd={handleDishDragEnd(cat.id)}
                    >
                      {cat.dishes.map((dish) => (
                        <SortableDish
                          key={dish.id}
                          dish={dish}
                          catId={cat.id}
                          catIsActive={cat.isActive}
                          onToggleAvailable={toggleAvailable}
                          onEdit={(cId, d) => setEditing({ catId: cId, dish: d })}
                          onDelete={(cId, dId, name) => {
                            if (window.confirm(`Supprimer "${name}" ? Cette action est irréversible.`)) {
                              handleDeleteDish(cId, dId)
                            }
                          }}
                        />
                      ))}
                    </SortableCategory>
                  )
                })}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      </div>

      {/* Modals */}
      {showAddSection && (
        <AddSectionModal onAdd={handleAddSection} onClose={() => setShowAddSection(false)} />
      )}
      {showAddDish && (
        <AddDishModal categories={categories} onAdd={handleAddDish} onClose={() => setShowAddDish(false)} />
      )}
      {editing && (
        <DishDrawer dish={editing.dish} catId={editing.catId} onSave={saveDish} onClose={() => setEditing(null)} />
      )}
      {editingPhotoCat && (
        <EditSectionPhotoModal
          category={editingPhotoCat}
          onSave={handleSectionPhotoSave}
          onClose={() => setEditingPhotoCat(null)}
        />
      )}
    </>
  )
}
