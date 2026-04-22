'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_LINKS = [
  { href: '/fonctionnalites', label: 'Fonctionnalités' },
  { href: '/tarifs',          label: 'Tarifs' },
  { href: '/a-propos',        label: 'À propos' },
  { href: '/contact',         label: 'Contact' },
]

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled]  = useState(false)
  const pathname = usePathname()
  const isDark = pathname === '/' // hero sombre sur la home → départ transparent

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => { setMenuOpen(false) }, [pathname])

  const navBg = isDark && !scrolled
    ? 'bg-transparent'
    : 'bg-white/95 backdrop-blur-md border-b border-[#F7F8FA] shadow-[0_1px_16px_rgba(17,24,40,0.05)]'

  const linkColor = isDark && !scrolled ? 'text-white/70 hover:text-white' : 'text-[#99A1AF] hover:text-[#111828]'
  const burgerColor = isDark && !scrolled ? 'bg-white' : 'bg-[#111828]'
  const logoSrc = isDark && !scrolled ? '/logo-white.svg' : '/logo-dark.svg'

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navBg}`}
      role="banner"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">

        {/* Logo image (s'adapte clair/sombre) */}
        <Link
          href="/"
          className="transition-opacity hover:opacity-85 inline-flex items-center"
          aria-label="Tableat — Accueil"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="Tableat"
            className="h-7 w-auto md:h-8"
          />
        </Link>

        {/* Nav desktop */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Navigation principale">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                className={`px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  active
                    ? 'text-[#C84B31] bg-[#FBE8E4]'
                    : linkColor
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        {/* CTAs desktop — "Se connecter" garde le domaine courant
            (tableat.ma → dashboard prod, preprod.tableat.ma → dashboard preprod) */}
        <div className="hidden lg:flex items-center gap-3">
          <Link
            href="/login"
            className={`text-sm font-medium px-3 py-2 rounded-lg whitespace-nowrap transition-all duration-200 ${linkColor}`}
          >
            Se connecter
          </Link>
          <Link
            href="/demo"
            className="btn-terra text-sm font-semibold px-4 py-2.5 rounded-xl inline-flex items-center gap-2 whitespace-nowrap"
          >
            Demander une démo
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>

        {/* Burger mobile */}
        <button
          className="lg:hidden p-2 -mr-1 rounded-lg"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
        >
          <span className="flex flex-col gap-[5px] w-5">
            <span className={`h-0.5 rounded-full transition-all duration-250 ${burgerColor} ${menuOpen ? 'rotate-45 translate-y-[7px]' : ''}`} />
            <span className={`h-0.5 rounded-full transition-all duration-250 ${burgerColor} ${menuOpen ? 'opacity-0 scale-x-0' : ''}`} />
            <span className={`h-0.5 rounded-full transition-all duration-250 ${burgerColor} ${menuOpen ? '-rotate-45 -translate-y-[7px]' : ''}`} />
          </span>
        </button>
      </div>

      {/* Menu mobile */}
      <div
        className={`lg:hidden overflow-hidden transition-all duration-300 ease-in-out ${
          menuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        } bg-white border-t border-[#F7F8FA]`}
        aria-hidden={!menuOpen}
      >
        <nav className="px-5 py-4 flex flex-col gap-1" aria-label="Navigation mobile">
          {NAV_LINKS.map(({ href, label }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                className={`px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active ? 'bg-[#FBE8E4] text-[#C84B31]' : 'text-[#99A1AF] hover:text-[#111828] hover:bg-[#F7F8FA]'
                }`}
              >
                {label}
              </Link>
            )
          })}

          <hr className="border-[#F7F8FA] my-2" />

          <Link
            href="/login"
            className="px-4 py-3 rounded-xl text-sm font-medium text-[#99A1AF] hover:text-[#111828] hover:bg-[#F7F8FA] transition-colors"
          >
            Se connecter
          </Link>
          <Link
            href="/demo"
            className="btn-terra mt-1 px-5 py-3.5 rounded-xl text-sm font-semibold text-center inline-flex items-center justify-center gap-2"
          >
            Demander une démo
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </nav>
      </div>
    </header>
  )
}
