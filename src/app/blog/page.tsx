import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'

export const metadata: Metadata = {
  title: 'Blog — Tableat | Conseils pour restaurateurs au Maroc',
  description:
    'Conseils, guides et actualités pour les restaurateurs marocains. Comment améliorer votre service, augmenter vos ventes et simplifier votre gestion.',
  alternates: { canonical: 'https://tableat.ma/blog' },
}

const ARTICLES = [
  {
    category: 'Gestion',
    title: 'Comment réduire le temps d\'attente dans votre restaurant',
    excerpt:
      'Les clients qui attendent trop longtemps ne reviennent pas. Voici 5 techniques simples utilisées par les meilleurs restaurants pour accélérer le service sans sacrifier la qualité.',
    readTime: '5 min',
  },
  {
    category: 'Technologie',
    title: 'QR code au restaurant : guide complet pour 2024',
    excerpt:
      'Tout ce que vous devez savoir sur les menus QR code — comment ça marche, pourquoi ça aide votre service, et comment le mettre en place simplement.',
    readTime: '7 min',
  },
  {
    category: 'Paiement',
    title: 'Paiement sans contact : ce que veulent vraiment vos clients',
    excerpt:
      'Les modes de paiement évoluent. Comprendre les préférences de vos clients vous aide à ne pas perdre de ventes inutilement.',
    readTime: '4 min',
  },
  {
    category: 'Analytics',
    title: '5 chiffres que chaque gérant de restaurant devrait suivre chaque jour',
    excerpt:
      'Chiffre d\'affaires, panier moyen, taux de rotation des tables... Ces indicateurs simples transforment la façon dont vous pilotez votre restaurant.',
    readTime: '6 min',
  },
  {
    category: 'Client',
    title: 'Comment collecter des avis clients sans être intrusif',
    excerpt:
      'Les avis en ligne sont essentiels. Mais comment les obtenir naturellement, sans forcer la main à vos clients ni paraître désespéré ?',
    readTime: '4 min',
  },
  {
    category: 'Maroc',
    title: 'La restauration marocaine à l\'heure du numérique',
    excerpt:
      'Le secteur de la restauration au Maroc évolue rapidement. Tour d\'horizon des tendances qui vont marquer les prochaines années.',
    readTime: '8 min',
  },
]

export default function BlogPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main>
        {/* ── Hero ─────────────────────────────────── */}
        <section className="bg-pearl pt-28 pb-20 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <span className="reveal inline-block text-sm font-semibold tracking-widest uppercase text-terra mb-4">
              Blog
            </span>
            <h1
              className="reveal font-playfair text-4xl md:text-5xl lg:text-6xl font-bold text-night leading-tight mt-2 mb-6"
              data-delay="100"
            >
              Conseils pour restaurateurs
            </h1>
            <p
              className="reveal text-lg md:text-xl text-gray-brand leading-relaxed"
              data-delay="200"
            >
              Des articles pratiques pour améliorer votre service, fidéliser vos clients et mieux gérer votre restaurant.
            </p>
          </div>
        </section>

        {/* ── Article grid ─────────────────────────── */}
        <section className="bg-white py-24 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {ARTICLES.map((article, i) => (
                <article
                  key={i}
                  className="reveal card-lift flex flex-col bg-white rounded-2xl border border-black/[0.07] overflow-hidden"
                  data-delay={String(100 + i * 80)}
                >
                  {/* Placeholder image area */}
                  <div className="h-48 bg-pearl flex items-center justify-center border-b border-black/[0.05]">
                    <div className="w-12 h-12 rounded-full bg-terra/10 flex items-center justify-center">
                      <svg
                        className="w-6 h-6 text-terra"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 12h6"
                        />
                      </svg>
                    </div>
                  </div>

                  <div className="flex flex-col flex-1 p-6">
                    {/* Category badge */}
                    <span className="inline-block self-start text-xs font-bold uppercase tracking-wider text-terra bg-terra/10 px-3 py-1 rounded-full mb-4">
                      {article.category}
                    </span>

                    {/* Title */}
                    <h2 className="font-playfair text-xl font-bold text-night leading-snug mb-3">
                      {article.title}
                    </h2>

                    {/* Excerpt */}
                    <p className="text-gray-brand text-sm leading-relaxed flex-1 mb-5">
                      {article.excerpt}
                    </p>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-black/[0.06]">
                      <span className="text-gray-brand text-xs">
                        {article.readTime} de lecture
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 text-terra text-sm font-semibold pointer-events-none opacity-50"
                        aria-label={`Lire l'article : ${article.title} (bientôt disponible)`}
                      >
                        Lire l&apos;article →
                        <span className="text-xs font-normal text-gray-brand">(bientôt)</span>
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Newsletter strip ─────────────────────── */}
        <section className="bg-pearl py-20 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="reveal font-playfair text-3xl md:text-4xl font-bold text-night mb-4">
              Recevez nos conseils chaque semaine
            </h2>
            <p className="reveal text-gray-brand mb-8" data-delay="100">
              Des articles pratiques directement dans votre boîte mail, sans spam.
            </p>
            <form
              className="reveal flex flex-col sm:flex-row gap-3 justify-center"
              action="/api/newsletter"
              method="POST"
              data-delay="200"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Adresse e-mail
              </label>
              <input
                id="newsletter-email"
                type="email"
                name="email"
                placeholder="votre@email.com"
                className="flex-1 max-w-xs rounded-xl border border-black/[0.12] bg-white px-5 py-3 text-night text-sm focus:outline-none focus:ring-2 focus:ring-terra focus:border-terra transition"
              />
              <button
                type="submit"
                className="btn-terra inline-flex items-center justify-center px-7 py-3 rounded-xl text-sm font-semibold"
              >
                S&apos;abonner
              </button>
            </form>
            <p className="reveal text-gray-brand text-xs mt-4" data-delay="300">
              (Bientôt disponible)
            </p>
          </div>
        </section>

        {/* ── CTA (terracotta — distinct du footer navy) ────────────── */}
        <section className="bg-[#C84B31] py-24 px-6 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
          </div>
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <h2 className="reveal font-playfair text-3xl md:text-4xl lg:text-5xl font-bold italic text-white leading-tight mb-6">
              Prêt à moderniser votre restaurant ?
            </h2>
            <p className="reveal text-white/85 text-lg mb-10" data-delay="100">
              Rejoignez les restaurants marocains qui ont choisi Tableat pour simplifier leur service.
            </p>
            <div className="reveal" data-delay="200">
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Demander une démo gratuite
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 12h14M12 5l7 7-7 7"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
