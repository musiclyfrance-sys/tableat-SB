import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import RestaurantEditor from './RestaurantEditor'

// Lit restaurant_id depuis toutes les variantes de noms de metadata Supabase
function getRestaurantIdFromUser(u: any): string | null {
  return (
    u?.app_metadata?.restaurant_id ??
    u?.user_metadata?.restaurant_id ??
    u?.raw_app_meta_data?.restaurant_id ??
    u?.raw_user_meta_data?.restaurant_id ??
    null
  )
}

// Lit password_plain depuis toutes les sources possibles
function getPasswordFromUser(u: any): string | null {
  return (
    u?.app_metadata?.password_plain ??
    u?.user_metadata?.password_plain ??
    u?.raw_app_meta_data?.password_plain ??
    u?.raw_user_meta_data?.password_plain ??
    null
  )
}

export default async function RestaurantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')

  const admin = createAdminClient() as any

  // Récupère le restaurant
  const { data: restaurant, error } = await admin
    .from('restaurants')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !restaurant) notFound()

  // ── Lookup manager : 4 méthodes, de la plus fiable à la moins fiable ────────

  let managerEmail:    string | null = null
  let managerPassword: string | null = null

  // Méthode 1 : table users → puis getUserById pour avoir les metadata fraîches
  const { data: userRow } = await admin
    .from('users')
    .select('id, email, password_plain')
    .eq('restaurant_id', id)
    .maybeSingle()

  if (userRow) {
    managerEmail    = userRow.email ?? null
    managerPassword = userRow.password_plain ?? null

    // Si l'ID auth est disponible, récupère les metadata fraîches
    if (userRow.id) {
      const { data: freshData } = await admin.auth.admin.getUserById(userRow.id)
      if (freshData?.user) {
        managerEmail    = freshData.user.email ?? managerEmail
        managerPassword = getPasswordFromUser(freshData.user) ?? managerPassword
      }
    }
  }

  // Méthode 2 : listUsers avec perPage=1000 → cherche par restaurant_id dans metadata
  if (!managerEmail) {
    const { data: listData } = await admin.auth.admin.listUsers({ perPage: 1000 })
    const allUsers = listData?.users ?? []

    const match = allUsers.find((u: any) => getRestaurantIdFromUser(u) === id)
    if (match) {
      managerEmail    = match.email ?? null
      managerPassword = getPasswordFromUser(match) ?? managerPassword

      // Récupère les données fraîches pour ce user aussi
      if (match.id) {
        const { data: freshData } = await admin.auth.admin.getUserById(match.id)
        if (freshData?.user) {
          managerEmail    = freshData.user.email ?? managerEmail
          managerPassword = getPasswordFromUser(freshData.user) ?? managerPassword
        }
      }
    }

    // Méthode 3 : seul utilisateur non-admin
    if (!managerEmail) {
      const nonAdmin = allUsers.filter((u: any) => u.email !== 'sabounjiyassir@gmail.com')
      if (nonAdmin.length === 1) {
        managerEmail    = nonAdmin[0].email ?? null
        managerPassword = getPasswordFromUser(nonAdmin[0]) ?? managerPassword

        if (nonAdmin[0].id) {
          const { data: freshData } = await admin.auth.admin.getUserById(nonAdmin[0].id)
          if (freshData?.user) {
            managerEmail    = freshData.user.email ?? managerEmail
            managerPassword = getPasswordFromUser(freshData.user) ?? managerPassword
          }
        }
      }
    }
  }

  // ── Construit l'objet manager passé au composant client ─────────────────────
  const manager = {
    email:          managerEmail    ?? '',
    name:           userRow?.name   ?? '',
    password_plain: managerPassword ?? null,
  }

  const PACK_LABELS: Record<number, string> = { 1: 'Essentiel', 2: 'Business', 3: 'Signature' }
  const STATUS_COLORS: Record<string, string> = {
    active:   'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    trial:    'bg-amber-500/20 text-amber-400 border-amber-500/30',
    inactive: 'bg-red-500/20 text-red-400 border-red-500/30',
  }
  const STATUS_LABELS: Record<string, string> = {
    active: 'Actif', trial: 'Essai gratuit', inactive: 'Inactif',
  }
  const createdAt = new Date(restaurant.created_at).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric',
  })

  return (
    <div className="min-h-screen bg-[#111828]">
      <header className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Image src="/logo-dark.svg" alt="Tableat" width={100} height={28} className="invert" />
          <span className="text-white/20 text-sm">|</span>
          <span className="text-white/50 text-sm font-medium">Super Admin</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-white/40 text-xs">{user.email}</span>
          <form action="/api/admin/logout" method="POST">
            <button className="text-xs text-white/40 hover:text-white/70 transition-colors px-3 py-1.5 border border-white/10 rounded-xl">
              Déconnexion
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-10">
        <Link href="/admin" className="inline-flex items-center gap-2 text-white/40 hover:text-white/70 text-sm mb-8 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Retour aux restaurants
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-white text-2xl font-bold">{restaurant.name}</h1>
            <p className="text-white/30 text-sm font-mono mt-1">{restaurant.slug}.tableat.ma</p>
            <p className="text-white/20 text-xs mt-2">Client depuis le {createdAt}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-xl border ${STATUS_COLORS[restaurant.status ?? 'trial']}`}>
              {STATUS_LABELS[restaurant.status ?? 'trial']}
            </span>
            <span className="text-xs text-white/30">Pack {PACK_LABELS[restaurant.pack ?? 1]}</span>
            <a href={`https://${restaurant.slug}.tableat.ma`} target="_blank" rel="noopener noreferrer"
              className="text-xs text-[#C84B31] hover:text-[#e05535] transition-colors">
              ↗ Voir le menu client
            </a>
          </div>
        </div>

        <RestaurantEditor restaurant={restaurant} manager={manager} />
      </main>
    </div>
  )
}
