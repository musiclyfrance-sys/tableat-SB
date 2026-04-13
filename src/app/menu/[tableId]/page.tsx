import type { MenuCategory } from '@/components/menu/MenuView'
import MenuClient from './MenuClient'

// Mock data — à remplacer par Supabase queries
const MOCK_RESTAURANT = {
  name: 'Le Riad Zitoun',
}

const MOCK_CATEGORIES: MenuCategory[] = [
  {
    id: 'entrees',
    name: 'Entrées',
    emoji: '🥗',
    dishes: [
      {
        id: 'd1',
        name: 'Harira',
        description: 'Soupe traditionnelle marocaine aux tomates, lentilles et pois chiches, parfumée au cumin et à la coriandre.',
        price: 35,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
      {
        id: 'd2',
        name: 'Briouates au fromage',
        description: 'Feuilletés croustillants farcis au fromage frais et aux herbes, frits à la perfection.',
        price: 55,
        photoUrl: null,
        tags: [],
        isNew: true,
        available: true,
      },
      {
        id: 'd3',
        name: 'Zaalouk',
        description: 'Caviar d\'aubergines fumées à l\'huile d\'olive, ail et épices. Servi avec pain khobz.',
        price: 45,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
    ],
  },
  {
    id: 'plats',
    name: 'Plats',
    emoji: '🍽️',
    dishes: [
      {
        id: 'd4',
        name: 'Couscous Royal',
        description: 'Couscous maison à la vapeur, sept légumes, agneau confit, merguez et kefta. La recette de grand-mère.',
        price: 145,
        photoUrl: null,
        tags: [],
        isNew: false,
        available: true,
      },
      {
        id: 'd5',
        name: 'Tajine Agneau Pruneaux',
        description: 'Épaule d\'agneau confite aux pruneaux, amandes grillées et sésame. Cuit 3h en tajine traditionnel.',
        price: 135,
        photoUrl: null,
        tags: [],
        isNew: false,
        available: true,
      },
      {
        id: 'd6',
        name: 'Tajine Légumes Charmoula',
        description: 'Légumes de saison marinés à la charmoula, olives et citron confit. 100% végétarien.',
        price: 95,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
      {
        id: 'd7',
        name: 'Pastilla au Poulet',
        description: 'Feuilleté croustillant au poulet, amandes, oignons caramélisés et cannelle. Spécialité Fassie.',
        price: 115,
        photoUrl: null,
        tags: [],
        isNew: true,
        available: true,
      },
      {
        id: 'd8',
        name: 'Méchoui d\'Agneau',
        description: 'Agneau entier rôti au four traditionnellement, sel de cumin. Portions généreuses.',
        price: 165,
        photoUrl: null,
        tags: ['spicy'],
        isNew: false,
        available: false,
      },
    ],
  },
  {
    id: 'desserts',
    name: 'Desserts',
    emoji: '🍯',
    dishes: [
      {
        id: 'd9',
        name: 'Cornes de Gazelle',
        description: 'Pâtisseries fines à la pâte d\'amandes parfumée à la fleur d\'oranger, enrobées de sucre glace.',
        price: 45,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
      {
        id: 'd10',
        name: 'Chebakia au Miel',
        description: 'Gâteaux en forme de fleur, frits et trempés dans le miel, parsemés de graines de sésame.',
        price: 40,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
    ],
  },
  {
    id: 'boissons',
    name: 'Boissons',
    emoji: '🫖',
    dishes: [
      {
        id: 'd11',
        name: 'Thé à la Menthe',
        description: 'Thé vert gunpowder infusé à la menthe fraîche et sucre à volonté. Servi en théière.',
        price: 25,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
      {
        id: 'd12',
        name: 'Jus d\'Orange Frais',
        description: 'Oranges pressées à la commande, 100% naturel sans sucre ajouté.',
        price: 30,
        photoUrl: null,
        tags: ['vege'],
        isNew: false,
        available: true,
      },
      {
        id: 'd13',
        name: 'Eau Minérale Sidi Ali',
        description: 'Bouteille 50cl ou 1L.',
        price: 15,
        photoUrl: null,
        tags: [],
        isNew: false,
        available: true,
      },
    ],
  },
]

export default function MenuPage({ params }: { params: { tableId: string } }) {
  // TODO: fetch restaurant + menu from Supabase using tableId
  // const { data: table } = await supabase.from('tables').select('*, restaurant(*)').eq('id', params.tableId).single()
  // const { data: categories } = await supabase.from('categories').select('*, dishes(*)').eq('restaurant_id', table.restaurant_id)

  return (
    <MenuClient
      restaurantName={MOCK_RESTAURANT.name}
      categories={MOCK_CATEGORIES}
    />
  )
}
