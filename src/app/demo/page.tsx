import type { Metadata } from 'next'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import DemoForm from '@/components/landing/DemoForm'

export const metadata: Metadata = {
  title: 'Demander une démo gratuite · Tableat',
  description:
    'Voyez Tableat en action gratuitement. Démo personnalisée en 30 minutes pour votre restaurant au Maroc. Sans engagement.',
  alternates: { canonical: 'https://tableat.ma/demo' },
}

const FAQ = [
  {
    q: 'Combien coûte la démo ?',
    a: "La démo est 100% gratuite et sans engagement. Vous découvrez Tableat à votre rythme, vous décidez ensuite si vous voulez avancer.",
  },
  {
    q: 'Combien de temps avant le rendez-vous ?',
    a: 'Notre équipe vous rappelle dans les 24 heures suivant votre demande pour fixer un créneau qui vous arrange.',
  },
  {
    q: 'Quel pack me convient ?',
    a: "Pas besoin de choisir maintenant. On vous aide pendant la démo à trouver celui qui correspond le mieux à votre établissement.",
  },
]

export default function DemoPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main className="pt-16">
        {/* Hero + Form combinés */}
        <DemoForm />

        {/* ═══════════════════════════════════
            MINI FAQ — Anti-objections
        ═══════════════════════════════════ */}
        <section
          className="bg-white py-20 sm:py-24 px-5 sm:px-8 border-t border-[#F7F8FA]"
          aria-label="Questions fréquentes"
        >
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-12 sm:mb-14 max-w-2xl mx-auto">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-[0.2em] mb-3">
                FAQ
              </p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight">
                Vos questions, nos réponses
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-6">
              {FAQ.map(({ q, a }, i) => (
                <div
                  key={i}
                  className="reveal bg-[#F7F8FA] rounded-2xl p-7 border border-[#E5E7EB]/60 hover:border-[#C84B31]/30 transition-colors"
                  data-delay={String(i * 100)}
                >
                  <div className="w-9 h-9 rounded-xl bg-[#C84B31]/10 flex items-center justify-center mb-4">
                    <svg className="w-4 h-4 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="font-semibold text-[#111828] text-base mb-2 leading-snug">{q}</h3>
                  <p className="text-[#6B6B6B] text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>

            {/* Reassurance line */}
            <div className="reveal delay-300 mt-12 text-center">
              <p className="text-sm text-[#6B6B6B]">
                Une autre question ?{' '}
                <a href="mailto:contact@tableat.ma" className="text-[#C84B31] font-semibold hover:underline">
                  contact@tableat.ma
                </a>
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
