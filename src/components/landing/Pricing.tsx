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
  return (
    <section id="tarifs" className="py-24 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-16">
          <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Tarifs</p>
          <h2 className="text-4xl font-bold text-gray-900 leading-tight">
            Transparent. Sans surprise.
            <br />
            <span className="text-gray-400">Sans engagement.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan, i) => (
            <div
              key={i}
              className={`rounded-2xl p-8 flex flex-col ${
                plan.highlight
                  ? 'bg-gray-900 text-white ring-2 ring-gray-900'
                  : 'bg-white border border-gray-200'
              }`}
            >
              {plan.highlight && (
                <span className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">
                  Le plus populaire
                </span>
              )}
              <h3 className={`text-xl font-bold mb-1 ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>
                {plan.name}
              </h3>
              <p className={`text-sm mb-6 ${plan.highlight ? 'text-gray-400' : 'text-gray-500'}`}>
                {plan.description}
              </p>

              {/* Prix */}
              <div className="mb-2">
                <span className={`text-5xl font-bold ${plan.highlight ? 'text-white' : 'text-gray-900'}`}>
                  {plan.price}
                </span>
                <span className={`text-lg ml-1 ${plan.highlight ? 'text-gray-400' : 'text-gray-500'}`}>
                  MAD/mois
                </span>
              </div>
              <p className={`text-xs mb-8 ${plan.highlight ? 'text-gray-500' : 'text-gray-400'}`}>
                {plan.limits}
              </p>

              {/* CTA */}
              <a
                href="#demo"
                className={`text-center py-3 px-6 rounded-xl text-sm font-medium mb-8 transition-colors ${
                  plan.highlight
                    ? 'bg-white text-gray-900 hover:bg-gray-100'
                    : 'bg-gray-900 text-white hover:bg-gray-700'
                }`}
              >
                Demander une démo
              </a>

              {/* Features */}
              <ul className="flex flex-col gap-3">
                {plan.features.map((feature, fi) => (
                  <li key={fi} className="flex items-start gap-3 text-sm">
                    <svg
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${plan.highlight ? 'text-green-400' : 'text-green-500'}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span className={plan.highlight ? 'text-gray-300' : 'text-gray-600'}>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
