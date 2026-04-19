'use client'
import { useState } from 'react'

export default function PricingToggle() {
  const [annual, setAnnual] = useState(false)

  return (
    <div className="flex items-center justify-center gap-4 mt-8">
      <span className={`text-sm font-medium transition-colors ${!annual ? 'text-[#111828]' : 'text-[#99A1AF]'}`}>
        Mensuel
      </span>

      <button
        onClick={() => setAnnual(!annual)}
        className="relative inline-flex w-14 h-7 rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C84B31] focus-visible:ring-offset-2"
        style={{ backgroundColor: annual ? '#C84B31' : '#D1D5DB' }}
        aria-pressed={annual}
        aria-label="Basculer entre facturation mensuelle et annuelle"
      >
        <span
          className="inline-block w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 my-auto"
          style={{ transform: annual ? 'translateX(36px)' : 'translateX(4px)' }}
        />
      </button>

      <span className={`text-sm font-medium transition-colors ${annual ? 'text-[#111828]' : 'text-[#99A1AF]'}`}>
        Annuel
      </span>

      {annual && (
        <span className="inline-flex items-center gap-1 bg-[#FBE8E4] text-[#C84B31] text-xs font-bold px-2.5 py-1 rounded-full">
          -2 mois offerts
        </span>
      )}
    </div>
  )
}
