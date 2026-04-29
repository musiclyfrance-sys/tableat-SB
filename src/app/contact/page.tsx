import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import ContactForm from '@/components/landing/ContactForm'

export const metadata: Metadata = {
  title: 'Contact · Tableat',
  description:
    'Contactez l\'équipe Tableat. Email contact@tableat.ma, téléphone +33 6 52 07 79 09. Une question, un projet, une démo ? Écrivez-nous, on vous répond sous 24h.',
  alternates: { canonical: 'https://tableat.ma/contact' },
}

const CONTACT_INFOS = [
  {
    label: 'Email',
    value: 'contact@tableat.ma',
    href: 'mailto:contact@tableat.ma',
    icon: (
      <svg className="w-5 h-5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    label: 'Téléphone',
    value: '+33 6 52 07 79 09',
    href: 'tel:+33652077909',
    icon: (
      <svg className="w-5 h-5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    ),
  },
  {
    label: 'Adresse',
    value: 'Rabat, Maroc',
    href: null,
    icon: (
      <svg className="w-5 h-5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
]

export default function ContactPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main className="pt-16">
        {/* ── Hero court ─────────────────────────── */}
        <section className="bg-[#F7F8FA] pt-20 pb-16 px-6">
          <div className="max-w-3xl mx-auto text-center">
            <p className="reveal text-sm font-semibold tracking-widest uppercase text-[#C84B31] mb-4">
              Contact
            </p>
            <h1
              className="reveal font-playfair text-4xl md:text-5xl lg:text-6xl font-bold text-[#111828] leading-tight mb-6"
              data-delay="100"
            >
              On est là pour vous répondre.
            </h1>
            <p
              className="reveal text-base md:text-lg text-[#99A1AF] leading-relaxed max-w-xl mx-auto"
              data-delay="200"
            >
              Une question sur Tableat, sur les tarifs, sur l&apos;installation&nbsp;?
              Envoyez-nous un message ou appelez-nous directement.
            </p>
          </div>
        </section>

        {/* ── Coordonnées en cartes ─────────────── */}
        <section className="bg-white pt-16 pb-8 px-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-5">
            {CONTACT_INFOS.map(({ label, value, href, icon }, i) => (
              <div
                key={label}
                className="reveal card-lift bg-[#F7F8FA] rounded-2xl p-6 text-center border border-black/[0.04]"
                data-delay={String(i * 100)}
              >
                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center mx-auto mb-4 shadow-sm">
                  {icon}
                </div>
                <p className="text-xs font-semibold text-[#99A1AF] uppercase tracking-wider mb-1.5">
                  {label}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="text-base font-semibold text-[#111828] hover:text-[#C84B31] transition-colors"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="text-base font-semibold text-[#111828]">{value}</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── Formulaire de contact ─────────────── */}
        <ContactForm />

        {/* ── CTA bas de page (terracotta, distinct du footer) ─ */}
        <section className="bg-[#C84B31] py-24 px-6 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-white opacity-[0.06] blur-3xl" />
          </div>
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <h2 className="reveal font-playfair text-3xl md:text-4xl lg:text-5xl font-bold italic text-white leading-tight mb-6">
              Vous préférez voir Tableat en action&nbsp;?
            </h2>
            <p className="reveal text-white/85 text-lg mb-10" data-delay="100">
              Demandez une démo gratuite. 30 minutes pour voir si Tableat correspond à votre restaurant.
            </p>
            <div className="reveal" data-delay="200">
              <Link
                href="/demo"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-base font-semibold bg-white text-[#C84B31] hover:bg-[#FBE8E4] transition-all duration-200"
              >
                Demander une démo gratuite
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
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
