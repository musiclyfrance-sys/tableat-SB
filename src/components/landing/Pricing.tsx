'use client'
import { useScrollReveal } from '@/hooks/useScrollReveal'

const plans = [
  {
    name: 'Essentiel',
    price: '299',
    description: 'Pour démarrer et digitaliser votre menu.',
    highlight: false,
    limits: '15 tables · 60 plats max',
    features: [
      'Menu digital QR trilingue (FR/AR/EN)',
      'Commandes depuis la table',
      'Paiement cash + partage d\'addition',
      'Dashboard manager + serveur + cuisine',
      'Plan de salle temps réel',
      'QR code generator PDF',
      'Rapport de caisse quotidien',
      'Analytics de base',
    ],
  },
  {
    name: 'Business',
    price: '699',
    description: 'Pour les restaurants qui veulent tout maîtriser.',
    highlight: true,
    limits: 'Tables et plats illimités',
    features: [
      'Tout le Pack Essentiel',
      'Suivi commande temps réel côté client',
      'Tables et plats illimités',
      'Export comptable CSV/Excel',
      'Ventilation carte/cash (graphique 30j)',
      'Analytics complets + heures de pointe',
      'Historique client par email',
      'Badge "Nouveau" sur les plats',
      'Pop-up avis Google My Business',
      'Support chat prioritaire',
    ],
  },
  {
    name: 'Premium',
    price: '899',
    description: 'L\'expérience complète avec accompagnement.',
    highlight: false,
    limits: 'Tout inclus + services dédiés',
    features: [
      'Tout le Pack Business',
      'Séance photo menu HD offerte (~3 000 MAD)',
      'Setup complet fait par Tableat',
      'Design personnalisé (couleurs + logo)',
      'Account manager dédié',
      'Support 7j/7 prioritaire',
      'Accès early-access aux nouvelles fonctions',
    ],
  },
]

export default function Pricing() {
  useScrollReveal()

  return (
    <section id="tarifs" className="py-24 px-6 bg-[#F7F8FA]">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="max-w-2xl mb-16">
          <p className="reveal text-sm font-semibold text-[#C84B31] uppercase tracking-wider mb-3">Tarifs</p>
          <h2 className="reveal delay-100 text-4xl font-bold text-[#111828] leading-tight">
            Transparent. Sans surprise.
            <br />
            <span className="text-[#99A1AF]">Sans engagement.</span>
          </h2>
        </div>

        {/* Grille pricing */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan, i) => (
            <div
              key={i}
              className={`reveal pricing-card relative rounded-2xl flex flex-col ${
                plan.highlight
                  ? 'bg-[#111828] text-white ring-2 ring-[#111828] shadow-2xl shadow-[#111828]/20'
                  : 'bg-white border border-[#F7F8FA]'
              }`}
              data-delay={`${i * 100}`}
            >
              {/* Badge "Le plus populaire" — flottant au-dessus, hors flux */}
              <div className="h-0 flex justify-center">
                {plan.highlight ? (
                  <span className="animate-badge-pulse -translate-y-1/2 inline-flex items-center gap-1.5 bg-[#C84B31] text-white text-xs font-bold uppercase tracking-wider px-4 py-1.5 rounded-full shadow-lg shadow-[#C84B31]/30 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 bg-white rounded-full" />
                    Le plus populaire
                  </span>
                ) : null}
              </div>

              {/* Contenu — même padding pour les 3 cartes */}
              <div className="flex flex-col flex-1 p-8 pt-10">
                {/* Nom + description — hauteur fixe pour alignement */}
                <div className="mb-6">
                  <h3 className={`text-xl font-bold mb-1.5 ${plan.highlight ? 'text-white' : 'text-[#111828]'}`}>
                    {plan.name}
                  </h3>
                  <p className="text-sm text-[#99A1AF] leading-snug">{plan.description}</p>
                </div>

                {/* Prix */}
                <div className="mb-1">
                  <span className={`text-5xl font-bold ${plan.highlight ? 'text-white' : 'text-[#111828]'}`}>
                    {plan.price}
                  </span>
                  <span className="text-base ml-1 text-[#99A1AF]">MAD/mois</span>
                </div>
                <p className="text-xs text-[#99A1AF] mb-8">{plan.limits}</p>

                {/* CTA */}
                <a
                  href="#demo"
                  className={`btn-cta btn-arrow text-center py-3.5 px-6 rounded-xl text-sm font-semibold mb-8 inline-flex items-center justify-center gap-2 ${
                    plan.highlight
                      ? 'bg-[#C84B31] text-white'
                      : 'bg-[#111828] text-white'
                  }`}
                >
                  Demander une démo
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </a>

                {/* Séparateur */}
                <div className={`h-px mb-6 ${plan.highlight ? 'bg-white/10' : 'bg-[#F7F8FA]'}`} />

                {/* Features */}
                <ul className="flex flex-col gap-3 flex-1">
                  {plan.features.map((feature, fi) => (
                    <li key={fi} className="flex items-start gap-3 text-sm">
                      <svg
                        className="w-4 h-4 mt-0.5 flex-shrink-0 text-[#C84B31]"
                        fill="none" stroke="currentColor" viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      <span className="text-[#99A1AF]">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
