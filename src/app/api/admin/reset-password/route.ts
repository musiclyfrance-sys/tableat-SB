// POST /api/admin/reset-password
// Réinitialise le mot de passe d'un user via le client admin (service_role)
// À utiliser UNIQUEMENT pendant le setup — protégé par un secret
import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const { secret, email, newPassword } = await request.json()

    // Protection basique par secret
    if (secret !== process.env.ADMIN_RESET_SECRET) {
      return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 })
    }

    const admin = createAdminClient() as any

    // Trouve l'utilisateur par email
    const { data: { users }, error: listError } = await admin.auth.admin.listUsers()
    if (listError) return NextResponse.json({ error: listError.message }, { status: 400 })

    const user = users.find((u: any) => u.email === email)
    if (!user) return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 })

    // Met à jour le mot de passe
    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
      password: newPassword,
    })

    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 400 })

    return NextResponse.json({ success: true, message: `Mot de passe mis à jour pour ${email}` })
  } catch (err) {
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 })
  }
}
