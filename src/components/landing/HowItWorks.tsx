const steps = [
  {
    number: '01',
    title: 'Le client scanne le QR code',
    description: 'Un sticker sur la table. Un scan. Le menu s\'ouvre instantanément dans le navigateur — en français, arabe ou anglais. Rien à télécharger.',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 3.5V16M4.5 4.5h4v4h-4v-4zm11 0h4v4h-4v-4zm-11 11h4v4h-4v-4z" />
      </svg>
    ),
  },
  {
    number: '02',
    title: 'Il commande depuis son téléphone',
    description: 'Photos HD, descriptions, icônes végétarien/épicé. Il sélectionne ses plats, ajoute une note ("sans harissa"), et valide. En quelques secondes.',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    number: '03',
    title: 'Votre équipe reçoit en temps réel',
    description: 'La commande apparaît instantanément dans votre dashboard. La cuisine prépare, le serveur sert. Zéro erreur, zéro perte de temps.',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    number: '04',
    title: 'Il règle l\'addition simplement',
    description: 'Cash ou carte, en totalité ou en partageant l\'addition entre convives. Le reçu part par email. La table est libérée automatiquement.',
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
]

export default function HowItWorks() {
  return (
    <section id="comment-ca-marche" className="py-24 px-6 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl mb-16">
          <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Comment ça marche</p>
          <h2 className="text-4xl font-bold text-gray-900 leading-tight">
            Simple pour vos clients.
            <br />
            <span className="text-gray-400">Puissant pour votre équipe.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {/* Ligne de connexion */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gray-200 -translate-x-4 z-0" />
              )}
              <div className="relative z-10">
                <div className="w-14 h-14 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-700 mb-5 shadow-sm">
                  {step.icon}
                </div>
                <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">{step.number}</span>
                <h3 className="text-lg font-semibold text-gray-900 mt-1 mb-3">{step.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
