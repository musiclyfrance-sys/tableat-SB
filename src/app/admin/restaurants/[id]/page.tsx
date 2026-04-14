import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import RestaurantEditor from './RestaurantEditor'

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

  // Récupère le manager depuis la table users
  const { data: managerRow } = await admin
    .from('users')
    .select('email, name, password_plain')
    .eq('restaurant_id', id)
    .eq('role', 'manager')
    .maybeSingle()

  // Si pas trouvé en DB → cherche dans Supabase Auth par restaurant
  // (pour les restaurants créés avant la table users)
  let managerEmail = managerRow?.email ?? null
  let managerPasswordPlain = managerRow?.password_plain ?? null

  if (!managerEmail) {
    // Cherche dans Auth tous les users et essaie de trouver via user_metadata ou email pattern
    const { data: { users: authUsers } } = await admin.auth.admin.listUsers()
    // Si on a 1 seul user autre que le super-admin, c'est probablement lui
    const nonAdminUsers = authUsers?.filter((u: any) => u.email !== 'sabounjiyassir@gmail.com') ?? []
    if (nonAdminUsers.length === 1) {
      managerEmail = nonAdminUsers[0].email
    }
  }

  const manager = {
    email: managerEmail ?? '',
    name: managerRow?.name ?? '',
    password_plain: managerPasswordPlain,
  }

  const PACK_LABELS: Record<number, string> = { 1: 'Essentiel', 2: 'Business', 3: 'Premium' }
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
