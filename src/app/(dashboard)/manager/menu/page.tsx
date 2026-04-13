'use client'
import { useState } from 'react'
import { cn, formatPrice } from '@/lib/utils'
import Header from '@/components/dashboard/shell/Header'

type Dish = {
  id: string
  name: string
  description: string
  price: number
  available: boolean
  isNew: boolean
  tags: ('vege' | 'spicy')[]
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
      { id: 'd1', name: 'Salade marocaine', description: 'Tomates, concombres, poivrons, olives, huile d\'argan', price: 45, available: true, isNew: false, tags: ['vege'] },
      { id: 'd2', name: 'Harira', description: 'Soupe traditionnelle aux lentilles, pois chiches et épices', price: 35, available: true, isNew: false, tags: ['vege', 'spicy'] },
      { id: 'd3', name: 'Briouates au fromage', description: 'Feuilletés croustillants fromage frais et herbes', price: 55, available: false, isNew: false, tags: ['vege'] },
      { id: 'd4', name: 'Soupe de lentilles', description: 'Lentilles corail, cumin, citron confit', price: 45, available: true, isNew: true, tags: ['vege'] },
    ],
  },
  {
    id: 'c2', name: 'Plats principaux', emoji: '🍲',
    dishes: [
      { id: 'd5', name: 'Tajine agneau pruneaux', description: 'Agneau braisé lentement, pruneaux, amandes, cannelle', price: 120, available: true, isNew: false, tags: ['spicy'] },
      { id: 'd6', name: 'Couscous royal', description: 'Semoule fine, légumes de saison, merguez, poulet et agneau', price: 140, available: true, isNew: false, tags: [] },
      { id: 'd7', name: 'Pastilla au poulet', description: 'Feuilleté amandes, pigeons, cannelle et sucre glace', price: 130, available: true, isNew: false, tags: [] },
      { id: 'd8', name: 'Mechoui d\'agneau', description: 'Épaule d\'agneau rôtie au four de braise, cumin, sel de fès', price: 180, available: true, isNew: false, tags: [] },
      { id: 'd9', name: 'Tajine de légumes', description: 'Légumes du marché, safran, préserves de citron', price: 95, available: true, isNew: false, tags: ['vege'] },
      { id: 'd10', name: 'Brochettes de kefta', description: 'Kefta maison, épices, oignons, cumin et persil', price: 85, available: true, isNew: true, tags: ['spicy'] },
    ],
  },
  {
    id: 'c3', name: 'Boissons', emoji: '🫖',
    dishes: [
      { id: 'd11', name: 'Thé à la menthe', description: 'Thé vert, menthe fraîche, sucre cristal', price: 30, available: true, isNew: false, tags: ['vege'] },
      { id: 'd12', name: 'Jus d\'orange frais', description: 'Oranges pressées du Souss à la minute', price: 32, available: true, isNew: false, tags: ['vege'] },
      { id: 'd13', name: 'Eau minérale 1L', description: 'Sidi Ali ou Aïn Sais', price: 16, available: true, isNew: false, tags: ['vege'] },
      { id: 'd14', name: 'Coca-Cola', description: '33cl', price: 20, available: true, isNew: false, tags: [] },
    ],
  },
  {
    id: 'c4', name: 'Desserts', emoji: '🍮',
    dishes: [
      { id: 'd15', name: 'Bastilla sucrée', description: 'Feuilleté amandes, lait caillé, fleur d\'oranger', price: 70, available: true, isNew: false, tags: ['vege'] },
      { id: 'd16', name: 'Cornes de gazelle', description: 'Pâte amandier, cannelle, eau de fleur d\'oranger', price: 45, available: true, isNew: false, tags: ['vege'] },
    ],
  },
]

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES)
  const [openCats, setOpenCats] = useState<string[]>(['c1', 'c2', 'c3', 'c4'])
  const [editingPrice, setEditingPrice] = useState<string | null>(null)
  const [tempPrice, setTempPrice] = useState<string>('')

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

  const toggleNew = (catId: string, dishId: string) => {
    setCategories((prev) => prev.map((c) =>
      c.id !== catId ? c : {
        ...c,
        dishes: c.dishes.map((d) => d.id === dishId ? { ...d, isNew: !d.isNew } : d)
      }
    ))
  }

  const savePrice = (catId: string, dishId: string) => {
    const parsed = parseFloat(tempPrice)
    if (!isNaN(parsed) && parsed > 0) {
      setCategories((prev) => prev.map((c) =>
        c.id !== catId ? c : {
          ...c,
          dishes: c.dishes.map((d) => d.id === dishId ? { ...d, price: parsed } : d)
        }
      ))
    }
    setEditingPrice(null)
  }

  const totalDishes = categories.reduce((s, c) => s + c.dishes.length, 0)
  const activeDishes = categories.reduce((s, c) => s + c.dishes.filter((d) => d.available).length, 0)

  return (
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
                          'flex items-center gap-4 px-6 py-4 transition-colors',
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

                        {/* Infos plat */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-[#111828]">{dish.name}</p>
                            {dish.isNew && (
                              <span className="text-[10px] font-bold bg-[#C84B31] text-white px-1.5 py-0.5 rounded-full">NOUVEAU</span>
                            )}
                            {dish.tags.includes('vege') && <span title="Végétarien">🌿</span>}
                            {dish.tags.includes('spicy') && <span title="Épicé">🔥</span>}
                          </div>
                          <p className="text-xs text-[#99A1AF] mt-0.5 truncate">{dish.description}</p>
                        </div>

                        {/* Prix éditable */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {editingPrice === dish.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                autoFocus
                                type="number"
                                value={tempPrice}
                                onChange={(e) => setTempPrice(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') savePrice(cat.id, dish.id)
                                  if (e.key === 'Escape') setEditingPrice(null)
                                }}
                                className="w-20 text-sm font-bold text-[#111828] border border-[#C84B31]/40 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#C84B31]/30"
                              />
                              <button
                                onClick={() => savePrice(cat.id, dish.id)}
                                className="w-6 h-6 bg-green-400 rounded-lg flex items-center justify-center"
                              >
                                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                </svg>
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => { setEditingPrice(dish.id); setTempPrice(dish.price.toString()) }}
                              className="text-sm font-bold text-[#111828] hover:text-[#C84B31] transition-colors px-2 py-1 rounded-lg hover:bg-[#C84B31]/5"
                            >
                              {formatPrice(dish.price)}
                            </button>
                          )}

                          {/* Badge Nouveau */}
                          <button
                            onClick={() => toggleNew(cat.id, dish.id)}
                            title={dish.isNew ? 'Retirer le badge Nouveau' : 'Ajouter le badge Nouveau'}
                            className={cn(
                              'w-7 h-7 rounded-lg flex items-center justify-center transition-colors text-xs',
                              dish.isNew ? 'bg-[#C84B31]/10 text-[#C84B31]' : 'bg-[#F7F8FA] text-[#99A1AF] hover:bg-[#99A1AF]/10'
                            )}
                          >
                            ✦
                          </button>
                        </div>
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
  )
}
