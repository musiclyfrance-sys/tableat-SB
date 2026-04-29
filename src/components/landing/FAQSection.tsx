'use client'
import { useState } from 'react'

const FAQS = [
  {
    q: "Est-ce que mes clients doivent télécharger une application ?",
    a: "Non, et c'est tout l'intérêt. Vos clients scannent simplement le QR code avec l'appareil photo de leur téléphone. Aucune app à télécharger, aucun compte à créer. Ça marche sur iPhone, Android, et tous les téléphones récents.",
  },
  {
    q: "Est-ce que ça marche pour les paiements en espèces ?",
    a: "Oui. Quand un client choisit de payer en espèces, votre serveur reçoit une alerte directement dans l'application. Il se rend à la table, encaisse, et confirme le paiement. Simple et rapide, sans rien changer à votre façon de travailler.",
  },
  {
    q: "Est-ce que je peux modifier mon menu à tout moment ?",
    a: "Absolument. Depuis votre dashboard manager, vous pouvez désactiver un plat en rupture de stock, changer un prix, ou ajouter une nouvelle catégorie — et le changement s'affiche immédiatement sur les téléphones de vos clients. Même en plein service.",
  },
  {
    q: "Que se passe-t-il si un client n'a pas de téléphone ou ne sait pas scanner ?",
    a: "Dans ce cas, rien ne change : votre serveur prend la commande normalement. Tableat est un outil supplémentaire qui facilite la vie, pas un remplacement de votre équipe. Vous pouvez garder des menus papier en parallèle si vous le souhaitez.",
  },
  {
    q: "Comment fonctionne le rapport de caisse quotidien ?",
    a: "Chaque soir, Tableat génère automatiquement un rapport de caisse complet avec le chiffre d'affaires, le nombre de commandes, la répartition carte/cash, et la TVA pré-calculée. Vous pouvez aussi l'exporter en CSV/Excel pour votre comptable.",
  },
  {
    q: "Est-ce que Tableat fonctionne pour les grands restaurants avec beaucoup de tables ?",
    a: "Oui. Tous nos plans gèrent les tables et les plats sans limite. Que vous ayez 10 tables ou 100, le système s'adapte. Le plan de salle en temps réel et la vue cuisine sont justement conçus pour gérer beaucoup d'activité en simultané.",
  },
  {
    q: "Combien coûte Tableat ?",
    a: "Tableat propose 3 plans : Essentiel à 349 MAD/mois (cafés et petits restaurants), Business à 899 MAD/mois (avis Google automatiques, analytics avancés) et Signature à 1499 MAD/mois (installation et formation chez vous, account manager dédié). 1er mois offert sur tous les packs, sans engagement.",
  },
  {
    q: "Est-ce que Tableat marche pour les cafés et les brasseries ?",
    a: "Oui, Tableat est conçu pour tous les types d'établissements : restaurants, cafés, brasseries, riad avec restaurant, hôtel-restaurant... Si vous servez des clients à table au Maroc, Tableat s'adapte à votre établissement.",
  },
]

export default function FAQSection() {
  const [open, setOpen] = useState<number | null>(null)

  const toggle = (i: number) => setOpen(open === i ? null : i)

  return (
    <section className="py-24 px-5 sm:px-8 bg-white" aria-label="Questions fréquentes">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-14">
          <p className="text-[#C84B31] text-xs font-bold uppercase tracking-widest mb-3">
            FAQ
          </p>
          <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-[#111828] leading-tight mb-4">
            Vos questions, nos réponses
          </h2>
          <p className="text-[#99A1AF] text-base leading-relaxed">
            Vous avez d'autres questions ? Écrivez-nous à{' '}
            <a href="mailto:contact@tableat.ma" className="text-[#C84B31] hover:underline">
              contact@tableat.ma
            </a>
          </p>
        </div>

        {/* Accordion */}
        <div className="flex flex-col gap-3">
          {FAQS.map((faq, i) => {
            const isOpen = open === i
            return (
              <div
                key={i}
                className={`rounded-2xl border transition-all duration-250 ${
                  isOpen
                    ? 'border-[#C84B31]/30 bg-[#FBE8E4]/30'
                    : 'border-[#F7F8FA] bg-[#F7F8FA] hover:border-[#99A1AF]/20'
                }`}
              >
                <button
                  className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left"
                  onClick={() => toggle(i)}
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${i}`}
                >
                  <span className={`text-sm sm:text-base font-semibold leading-snug transition-colors ${
                    isOpen ? 'text-[#C84B31]' : 'text-[#111828]'
                  }`}>
                    {faq.q}
                  </span>
                  <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-250 ${
                    isOpen ? 'bg-[#C84B31] rotate-45' : 'bg-white border border-[#99A1AF]/20'
                  }`}>
                    <svg
                      className={`w-3 h-3 ${isOpen ? 'text-white' : 'text-[#99A1AF]'}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                    </svg>
                  </span>
                </button>

                <div
                  id={`faq-answer-${i}`}
                  className={`overflow-hidden transition-all duration-350 ease-in-out ${
                    isOpen ? 'max-h-64' : 'max-h-0'
                  }`}
                >
                  <p className="px-6 pb-6 text-sm sm:text-base text-[#99A1AF] leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* CTA */}
        <div className="mt-10 text-center">
          <a
            href="/demo"
            className="btn-terra inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold"
          >
            Demander une démo gratuite
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
