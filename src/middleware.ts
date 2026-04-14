// ============================================================
// TABLEAT — Middleware : routing par subdomain + auth
// ============================================================
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const ADMIN_SUBDOMAIN    = 'admin'
const IGNORED_SUBDOMAINS = new Set(['www', 'preprod'])

/** Extrait le sous-domaine depuis le hostname */
function getSubdomain(hostname: string): string | null {
  // Localhost / Vercel preview → pas de subdomain routing
  if (
    hostname.includes('localhost') ||
    hostname.includes('127.0.0.1') ||
    hostname.endsWith('.vercel.app')
  ) return null

  // Enlève le port si présent
  const host = hostname.split(':')[0]
  const parts = host.split('.')

  // tableat.ma → 2 parties → pas de sous-domaine
  if (parts.length <= 2) return null

  return parts[0]
}

export async function middleware(request: NextRequest) {
  const hostname  = request.headers.get('host') || ''
  const subdomain = getSubdomain(hostname)
  const pathname  = request.nextUrl.pathname

  // Initialise la réponse (sera mutée par Supabase SSR pour rafraîchir le token)
  let response = NextResponse.next({ request })

  // Rafraîchit la session Supabase sur chaque requête
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  // ── 1. ADMIN subdomain ──────────────────────────────────────────────────────
  if (subdomain === ADMIN_SUBDOMAIN) {
    // Non connecté et pas déjà sur /admin/login → redirige
    if (!user && !pathname.startsWith('/admin/login')) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      return NextResponse.redirect(url)
    }

    // Rewrite : admin.tableat.ma/xxx → /admin/xxx
    if (!pathname.startsWith('/admin')) {
      const url = request.nextUrl.clone()
      url.pathname = `/admin${pathname === '/' ? '' : pathname}`
      return NextResponse.rewrite(url)
    }

    return response
  }

  // ── 2. Sous-domaines ignorés (www, preprod) ────────────────────────────────
  if (subdomain && IGNORED_SUBDOMAINS.has(subdomain)) {
    return response
  }

  // ── 3. Sous-domaine restaurant  (leriad.tableat.ma) ───────────────────────
  if (subdomain) {
    const url = request.nextUrl.clone()

    // /table/T1  →  /menu/T1  (le serveur page retrouve le restaurant via qr_token)
    if (pathname.startsWith('/table/')) {
      const token = pathname.slice('/table/'.length)
      url.pathname = `/menu/${token}`
      const res = NextResponse.rewrite(url)
      res.headers.set('x-restaurant-slug', subdomain)
      return res
    }

    // Racine du sous-domaine → page d'accueil restaurant
    if (pathname === '/') {
      url.pathname = `/r/${subdomain}`
      const res = NextResponse.rewrite(url)
      res.headers.set('x-restaurant-slug', subdomain)
      return res
    }

    response.headers.set('x-restaurant-slug', subdomain)
    return response
  }

  // ── 4. Domaine principal (tableat.ma) ──────────────────────────────────────
  const isDashboard = pathname.startsWith('/manager') ||
                      pathname.startsWith('/cuisine') ||
                      pathname.startsWith('/serveur')

  // Dashboard sans session → redirige vers login
  if (isDashboard && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Déjà connecté et sur /login → redirige vers dashboard
  if (user && pathname === '/login') {
    const url = request.nextUrl.clone()
    url.pathname = '/manager'
    return NextResponse.redirect(url)
  }

  return response
}

export const config = {
  matcher: [
    // Exclut les fichiers statiques et les images
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
