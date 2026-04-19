'use client'
import { useState } from 'react'

const FAQS = [
  {
    q: "Est-ce qu'il y a des frais cachés ?",
    a: "Non. Le prix affiché est le prix tout compris. Aucune commission sur les ventes, aucun frais de transaction supplémentaire.",
  },
  {
    q: "Je peux changer de pack à tout moment ?",
    a: "Oui, vous pouvez upgrader ou downgrader à tout moment depuis votre dashboard. Le changement prend effet immédiatement.",
  },
  {
    q: "Quelle est la durée d'engagement ?",
    a: "Aucun engagement. Vous payez mois par mois. Le plan annuel offre 2 mois gratuits mais n'est pas obligatoire.",
  },
  {
    q: "Comment je paye ?",
    a: "Par carte bancaire (CB, Visa, Mastercard). Le premier mois est gratuit pour tous les nouveaux restaurants.",
  },
]

export default function TarifsFAQ() {
  const [open, setOpen] = useState<number | null>(null)

  const toggle = (i: number) => setOpen(open === i ? null : i)

  return (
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
              aria-controls={`tarifs-faq-answer-${i}`}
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
              id={`tarifs-faq-answer-${i}`}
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
  )
}
