'use client'
import { useState, useRef, useCallback } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

type Tag = 'vege' | 'spicy'

type Dish = {
  id: string
  name: string
  description: string
  price: number
  available: boolean
  isNew: boolean
  tags: Tag[]
  photoUrl: string | null   // URL locale (ObjectURL) ou URL distante
}

type Category = {
  id: string
  name: string
  emoji: string
  dishes: Dish[]
}

const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'c1', name: 'Entrées', emoji: '🥗',
    dishes: [
      { id: 'd1', name: 'Salade marocaine', description: 'Tomates, concombres, poivrons, olives, huile d\'argan', price: 45, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd2', name: 'Harira', description: 'Soupe traditionnelle aux lentilles, pois chiches et épices', price: 35, available: true, isNew: false, tags: ['vege', 'spicy'], photoUrl: null },
      { id: 'd3', name: 'Briouates au fromage', description: 'Feuilletés croustillants fromage frais et herbes', price: 55, available: false, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd4', name: 'Soupe de lentilles', description: 'Lentilles corail, cumin, citron confit', price: 45, available: true, isNew: true, tags: ['vege'], photoUrl: null },
    ],
  },
  {
    id: 'c2', name: 'Plats principaux', emoji: '🍲',
    dishes: [
      { id: 'd5', name: 'Tajine agneau pruneaux', description: 'Agneau braisé lentement, pruneaux, amandes, cannelle', price: 120, available: true, isNew: false, tags: ['spicy'], photoUrl: null },
      { id: 'd6', name: 'Couscous royal', description: 'Semoule fine, légumes de saison, merguez, poulet et agneau', price: 140, available: true, isNew: false, tags: [], photoUrl: null },
      { id: 'd7', name: 'Pastilla au poulet', description: 'Feuilleté amandes, pigeons, cannelle et sucre glace', price: 130, available: true, isNew: false, tags: [], photoUrl: null },
      { id: 'd8', name: 'Mechoui d\'agneau', description: 'Épaule d\'agneau rôtie au four de braise, cumin, sel de fès', price: 180, available: true, isNew: false, tags: [], photoUrl: null },
      { id: 'd9', name: 'Tajine de légumes', description: 'Légumes du marché, safran, préserves de citron', price: 95, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd10', name: 'Brochettes de kefta', description: 'Kefta maison, épices, oignons, cumin et persil', price: 85, available: true, isNew: true, tags: ['spicy'], photoUrl: null },
    ],
  },
  {
    id: 'c3', name: 'Boissons', emoji: '🫖',
    dishes: [
      { id: 'd11', name: 'Thé à la menthe', description: 'Thé vert, menthe fraîche, sucre cristal', price: 30, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd12', name: 'Jus d\'orange frais', description: 'Oranges pressées du Souss à la minute', price: 32, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd13', name: 'Eau minérale 1L', description: 'Sidi Ali ou Aïn Sais', price: 16, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd14', name: 'Coca-Cola', description: '33cl', price: 20, available: true, isNew: false, tags: [], photoUrl: null },
    ],
  },
  {
    id: 'c4', name: 'Desserts', emoji: '🍮',
    dishes: [
      { id: 'd15', name: 'Bastilla sucrée', description: 'Feuilleté amandes, lait caillé, fleur d\'oranger', price: 70, available: true, isNew: false, tags: ['vege'], photoUrl: null },
      { id: 'd16', name: 'Cornes de gazelle', description: 'Pâte amandier, cannelle, eau de fleur d\'oranger', price: 45, available: true, isNew: false, tags: ['vege'], photoUrl: null },
    ],
  },
]

const MAX_MB = 5
const MAX_BYTES = MAX_MB * 1024 * 1024

// ── Composant drawer d'édition ─────────────────────────────────────────────
function DishDrawer({
  dish,
  catId,
  onSave,
  onClose,
}: {
  dish: Dish
  catId: string
  onSave: (catId: string, updated: Dish) => void
  onClose: () => void
}) {
  const [form, setForm] = useState<Dish>({ ...dish })
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((file: File) => {
    setPhotoError(null)

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Format non supporté. Utilisez JPG ou PNG.')
      return
    }
    if (file.size > MAX_BYTES) {
      setPhotoError(`Fichier trop lourd (${(file.size / 1024 / 1024).toFixed(1)} Mo). Maximum ${MAX_MB} Mo.`)
      return
    }

    const url = URL.createObjectURL(file)
    setForm((f) => ({ ...f, photoUrl: url }))
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const toggleTag = (tag: Tag) => {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }))
  }

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 bg-[#111828]/40 backdrop-blur-sm z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white z-50 flex flex-col shadow-2xl shadow-[#111828]/20">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F7F8FA]">
          <h2 className="text-base font-bold text-[#111828]">Modifier le plat</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-[#F7F8FA] flex items-center justify-center hover:bg-[#99A1AF]/10 transition-colors"
          >
            <svg className="w-4 h-4 text-[#99A1AF]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Scroll area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-6">

          {/* Photo */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Photo du plat</label>

            {/* Zone de drop / preview */}
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              className={cn(
                'relative w-full aspect-square rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden transition-all duration-200',
                isDragging
                  ? 'border-[#C84B31] bg-[#C84B31]/5 scale-[1.01]'
                  : form.photoUrl
                  ? 'border-transparent'
                  : 'border-[#99A1AF]/30 bg-[#F7F8FA] hover:border-[#C84B31]/50 hover:bg-[#C84B31]/3'
              )}
            >
              {form.photoUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.photoUrl}
                    alt={form.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Overlay hover pour remplacer */}
                  <div className="absolute inset-0 bg-[#111828]/0 hover:bg-[#111828]/40 transition-all duration-200 flex items-center justify-center group">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-white text-[#111828] text-xs font-semibold px-3 py-2 rounded-xl">
                      Changer la photo
                    </span>
                  </div>
                  {/* Bouton supprimer */}
                  <button
                    onClick={(e) => { e.stopPropagation(); setForm((f) => ({ ...f, photoUrl: null })) }}
                    className="absolute top-3 right-3 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-white transition-colors"
                  >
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
                    <p className="text-xs text-[#99A1AF] mt-1">JPG ou PNG · max {MAX_MB} Mo</p>
                  </div>
                </div>
              )}
            </div>

            {/* Erreur photo */}
            {photoError && (
              <p className="mt-2 text-xs text-[#C84B31] flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
                {photoError}
              </p>
            )}

            {/* Recommandations */}
            <div className="mt-3 bg-[#F7F8FA] rounded-xl p-3.5 flex flex-col gap-1.5">
              <p className="text-xs font-semibold text-[#111828] mb-0.5">📸 Conseils pour une belle photo</p>
              {[
                { icon: '📐', text: 'Taille idéale : 2 000 × 2 000 px (carré)' },
                { icon: '💡', text: 'Lumière naturelle ou fond blanc — évitez les ombres fortes' },
                { icon: '🍽️', text: 'Photo du dessus ou légèrement de côté, plat centré' },
                { icon: '⚖️', text: `Poids max ${MAX_MB} Mo — JPG recommandé pour les photos` },
              ].map((tip, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-sm flex-shrink-0">{tip.icon}</span>
                  <p className="text-xs text-[#99A1AF]">{tip.text}</p>
                </div>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
            />
          </div>

          {/* Nom */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Nom du plat *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all"
              placeholder="Ex : Tajine agneau pruneaux"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              maxLength={160}
              className="w-full px-4 py-3 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] placeholder-[#99A1AF] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all resize-none"
              placeholder="Ingrédients, mode de cuisson, origine…"
            />
            <p className="text-xs text-[#99A1AF] mt-1 text-right">{form.description.length} / 160</p>
          </div>

          {/* Prix */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-2">Prix (MAD) *</label>
            <div className="relative">
              <input
                type="number"
                min={1}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: parseFloat(e.target.value) || 0 }))}
                className="w-full px-4 py-3 pr-16 rounded-xl border border-[#99A1AF]/20 text-sm text-[#111828] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30 focus:border-[#C84B31]/40 bg-white transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#99A1AF]">MAD</span>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-[#111828] mb-3">Icônes affichées sur le menu</label>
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
                    'flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all duration-150',
                    form.tags.includes(tag.id)
                      ? 'border-[#C84B31] bg-[#C84B31]/5 text-[#111828]'
                      : 'border-[#F7F8FA] bg-[#F7F8FA] text-[#99A1AF] hover:border-[#99A1AF]/30'
                  )}
                >
                  <span>{tag.emoji}</span>
                  {tag.label}
                  {form.tags.includes(tag.id) && (
                    <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Options */}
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
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, [opt.key]: !f[opt.key as keyof Dish] }))}
                  className={cn(
                    'relative w-11 h-6 rounded-full transition-all duration-200 flex-shrink-0',
                    form[opt.key as keyof Dish] ? opt.color : 'bg-[#99A1AF]/30'
                  )}
                >
                  <span className={cn(
                    'absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200',
                    form[opt.key as keyof Dish] ? 'left-6' : 'left-1'
                  )} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Footer sticky */}
        <div className="px-6 py-5 border-t border-[#F7F8FA] flex gap-3 bg-white">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-[#99A1AF]/20 text-sm font-semibold text-[#99A1AF] hover:bg-[#F7F8FA] transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={() => { onSave(catId, form); onClose() }}
            disabled={!form.name.trim() || form.price <= 0}
            className="flex-1 py-3 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#C84B31]/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </>
  )
}

