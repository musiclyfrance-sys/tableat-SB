// ============================================================
// TABLEAT — Super Admin Dashboard
// admin.tableat.ma → middleware rewrite → /admin
// ============================================================
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import AdminRestaurantList from './AdminRestaurantList'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/admin/login')

  const admin = createAdminClient() as any

  // Récupère tous les restaurants
  const { data: restaurants, error } = await admin
    .from('restaurants')
    .select('*, users(email, role)')
    .order('created_at', { ascending: false })

  // Récupère tous les users Auth (pour les emails non trouvés en DB)
  const { data: authListData } = await admin.auth.admin.listUsers({ perPage: 1000 })
  const authUsers: any[] = authListData?.users ?? []

  const list = (restaurants ?? []).map((r: any) => {
    // 1. Email depuis la table users
    const managerUser = (r.users ?? []).find((u: any) => u.role === 'manager')
    let email = managerUser?.email ?? null

    // 2. Si pas en DB, cherche dans Auth par metadata
    if (!email) {
      const authMatch = authUsers.find((u: any) =>
        u.app_metadata?.restaurant_id === r.id ||
        u.user_metadata?.restaurant_id === r.id ||
        u.raw_app_meta_data?.restaurant_id === r.id ||
        u.raw_user_meta_data?.restaurant_id === r.id
      )
      email = authMatch?.email ?? null
    }

    return { ...r, managerEmail: email, users: undefined }
  })

  // Stats globales
  const total    = list.length
  const actifs   = list.filter((r: { status: string }) => r.status === 'active').length
  const trials   = list.filter((r: { status: string }) => r.status === 'trial').length
  const inactifs = list.filter((r: { status: string }) => r.status === 'inactive').length

  return (
    <div className="min-h-screen bg-[#111828]">
      {/* Header */}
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

      <main className="max-w-6xl mx-auto px-6 py-10">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
          {[
            { label: 'Total clients',  value: total,    color: 'text-white' },
            { label: 'Actifs',         value: actifs,   color: 'text-emerald-400' },
            { label: 'En essai',       value: trials,   color: 'text-amber-400' },
            { label: 'Inactifs',       value: inactifs, color: 'text-red-400' },
          ].map((s) => (
            <div key={s.label} className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <p className="text-white/40 text-xs mb-1">{s.label}</p>
              <p className={`text-3xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Titre + bouton créer */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-white font-bold text-xl">Restaurants</h2>
          <Link
            href="/admin/restaurants/new"
            className="bg-[#C84B31] text-white px-5 py-2.5 rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-[#b04229] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Nouveau restaurant
          </Link>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-2xl px-5 py-4 mb-6">
            <p className="text-red-400 text-sm">Erreur : {error.message}</p>
          </div>
        )}

        <AdminRestaurantList restaurants={list} />
      </main>
    </div>
  )
}
