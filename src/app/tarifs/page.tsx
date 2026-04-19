import type { Metadata } from 'next'
import Link from 'next/link'
import Navbar from '@/components/landing/Navbar'
import Footer from '@/components/landing/Footer'
import ScrollRevealInit from '@/components/landing/ScrollRevealInit'
import TarifsFAQ from './TarifsFAQ'

export const metadata: Metadata = {
  title: 'Tarifs — Tableat',
  description:
    'Découvrez les tarifs Tableat : Pack Essentiel à 299 MAD/mois, Business à 699 MAD/mois, Premium à 899 MAD/mois. Sans frais cachés, sans commission, sans engagement.',
  alternates: { canonical: 'https://tableat.ma/tarifs' },
}

/* ─── Check icon ─── */
function Check() {
  return (
    <svg
      className="w-5 h-5 text-[#C84B31] flex-shrink-0"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
    </svg>
  )
}

/* ─── Cross icon ─── */
function Cross() {
  return (
    <svg
      className="w-5 h-5 text-[#99A1AF]/50 flex-shrink-0"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  )
}

/* ─── Comparison table data ─── */
type CellValue = string | boolean

const COMPARISON_ROWS: { label: string; essentiel: CellValue; business: CellValue; premium: CellValue }[] = [
  { label: 'Tables',                   essentiel: 'Jusqu\'à 10',      business: 'Illimitées',         premium: 'Illimitées' },
  { label: 'Plats',                    essentiel: 'Jusqu\'à 50',      business: 'Illimités',          premium: 'Illimités' },
  { label: 'Menu QR multilingue',      essentiel: true,               business: true,                 premium: true },
  { label: 'Commandes temps réel',     essentiel: true,               business: true,                 premium: true },
  { label: 'Paiement en ligne',        essentiel: true,               business: true,                 premium: true },
  { label: 'Cash + alerte serveur',    essentiel: true,               business: true,                 premium: true },
  { label: 'Dashboard basique',        essentiel: true,               business: true,                 premium: true },
  { label: 'Vue cuisine',              essentiel: false,              business: true,                 premium: true },
  { label: 'Plan de salle',           essentiel: false,              business: true,                 premium: true },
  { label: 'Appel serveur',            essentiel: false,              business: true,                 premium: true },
  { label: 'Analytics & rapports',     essentiel: false,              business: true,                 premium: true },
  { label: 'Export CSV/Excel',         essentiel: false,              business: true,                 premium: true },
  { label: 'Multi-restaurants',        essentiel: false,              business: 'Jusqu\'à 3',         premium: 'Illimités' },
  { label: 'Support',                  essentiel: 'WhatsApp',         business: 'Prioritaire 7j/7',   premium: 'Account manager dédié' },
  { label: 'Setup inclus',             essentiel: false,              business: false,                premium: true },
  { label: 'Account manager dédié',    essentiel: false,              business: false,                premium: true },
]

