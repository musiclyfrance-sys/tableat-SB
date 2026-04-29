import Link from 'next/link'

const FOOTER_LINKS = {
  produit: [
    { href: '/fonctionnalites', label: 'Fonctionnalités' },
    { href: '/tarifs',          label: 'Tarifs' },
    { href: '/a-propos',        label: 'Comment ça marche' },
    { href: '/demo',            label: 'Demander une démo' },
    { href: '/contact',         label: 'Contact' },
    { href: '/blog',            label: 'Blog' },
  ],
  legal: [
    { href: '/mentions-legales',              label: 'Mentions légales' },
    { href: '/politique-de-confidentialite',  label: 'Confidentialité' },
    { href: '/cgv',                           label: 'CGV' },
  ],
}

export default function Footer() {
  return (
    <footer className="bg-[#111828] text-[#99A1AF]" role="contentinfo">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-16 pb-10">

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/[0.07]">

          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block mb-5 transition-opacity hover:opacity-85" aria-label="Tableat">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-white.svg" alt="Tableat" className="h-9 w-auto" />
            </Link>
            <p className="text-sm leading-relaxed max-w-xs mb-6">
              Tableat connecte votre salle, votre cuisine et votre caisse dans un seul outil.
              Vos clients commandent et paient depuis leur téléphone en 30 secondes,
              votre équipe gagne du temps et vous encaissez plus vite.
            </p>
            {/* Contact */}
            <div className="flex flex-col gap-2.5 text-sm">
              <a
                href="mailto:contact@tableat.ma"
                className="flex items-center gap-2.5 hover:text-white transition-colors group"
              >
                <svg className="w-4 h-4 text-[#C84B31] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                contact@tableat.ma
              </a>
              <a
                href="tel:+33652077909"
                className="flex items-center gap-2.5 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 text-[#C84B31] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                +33 6 52 07 79 09
              </a>
              <span className="flex items-center gap-2.5">
                <svg className="w-4 h-4 text-[#C84B31] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Rabat, Maroc
              </span>
            </div>
          </div>

          {/* Produit */}
          <div>
            <p className="text-white text-sm font-semibold mb-5 uppercase tracking-wider text-xs">
              Produit
            </p>
            <ul className="flex flex-col gap-3">
              {FOOTER_LINKS.produit.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Légal + Villes */}
          <div>
            <p className="text-white text-sm font-semibold mb-5 uppercase tracking-wider text-xs">
              Informations
            </p>
            <ul className="flex flex-col gap-3 mb-8">
              {FOOTER_LINKS.legal.map(({ href, label }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-sm hover:text-white transition-colors"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>

            <p className="text-white text-xs font-semibold mb-3 uppercase tracking-wider">
              Disponible à
            </p>
            <p className="text-sm leading-relaxed">
              Rabat · Casablanca<br />
              Marrakech · Agadir<br />
              <span className="text-xs">et partout au Maroc</span>
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>
            © {new Date().getFullYear()} Tableat. Tous droits réservés.
            Fait au Maroc 🇲🇦
          </p>
          <div className="flex items-center gap-2">
            <span className="relative flex w-1.5 h-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C84B31] opacity-60" />
              <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-[#C84B31]" />
            </span>
            <span>Menu QR & Paiement à table · Maroc</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
