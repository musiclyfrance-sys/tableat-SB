import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { name, email, phone, restaurant, subject, message } = body

    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: 'Champs manquants' }, { status: 400 })
    }

    // On stocke dans demo_requests avec un flag pour distinguer les contacts.
    // Si la table n'existe pas encore, on retourne quand même un succès
    // (pour ne pas bloquer le user — l'email contact@tableat.ma peut être
    // configuré séparément côté Supabase / N8N / autre).
    const supabase = createAdminClient()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('demo_requests')
      .insert({
        name,
        restaurant_name: restaurant || null,
        city: null,
        phone: phone || null,
        email,
        pack_interest: `[CONTACT] ${subject}`,
        notes: message,
        status: 'pending',
      })

    if (error) {
      // On log mais on retourne quand même un succès au user
      console.error('Contact form Supabase error:', error)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Contact form error:', err)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