function TableCell({ value }: { value: CellValue }) {
  if (typeof value === 'boolean') {
    return (
      <td className="px-4 py-4 text-center">
        {value ? <Check /> : <Cross />}
        <span className="sr-only">{value ? 'Inclus' : 'Non inclus'}</span>
      </td>
    )
  }
  return (
    <td className="px-4 py-4 text-center text-sm text-[#111828] font-medium">
      {value}
    </td>
  )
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
        <section className="bg-[#F7F8FA] pt-32 pb-20 px-5 sm:px-8" aria-label="Tarifs Tableat">
          <div className="max-w-3xl mx-auto text-center">
            <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-4">
              Tarifs
            </p>
            <h1 className="reveal delay-100 font-playfair text-4xl sm:text-5xl lg:text-6xl font-bold text-[#111828] leading-tight mb-6">
              Des tarifs simples,<br />sans surprise
            </h1>
            <p className="reveal delay-200 text-[#99A1AF] text-lg leading-relaxed max-w-xl mx-auto mb-2">
              Choisissez le pack qui correspond à votre restaurant. Résiliez quand vous voulez.
            </p>
          </div>
        </section>


        {/* ═══════════════════════════════════
            PRICING CARDS — White bg
        ═══════════════════════════════════ */}
        <section className="bg-white py-20 px-5 sm:px-8" aria-label="Packs tarifaires">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">

              {/* ── Essentiel ── */}
              <div className="reveal pricing-card bg-white border border-[#F0F1F3] rounded-2xl overflow-hidden" data-delay="0">
                <div className="p-8 flex flex-col h-full">
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-[#111828] mb-1">Essentiel</h2>
                    <p className="text-sm text-[#99A1AF]">Pour commencer simplement</p>
                  </div>

                  <div className="mb-8">
                    <div className="flex items-end gap-1 mb-1">
                      <span className="text-5xl font-black text-[#111828]">299</span>
                      <span className="text-sm font-medium text-[#99A1AF] mb-2">MAD/mois</span>
                    </div>
                  </div>

                  <ul className="flex flex-col gap-3 mb-8 flex-1">
                    {[
                      'Jusqu\'à 10 tables',
                      'Jusqu\'à 50 plats',
                      'Menu QR multilingue (FR/AR/EN)',
                      'Commandes en temps réel',
                      'Paiement en ligne (CB, Apple Pay, Google Pay)',
                      'Paiements cash avec alerte serveur',
                      'Dashboard gérant basique',
                      'Support WhatsApp',
                    ].map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check />
                        <span className="text-sm text-[#99A1AF] leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/demo"
                    className="btn-outline-night inline-flex w-full items-center justify-center px-5 py-3.5 rounded-xl text-sm font-semibold"
                  >
                    Demander une démo
                  </Link>
                </div>
              </div>

              {/* ── Business (highlighted) ── */}
              <div
                className="reveal pricing-card pricing-popular bg-[#111828] rounded-2xl overflow-hidden ring-2 ring-[#C84B31]"
                data-delay="100"
              >
                {/* Recommandé badge */}
                <div className="bg-[#C84B31] text-white text-center text-xs font-bold py-2.5 uppercase tracking-widest">
                  Recommandé
                </div>

                <div className="p-8 flex flex-col h-full">
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-white mb-1">Business</h2>
                    <p className="text-sm text-white/50">Le meilleur rapport qualité / service</p>
                  </div>

                  <div className="mb-8">
                    <div className="flex items-end gap-1 mb-1">
                      <span className="text-5xl font-black text-white">699</span>
                      <span className="text-sm font-medium text-white/50 mb-2">MAD/mois</span>
                    </div>
                  </div>

                  <ul className="flex flex-col gap-3 mb-8 flex-1">
                    {[
                      'Tables et plats illimités',
                      'Vue cuisine en temps réel',
                      'Plan de salle interactif',
                      'Appel serveur depuis la table',
                      'Analytics & rapports quotidiens',
                      'Export CSV/Excel',
                      'Multi-restaurants (jusqu\'à 3)',
                      'Support prioritaire 7j/7',
                    ].map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <svg
                          className="w-5 h-5 text-[#C84B31] flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-sm text-white/70 leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/demo"
                    className="btn-terra inline-flex w-full items-center justify-center px-5 py-3.5 rounded-xl text-sm font-semibold"
                  >
                    Demander une démo
                  </Link>
                </div>
              </div>

              {/* ── Premium ── */}
              <div className="reveal pricing-card bg-white border border-[#F0F1F3] rounded-2xl overflow-hidden" data-delay="200">
                <div className="p-8 flex flex-col h-full">
                  <div className="mb-6">
                    <h2 className="text-xl font-bold text-[#111828] mb-1">Premium</h2>
                    <p className="text-sm text-[#99A1AF]">Pour les grands établissements</p>
                  </div>

                  <div className="mb-8">
                    <div className="flex items-end gap-1 mb-1">
                      <span className="text-5xl font-black text-[#111828]">899</span>
                      <span className="text-sm font-medium text-[#99A1AF] mb-2">MAD/mois</span>
                    </div>
                  </div>

                  <ul className="flex flex-col gap-3 mb-8 flex-1">
                    {[
                      'Tout le pack Business',
                      'Multi-restaurants illimités',
                      'Setup & onboarding inclus',
                      'Account manager dédié',
                      'API & intégrations sur mesure',
                      'Personnalisation avancée de votre menu',
                      'SLA 99,9% de disponibilité',
                      'Formation de votre équipe',
                    ].map((feature, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check />
                        <span className="text-sm text-[#99A1AF] leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <a
                    href="mailto:contact@tableat.ma"
                    className="btn-night inline-flex w-full items-center justify-center px-5 py-3.5 rounded-xl text-sm font-semibold"
                  >
                    Contacter l'équipe
                  </a>
                </div>
              </div>

            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            COMPARISON TABLE — Pearl bg
        ═══════════════════════════════════ */}
        <section className="bg-[#F7F8FA] py-24 px-5 sm:px-8" aria-label="Comparaison des packs">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
                Comparaison
              </p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight">
                Ce qui est inclus dans chaque pack
              </h2>
            </div>

            <div className="reveal delay-200 overflow-x-auto rounded-2xl shadow-sm border border-white">
              <table className="w-full min-w-[640px] bg-white">
                <thead>
                  <tr className="border-b border-[#F7F8FA]">
                    <th className="px-4 py-5 text-left text-sm font-semibold text-[#99A1AF] w-1/2 sm:w-auto">
                      Fonctionnalité
                    </th>
                    <th className="px-4 py-5 text-center text-sm font-bold text-[#111828]">
                      Essentiel
                      <div className="text-xs text-[#99A1AF] font-normal mt-0.5">299 MAD/mois</div>
                    </th>
                    <th className="px-4 py-5 text-center bg-[#111828] rounded-t-none">
                      <span className="text-sm font-bold text-white">Business</span>
                      <div className="text-xs text-white/50 font-normal mt-0.5">699 MAD/mois</div>
                    </th>
                    <th className="px-4 py-5 text-center text-sm font-bold text-[#111828]">
                      Premium
                      <div className="text-xs text-[#99A1AF] font-normal mt-0.5">899 MAD/mois</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row, i) => (
                    <tr
                      key={i}
                      className={`border-b border-[#F7F8FA] last:border-0 ${i % 2 === 0 ? 'bg-white' : 'bg-[#FAFAFA]'}`}
                    >
                      <td className="px-4 py-4 text-sm font-medium text-[#111828]">
                        {row.label}
                      </td>
                      <TableCell value={row.essentiel} />
                      <td
                        className={`px-4 py-4 text-center bg-[#111828]/[0.03] ${
                          typeof row.business === 'boolean'
                            ? ''
                            : 'text-sm text-[#111828] font-medium'
                        }`}
                      >
                        {typeof row.business === 'boolean' ? (
                          row.business ? (
                            <>
                              <div className="flex justify-center">
                                <svg className="w-5 h-5 text-[#C84B31]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                              <span className="sr-only">Inclus</span>
                            </>
                          ) : (
                            <>
                              <div className="flex justify-center">
                                <svg className="w-5 h-5 text-[#99A1AF]/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </div>
                              <span className="sr-only">Non inclus</span>
                            </>
                          )
                        ) : (
                          row.business
                        )}
                      </td>
                      <TableCell value={row.premium} />
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#F7F8FA]">
                    <td className="px-4 py-6" />
                    <td className="px-4 py-6 text-center">
                      <Link
                        href="/demo"
                        className="btn-outline-night inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold"
                      >
                        Demander une démo
                      </Link>
                    </td>
                    <td className="px-4 py-6 text-center bg-[#111828]/[0.03]">
                      <Link
                        href="/demo"
                        className="btn-terra inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold"
                      >
                        Demander une démo
                      </Link>
                    </td>
                    <td className="px-4 py-6 text-center">
                      <a
                        href="mailto:contact@tableat.ma"
                        className="btn-night inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold"
                      >
                        Contacter l'équipe
                      </a>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            FAQ — White bg
        ═══════════════════════════════════ */}
        <section className="bg-white py-24 px-5 sm:px-8" aria-label="Questions fréquentes sur la facturation">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-14">
              <p className="reveal text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
                FAQ
              </p>
              <h2 className="reveal delay-100 font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight mb-4">
                Questions sur la facturation
              </h2>
              <p className="reveal delay-200 text-[#99A1AF] text-base leading-relaxed">
                Une autre question ?{' '}
                <a href="mailto:contact@tableat.ma" className="text-[#C84B31] hover:underline">
                  Écrivez-nous
                </a>
              </p>
            </div>

            <div className="reveal delay-300">
              <TarifsFAQ />
            </div>
          </div>
        </section>


        {/* ═══════════════════════════════════
            CTA FINAL — Terracotta (distinct du footer navy)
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
