import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import PricingClient from './PricingClient'

export const metadata: Metadata = {
  title: 'Tarifs — Tableat',
  description:
    'Découvrez les tarifs Tableat : Pack Essentiel à 349 MAD/mois, Business à 899 MAD/mois (1 mois offert), Signature à 1499 MAD/mois. Sans frais cachés, sans commission, sans engagement.',
  alternates: { canonical: 'https://tableat.ma/tarifs' },
}

export default function TarifsPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main>

        {/* ═══════════════════════════════════
            HERO — Pearl bg
        ═══════════════════════════════════ */}
        <section className="bg-[#F7F8FA] pt-32 pb-16 px-5 sm:px-8" aria-label="Tarifs Tableat">
          <div className="max-w-3xl mx-auto text-center">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-4">
              Tarifs
            </p>
            <h1 className="reveal delay-100 font-playfair text-4xl sm:text-5xl lg:text-6xl font-bold text-[#111828] leading-tight mb-6">
              Des tarifs simples,<br />sans surprise
            </h1>
            <p className="reveal delay-200 text-[#99A1AF] text-lg leading-relaxed max-w-xl mx-auto mb-2">
              Choisissez le pack qui correspond à votre restaurant. Le premier mois est offert. Résiliez quand vous voulez.
            </p>
          </div>
        </section>


        {/* ═══════════════════════════════════
            PRICING CLIENT — Cards, addons, compare, FAQ
        ═══════════════════════════════════ */}
        <PricingClient />


        {/* ═══════════════════════════════════
            CTA FINAL — Terracotta
        ═══════════════════════════════════ */}
        <section className="bg-[#C84B31] py-28 px-5 sm:px-8 relative overflow-hidden" aria-label="Appel à l'action">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
            <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-white opacity-[0.04] blur-3xl" />
          </div>

          <div className="max-w-3xl mx-auto text-center relative z-10">
            <div className="reveal mx-auto mb-8 h-[3px] w-12 rounded-full bg-white/60" />

            <h2 className="reveal delay-100 font-playfair text-4xl sm:text-5xl font-normal italic text-white leading-tight mb-6">
              Pas encore sûr du bon pack ?
            </h2>

            <p className="reveal delay-200 text-white/85 text-base sm:text-lg leading-relaxed mb-10 max-w-xl mx-auto">
              On vous aide à choisir. Demandez une démo gratuite — 30 minutes suffisent pour voir lequel correspond à votre restaurant.
            </p>

            <div className="reveal delay-300">
              <Link
                href="/demo"
                className="btn-arrow inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Parler à un expert
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>

            <p className="reveal delay-400 mt-6 text-white/70 text-xs">
              Démo gratuite · Sans engagement · Premier mois offert
            </p>
          </div>
        </section>

      </main>

      <Footer />
    </>
  )
}
