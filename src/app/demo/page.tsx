import type { Metadata } from 'next'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import DemoForm from '@/components/landing/DemoForm'

export const metadata: Metadata = {
  title: 'Demander une démo gratuite · Tableat',
  description:
    'Voyez Tableat en action gratuitement. Démo personnalisée en 30 minutes pour votre restaurant au Maroc.',
  alternates: { canonical: 'https://tableat.ma/demo' },
}

const TESTIMONIALS = [
  {
    quote: "L'installation s'est faite en moins de 24 heures.",
    author: 'Youssef M.',
    restaurant: 'Café Chams Al Lil',
    city: 'Rabat',
    initials: 'YM',
  },
  {
    quote: 'Mes serveurs ne courent plus après les additions.',
    author: 'Karim B.',
    restaurant: 'Restaurant Menara',
    city: 'Casablanca',
    initials: 'KB',
  },
  {
    quote: 'Mes clients étrangers adorent la version anglaise.',
    author: 'Nadia A.',
    restaurant: 'Restaurant Asli',
    city: 'Marrakech',
    initials: 'NA',
  },
]

export default function DemoPage() {
  return (
    <>
      <ScrollRevealInit />
      <Navbar />

      <main className="pt-16">
        {/* DemoForm gère son propre layout 2 colonnes — on le laisse respirer */}
        <DemoForm />

        {/* ═══════════════════════════════════
            SOCIAL PROOF STRIP
        ═══════════════════════════════════ */}
        <section
          className="bg-white border-t border-[#F7F8FA] py-16 px-5 sm:px-8"
          aria-label="Témoignages clients Tableat"
        >
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, i) => (
              <figure
                key={i}
                className="reveal flex flex-col gap-4 p-6 bg-[#F7F8FA] rounded-2xl"
                data-delay={`${i * 100}`}
              >
                <blockquote className="text-[#111828] text-base font-playfair italic leading-snug">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full bg-[#C84B31] flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                    aria-hidden="true"
                  >
                    {t.initials}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111828]">{t.author}</p>
                    <p className="text-xs text-[#99A1AF]">
                      {t.restaurant}, {t.city}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}