// ── Page principale ────────────────────────────────────────────────────────
export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES)
  const [openCats, setOpenCats] = useState<string[]>(['c1', 'c2', 'c3', 'c4'])
  const [editing, setEditing] = useState<{ catId: string; dish: Dish } | null>(null)

  const toggleCategory = (id: string) =>
    setOpenCats((prev) => prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id])

  const toggleAvailable = (catId: string, dishId: string) => {
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : {
        ...c,
        dishes: c.dishes.map((d) => d.id === dishId ? { ...d, available: !d.available } : d)
      }
    ))
  }

  const saveDish = (catId: string, updated: Dish) => {
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : {
        ...c,
        dishes: c.dishes.map((d) => d.id === updated.id ? updated : d)
      }
    ))
  }

  const totalDishes = categories.reduce((s, c) => s + c.dishes.length, 0)
  const activeDishes = categories.reduce((s, c) => s + c.dishes.filter((d) => d.available).length, 0)

  return (
    <>
      <div className="flex flex-col min-h-full">
        <Header
          title="Gestion du menu"
          subtitle={`${activeDishes} plats actifs · ${totalDishes - activeDishes} désactivés`}
        />

        <div className="p-6 md:p-8">

          {/* Barre d'actions */}
          <div className="flex items-center justify-between mb-6">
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
            <button className="flex items-center gap-2 bg-[#C84B31] text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-[#C84B31]/90 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              Ajouter un plat
            </button>
          </div>

          {/* Catégories */}
          <div className="flex flex-col gap-4">
            {categories.map((cat) => {
              const isOpen = openCats.includes(cat.id)
              return (
                <div key={cat.id} className="bg-white rounded-2xl border border-[#F7F8FA] overflow-hidden">

                  {/* Header catégorie */}
                  <button
                    onClick={() => toggleCategory(cat.id)}
                    className="w-full flex items-center justify-between px-6 py-4 hover:bg-[#F7F8FA]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{cat.emoji}</span>
                      <div className="text-left">
                        <p className="text-sm font-bold text-[#111828]">{cat.name}</p>
                        <p className="text-xs text-[#99A1AF]">{cat.dishes.filter((d) => d.available).length} / {cat.dishes.length} plats actifs</p>
                      </div>
                    </div>
                    <svg
                      className={cn('w-4 h-4 text-[#99A1AF] transition-transform duration-200', isOpen ? 'rotate-180' : '')}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Liste des plats */}
                  {isOpen && (
                    <div className="border-t border-[#F7F8FA]">
                      {cat.dishes.map((dish, di) => (
                        <div
                          key={dish.id}
                          className={cn(
                            'flex items-center gap-4 px-6 py-4 transition-colors group',
                            di < cat.dishes.length - 1 && 'border-b border-[#F7F8FA]',
                            !dish.available && 'opacity-50'
                          )}
                        >
                          {/* Toggle disponibilité */}
                          <button
                            onClick={() => toggleAvailable(cat.id, dish.id)}
                            className={cn(
                              'relative w-10 h-6 rounded-full transition-all duration-200 flex-shrink-0',
                              dish.available ? 'bg-green-400' : 'bg-[#99A1AF]/30'
                            )}
                          >
                            <span className={cn(
                              'absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200',
                              dish.available ? 'left-5' : 'left-1'
                            )} />
                          </button>

                          {/* Miniature photo */}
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

                          {/* Infos plat */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold text-[#111828]">{dish.name}</p>
                              {dish.isNew && (
                                <span className="text-[10px] font-bold bg-[#C84B31] text-white px-1.5 py-0.5 rounded-full">NOUVEAU</span>
                              )}
                              {dish.tags.includes('vege') && <span title="Végétarien" className="text-sm">🌿</span>}
                              {dish.tags.includes('spicy') && <span title="Épicé" className="text-sm">🔥</span>}
                            </div>
                            <p className="text-xs text-[#99A1AF] mt-0.5 truncate">{dish.description}</p>
                          </div>

                          {/* Prix */}
                          <span className="text-sm font-bold text-[#111828] flex-shrink-0">{formatPrice(dish.price)}</span>

                          {/* Bouton modifier */}
                          <button
                            onClick={() => setEditing({ catId: cat.id, dish })}
                            className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#F7F8FA] hover:bg-[#C84B31]/10 flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                            title="Modifier le plat"
                          >
                            <svg className="w-3.5 h-3.5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Drawer d'édition */}
      {editing && (
        <DishDrawer
          dish={editing.dish}
          catId={editing.catId}
          onSave={saveDish}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
