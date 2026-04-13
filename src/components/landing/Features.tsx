'use client'
import { useScrollReveal } from '@/hooks/useScrollReveal'

const features = [
  {
    category: 'Pour vos clients',
    items: [
      { icon: '🌍', title: 'Trilingue FR / عر / EN', desc: 'Le client choisit sa langue au scan. L\'arabe s\'affiche de droite à gauche.' },
      { icon: '📸', title: 'Menu photos HD', desc: 'Chaque plat avec photo, description, et icônes discrètes végétarien et épicé.' },
      { icon: '🛒', title: 'Commandes multiples', desc: 'Vos clients recommandent sans re-scanner. La session reste ouverte jusqu\'au paiement.' },
      { icon: '💳', title: 'Partage d\'addition', desc: 'Chaque convive sélectionne ses plats et paie sa part. Fini les calculs de tête.' },
      { icon: '💵', title: 'Cash ou carte', desc: 'Le client choisit son mode de paiement. Le serveur confirme le cash dans le dashboard.' },
      { icon: '🔔', title: 'Appel serveur', desc: 'Un bouton discret accessible à tout moment. L\'alerte arrive instantanément dans le dashboard.' },
    ],
  },
  {
    category: 'Pour votre restaurant',
    items: [
      { icon: '🗺️', title: 'Plan de salle temps réel', desc: 'Chaque table affiche son statut en couleur. Libre, en cours, à servir, cash à encaisser.' },
      { icon: '👨‍🍳', title: 'Vue cuisine dédiée', desc: 'Reçoit les commandes, marque "En préparation" puis "Prêt". Le serveur est alerté.' },
      { icon: '📊', title: 'Analytics complets', desc: 'Chiffre d\'affaires, panier moyen, plats les plus commandés, heures de pointe.' },
      { icon: '📄', title: 'Rapport de caisse automatique', desc: 'Chaque soir à 23h59, un rapport PDF complet est généré. TVA 10% pré-calculée.' },
      { icon: '✏️', title: 'Menu modifiable en direct', desc: 'Désactivez un plat en rupture, changez un prix, réorganisez les catégories — en temps réel.' },
      { icon: '🔲', title: 'QR code generator', desc: 'Générez et téléchargez un PDF prêt à imprimer par table. Collez, c\'est fait.' },
    ],
  },
]

export default function Features() {
  useScrollReveal()

  return (
    <section id="fonctionnalites" className="py-24 px-6 bg-white">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="max-w-2xl mb-16">
          <p className="reveal text-sm font-semibold text-[#C84B31] uppercase tracking-wider mb-3">Fonctionnalités</p>
          <h2 className="reveal delay-100 text-4xl font-bold text-[#111828] leading-tight">
            Tout ce dont vous avez besoin.
            <br />
            <span className="text-[#99A1AF]">Rien de superflu.</span>
          </h2>
        </div>

        <div className="flex flex-col gap-16">
          {features.map((section, si) => (
            <div key={si}>
              <h3 className="reveal text-xs font-bold text-[#99A1AF] uppercase tracking-widest mb-8 border-b border-[#F7F8FA] pb-4">
                {section.category}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {section.items.map((item, ii) => (
                  <div
                    key={ii}
                    className="reveal card-hover p-6 rounded-2xl border border-[#F7F8FA] bg-[#F7F8FA] cursor-default"
                    data-delay={`${ii * 80}`}
                  >
                    <span className="text-2xl mb-4 block transition-transform duration-300">{item.icon}</span>
                    <h4 className="font-semibold text-[#111828] mb-2">{item.title}</h4>
                    <p className="text-sm text-[#99A1AF] leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
